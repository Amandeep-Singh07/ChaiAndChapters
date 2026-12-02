from django.contrib.auth import get_user_model
from rest_framework import serializers

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    # CamelCase aliases match the field names expected by the frontend.
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    lastLogin = serializers.DateTimeField(source="last_login", read_only=True)
    booksCount = serializers.IntegerField(source="books_count", read_only=True)
    hasPassword = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "name",
            "createdAt",
            "lastLogin",
            "booksCount",
            "hasPassword",
        ]

    def get_hasPassword(self, obj):
        return obj.has_usable_password()


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    name = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError("User with this email already exists")
        return normalized


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)


class UpdateProfileSerializer(serializers.Serializer):
    name = serializers.CharField(required=False, allow_blank=True, max_length=150)
    email = serializers.EmailField(required=False)


class ChangePasswordSerializer(serializers.Serializer):
    currentPassword = serializers.CharField(
        write_only=True, required=False, allow_blank=True, default=""
    )
    newPassword = serializers.CharField(write_only=True, min_length=8)


class GoogleAuthSerializer(serializers.Serializer):
    credential = serializers.CharField(write_only=True)
