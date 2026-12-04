from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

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


@admin.register(Usuario)
class UsuarioAdmin(BaseUserAdmin):
    list_display = ("email", "username", "nombre_visible", "rol", "verificado", "is_active")
    list_filter = ("rol", "verificado", "is_active")
    search_fields = ("email", "username", "matricula", "carrera")
    ordering = ("-date_joined",)
    fieldsets = BaseUserAdmin.fieldsets + (
        (
            "Datos académicos",
            {"fields": ("matricula", "carrera", "telefono", "bio", "foto")},
        ),
        ("Campus Market", {"fields": ("rol", "verificado", "ocultar_telefono")}),
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ("Datos", {"fields": ("email", "matricula", "carrera")}),
    )


@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ("nombre", "tipo", "activa", "orden")
    list_editable = ("activa", "orden")
    prepopulated_fields = {"slug": ("nombre",)}


@admin.register(Producto)
class ProductoAdmin(admin.ModelAdmin):
    list_display = ("titulo", "vendedor", "categoria", "precio", "cantidad", "disponibilidad")
    list_filter = ("disponibilidad", "tipo", "estado", "categoria")
    search_fields = ("titulo", "descripcion", "vendedor__email")
    list_editable = ("disponibilidad",)
    raw_id_fields = ("vendedor",)


class ImagenInline(admin.TabularInline):
    model = ImagenProducto
    extra = 1


admin.site.register(ImagenProducto)
admin.site.register(Favorito)
admin.site.register(Conversacion)
admin.site.register(Mensaje)


@admin.register(Reporte)
class ReporteAdmin(admin.ModelAdmin):
    list_display = ("motivo", "estado", "reportador", "producto", "usuario_reportado", "creado_en")
    list_filter = ("estado", "motivo")
    actions = ["marcar_resuelto", "marcar_rechazado"]

    @admin.action(description="Marcar seleccionados como resueltos")
    def marcar_resuelto(self, request, queryset):
        queryset.update(estado=Reporte.Estado.RESUELTO, resuelto_por=request.user)

    @admin.action(description="Marcar seleccionados como rechazados")
    def marcar_rechazado(self, request, queryset):
        queryset.update(estado=Reporte.Estado.RECHAZADO, resuelto_por=request.user)


@admin.register(Notificacion)
class NotificacionAdmin(admin.ModelAdmin):
    list_display = ("titulo", "usuario", "tipo", "leida", "creada_en")
    list_filter = ("tipo", "leida")
