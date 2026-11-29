from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .authentication import generate_jwt_token
from .serializers import (
    ChangePasswordSerializer,
    LoginSerializer,
    RegisterSerializer,
    UpdateProfileSerializer,
    UserSerializer,
)

User = get_user_model()


def _first_error_message(errors):
    """Extract a human-readable first validation message from DRF errors."""
    for field, messages in errors.items():
        if isinstance(messages, list) and messages:
            return str(messages[0])
        if isinstance(messages, dict):
            return _first_error_message(messages)
    return "Invalid request data"


class RegisterView(APIView):
    # Skip JWT auth so stale cookies do not trigger 401 before registration runs.
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"success": False, "message": _first_error_message(serializer.errors)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        data = serializer.validated_data
        user = User.objects.create_user(
            email=data["email"],
            password=data["password"],
            name=data.get("name", ""),
        )
        token = generate_jwt_token(user)
        return Response(
            {
                "success": True,
                "message": "User registered successfully",
                "user": UserSerializer(user).data,
                "userId": str(user.id),
                "token": token,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    # Skip JWT auth so stale cookies do not block re-authentication.
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"success": False, "message": "Email and password are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = serializer.validated_data["email"].strip().lower()
        password = serializer.validated_data["password"]
        user = authenticate(request, username=email, password=password)

        if not user:
            return Response(
                {"success": False, "message": "Invalid email or password"},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        user.last_login = timezone.now()
        user.save(update_fields=["last_login"])

        token = generate_jwt_token(user)
        response = Response(
            {
                "success": True,
                "message": "Login successful",
                "user": UserSerializer(user).data,
                "token": token,
            },
            status=status.HTTP_200_OK,
        )
        # Store JWT in an httpOnly cookie for browser sessions alongside the JSON token.
        response.set_cookie(
            key="token",
            value=token,
            httponly=True,
            secure=not settings.DEBUG,
            samesite="Lax",
            max_age=24 * 60 * 60,
        )
        return response


class LogoutView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        response = Response(
            {"success": True, "message": "Logged out successfully"},
            status=status.HTTP_200_OK,
        )
        response.delete_cookie("token")
        return response


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(
            {"success": True, "user": UserSerializer(request.user).data},
            status=status.HTTP_200_OK,
        )

    def put(self, request):
        serializer = UpdateProfileSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"success": False, "message": _first_error_message(serializer.errors)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = request.user
        data = serializer.validated_data
        if "name" in data:
            user.name = data["name"]
        if "email" in data:
            new_email = data["email"].strip().lower()
            if (
                new_email != user.email
                and User.objects.filter(email=new_email).exists()
            ):
                return Response(
                    {
                        "success": False,
                        "message": "User with this email already exists",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            user.email = new_email

        user.save()
        return Response(
            {
                "success": True,
                "message": "User updated successfully",
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        return self.put(request)


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"success": False, "message": _first_error_message(serializer.errors)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        current_password = serializer.validated_data["currentPassword"]
        new_password = serializer.validated_data["newPassword"]

        if not request.user.check_password(current_password):
            return Response(
                {"success": False, "message": "Current password is incorrect"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        request.user.set_password(new_password)
        request.user.save(update_fields=["password"])
        return Response(
            {"success": True, "message": "Password changed successfully"},
            status=status.HTTP_200_OK,
        )
