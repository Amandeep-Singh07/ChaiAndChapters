import mimetypes
from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404
from django.shortcuts import redirect


def serve_react_app(request):
    """Serve the built React SPA entrypoint (frontend/dist/index.html)."""
    index_path = Path(settings.BASE_DIR) / "frontend" / "dist" / "index.html"
    if not index_path.is_file():
        raise Http404("Frontend build not found. Run 'npm run build' in frontend/.")
    return FileResponse(open(index_path, "rb"), content_type="text/html; charset=utf-8")


def serve_dist_asset(request, asset_path):
    """Serve built Vite assets from frontend/dist/assets safely."""
    assets_root = (Path(settings.BASE_DIR) / "frontend" / "dist" / "assets").resolve()
    candidate = (assets_root / asset_path).resolve()

    if not candidate.is_relative_to(assets_root) or not candidate.is_file():
        raise Http404("Asset not found")

    content_type, _ = mimetypes.guess_type(str(candidate))
    return FileResponse(
        open(candidate, "rb"),
        content_type=content_type or "application/octet-stream",
    )


def redirect_legacy_html(request, target):
    """Redirect legacy *.html URLs to the new React Router paths."""
    return redirect(target)
