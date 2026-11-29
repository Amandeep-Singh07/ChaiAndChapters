from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404


def serve_root_index(request):
    """Serve the root index.html page."""
    index_path = Path(settings.BASE_DIR) / "index.html"
    if not index_path.is_file():
        raise Http404("index.html not found")
    return FileResponse(open(index_path, "rb"), content_type="text/html; charset=utf-8")


def serve_public_file(request, filename):
    """Serve an allowed static HTML/CSS/JS asset from public/ at root paths."""
    # Explicit allowlist prevents path traversal outside public/.
    allowed_types = {
        "login.html": "text/html; charset=utf-8",
        "register.html": "text/html; charset=utf-8",
        "profile.html": "text/html; charset=utf-8",
        "styles.css": "text/css; charset=utf-8",
        "script.js": "application/javascript; charset=utf-8",
        "auth.js": "application/javascript; charset=utf-8",
    }
    content_type = allowed_types.get(filename)
    if not content_type:
        raise Http404("File not found")

    file_path = Path(settings.BASE_DIR) / "public" / filename
    if not file_path.is_file():
        raise Http404(f"{filename} not found")
    return FileResponse(open(file_path, "rb"), content_type=content_type)
