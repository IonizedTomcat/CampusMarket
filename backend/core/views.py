# =====================================================================
#  Vistas de la API de Campus Market
# =====================================================================
from django.contrib.auth import login, logout
from django.db.models import Count, F, Q
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Categoria,
    Conversacion,
    Favorito,
    ImagenProducto,
    Mensaje,
    Notificacion,
    Producto,
    Reporte,
    Usuario,
)
from .permissions import (
    EsDuenoDelProducto,
    EsSuperAdministrador,
    LecturaPublicaEscrituraAutenticada,
)
from .serializers import (
    CategoriaSerializer,
    ConversacionSerializer,
    FavoritoSerializer,
    LoginSerializer,
    MensajeSerializer,
    NotificacionSerializer,
    ProductoCrearSerializer,
    ProductoSerializer,
    RegistroSerializer,
    ReporteSerializer,
    UsuarioPublicoSerializer,
    UsuarioSerializer,
)


class BusquedaPorQ(SearchFilter):
    """Permite buscar con ?q= ademas del ?search= nativo de DRF."""

    search_param = "q"


# =====================================================================
# AUTENTICACION Y PERFIL
# =====================================================================
class RegistroView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializador = RegistroSerializer(data=request.data)
        serializador.is_valid(raise_exception=True)
        usuario = serializador.save()
        return Response(
            {
                "ok": True,
                "token": usuario.token,
                "usuario": UsuarioSerializer(usuario, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializador = LoginSerializer(data=request.data, context={"request": request})
        serializador.is_valid(raise_exception=True)
        return Response({"ok": True, **serializador.validated_data})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        logout(request)
        return Response({"ok": True, "detalle": "Sesion cerrada."})


class PerfilView(APIView):
    """GET/PATCH del perfil propio."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UsuarioSerializer(request.user, context={"request": request}).data)

    def patch(self, request):
        serializador = UsuarioSerializer(
            instance=request.user, data=request.data, partial=True,
            context={"request": request},
        )
        serializador.is_valid(raise_exception=True)
        serializador.save()
        return Response({"ok": True, "usuario": serializador.data})


class UsuarioPublicoView(APIView):
    """Perfil publico de cualquier estudiante + sus publicaciones."""

    permission_classes = [AllowAny]

    def get(self, request, pk):
        try:
            usuario = Usuario.objects.get(pk=pk, is_active=True)
        except Usuario.DoesNotExist:
            return Response(
                {"ok": False, "codigo": "no_encontrado", "detalle": "Usuario no encontrado."},
                status=status.HTTP_404_NOT_FOUND,
            )
        productos = (
            Producto.objects.filter(
                vendedor=usuario, disponibilidad=Producto.Disponibilidad.DISPONIBLE
            )
            .select_related("categoria", "vendedor")
            .prefetch_related("imagenes")
        )
        return Response(
            {
                "usuario": UsuarioPublicoSerializer(usuario).data,
                "productos": ProductoSerializer(
                    productos, many=True, context={"request": request}
                ).data,
            }
        )


# =====================================================================
# CATEGORIAS
# =====================================================================
class CategoriaViewSet(viewsets.ModelViewSet):
    serializer_class = CategoriaSerializer
    pagination_class = None
    lookup_field = "slug"

    def get_queryset(self):
        qs = Categoria.objects.filter(activa=True)
        if self.request.method not in ("GET", "HEAD", "OPTIONS"):
            return Categoria.objects.all()
        return qs

    def get_permissions(self):
        if self.action in ("list", "retrieve"):
            return [AllowAny()]
        return [EsSuperAdministrador()]


# =====================================================================
# PRODUCTOS Y SERVICIOS
# =====================================================================
class ProductoViewSet(viewsets.ModelViewSet):
    permission_classes = [LecturaPublicaEscrituraAutenticada]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filter_backends = [BusquedaPorQ, OrderingFilter]
    search_fields = ["titulo", "descripcion", "vendedor__username"]
    ordering_fields = ["creado_en", "precio", "visitas", "titulo"]
    ordering = ["-creado_en"]

    def get_queryset(self):
        qs = (
            Producto.objects.exclude(disponibilidad=Producto.Disponibilidad.RETIRADO)
            .select_related("vendedor", "categoria")
            .prefetch_related("imagenes")
        )
        p = self.request.query_params

        def _decimalo(valor):
            """Convierte un parametro de consulta a Decimal; None si no es valido."""
            from decimal import Decimal, InvalidOperation

            try:
                return Decimal(str(valor))
            except (InvalidOperation, ValueError, TypeError):
                return None

        if (q := p.get("q")):
            qs = qs.filter(Q(titulo__icontains=q) | Q(descripcion__icontains=q))
        if (cat := p.get("categoria")):
            # Acepta slug (tecnologia) o id numerico (3)
            if str(cat).isdigit():
                qs = qs.filter(categoria_id=int(cat))
            else:
                qs = qs.filter(categoria__slug=cat)
        if p.get("tipo"):
            qs = qs.filter(tipo=p["tipo"])
        if p.get("estado"):
            qs = qs.filter(estado=p["estado"])
        if p.get("disponibilidad"):
            qs = qs.filter(disponibilidad=p["disponibilidad"])
        elif p.get("incluir_pausados") != "1":
            # Oculta pausados y retirados, pero el DUENO siempre ve los suyos
            # (necesita verlos para poder retomarlos o marcarlos como vendidos).
            ocultos = [
                Producto.Disponibilidad.PAUSADO,
                Producto.Disponibilidad.RETIRADO,
            ]
            if self.request.user.is_authenticated:
                qs = qs.exclude(
                    Q(disponibilidad__in=ocultos) & ~Q(vendedor=self.request.user)
                )
            else:
                qs = qs.exclude(disponibilidad__in=ocultos)
        if (minimo := _decimalo(p.get("precio_min"))) is not None:
            qs = qs.filter(precio__gte=minimo)
        if (maximo := _decimalo(p.get("precio_max"))) is not None:
            qs = qs.filter(precio__lte=maximo)
        if p.get("gratis") in ("1", "true"):
            qs = qs.filter(precio=0)
        if p.get("vendedor"):
            qs = qs.filter(vendedor_id=p["vendedor"])
        if p.get("destacados") in ("1", "true"):
            qs = qs.filter(es_destacado=True)
        if p.get("favoritos") in ("1", "true") and self.request.user.is_authenticated:
            qs = qs.filter(favoritos__usuario=self.request.user)
        return qs.distinct()

    def get_serializer_class(self):
        if self.action == "create":
            return ProductoCrearSerializer
        return ProductoSerializer

    def perform_create(self, serializer):
        serializer.save(vendedor=self.request.user)

    def retrieve(self, request, *args, **kwargs):
        producto = self.get_object()
        # Contador de visitas (solo una vez por visita)
        Producto.objects.filter(pk=producto.pk).update(visitas=F("visitas") + 1)
        producto.refresh_from_db(fields=["visitas"])
        return Response(self.get_serializer(producto, context={"request": request}).data)

    @action(detail=False, methods=["get"], permission_classes=[AllowAny])
    def destacados(self, request):
        qs = self.filter_queryset(self.get_queryset()).filter(es_destacado=True)[:8]
        return Response(
            self.get_serializer(qs, many=True, context={"request": request}).data
        )

    # ------------------------------------------------ gestiones del dueno
    def _cambiar_estado(self, request, nuevo_estado, mensaje):
        producto = self.get_object()
        producto.disponibilidad = nuevo_estado
        if nuevo_estado == Producto.Disponibilidad.AGOTADO:
            producto.cantidad = 0
        producto.save(update_fields=["disponibilidad", "cantidad", "actualizado_en"])
        if nuevo_estado == Producto.Disponibilidad.VENDIDO:
            Notificacion.objects.create(
                usuario=request.user,
                tipo=Notificacion.Tipo.VENTA,
                titulo="Marcaste una publicacion como vendida",
                mensaje=producto.titulo,
                enlace=f"/producto/{producto.id}",
            )
        return Response(
            {"ok": True, "detalle": mensaje, "disponibilidad": producto.disponibilidad}
        )

    @action(detail=True, methods=["post"])
    def pausar(self, request, pk=None):
        return self._cambiar_estado(
            request, Producto.Disponibilidad.PAUSADO, "Publicacion pausada."
        )

    @action(detail=True, methods=["post"])
    def retomar(self, request, pk=None):
        producto = self.get_object()
        nuevo = (
            Producto.Disponibilidad.AGOTADO
            if producto.cantidad == 0
            else Producto.Disponibilidad.DISPONIBLE
        )
        return self._cambiar_estado(request, nuevo, "Publicacion activa de nuevo.")

    @action(detail=True, methods=["post"])
    def vendido(self, request, pk=None):
        return self._cambiar_estado(
            request, Producto.Disponibilidad.VENDIDO, "Marcado como vendido."
        )

    @action(detail=True, methods=["post"])
    def agotado(self, request, pk=None):
        return self._cambiar_estado(
            request, Producto.Disponibilidad.AGOTADO, "Marcado como agotado."
        )

    # ------------------------------------------------ imagenes
    @action(detail=True, methods=["post"], parser_classes=[MultiPartParser, FormParser])
    def imagenes(self, request, pk=None):
        producto = self.get_object()
        archivos = request.FILES.getlist("imagen") or request.FILES.getlist("imagenes")
        if not archivos:
            return Response(
                {"ok": False, "codigo": "sin_archivo", "detalle": "Adjunta al menos una imagen."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if producto.imagenes.count() + len(archivos) > 6:
            return Response(
                {"ok": False, "codigo": "limite", "detalle": "Maximo 6 imagenes."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        creadas = []
        for indice, archivo in enumerate(archivos):
            img = ImagenProducto.objects.create(
                producto=producto,
                imagen=archivo,
                es_principal=not producto.imagenes.exists(),
                orden=producto.imagenes.count() + indice,
            )
            creadas.append(img)
        return Response(
            self.get_serializer(producto, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["delete"], url_path="imagenes/(?P<imagen_id>[0-9]+)")
    def eliminar_imagen(self, request, pk=None, imagen_id=None):
        producto = self.get_object()
        borrada = producto.imagenes.filter(pk=imagen_id).delete()
        if not borrada[0]:
            return Response(
                {"ok": False, "codigo": "no_encontrado", "detalle": "Imagen no encontrada."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response({"ok": True, "detalle": "Imagen eliminada."})


# =====================================================================
# FAVORITOS
# =====================================================================
class FavoritoViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = FavoritoSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return (
            Favorito.objects.filter(usuario=self.request.user)
            .select_related("producto__vendedor", "producto__categoria")
            .prefetch_related("producto__imagenes")
        )

    def perform_create(self, serializer):
        producto = serializer.validated_data["producto"]
        favorito = serializer.save(usuario=self.request.user)
        if producto.vendedor != self.request.user:
            Notificacion.objects.create(
                usuario=producto.vendedor,
                tipo=Notificacion.Tipo.FAVORITO,
                titulo="A alguien le gusto tu publicacion",
                mensaje=producto.titulo,
                enlace=f"/producto/{producto.id}",
            )
        return favorito

    def create(self, request, *args, **kwargs):
        producto_id = request.data.get("producto_id")
        if not producto_id:
            return Response(
                {"ok": False, "codigo": "falta_producto", "detalle": "producto_id es obligatorio."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if Favorito.objects.filter(usuario=request.user, producto_id=producto_id).exists():
            return Response(
                {"ok": True, "detalle": "Ya estaba en favoritos."},
                status=status.HTTP_200_OK,
            )
        return super().create(request, *args, **kwargs)

    @action(detail=False, methods=["get"])
    def verificar(self, request):
        """?producto=3 -> {favorito: true|false}"""
        pid = request.query_params.get("producto")
        existe = Favorito.objects.filter(
            usuario=request.user, producto_id=pid
        ).exists() if pid else False
        return Response({"favorito": existe})


# =====================================================================
# CHAT INTERNO
# =====================================================================
class ConversacionViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = ConversacionSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return (
            Conversacion.objects.filter(
                Q(comprador=self.request.user) | Q(vendedor=self.request.user)
            )
            .select_related("comprador", "vendedor", "producto")
            .prefetch_related("mensajes")
        )

    def create(self, request, *args, **kwargs):
        vendedor_id = request.data.get("vendedor_id")
        producto_id = request.data.get("producto_id")
        if not vendedor_id:
            return Response(
                {"ok": False, "codigo": "falta_vendedor", "detalle": "vendedor_id es obligatorio."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            vendedor = Usuario.objects.get(pk=vendedor_id, is_active=True)
        except Usuario.DoesNotExist:
            return Response(
                {"ok": False, "codigo": "no_encontrado", "detalle": "Vendedor no encontrado."},
                status=status.HTTP_404_NOT_FOUND,
            )
        if vendedor == request.user:
            return Response(
                {"ok": False, "codigo": "invalido", "detalle": "No puedes escribirte a ti mismo."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        producto = None
        if producto_id:
            producto = Producto.objects.filter(pk=producto_id).first()

        conversacion, creada = Conversacion.objects.get_or_create(
            comprador=request.user, vendedor=vendedor, producto=producto
        )
        serializer = self.get_serializer(conversacion, context={"request": request})
        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED if creada else status.HTTP_200_OK,
        )

    @action(detail=True, methods=["get", "post"])
    def mensajes(self, request, pk=None):
        conversacion = self.get_object()
        if request.method == "GET":
            mensajes = conversacion.mensajes.select_related("emisor")
            pagina = self.paginate_queryset(mensajes)
            serializador = MensajeSerializer(
                pagina if pagina is not None else mensajes,
                many=True, context={"request": request},
            )
            if pagina is not None:
                return self.get_paginated_response(serializador.data)
            return Response(serializador.data)

        serializador = MensajeSerializer(
            data=request.data, context={"request": request}
        )
        serializador.is_valid(raise_exception=True)
        mensaje = serializador.save(emisor=request.user, leido=False)
        conversacion.save(update_fields=["actualizado_en"])
        Notificacion.objects.create(
            usuario=(
                conversacion.vendedor
                if request.user == conversacion.comprador
                else conversacion.comprador
            ),
            tipo=Notificacion.Tipo.MENSAJE,
            titulo=f"Mensaje de {request.user.nombre_visible}",
            mensaje=mensaje.texto[:120],
            enlace=f"/chat/{conversacion.id}",
        )
        return Response(
            MensajeSerializer(mensaje, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"])
    def leer(self, request, pk=None):
        """Marca como leidos los mensajes que llegaron al usuario actual."""
        conversacion = self.get_object()
        actualizados = conversacion.mensajes.filter(leido=False).exclude(
            emisor=request.user
        ).update(leido=True)
        return Response({"ok": True, "marcados": actualizados})


# =====================================================================
# REPORTES Y MODERACION
# =====================================================================
class ReporteViewSet(
    mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet
):
    serializer_class = ReporteSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        u = self.request.user
        if u.rol in (Usuario.Rol.ADMIN, Usuario.Rol.MODERADOR):
            qs = Reporte.objects.all()
            if (estado := self.request.query_params.get("estado")):
                qs = qs.filter(estado=estado)
            return qs.select_related("reportador", "producto", "usuario_reportado")
        return Reporte.objects.filter(reportador=u)

    @action(detail=True, methods=["patch"])
    def resolver(self, request, pk=None):
        """Solo moderadores/administradores actualizan el estado."""
        if request.user.rol not in (Usuario.Rol.ADMIN, Usuario.Rol.MODERADOR):
            return Response(
                {"ok": False, "codigo": "sin_permiso", "detalle": "Requiere moderador."},
                status=status.HTTP_403_FORBIDDEN,
            )
        reporte = self.get_object()
        nuevo = request.data.get("estado")
        if nuevo not in Reporte.Estado.values:
            return Response(
                {"ok": False, "codigo": "estado_invalido", "detalle": "Estado no valido."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        reporte.estado = nuevo
        reporte.resuelto_por = request.user
        reporte.nota_moderacion = request.data.get("nota_moderacion", reporte.nota_moderacion)
        reporte.save()
        # Avisar al reportador
        Notificacion.objects.create(
            usuario=reporte.reportador,
            tipo=Notificacion.Tipo.MODERACION,
            titulo="Tu reporte fue revisado",
            mensaje=reporte.get_estado_display(),
            enlace="/mis-reportes",
        )
        # Si es sobre una publicacion y se retira, se retira del catalogo
        if reporte.producto and nuevo == Reporte.Estado.RESUELTO:
            if request.data.get("retirar_producto", False):
                reporte.producto.disponibilidad = Producto.Disponibilidad.RETIRADO
                reporte.producto.save(
                    update_fields=["disponibilidad", "actualizado_en"]
                )
        return Response(ReporteSerializer(reporte, context={"request": request}).data)


# =====================================================================
# NOTIFICACIONES
# =====================================================================
class NotificacionViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = NotificacionSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        qs = Notificacion.objects.filter(usuario=self.request.user)
        if self.request.query_params.get("solo_no_leidas") == "1":
            qs = qs.filter(leida=False)
        return qs

    @action(detail=True, methods=["post"])
    def leer(self, request, pk=None):
        Notificacion.objects.filter(pk=pk, usuario=request.user).update(leida=True)
        return Response({"ok": True})

    @action(detail=False, methods=["post"])
    def leer_todas(self, request):
        n = Notificacion.objects.filter(usuario=request.user, leida=False).update(leida=True)
        return Response({"ok": True, "marcadas": n})

    @action(detail=False, methods=["get"])
    def resumen(self, request):
        qs = Notificacion.objects.filter(usuario=request.user, leida=False)
        return Response({"no_leidas": qs.count()})


# =====================================================================
# ADMINISTRACION
# =====================================================================
class PanelAdminViewSet(viewsets.GenericViewSet):
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_permissions(self):
        if self.action == "resumen":
            return [IsAuthenticated()]
        return [EsSuperAdministrador()]

    @action(detail=False, methods=["get"])
    def resumen(self, request):
        """Conteos basicos disponibles para cualquier usuario autenticado."""
        return Response(
            {
                "categorias": Categoria.objects.filter(activa=True).count(),
                "productos_disponibles": Producto.objects.filter(
                    disponibilidad=Producto.Disponibilidad.DISPONIBLE
                ).count(),
                "servicios": Producto.objects.filter(
                    tipo=Producto.Tipo.SERVICIO,
                    disponibilidad=Producto.Disponibilidad.DISPONIBLE,
                ).count(),
                "estudiantes": Usuario.objects.filter(is_active=True).count(),
            }
        )

    def list(self, request):
        """Panel: conteos generales para el administrador."""
        if request.user.rol not in (Usuario.Rol.ADMIN, Usuario.Rol.MODERADOR):
            return Response(
                {"ok": False, "codigo": "sin_permiso", "detalle": "Zona restringida."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response(
            {
                "usuarios": Usuario.objects.count(),
                "productos": Producto.objects.count(),
                "disponibles": Producto.objects.filter(
                    disponibilidad=Producto.Disponibilidad.DISPONIBLE
                ).count(),
                "reportes_pendientes": Reporte.objects.filter(
                    estado=Reporte.Estado.PENDIENTE
                ).count(),
                "conversaciones": Conversacion.objects.count(),
                "mensajes": Mensaje.objects.count(),
            }
        )

    @action(detail=True, methods=["patch"], url_path="usuarios/(?P<usuario_id>[0-9]+)")
    def usuario(self, request, usuario_id=None):
        try:
            objetivo = Usuario.objects.get(pk=usuario_id)
        except Usuario.DoesNotExist:
            return Response(
                {"ok": False, "codigo": "no_encontrado", "detalle": "Usuario no encontrado."},
                status=status.HTTP_404_NOT_FOUND,
            )
        rol = request.data.get("rol")
        if rol and rol in Usuario.Rol.values:
            objetivo.rol = rol
        if "is_active" in request.data:
            objetivo.is_active = bool(request.data["is_active"])
        if "verificado" in request.data:
            objetivo.verificado = bool(request.data["verificado"])
        objetivo.save()
        Notificacion.objects.create(
            usuario=objetivo,
            tipo=Notificacion.Tipo.MODERACION,
            titulo="Tu cuenta fue actualizada por un moderador",
            mensaje=f"Rol: {objetivo.get_rol_display()} · Activa: {objetivo.is_active}",
            enlace="/perfil",
        )
        return Response(
            {"ok": True, "usuario": UsuarioSerializer(objetivo, context={"request": request}).data}
        )

    @action(detail=True, methods=["post"])
    def suspender(self, request, pk=None):
        """pk = usuario a suspender (solo rol ADMIN)."""
        try:
            objetivo = Usuario.objects.get(pk=pk)
        except Usuario.DoesNotExist:
            return Response(
                {"ok": False, "codigo": "no_encontrado", "detalle": "Usuario no encontrado."},
                status=status.HTTP_404_NOT_FOUND,
            )
        objetivo.is_active = False
        objetivo.save(update_fields=["is_active"])
        Token.objects.filter(user=objetivo).delete()
        return Response({"ok": True, "detalle": "Cuenta suspendida y sesiones cerradas."})
