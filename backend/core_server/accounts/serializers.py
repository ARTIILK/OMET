from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from core_server.accounts.models import UserProfile
from core_server.accounts.permissions import IsAdminUserProfile


class UserSerializer(serializers.ModelSerializer):
    role = serializers.CharField(source="profile.role", read_only=True)
    theme = serializers.CharField(source="profile.theme", read_only=True, allow_null=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "role", "theme"]


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    role = serializers.ChoiceField(
        choices=UserProfile.ROLE_CHOICES,
        required=False,
        default=UserProfile.ROLE_STUDENT,
    )

    def validate_username(self, value: str) -> str:
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("Username is already in use.")
        return value

    def validate_email(self, value: str) -> str:
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Email is already in use.")
        return value.lower()

    @transaction.atomic
    def create(self, validated_data):
        role = validated_data.pop("role", UserProfile.ROLE_STUDENT)
        user = User.objects.create_user(**validated_data)

        # Signals create the profile, this keeps registration idempotent.
        profile, _ = UserProfile.objects.get_or_create(user=user)
        if profile.role != role:
            profile.role = role
            profile.save(update_fields=["role"])

        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs.get("email", "").strip().lower()
        password = attrs.get("password", "")

        try:
            user = User.objects.get(email__iexact=email)
        except User.DoesNotExist as exc:
            raise serializers.ValidationError("Invalid email or password.") from exc

        authenticated_user = authenticate(
            request=self.context.get("request"),
            username=user.username,
            password=password,
        )

        if not authenticated_user:
            raise serializers.ValidationError("Invalid email or password.")

        if not authenticated_user.is_active:
            raise serializers.ValidationError("User account is disabled.")

        refresh = RefreshToken.for_user(authenticated_user)

        return {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": UserSerializer(authenticated_user).data,
        }


class UpdateProfileSerializer(serializers.Serializer):
    theme = serializers.CharField(max_length=50, required=False, allow_blank=True, allow_null=True)
    role = serializers.ChoiceField(choices=UserProfile.ROLE_CHOICES, required=False)

    def validate(self, attrs):
        request = self.context.get("request")
        is_admin = IsAdminUserProfile().has_permission(request, None) if request else False
        if "role" in attrs and not is_admin:
            raise serializers.ValidationError({"role": "Only admins can change role."})
        return attrs

    def update(self, instance, validated_data):
        profile = instance.profile
        fields_to_update = []

        if "theme" in validated_data:
            profile.theme = validated_data["theme"]
            fields_to_update.append("theme")

        if "role" in validated_data:
            profile.role = validated_data["role"]
            fields_to_update.append("role")

        if fields_to_update:
            profile.save(update_fields=fields_to_update)

        return instance
