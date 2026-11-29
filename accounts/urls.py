from django.urls import re_path

from .views import ChangePasswordView, LoginView, LogoutView, ProfileView, RegisterView

urlpatterns = [
    # Optional trailing slashes ensure POST/PUT requests from the frontend work without 301 redirects.
    re_path(r"^register/?$", RegisterView.as_view(), name="auth-register"),
    re_path(r"^login/?$", LoginView.as_view(), name="auth-login"),
    re_path(r"^logout/?$", LogoutView.as_view(), name="auth-logout"),
    re_path(r"^profile/?$", ProfileView.as_view(), name="auth-profile"),
    re_path(
        r"^change-password/?$",
        ChangePasswordView.as_view(),
        name="auth-change-password",
    ),
]
