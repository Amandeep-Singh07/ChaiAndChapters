from django.contrib import admin
from django.urls import include, path, re_path

from .frontend_views import serve_public_file, serve_root_index

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("", include("books.urls")),
    # Serve the existing vanilla HTML/CSS/JS frontend at root paths to preserve relative URLs.
    path("", serve_root_index, name="home"),
    path("index.html", serve_root_index, name="home-html"),
    re_path(
        r"^(?P<filename>(?:login\.html|register\.html|profile\.html|styles\.css|script\.js|auth\.js))$",
        serve_public_file,
        name="public-assets",
    ),
]
