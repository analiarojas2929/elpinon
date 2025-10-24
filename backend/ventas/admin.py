from django.contrib import admin
from .models import Cliente, Venta, DetalleVenta

@admin.register(Cliente)
class ClienteAdmin(admin.ModelAdmin):
    list_display = ['nombre', 'apellido', 'dni', 'ruc', 'telefono', 'activo']
    list_filter = ['activo', 'fecha_registro']
    search_fields = ['nombre', 'apellido', 'dni', 'ruc']
    ordering = ['nombre']

class DetalleVentaInline(admin.TabularInline):
    model = DetalleVenta
    extra = 0
    readonly_fields = ['subtotal']

@admin.register(Venta)
class VentaAdmin(admin.ModelAdmin):
    list_display = ['numero_venta', 'cliente', 'vendedor', 'fecha_venta', 'estado', 'total']
    list_filter = ['estado', 'tipo_comprobante', 'fecha_venta']
    search_fields = ['numero_venta', 'cliente__nombre']
    ordering = ['-fecha_venta']
    readonly_fields = ['numero_venta', 'fecha_venta', 'subtotal', 'igv', 'total']
    inlines = [DetalleVentaInline]

@admin.register(DetalleVenta)
class DetalleVentaAdmin(admin.ModelAdmin):
    list_display = ['venta', 'producto', 'cantidad', 'precio_unitario', 'subtotal']
    search_fields = ['venta__numero_venta', 'producto__nombre']
    readonly_fields = ['subtotal']
