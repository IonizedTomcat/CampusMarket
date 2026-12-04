"""URLs raiz de Campus Market."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from core.health import salud

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("core.urls")),
    # Comprobador de estado en la raiz (mismo servicio que /api/salud/)
    path("health/", salud, name="health-raiz"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
