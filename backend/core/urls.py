# =====================================================================
#  Rutas de la API de Campus Market
#  Todas las rutas quedan bajo /api/
# =====================================================================
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views
from .health import salud as views_salud

router = DefaultRouter()
router.register("categorias", views.CategoriaViewSet, basename="categorias")
router.register("productos", views.ProductoViewSet, basename="productos")
router.register("favoritos", views.FavoritoViewSet, basename="favoritos")
router.register("conversaciones", views.ConversacionViewSet, basename="conversaciones")
router.register("reportes", views.ReporteViewSet, basename="reportes")
router.register("notificaciones", views.NotificacionViewSet, basename="notificaciones")

urlpatterns = [
    # --- salud de la API (verifica conexion con PostgreSQL) ---
    path("salud/", views_salud, name="salud"),
    # alias usado por los comprobadores de estado
    path("health/", views_salud, name="health"),
    # --- autenticacion ---
    path("auth/registro/", views.RegistroView.as_view(), name="registro"),
    path("auth/login/", views.LoginView.as_view(), name="login"),
    path("auth/logout/", views.LogoutView.as_view(), name="logout"),
    path("auth/perfil/", views.PerfilView.as_view(), name="perfil"),
    # --- usuarios ---
    path("usuarios/<int:pk>/", views.UsuarioPublicoView.as_view(), name="usuario-publico"),
    # --- administracion (fuera del router por sus rutas anidadas) ---
    path("admin/resumen/", views.PanelAdminViewSet.as_view({"get": "resumen"}), name="admin-resumen"),
    path("admin/panel/", views.PanelAdminViewSet.as_view({"get": "list"}), name="admin-panel"),
    path(
        "admin/usuarios/<int:usuario_id>/",
        views.PanelAdminViewSet.as_view({"patch": "usuario"}),
        name="admin-usuario",
    ),
    path(
        "admin/usuarios/<int:pk>/suspender/",
        views.PanelAdminViewSet.as_view({"post": "suspender"}),
        name="admin-suspender",
    ),
    # --- viewsets ---
    path("", include(router.urls)),
]
