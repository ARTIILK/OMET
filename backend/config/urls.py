from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health_check(_request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("core_server.accounts.urls")),
    path("api/plugins/", include("core_server.plugins.urls")),
    path("api/jee/", include("core_server.jee_mock_plugin.urls")),
    path("api/health/", health_check, name="health-check"),
]
