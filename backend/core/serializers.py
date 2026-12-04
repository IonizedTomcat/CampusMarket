# =====================================================================
#  Serializadores de la API (entrada y salida de datos validada)
# =====================================================================
from django.contrib.auth import authenticate
from django.db import transaction
from rest_framework import serializers
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import AuthenticationFailed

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


# ---------------------------------------------------------------- usuarios
class UsuarioPublicoSerializer(serializers.ModelSerializer):
    """Lo que cualquier persona puede ver del perfil de un vendedor."""

    productos_activos = serializers.IntegerField(read_only=True)

    class Meta:
        model = Usuario
        fields = [
            "id", "username", "email", "nombre_visible", "matricula", "carrera",
            "bio", "foto", "verificado", "rol", "productos_activos", "date_joined",
        ]
        read_only_fields = ["id", "email", "rol", "verificado", "date_joined"]


class UsuarioSerializer(serializers.ModelSerializer):
    """Perfil propio (editable)."""

    password = serializers.CharField(write_only=True, min_length=8, style={"input_type": "password"})
    productos_activos = serializers.IntegerField(read_only=True)

    class Meta:
        model = Usuario
        fields = [
            "id", "username", "email", "password", "first_name", "last_name",
            "matricula", "carrera", "telefono", "bio", "foto", "rol",
            "verificado", "ocultar_telefono", "productos_activos", "date_joined",
        ]
        read_only_fields = ["id", "rol", "verificado", "date_joined"]

    def validate_email(self, value):
        valor = value.lower().strip()
        if Usuario.objects.filter(email=valor).exclude(pk=self.instance.pk if self.instance else None).exists():
            raise serializers.ValidationError("Ya existe una cuenta con ese correo.")
        return valor

    def validate_password(self, value):
        if len(value) < 8:
            raise serializers.ValidationError("La contrasena debe tener al menos 8 caracteres.")
        return value

    def create(self, validated_data):
        password = validated_data.pop("password")
        user = Usuario(**validated_data)
        user.set_password(password)   # jamas se guarda en texto plano
        user.save()
        Token.objects.get_or_create(user=user)
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop("password", None)
        for attr, valor in validated_data.items():
            setattr(instance, attr, valor)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class RegistroSerializer(serializers.ModelSerializer):
    """Alta de estudiante: genera token en el mismo momento."""

    password = serializers.CharField(write_only=True, min_length=8, style={"input_type": "password"})
    token = serializers.CharField(read_only=True)

    class Meta:
        model = Usuario
        fields = [
            "id", "username", "email", "password", "first_name", "last_name",
            "matricula", "carrera", "token",
        ]

    def validate_email(self, value):
        valor = value.lower().strip()
        if Usuario.objects.filter(email=valor).exists():
            raise serializers.ValidationError("Ese correo ya esta registrado.")
        return valor

    def validate_username(self, value):
        valor = value.strip()
        if Usuario.objects.filter(username=valor).exists():
            raise serializers.ValidationError("Ese nombre de usuario ya existe.")
        return valor

    @transaction.atomic
    def create(self, validated_data):
        password = validated_data.pop("password")
        user = Usuario(**validated_data)
        user.set_password(password)
        # Solo se verifican correos institucionales con el dominio configurado
        dominio = validated_data["email"].split("@")[-1].lower()
        permitidos = [
            d.strip().lower()
            for d in __import__("os").getenv(
                "DOMINIOS_INSTITUCIONALES", "utdelacosta.edu.mx,utc.edu.mx"
            ).split(",")
        ]
        user.verificado = dominio in permitidos
        user.save()
        token, _ = Token.objects.get_or_create(user=user)
        user.token = token.key
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get("request"),
            username=attrs["email"].lower().strip(),
            password=attrs["password"],
        )
        if not user:
            raise AuthenticationFailed("Correo o contrasena incorrectos.")
        if not user.is_active:
            raise AuthenticationFailed("Esta cuenta esta desactivada por moderacion.")
        token, _ = Token.objects.get_or_create(user=user)
        return {
            "token": token.key,
            "usuario": UsuarioSerializer(user).data,
        }


# ---------------------------------------------------------------- categorias
class CategoriaSerializer(serializers.ModelSerializer):
    total_publicaciones = serializers.SerializerMethodField()

    class Meta:
        model = Categoria
        fields = [
            "id", "nombre", "slug", "icono", "descripcion", "tipo",
            "activa", "orden", "total_publicaciones",
        ]
        read_only_fields = ["id", "slug", "total_publicaciones"]

    def get_total_publicaciones(self, obj):
        return obj.productos.filter(
            disponibilidad=Producto.Disponibilidad.DISPONIBLE
        ).count()


# ---------------------------------------------------------------- productos
class ImagenSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = ImagenProducto
        fields = ["id", "url", "es_principal", "orden"]
        read_only_fields = ["id", "url", "es_principal", "orden"]

    def get_url(self, obj):
        request = self.context.get("request")
        url = obj.imagen.url
        return request.build_absolute_uri(url) if request else url


class ProductoSerializer(serializers.ModelSerializer):
    imagenes = ImagenSerializer(many=True, read_only=True)
    vendedor = UsuarioPublicoSerializer(read_only=True)
    url_principal = serializers.SerializerMethodField()
    es_favorito = serializers.SerializerMethodField()
    categoria_nombre = serializers.CharField(source="categoria.nombre", read_only=True)
    categoria_slug = serializers.CharField(source="categoria.slug", read_only=True)
    precio_formateado = serializers.SerializerMethodField()

    class Meta:
        model = Producto
        fields = [
            "id", "titulo", "descripcion", "tipo", "precio", "precio_formateado",
            "cantidad", "estado", "disponibilidad", "ubicacion_entrega",
            "visitas", "es_destacado", "creado_en", "actualizado_en",
            "categoria", "categoria_nombre", "categoria_slug",
            "vendedor", "imagenes", "url_principal", "es_favorito",
        ]
        read_only_fields = [
            "id", "visitas", "es_destacado", "creado_en", "actualizado_en",
            "vendedor", "imagenes", "es_favorito",
        ]

    def get_url_principal(self, obj):
        request = self.context.get("request")
        url = obj.url_principal
        return request.build_absolute_uri(url) if request else url

    def get_precio_formateado(self, obj):
        return f"${obj.precio:,.2f}"

    def get_es_favorito(self, obj):
        request = self.context.get("request")
        u = getattr(request, "user", None)
        if not u or not u.is_authenticated:
            return False
        return Favorito.objects.filter(usuario=u, producto=obj).exists()

    def validate_titulo(self, value):
        valor = value.strip()
        if len(valor) < 5:
            raise serializers.ValidationError("El titulo debe tener al menos 5 caracteres.")
        return valor

    def validate_descripcion(self, value):
        valor = value.strip()
        if len(valor) < 20:
            raise serializers.ValidationError(
                "Describe el producto con al menos 20 caracteres."
            )
        return valor

    def validate_precio(self, value):
        if value < 0:
            raise serializers.ValidationError("El precio no puede ser negativo.")
        return value

    def validate(self, attrs):
        # Regla: si queda en 0 unidades, la publicacion queda agotada
        cantidad = attrs.get("cantidad", getattr(self.instance, "cantidad", 1))
        disponibilidad = attrs.get(
            "disponibilidad", getattr(self.instance, "disponibilidad", None)
        )
        if cantidad == 0 and disponibilidad == Producto.Disponibilidad.DISPONIBLE:
            attrs["disponibilidad"] = Producto.Disponibilidad.AGOTADO
        return attrs


class ProductoCrearSerializer(ProductoSerializer):
    """Admite ademas la carga inicial de imagenes (multipart/form-data)."""

    imagenes = serializers.ListField(
        child=serializers.ImageField(), required=False, write_only=True,
        allow_empty=True,
    )

    class Meta(ProductoSerializer.Meta):
        fields = ProductoSerializer.Meta.fields + ["imagenes"]

    def validate_imagenes(self, value):
        maximo = int(__import__("os").getenv("MAX_IMAGEN_MB", "5")) * 1024 * 1024
        for archivo in value:
            if archivo.size > maximo:
                raise serializers.ValidationError(
                    f"La imagen {archivo.name} supera {maximo // (1024*1024)} MB."
                )
        if len(value) > 6:
            raise serializers.ValidationError("Maximo 6 imagenes por publicacion.")
        return value

    @transaction.atomic
    def create(self, validated_data):
        archivos = validated_data.pop("imagenes", [])
        producto = Producto.objects.create(**validated_data)
        for indice, archivo in enumerate(archivos):
            ImagenProducto.objects.create(
                producto=producto,
                imagen=archivo,
                es_principal=(indice == 0),
                orden=indice,
            )
        return producto

    @transaction.atomic
    def update(self, instance, validated_data):
        validated_data.pop("imagenes", None)
        return super().update(instance, validated_data)


# ---------------------------------------------------------------- favoritos
class FavoritoSerializer(serializers.ModelSerializer):
    producto = ProductoSerializer(read_only=True)
    producto_id = serializers.PrimaryKeyRelatedField(
        queryset=Producto.objects.all(), source="producto", write_only=True
    )

    class Meta:
        model = Favorito
        fields = ["id", "producto", "producto_id", "creado_en"]
        read_only_fields = ["id", "creado_en"]

    def validate_producto_id(self, value):
        if value.vendedor == self.context["request"].user:
            raise serializers.ValidationError("No puedes marcar tu propia publicacion.")
        return value


# ---------------------------------------------------------------- chat
class MensajeSerializer(serializers.ModelSerializer):
    emisor_nombre = serializers.CharField(source="emisor.nombre_visible", read_only=True)
    es_mio = serializers.SerializerMethodField()

    class Meta:
        model = Mensaje
        fields = [
            "id", "conversacion", "emisor", "emisor_nombre", "texto",
            "leido", "es_mio", "creado_en",
        ]
        read_only_fields = ["id", "emisor", "leido", "creado_en"]

    def get_es_mio(self, obj):
        request = self.context.get("request")
        return bool(request and request.user == obj.emisor)

    def validate_texto(self, value):
        valor = value.strip()
        if not valor:
            raise serializers.ValidationError("El mensaje no puede estar vacio.")
        if len(valor) > 2000:
            raise serializers.ValidationError("Mensaje demasiado largo.")
        return valor


class ConversacionSerializer(serializers.ModelSerializer):
    comprador = UsuarioPublicoSerializer(read_only=True)
    vendedor = UsuarioPublicoSerializer(read_only=True)
    producto_titulo = serializers.CharField(source="producto.titulo", read_only=True, default=None)
    producto_imagen = serializers.SerializerMethodField()
    ultimo_mensaje = serializers.SerializerMethodField()
    mensajes_no_leidos = serializers.SerializerMethodField()

    class Meta:
        model = Conversacion
        fields = [
            "id", "comprador", "vendedor", "producto", "producto_titulo",
            "producto_imagen", "ultimo_mensaje", "mensajes_no_leidos",
            "creado_en", "actualizado_en",
        ]
        read_only_fields = fields

    def get_producto_imagen(self, obj):
        if not obj.producto:
            return None
        request = self.context.get("request")
        url = obj.producto.url_principal
        return request.build_absolute_uri(url) if request else url

    def get_ultimo_mensaje(self, obj):
        m = obj.ultimo_mensaje
        if not m:
            return None
        return {"texto": m.texto[:120], "creado_en": m.creado_en, "emisor_id": m.emisor_id}

    def get_mensajes_no_leidos(self, obj):
        request = self.context.get("request")
        u = getattr(request, "user", None)
        if not u:
            return 0
        return obj.mensajes.filter(leido=False).exclude(emisor=u).count()


# ---------------------------------------------------------------- reportes
class ReporteSerializer(serializers.ModelSerializer):
    reportador_nombre = serializers.CharField(
        source="reportador.nombre_visible", read_only=True
    )
    producto_titulo = serializers.CharField(source="producto.titulo", read_only=True, default=None)
    estado_display = serializers.CharField(source="get_estado_display", read_only=True)
    motivo_display = serializers.CharField(source="get_motivo_display", read_only=True)

    class Meta:
        model = Reporte
        fields = [
            "id", "reportador", "reportador_nombre", "motivo", "motivo_display",
            "descripcion", "producto", "producto_titulo", "usuario_reportado",
            "estado", "estado_display", "nota_moderacion", "creado_en",
        ]
        read_only_fields = [
            "id", "reportador", "estado", "nota_moderacion", "creado_en",
        ]

    def validate(self, attrs):
        if not attrs.get("producto") and not attrs.get("usuario_reportado"):
            raise serializers.ValidationError(
                "Indica el producto o el usuario que estas reportando."
            )
        usuario = attrs.get("usuario_reportado")
        if usuario and usuario == self.context["request"].user:
            raise serializers.ValidationError("No puedes reportarte a ti mismo.")
        producto = attrs.get("producto")
        if producto and producto.vendedor == self.context["request"].user:
            raise serializers.ValidationError("No puedes reportar tu propia publicacion.")
        return attrs

    def create(self, validated_data):
        reporte = Reporte.objects.create(**validated_data)
        # Avisar a los moderadores
        for admin in Usuario.objects.filter(rol__in=[Usuario.Rol.ADMIN, Usuario.Rol.MODERADOR]):
            Notificacion.objects.create(
                usuario=admin,
                tipo=Notificacion.Tipo.REPORTE,
                titulo="Nuevo reporte por revisar",
                mensaje=f"{reporte.get_motivo_display()}",
                enlace=f"/admin/reportes/{reporte.id}",
            )
        # Avisar al vendedor si el reporte es sobre su publicacion
        if reporte.producto:
            Notificacion.objects.create(
                usuario=reporte.producto.vendedor,
                tipo=Notificacion.Tipo.REPORTE,
                titulo="Tu publicacion fue reportada",
                mensaje="Un moderador la revisara.",
                enlace=f"/producto/{reporte.producto.id}",
            )
        return reporte


# ---------------------------------------------------------------- notificaciones
class NotificacionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notificacion
        fields = [
            "id", "tipo", "titulo", "mensaje", "enlace", "leida", "creada_en",
        ]
        read_only_fields = fields
