from django.contrib import admin
from .models import MovimientoInventario, AlertaStock

@admin.register(MovimientoInventario)
class MovimientoInventarioAdmin(admin.ModelAdmin):
    list_display = ['producto', 'tipo_movimiento', 'motivo', 'cantidad', 'fecha_movimiento', 'usuario']
    list_filter = ['tipo_movimiento', 'motivo', 'fecha_movimiento']
    search_fields = ['producto__nombre', 'producto__codigo', 'numero_factura', 'lote']
    ordering = ['-fecha_movimiento']
    readonly_fields = ['fecha_movimiento']

@admin.register(AlertaStock)
class AlertaStockAdmin(admin.ModelAdmin):
    list_display = ['producto', 'tipo_alerta', 'activa', 'fecha_creacion']
    list_filter = ['tipo_alerta', 'activa', 'fecha_creacion']
    search_fields = ['producto__nombre', 'producto__codigo']
    ordering = ['-fecha_creacion']
