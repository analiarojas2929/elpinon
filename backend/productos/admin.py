from django.contrib import admin
from .models import Categoria, Proveedor, Producto

@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ['nombre', 'activo', 'fecha_creacion']
    list_filter = ['activo', 'fecha_creacion']
    search_fields = ['nombre']
    ordering = ['nombre']

@admin.register(Proveedor)
class ProveedorAdmin(admin.ModelAdmin):
    list_display = ['nombre', 'ruc', 'contacto', 'telefono', 'activo']
    list_filter = ['activo', 'fecha_creacion']
    search_fields = ['nombre', 'ruc', 'contacto']
    ordering = ['nombre']

@admin.register(Producto)
class ProductoAdmin(admin.ModelAdmin):
    list_display = ['codigo', 'nombre', 'categoria', 'proveedor', 'precio_venta', 'stock_actual', 'activo']
    list_filter = ['categoria', 'proveedor', 'activo', 'fecha_creacion']
    search_fields = ['codigo', 'nombre', 'descripcion']
    ordering = ['nombre']
    readonly_fields = ['fecha_creacion', 'fecha_actualizacion']

    def stock_actual(self, obj):
        return obj.stock_actual
    stock_actual.short_description = 'Stock Actual'
