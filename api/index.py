import os
import sys

# Ensure repo root is on sys.path for Vercel Python serverless runtime
root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

try:
    from backend.app.main import app as _app
except Exception:
    import traceback
    err_tb = traceback.format_exc()
    from fastapi import FastAPI
    from fastapi.responses import PlainTextResponse

    _app = FastAPI(title="2builders Fallback")

    @_app.api_route("/{rest_of_path:path}", methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS", "HEAD"])
    def _catch_all(rest_of_path: str = ""):
        return PlainTextResponse(f"FastAPI Startup Exception:\n{err_tb}", status_code=500)

app = _app
application = app
handler = app

__all__ = ["app", "application", "handler"]
