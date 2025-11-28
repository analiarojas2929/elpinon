from django.contrib import admin
from django import forms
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


class ProductoAdminForm(forms.ModelForm):
    stock_inicial = forms.IntegerField(
        required=False, 
        min_value=0,
        label='Stock Inicial (solo para nuevos productos)',
        help_text='Este campo solo funciona al crear un nuevo producto. Para modificar stock de productos existentes, use el módulo de Inventario.'
    )
    
    class Meta:
        model = Producto
        fields = '__all__'


@admin.register(Producto)
class ProductoAdmin(admin.ModelAdmin):
    form = ProductoAdminForm
    list_display = ['codigo', 'nombre', 'categoria', 'proveedor', 'precio_venta', 'get_stock_actual', 'necesita_reposicion_display', 'activo']
    list_filter = ['categoria', 'proveedor', 'activo', 'fecha_creacion']
    search_fields = ['codigo', 'nombre', 'descripcion']
    ordering = ['nombre']
    readonly_fields = ['fecha_creacion', 'fecha_actualizacion', 'stock_actual_display', 'necesita_reposicion_display', 'margen_ganancia_display']
    
    fieldsets = (
        ('Información Básica', {
            'fields': ('codigo', 'nombre', 'descripcion', 'categoria', 'proveedor', 'activo')
        }),
        ('Precios', {
            'fields': ('precio_compra', 'precio_venta', 'margen_ganancia_display')
        }),
        ('Inventario', {
            'fields': ('unidad_medida', 'stock_minimo', 'stock_actual_display', 'necesita_reposicion_display', 'stock_inicial'),
            'description': 'El stock actual se calcula desde los movimientos de inventario.'
        }),
        ('Imagen', {
            'fields': ('imagen',),
            'classes': ('collapse',)
        }),
        ('Fechas', {
            'fields': ('fecha_creacion', 'fecha_actualizacion'),
            'classes': ('collapse',)
        }),
    )

    def get_stock_actual(self, obj):
        return obj.stock_actual
    get_stock_actual.short_description = 'Stock'
    get_stock_actual.admin_order_field = 'stock_actual'

    def stock_actual_display(self, obj):
        stock = obj.stock_actual
        if stock == 0:
            return f'⚠️ {stock} (SIN STOCK)'
        elif obj.necesita_reposicion:
            return f'⚠️ {stock} (BAJO)'
        return f'✅ {stock}'
    stock_actual_display.short_description = 'Stock Actual'

    def necesita_reposicion_display(self, obj):
        if obj.stock_actual == 0:
            return '🔴 Sin Stock'
        elif obj.necesita_reposicion:
            return '🟡 Stock Bajo'
        return '🟢 OK'
    necesita_reposicion_display.short_description = 'Estado Stock'

    def margen_ganancia_display(self, obj):
        return f'{obj.margen_ganancia:.2f}%'
    margen_ganancia_display.short_description = 'Margen de Ganancia'

    def save_model(self, request, obj, form, change):
        # Primero guardar el producto
        super().save_model(request, obj, form, change)
        
        # Si es un producto nuevo y tiene stock_inicial, crear movimiento
        if not change:  # Solo para productos nuevos
            stock_inicial = form.cleaned_data.get('stock_inicial')
            if stock_inicial and stock_inicial > 0:
                from inventario.models import MovimientoInventario
                MovimientoInventario.objects.create(
                    producto=obj,
                    tipo_movimiento='entrada',
                    cantidad=stock_inicial,
                    motivo='inventario_inicial',
                    usuario=request.user,
                    observaciones='Stock inicial creado desde admin'
                )
