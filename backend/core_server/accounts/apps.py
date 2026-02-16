from django.apps import AppConfig


class AccountsConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "core_server.accounts"

    def ready(self) -> None:
        import core_server.accounts.signals  # noqa: F401
