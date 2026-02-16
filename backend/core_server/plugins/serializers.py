from rest_framework import serializers

from core_server.plugins.models import Plugin


def is_admin_user(user) -> bool:
    return bool(
        user
        and user.is_authenticated
        and hasattr(user, "profile")
        and user.profile.role == "ADMIN"
    )


class PluginSerializer(serializers.ModelSerializer):
    class Meta:
        model = Plugin
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "version",
            "is_active",
            "installed_at",
            "activated_at",
        ]
        read_only_fields = ["id", "installed_at", "activated_at"]

    def validate_slug(self, value: str) -> str:
        if value != value.lower():
            raise serializers.ValidationError("Slug must be lowercase.")
        return value

    def validate(self, attrs):
        request = self.context.get("request")
        user = request.user if request else None
        admin_user = is_admin_user(user)

        if self.instance is None and not admin_user:
            raise serializers.ValidationError("Only admins can create plugins.")

        if "is_active" in attrs and not admin_user:
            raise serializers.ValidationError(
                {"is_active": "Only admins can toggle plugin activation."}
            )

        return attrs
