from django.contrib import admin
from django.urls import include, path, re_path

from .frontend_views import (
    redirect_legacy_html,
    serve_dist_asset,
    serve_react_app,
)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("", include("books.urls")),
    # Legacy HTML route redirects
    path("index.html", redirect_legacy_html, {"target": "/"}, name="legacy-index"),
    path("login.html", redirect_legacy_html, {"target": "/login"}, name="legacy-login"),
    path("register.html", redirect_legacy_html, {"target": "/register"}, name="legacy-register"),
    path("profile.html", redirect_legacy_html, {"target": "/profile"}, name="legacy-profile"),
    # Built Vite assets fallback (WhiteNoise serves these in production)
    re_path(r"^assets/(?P<asset_path>.+)$", serve_dist_asset, name="frontend-assets"),
    # Catch-all for React Router client-side routes (excluding API, admin, static)
    re_path(
        r"^(?!api/|admin/|static/|get-response(?:/|$)).*$",
        serve_react_app,
        name="spa-fallback",
    ),
]
