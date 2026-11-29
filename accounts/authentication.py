from datetime import timedelta

import jwt
from django.conf import settings
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

User = get_user_model()


def generate_jwt_token(user):
    """Generate a 24-hour HS256 JWT matching the legacy Express payload."""
    now = timezone.now()
    payload = {
        "userId": str(user.id),
        "email": user.email,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(hours=24)).timestamp()),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm="HS256")


def decode_jwt_token(token):
    """Decode and verify a JWT signed with JWT_SECRET."""
    return jwt.decode(token, settings.JWT_SECRET, algorithms=["HS256"])


class CookieOrHeaderJWTAuthentication(BaseAuthentication):
    """Authenticate requests via Bearer Authorization header or httpOnly 'token' cookie."""

    def authenticate(self, request):
        # Prefer explicit Bearer header over cookie so API clients can override browser sessions.
        token = None
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:].strip()

        if not token:
            token = request.COOKIES.get("token")

        if not token:
            return None

        try:
            payload = decode_jwt_token(token)
            user_id = payload.get("userId")
            user = User.objects.get(pk=user_id, is_active=True)
        except (jwt.PyJWTError, User.DoesNotExist, ValueError, TypeError):
            raise AuthenticationFailed(
                {"success": False, "message": "Invalid token. Please log in again."}
            )

        return (user, token)

    def authenticate_header(self, request):
        # Returning a WWW-Authenticate header makes DRF respond with 401 (expected by public/auth.js) instead of 403.
        return 'Bearer realm="api"'


class OptionalCookieOrHeaderJWTAuthentication(CookieOrHeaderJWTAuthentication):
    """Same as CookieOrHeaderJWTAuthentication, but treats invalid tokens as anonymous."""

    def authenticate(self, request):
        # Prevents stale/expired browser cookies from blocking optional-auth endpoints with 401.
        try:
            return super().authenticate(request)
        except AuthenticationFailed:
            return None
