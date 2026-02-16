from django.urls import path

from core_server.plugins.views import PluginDetailView, PluginListCreateView

urlpatterns = [
    path("", PluginListCreateView.as_view(), name="plugins-list-create"),
    path("<slug:slug>/", PluginDetailView.as_view(), name="plugins-detail"),
]
