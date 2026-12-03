"""Image preprocessing for 2D architectural floor plans."""
import cv2
import numpy as np
from typing import Tuple, Dict, Any


class ImagePreprocessor:
    """
    Produces:
      - raw_dark: crisp binary mask preserving thin door arcs, window lines, and walls.
      - wall_candidate_mask: thick structural wall mask stripping thin fixtures/text when applicable.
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
        if float(np.mean(gray)) < 110.0:
            gray = cv2.bitwise_not(gray)

        # Clean Otsu threshold without adaptive hollowing of thick solid walls
        blur = cv2.GaussianBlur(gray, (3, 3), 0)
        _, raw_dark = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)

        # Strip thin outer sheet/border frame lines that hug the page perimeter (>82% W & H)
        num_cc, cc_labels, cc_stats, _ = cv2.connectedComponentsWithStats(raw_dark)
        h_img, w_img = raw_dark.shape[:2]
        for lbl in range(1, num_cc):
            cx, cy, cw, ch, carea = cc_stats[lbl]
            bbox_area = max(1, cw * ch)
            if cw > w_img * 0.82 and ch > h_img * 0.82 and (carea / bbox_area) < 0.04:
                raw_dark[cc_labels == lbl] = 0

        # Check if floor plan uses solid thick walls (>= 4px)
        k_thick = cv2.getStructuringElement(cv2.MORPH_RECT, (4, 4))
        thick_mask = cv2.morphologyEx(raw_dark, cv2.MORPH_OPEN, k_thick)
        dark_px = max(1, int(np.count_nonzero(raw_dark)))
        thick_ratio = float(np.count_nonzero(thick_mask)) / dark_px

        # Preserve continuous 2px+ long straight interior partition walls even when outer walls are thick
        if thick_ratio >= 0.25:
            line_min = max(26, min(h_img, w_img) // 32)
            long_h = cv2.morphologyEx(
                raw_dark, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (line_min, 1))
            )
            long_v = cv2.morphologyEx(
                raw_dark, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (1, line_min))
            )
            wall_candidate = cv2.bitwise_or(thick_mask, cv2.bitwise_or(long_h, long_v))
        else:
            wall_candidate = raw_dark

        # Store raw_dark inside metadata for opening detector arc/mullion checks
        metadata: Dict[str, Any] = {
            "orig_width": int(orig_w),
            "orig_height": int(orig_h),
            "width": int(color_img.shape[1]),
            "height": int(color_img.shape[0]),
            "resize_factor": resize_factor,
            "has_solid_walls": thick_ratio >= 0.25,
            "raw_dark": raw_dark,
        }
        return color_img, wall_candidate, metadata
