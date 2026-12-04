# =====================================================================
#  Manejador unico de errores de la API
#  Todas las respuestas de error salen con la misma estructura:
#   { "ok": false, "codigo": "...", "detalle": "..." }
# =====================================================================
from django.core.exceptions import PermissionDenied, ValidationError
from django.http import Http404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler


def _detalle(exc):
    if isinstance(exc, ValidationError):
        if hasattr(exc, "message_dict"):
            return exc.message_dict
        return "; ".join(m for m in exc.messages)
    if getattr(exc, "detail", None) is not None:
        return exc.detail
    return str(exc)


def campus_exception_handler(exc, context):
    if isinstance(exc, Http404):
        codigo, http = "no_encontrado", status.HTTP_404_NOT_FOUND
    elif isinstance(exc, PermissionDenied):
        codigo, http = "sin_permiso", status.HTTP_403_FORBIDDEN
    elif isinstance(exc, ValidationError):
        codigo, http = "validacion", status.HTTP_400_BAD_REQUEST
    else:
        respuesta = exception_handler(exc, context)
        if respuesta is None:
            return None
        codigo = "error"
        if status.is_client_error(respuesta.status_code):
            codigo = "solicitud_invalida"
        elif respuesta.status_code == status.HTTP_401_UNAUTHORIZED:
            codigo = "no_autenticado"
        elif respuesta.status_code == status.HTTP_403_FORBIDDEN:
            codigo = "sin_permiso"
        elif status.is_server_error(respuesta.status_code):
            codigo = "error_servidor"
        respuesta.data = {
            "ok": False,
            "codigo": codigo,
            "detalle": _detalle(exc),
        }
        return respuesta

    return Response(
        {"ok": False, "codigo": codigo, "detalle": _detalle(exc)}, status=http
    )
