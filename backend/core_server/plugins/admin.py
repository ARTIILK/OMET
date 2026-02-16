from django.contrib import admin

from core_server.plugins.models import Plugin


@admin.register(Plugin)
class PluginAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "version", "is_active", "activated_at", "created_by")
    list_filter = ("is_active", "version")
    search_fields = ("name", "slug", "description")
