"""Universal multi-style image preprocessing for 2D architectural floor plans."""
import cv2
import numpy as np
from typing import Tuple, Dict, Any


class ImagePreprocessor:
    """
    Handles black-and-white blueprints, colored CAD plans (with orange/cyan dimension lines),
    low-contrast scans, and dark-background inverted plans.

    Produces:
      - raw_dark: crisp binary mask preserving door swing arcs, window panes, and walls.
      - wall_candidate_mask: structural wall mask stripping colored annotations, dimension lines, and text.
    """

    def __init__(self, max_dimension: int = 1600):
        self.max_dimension = max_dimension

    def preprocess(self, image_bytes: bytes) -> Tuple[np.ndarray, np.ndarray, Dict[str, Any]]:
        arr = np.frombuffer(image_bytes, np.uint8)
        color_img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if color_img is None:
            raise ValueError("Unable to decode floor plan image. Supported formats: PNG, JPG, WEBP.")

        orig_h, orig_w = color_img.shape[:2]
        resize_factor = 1.0
        if max(orig_h, orig_w) > self.max_dimension:
            resize_factor = self.max_dimension / float(max(orig_h, orig_w))
            color_img = cv2.resize(
                color_img,
                (int(round(orig_w * resize_factor)), int(round(orig_h * resize_factor))),
                interpolation=cv2.INTER_AREA,
            )

        gray = cv2.cvtColor(color_img, cv2.COLOR_BGR2GRAY)
        is_inverted = float(np.mean(gray)) < 110.0
        if is_inverted:
            gray = cv2.bitwise_not(gray)

        # Normalize subtle paper yellowing / soft shadows before thresholding
        clahe = cv2.createCLAHE(clipLimit=1.8, tileGridSize=(8, 8))
        norm_gray = clahe.apply(gray)
        blur = cv2.GaussianBlur(norm_gray, (3, 3), 0)
        _, raw_dark = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)

        # Suppress brightly colored CAD overlays (orange dimensions, cyan/green furniture symbols)
        # while preserving true dark structural walls on light backgrounds
        if not is_inverted:
            hsv = cv2.cvtColor(color_img, cv2.COLOR_BGR2HSV)
            sat = hsv[:, :, 1]
            val = hsv[:, :, 2]
            colored_overlay = (sat > 55) & (val > 85)
            raw_dark[colored_overlay] = 0

        # Strip ONLY pure 1-2px outer page-margin border frames hugging all 4 outer edges (<7% margin)
        h_img, w_img = raw_dark.shape[:2]
        num_cc, cc_labels, cc_stats, _ = cv2.connectedComponentsWithStats(raw_dark)
        for lbl in range(1, num_cc):
            cx, cy, cw, ch, carea = cc_stats[lbl]
            if (
                cw > w_img * 0.88
                and ch > h_img * 0.88
                and cx <= w_img * 0.07
                and cy <= h_img * 0.07
                and (cx + cw) >= w_img * 0.93
                and (cy + ch) >= h_img * 0.93
            ):
                avg_stroke = float(carea) / max(1.0, 2.0 * (cw + ch))
                if avg_stroke <= 2.2:
                    raw_dark[cc_labels == lbl] = 0

        # Check if floor plan uses solid thick walls (>= 4px)
        k_thick = cv2.getStructuringElement(cv2.MORPH_RECT, (4, 4))
        thick_mask = cv2.morphologyEx(raw_dark, cv2.MORPH_OPEN, k_thick)
        dark_px = max(1, int(np.count_nonzero(raw_dark)))
        thick_ratio = float(np.count_nonzero(thick_mask)) / dark_px

        line_min = max(24, min(h_img, w_img) // 36)
        long_h = cv2.morphologyEx(
            raw_dark, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (line_min, 1))
        )
        long_v = cv2.morphologyEx(
            raw_dark, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (1, line_min))
        )

        if thick_ratio >= 0.22:
            # Union solid walls with continuous 2px+ long interior partition lines & corner piers
            wall_candidate = cv2.bitwise_or(thick_mask, cv2.bitwise_or(long_h, long_v))
        else:
            # Hollow / CAD line-art plans: close narrow parallel double-wall gaps up to 5px carefully
            closed_h = cv2.morphologyEx(long_h, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (1, 5)))
            closed_v = cv2.morphologyEx(long_v, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (5, 1)))
            wall_candidate = cv2.bitwise_or(raw_dark, cv2.bitwise_or(closed_h, closed_v))

        metadata: Dict[str, Any] = {
            "orig_width": int(orig_w),
            "orig_height": int(orig_h),
            "width": int(w_img),
            "height": int(h_img),
            "resize_factor": resize_factor,
            "has_solid_walls": thick_ratio >= 0.22,
            "raw_dark": raw_dark,
        }
        return color_img, wall_candidate, metadata
