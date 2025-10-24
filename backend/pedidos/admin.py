from django.contrib import admin
from django.utils.html import format_html
from django.urls import reverse
from django.utils.safestring import mark_safe
from .models import (
    DireccionEntrega, Repartidor, PedidoOnline, 
    DetallePedidoOnline, SeguimientoPedido, ConfiguracionDelivery
)

@admin.register(DireccionEntrega)
class DireccionEntregaAdmin(admin.ModelAdmin):
    list_display = ['cliente', 'nombre', 'distrito', 'es_predeterminada', 'activa']
    list_filter = ['distrito', 'es_predeterminada', 'activa', 'fecha_creacion']
    search_fields = ['cliente__nombre', 'cliente__email', 'nombre', 'direccion_linea1', 'distrito']
    readonly_fields = ['fecha_creacion', 'fecha_actualizacion']
    fieldsets = (
        ('Información Básica', {
            'fields': ('cliente', 'nombre', 'es_predeterminada', 'activa')
        }),
        ('Dirección', {
            'fields': ('direccion_linea1', 'direccion_linea2', 'distrito', 'ciudad', 'codigo_postal')
        }),
        ('Contacto y Referencias', {
            'fields': ('telefono_contacto', 'referencia')
        }),
        ('Auditoría', {
            'fields': ('fecha_creacion', 'fecha_actualizacion'),
            'classes': ('collapse',)
        })
    )

@admin.register(Repartidor)
class RepartidorAdmin(admin.ModelAdmin):
    list_display = ['nombre_completo', 'dni', 'telefono', 'vehiculo_tipo', 'zona_asignada', 'activo', 'en_servicio']
    list_filter = ['vehiculo_tipo', 'activo', 'en_servicio', 'zona_asignada', 'fecha_ingreso']
    search_fields = ['nombre', 'apellido', 'dni', 'telefono', 'zona_asignada']
    readonly_fields = ['fecha_ingreso']
    fieldsets = (
        ('Información Personal', {
            'fields': ('usuario', 'nombre', 'apellido', 'dni', 'telefono')
        }),
        ('Vehículo', {
            'fields': ('vehiculo_tipo', 'placa_vehiculo')
        }),
        ('Asignación', {
            'fields': ('zona_asignada', 'activo', 'en_servicio')
        }),
        ('Ubicación Actual', {
            'fields': ('latitud_actual', 'longitud_actual'),
            'classes': ('collapse',)
        }),
        ('Información Adicional', {
            'fields': ('fecha_ingreso',),
            'classes': ('collapse',)
        })
    )

    def nombre_completo(self, obj):
        return obj.nombre_completo
    nombre_completo.short_description = 'Nombre Completo'

class DetallePedidoOnlineInline(admin.TabularInline):
    model = DetallePedidoOnline
    extra = 0
    readonly_fields = ['precio_total']
    fields = ['producto', 'cantidad', 'precio_unitario', 'precio_total', 'notas']

class SeguimientoPedidoInline(admin.TabularInline):
    model = SeguimientoPedido
    extra = 0
    readonly_fields = ['fecha_cambio']
    fields = ['estado_anterior', 'estado_nuevo', 'fecha_cambio', 'usuario', 'notas']

@admin.register(PedidoOnline)
class PedidoOnlineAdmin(admin.ModelAdmin):
    list_display = [
        'numero_pedido', 'cliente', 'estado', 'total', 'metodo_pago', 
        'repartidor', 'fecha_pedido', 'pagado', 'acciones'
    ]
    list_filter = [
        'estado', 'metodo_pago', 'pagado', 'fecha_pedido', 
        'repartidor__zona_asignada', 'direccion_entrega__distrito'
    ]
    search_fields = [
        'numero_pedido', 'codigo_seguimiento', 'cliente__nombre', 
        'cliente__email', 'cliente__telefono'
    ]
    readonly_fields = [
        'numero_pedido', 'codigo_seguimiento', 'total', 
        'fecha_creacion', 'fecha_actualizacion'
    ]
    inlines = [DetallePedidoOnlineInline, SeguimientoPedidoInline]
    
    fieldsets = (
        ('Información del Pedido', {
            'fields': ('numero_pedido', 'codigo_seguimiento', 'cliente', 'estado')
        }),
        ('Entrega', {
            'fields': ('direccion_entrega', 'repartidor', 'fecha_entrega_estimada', 'fecha_entrega_real')
        }),
        ('Pagos', {
            'fields': ('subtotal', 'costo_delivery', 'descuento', 'total', 'metodo_pago', 'pagado')
        }),
        ('Tiempos', {
            'fields': ('tiempo_preparacion_estimado',),
            'classes': ('collapse',)
        }),
        ('Notas', {
            'fields': ('notas_cliente', 'notas_internas'),
            'classes': ('collapse',)
        }),
        ('Calificación', {
            'fields': ('calificacion', 'comentario_calificacion'),
            'classes': ('collapse',)
        }),
        ('Auditoría', {
            'fields': ('fecha_creacion', 'fecha_actualizacion'),
            'classes': ('collapse',)
        })
    )

    def acciones(self, obj):
        if obj.pk:
            seguimiento_url = reverse('admin:pedidos_seguimientopedido_changelist') + f'?pedido__id={obj.pk}'
            return format_html(
                '<a href="{}" class="button">Ver Seguimiento</a>',
                seguimiento_url
            )
        return '-'
    acciones.short_description = 'Acciones'

    def save_model(self, request, obj, form, change):
        if not change:  # Solo para pedidos nuevos
            # Crear seguimiento inicial
            obj.save()
            SeguimientoPedido.objects.create(
                pedido=obj,
                estado_nuevo=obj.estado,
                usuario=request.user,
                notas="Pedido creado desde admin"
            )
        else:
            # Si el estado cambió, crear seguimiento
            if 'estado' in form.changed_data:
                estado_anterior = PedidoOnline.objects.get(pk=obj.pk).estado
                obj.save()
                SeguimientoPedido.objects.create(
                    pedido=obj,
                    estado_anterior=estado_anterior,
                    estado_nuevo=obj.estado,
                    usuario=request.user,
                    notas=f"Estado cambiado desde admin de {estado_anterior} a {obj.estado}"
                )
            else:
                obj.save()

@admin.register(DetallePedidoOnline)
class DetallePedidoOnlineAdmin(admin.ModelAdmin):
    list_display = ['pedido', 'producto', 'cantidad', 'precio_unitario', 'precio_total']
    list_filter = ['pedido__fecha_pedido', 'producto__categoria']
    search_fields = ['pedido__numero_pedido', 'producto__nombre']
    readonly_fields = ['precio_total']

@admin.register(SeguimientoPedido)
class SeguimientoPedidoAdmin(admin.ModelAdmin):
    list_display = ['pedido', 'estado_anterior', 'estado_nuevo', 'fecha_cambio', 'usuario']
    list_filter = ['estado_nuevo', 'estado_anterior', 'fecha_cambio']
    search_fields = ['pedido__numero_pedido', 'usuario__username']
    readonly_fields = ['fecha_cambio']
    
    def has_add_permission(self, request):
        return False  # No permitir crear seguimientos manualmente
    
    def has_change_permission(self, request, obj=None):
        return False  # No permitir editar seguimientos

@admin.register(ConfiguracionDelivery)
class ConfiguracionDeliveryAdmin(admin.ModelAdmin):
    list_display = [
        'radio_cobertura_km', 'costo_delivery_base', 'pedido_minimo', 
        'delivery_gratis_desde', 'horario_inicio', 'horario_fin', 'activo'
    ]
    fieldsets = (
        ('Cobertura y Costos', {
            'fields': ('radio_cobertura_km', 'costo_delivery_base', 'costo_por_km_adicional')
        }),
        ('Pedidos', {
            'fields': ('pedido_minimo', 'delivery_gratis_desde')
        }),
        ('Tiempos', {
            'fields': ('tiempo_preparacion_promedio', 'tiempo_delivery_por_km')
        }),
        ('Horarios', {
            'fields': ('horario_inicio', 'horario_fin')
        }),
        ('Estado', {
            'fields': ('activo',)
        })
    )

    def has_delete_permission(self, request, obj=None):
        return False  # No permitir eliminar configuraciones
