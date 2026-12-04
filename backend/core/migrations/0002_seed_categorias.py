# =====================================================================
#  Semilla: categorias iniciales del mercado universitario
#  (migracion de datos: se puede editar y volver a ejecutar sin riesgo)
# =====================================================================
from django.db import migrations

CATEGORIAS = [
    # (nombre, slug, icono, descripcion, tipo, orden)
    ("Comida", "comida", "🍔", "Comida casera, snacks, bebidas y repostería.", "producto", 1),
    ("Ropa", "ropa", "👕", "Ropa, calzado y accesorios de vestir.", "producto", 2),
    ("Tecnología", "tecnologia", "💻", "Celulares, audífonos, cargadores, computadoras.", "producto", 3),
    ("Accesorios", "accesorios", "🎒", "Mochilas, relojes, joyería y complementos.", "producto", 4),
    ("Artículos escolares", "articulos-escolares", "📚", "Libros, cuadernos, calculadoras y útiles.", "producto", 5),
    ("Servicios", "servicios", "🛠️", "Clases, reparaciones, diseño, transporte y más.", "servicio", 6),
    ("Deportes", "deportes", "⚽", "Artículos deportivos y accesorios de ejercicio.", "producto", 7),
    ("Otros", "otros", "📦", "Todo lo que no entra en las categorías anteriores.", "ambos", 8),
]


def crear_categorias(apps, schema_editor):
    Categoria = apps.get_model("core", "Categoria")
    for nombre, slug, icono, descripcion, tipo, orden in CATEGORIAS:
        # El modelo historico no ejecuta save() propio: el slug se calcula aqui
        Categoria.objects.get_or_create(
            nombre=nombre,
            defaults={
                "slug": slug,
                "icono": icono,
                "descripcion": descripcion,
                "tipo": tipo,
                "orden": orden,
                "activa": True,
            },
        )


def eliminar_categorias(apps, schema_editor):
    Categoria = apps.get_model("core", "Categoria")
    Categoria.objects.filter(nombre__in=[c[0] for c in CATEGORIAS]).delete()


class Migration(migrations.Migration):
    dependencies = [("core", "0001_initial")]
    operations = [migrations.RunPython(crear_categorias, eliminar_categorias)]
