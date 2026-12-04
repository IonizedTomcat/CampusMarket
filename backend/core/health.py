# =====================================================================
#  Prueba rapida de conexion: GET /api/salud/
# =====================================================================
from django.db import connection
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def salud(request):
    with connection.cursor() as cursor:
        cursor.execute("SELECT version();")
        version = cursor.fetchone()[0].split(",")[0]
    return Response(
        {
            "ok": True,
            "servicio": "Campus Market API",
            "base_datos": version,
            "estado": "conectado",
        }
    )
