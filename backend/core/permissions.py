# =====================================================================
#  Permisos de la API
#  El backend verifica identidad y propiedad en cada operacion:
#   - publico: leer
#   - autenticado: publicar, chatear, favoritos, reportar
#   - dueno: editar/eliminar SUS publicaciones
#   - moderador/admin: moderar todo
# =====================================================================
from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import Usuario


class EsAdministrador(BasePermission):
    """Moderadores y administradores."""

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.rol in (
            Usuario.Rol.ADMIN, Usuario.Rol.MODERADOR
        ))


class EsSuperAdministrador(BasePermission):
    """Solo rol ADMIN (gestion de categorias y usuarios)."""

    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.rol == Usuario.Rol.ADMIN)


class LecturaPublicaEscrituraAutenticada(BasePermission):
    """GET publico; cualquier operacion de escritura exige inicio de sesion."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated)


class EsDueno(BasePermission):
    """El objeto solo puede modificarse por su propietario (o moderador)."""

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        dueno = getattr(obj, "vendedor", None) or getattr(obj, "usuario", None) or obj
        if dueno != request.user and not request.user.is_staff:
            return False
        return True


class EsDuenoDelProducto(BasePermission):
    """Para escrituras sobre un producto concreto."""

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        return obj.vendedor == request.user or request.user.rol in (
            Usuario.Rol.ADMIN, Usuario.Rol.MODERADOR
        )
