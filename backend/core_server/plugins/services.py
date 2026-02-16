from django.utils import timezone

from core_server.plugins.models import Plugin


class PluginService:
    @staticmethod
    def activate_plugin(plugin: Plugin) -> Plugin:
        if plugin.is_active:
            return plugin

        plugin.is_active = True
        plugin.activated_at = timezone.now()
        plugin.save(update_fields=["is_active", "activated_at"])
        return plugin

    @staticmethod
    def deactivate_plugin(plugin: Plugin) -> Plugin:
        if not plugin.is_active:
            return plugin

        plugin.is_active = False
        plugin.save(update_fields=["is_active"])
        return plugin

    @staticmethod
    def get_active_plugins():
        return Plugin.objects.filter(is_active=True)
