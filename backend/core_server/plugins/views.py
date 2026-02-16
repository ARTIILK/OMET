from rest_framework import status
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateDestroyAPIView
from rest_framework.response import Response

from core_server.plugins.models import Plugin
from core_server.plugins.permissions import PluginAccessPermission, is_admin_user
from core_server.plugins.serializers import PluginSerializer
from core_server.plugins.services import PluginService


class PluginListCreateView(ListCreateAPIView):
    serializer_class = PluginSerializer
    permission_classes = [PluginAccessPermission]
    queryset = Plugin.objects.select_related("created_by").all()

    def get_queryset(self):
        queryset = super().get_queryset()
        if is_admin_user(self.request.user):
            return queryset
        return queryset.filter(is_active=True)

    def perform_create(self, serializer):
        plugin = serializer.save(created_by=self.request.user)
        if plugin.is_active:
            PluginService.activate_plugin(plugin)


class PluginDetailView(RetrieveUpdateDestroyAPIView):
    serializer_class = PluginSerializer
    permission_classes = [PluginAccessPermission]
    lookup_field = "slug"
    queryset = Plugin.objects.select_related("created_by").all()

    def get_queryset(self):
        queryset = super().get_queryset()
        if is_admin_user(self.request.user):
            return queryset
        return queryset.filter(is_active=True)

    def perform_update(self, serializer):
        plugin = serializer.instance
        was_active = plugin.is_active

        updated_plugin = serializer.save()
        is_active = updated_plugin.is_active

        if not was_active and is_active:
            PluginService.activate_plugin(updated_plugin)
        elif was_active and not is_active:
            PluginService.deactivate_plugin(updated_plugin)

    def destroy(self, request, *args, **kwargs):
        plugin = self.get_object()
        if plugin.is_active:
            return Response(
                {"detail": "Active plugin cannot be deleted. Deactivate it first."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)
