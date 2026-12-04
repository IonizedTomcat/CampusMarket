# =====================================================================
#  Campus Market - modelos de la base de datos (PostgreSQL)
#  Cada entidad del analisis tiene aqui su tabla, sus restricciones,
#  sus relaciones y los indices necesarios para las consultas.
# =====================================================================
from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.core.validators import MinValueValidator, RegexValidator
from django.db import models
from django.utils.text import slugify

# ---------------------------------------------------------------- utilidades
CORREO_INSTITUCIONAL = RegexValidator(
    r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$",
    message="Introduce un correo electronico valido.",
)


class TiempoCreacion(models.Model):
    """Mixin: fecha de creacion y de ultima actualizacion en todas las tablas."""

    creado_en = models.DateTimeField(auto_now_add=True, db_index=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


# =====================================================================
# 1. USUARIOS
# =====================================================================
class Usuario(AbstractUser):
    """Estudiante de la universidad. El correo es el identificador de acceso."""

    class Rol(models.TextChoices):
        ESTUDIANTE = "estudiante", "Estudiante"
        MODERADOR = "moderador", "Moderador"
        ADMIN = "admin", "Administrador"

    email = models.EmailField(
        "correo electronico",
        unique=True,
        validators=[CORREO_INSTITUCIONAL],
        help_text="Correo institucional o personal.",
    )
    matricula = models.CharField(
        "matricula",
        max_length=20,
        unique=True,
        null=True,
        blank=True,
        help_text="Numero de matricula (opcional).",
    )
    carrera = models.CharField("carrera", max_length=80, blank=True)
    telefono = models.CharField(
        "telefono",
        max_length=15,
        blank=True,
        validators=[RegexValidator(r"^[0-9+\-\s]{7,15}$", "Telefono no valido.")],
    )
    bio = models.CharField("descripcion", max_length=280, blank=True)
    foto = models.ImageField("fotografia", upload_to="perfiles/", blank=True, null=True)
    rol = models.CharField(max_length=15, choices=Rol.choices, default=Rol.ESTUDIANTE)
    verificado = models.BooleanField(
        "correo verificado",
        default=False,
        help_text="Se activa al confirmar el correo institucional.",
    )
    ocultar_telefono = models.BooleanField("ocultar telefono", default=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    class Meta:
        ordering = ["-creado_en"] if hasattr(models.Model, "creado_en") else ["-date_joined"]
        indexes = [models.Index(fields=["rol"])]

    def __str__(self):
        return f"{self.get_full_name() or self.username} <{self.email}>"

    @property
    def nombre_visible(self):
        return self.get_full_name() or self.username

    @property
    def es_administrador(self):
        return self.rol in (Usuario.Rol.ADMIN, Usuario.Rol.MODERADOR)

    @property
    def productos_activos(self):
        """Numero de publicaciones visibles del usuario (entero, para la API)."""
        return self.productos.filter(
            disponibilidad=Producto.Disponibilidad.DISPONIBLE
        ).count()

    @property
    def publicaciones(self):
        """QuerySet con las publicaciones visibles (para vistas internas)."""
        return self.productos.filter(
            disponibilidad=Producto.Disponibilidad.DISPONIBLE
        )


# =====================================================================
# 2. CATEGORIAS
# =====================================================================
class Categoria(TiempoCreacion):
    class Tipo(models.TextChoices):
        PRODUCTO = "producto", "Producto"
        SERVICIO = "servicio", "Servicio"
        AMBOS = "ambos", "Producto y servicio"

    nombre = models.CharField("nombre", max_length=60, unique=True)
    slug = models.SlugField(max_length=70, unique=True, blank=True)
    icono = models.CharField(
        "icono", max_length=10, blank=True, help_text="Emoji representativo."
    )
    descripcion = models.CharField(max_length=180, blank=True)
    tipo = models.CharField(max_length=10, choices=Tipo.choices, default=Tipo.AMBOS)
    activa = models.BooleanField("activa", default=True)
    orden = models.PositiveSmallIntegerField("orden", default=0)

    class Meta:
        ordering = ["orden", "nombre"]
        verbose_name = "categoria"
        verbose_name_plural = "categorias"

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.nombre) or "categoria"
            slug, n = base, 2
            while Categoria.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug, n = f"{base}-{n}", n + 1
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return self.nombre


# =====================================================================
# 3. PRODUCTOS Y SERVICIOS
# =====================================================================
class Producto(TiempoCreacion):
    class Tipo(models.TextChoices):
        PRODUCTO = "producto", "Producto"
        SERVICIO = "servicio", "Servicio"

    class Estado(models.TextChoices):
        NUEVO = "nuevo", "Nuevo"
        USADO = "usado", "Usado"
        NO_APLICA = "no_aplica", "No aplica"

    class Disponibilidad(models.TextChoices):
        DISPONIBLE = "disponible", "Disponible"
        PAUSADO = "pausado", "Pausado"
        VENDIDO = "vendido", "Vendido"
        AGOTADO = "agotado", "Agotado"
        RETIRADO = "retirado", "Retirado por moderacion"

    vendedor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="productos",
        verbose_name="vendedor",
    )
    categoria = models.ForeignKey(
        Categoria,
        on_delete=models.PROTECT,
        related_name="productos",
        verbose_name="categoria",
    )
    titulo = models.CharField("titulo", max_length=140)
    descripcion = models.TextField("descripcion", max_length=4000)
    tipo = models.CharField(max_length=10, choices=Tipo.choices, default=Tipo.PRODUCTO)
    precio = models.DecimalField(
        "precio",
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)],
        help_text="Precio en pesos. Use 0 para productos gratis.",
    )
    cantidad = models.PositiveIntegerField(
        "cantidad disponible",
        default=1,
        help_text="0 significa agotado.",
    )
    estado = models.CharField(
        "estado del articulo", max_length=12, choices=Estado.choices, default=Estado.NUEVO
    )
    disponibilidad = models.CharField(
        max_length=12,
        choices=Disponibilidad.choices,
        default=Disponibilidad.DISPONIBLE,
        db_index=True,
    )
    ubicacion_entrega = models.CharField(
        "lugar de entrega", max_length=120, blank=True,
        help_text="Ej. Biblioteca central, Edificio 3.",
    )
    visitas = models.PositiveIntegerField(default=0)
    es_destacado = models.BooleanField("destacado", default=False)

    class Meta:
        ordering = ["-creado_en"]
        indexes = [
            models.Index(fields=["disponibilidad", "-creado_en"]),
            models.Index(fields=["categoria", "precio"]),
            models.Index(fields=["tipo", "disponibilidad"]),
        ]
        constraints = [
            models.CheckConstraint(
                check=models.Q(precio__gte=0), name="producto_precio_no_negativo"
            ),
            models.CheckConstraint(
                check=models.Q(cantidad__gte=0), name="producto_cantidad_no_negativa"
            ),
        ]

    def __str__(self):
        return self.titulo

    @property
    def disponible(self):
        return self.disponibilidad == self.Disponibilidad.DISPONIBLE and self.cantidad > 0

    @property
    def principal(self):
        return self.imagenes.filter(es_principal=True).first() or self.imagenes.first()

    @property
    def url_principal(self):
        img = self.principal
        return img.imagen.url if img else None

    def marcar_vendido(self):
        self.disponibilidad = self.Disponibilidad.VENDIDO
        self.save(update_fields=["disponibilidad", "actualizado_en"])


class ImagenProducto(models.Model):
    producto = models.ForeignKey(
        Producto, on_delete=models.CASCADE, related_name="imagenes"
    )
    imagen = models.ImageField(upload_to="productos/%Y/%m/")
    es_principal = models.BooleanField("principal", default=False)
    orden = models.PositiveSmallIntegerField(default=0)
    subido_en = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-es_principal", "orden", "subido_en"]
        verbose_name = "imagen"

    def __str__(self):
        return f"Imagen de {self.producto_id}"


# =====================================================================
# 4. FAVORITOS
# =====================================================================
class Favorito(TiempoCreacion):
    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favoritos"
    )
    producto = models.ForeignKey(
        Producto, on_delete=models.CASCADE, related_name="favoritos"
    )

    class Meta:
        ordering = ["-creado_en"]
        constraints = [
            models.UniqueConstraint(
                fields=["usuario", "producto"], name="favorito_unico_por_usuario"
            )
        ]
        indexes = [models.Index(fields=["usuario", "-creado_en"])]

    def __str__(self):
        return f"{self.usuario_id} ♥ {self.producto_id}"


# =====================================================================
# 5. CONVERSACIONES Y MENSAJES (chat interno)
# =====================================================================
class Conversacion(models.Model):
    comprador = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="conversaciones_compradas",
    )
    vendedor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="conversaciones_vendidas",
    )
    producto = models.ForeignKey(
        Producto,
        on_delete=models.CASCADE,
        related_name="conversaciones",
        null=True,
        blank=True,
    )
    creado_en = models.DateTimeField(auto_now_add=True, db_index=True)
    actualizado_en = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-actualizado_en"]
        constraints = [
            models.UniqueConstraint(
                fields=["comprador", "vendedor", "producto"],
                name="conversacion_unica",
            ),
            models.CheckConstraint(
                check=~models.Q(comprador=models.F("vendedor")),
                name="conversacion_distintos_usuarios",
            ),
        ]
        indexes = [models.Index(fields=["vendedor", "-actualizado_en"])]

    def __str__(self):
        return f"Chat #{self.pk} {self.comprador_id}→{self.vendedor_id}"

    @property
    def ultimo_mensaje(self):
        return self.mensajes.order_by("-creado_en").first()


class Mensaje(TiempoCreacion):
    conversacion = models.ForeignKey(
        Conversacion, on_delete=models.CASCADE, related_name="mensajes"
    )
    emisor = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="mensajes"
    )
    texto = models.TextField("mensaje", max_length=2000)
    leido = models.BooleanField("leido", default=False, db_index=True)

    class Meta:
        ordering = ["creado_en"]
        indexes = [models.Index(fields=["conversacion", "-creado_en"])]

    def __str__(self):
        return f"#{self.pk} de {self.emisor_id}"


# =====================================================================
# 6. REPORTES (moderacion)
# =====================================================================
class Reporte(TiempoCreacion):
    class Motivo(models.TextChoices):
        SPAM = "spam", "Spam o publicidad no deseada"
        ENGAÑOSO = "enganeso", "Publicacion enganosa"
        PROHIBIDO = "prohibido", "Contenido prohibido"
        ACOSO = "acoso", "Acoso o conducta inapropiada"
        DUPLICADO = "duplicado", "Publicacion duplicada"
        OTRO = "otro", "Otro motivo"

    class Estado(models.TextChoices):
        PENDIENTE = "pendiente", "Pendiente"
        EN_REVISION = "en_revision", "En revision"
        RECHAZADO = "rechazado", "Rechazado"
        RESUELTO = "resuelto", "Accion tomada"

    reportador = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reportes_realizados",
    )
    motivo = models.CharField(max_length=20, choices=Motivo.choices)
    descripcion = models.TextField(max_length=1000, blank=True)
    producto = models.ForeignKey(
        Producto,
        on_delete=models.CASCADE,
        related_name="reportes",
        null=True,
        blank=True,
    )
    usuario_reportado = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reportes_recibidos",
        null=True,
        blank=True,
    )
    estado = models.CharField(
        max_length=15, choices=Estado.choices, default=Estado.PENDIENTE, db_index=True
    )
    resuelto_por = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reportes_resueltos",
    )
    nota_moderacion = models.CharField(max_length=400, blank=True)

    class Meta:
        ordering = ["-creado_en"]
        indexes = [models.Index(fields=["estado", "-creado_en"])]

    def clean(self):
        from django.core.exceptions import ValidationError

        if not self.producto and not self.usuario_reportado:
            raise ValidationError(
                "El reporte debe indicar un producto o un usuario."
            )

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Reporte {self.get_motivo_display()} ({self.estado})"


# =====================================================================
# 7. NOTIFICACIONES
# =====================================================================
class Notificacion(models.Model):
    class Tipo(models.TextChoices):
        FAVORITO = "favorito", "Nuevo favorito"
        MENSAJE = "mensaje", "Nuevo mensaje"
        VENTA = "venta", "Producto vendido"
        REPORTE = "reporte", "Reporte sobre tu publicacion"
        MODERACION = "moderacion", "Accion de moderacion"
        SISTEMA = "sistema", "Sistema"

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notificaciones",
    )
    tipo = models.CharField(max_length=15, choices=Tipo.choices, default=Tipo.SISTEMA)
    titulo = models.CharField(max_length=120)
    mensaje = models.CharField(max_length=400, blank=True)
    enlace = models.CharField(
        max_length=160, blank=True, help_text="Ruta interna de la app."
    )
    leida = models.BooleanField("leida", default=False, db_index=True)
    creada_en = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-creada_en"]
        indexes = [models.Index(fields=["usuario", "-leida", "-creada_en"])]

    def __str__(self):
        return f"{self.titulo} → {self.usuario_id}"
