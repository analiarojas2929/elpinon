from rest_framework import serializers
from .models import (
    DireccionEntrega, Repartidor, PedidoOnline, 
    DetallePedidoOnline, SeguimientoPedido, ConfiguracionDelivery
)
from productos.serializers import ProductoSerializer
from ventas.serializers import ClienteSerializer

class DireccionEntregaSerializer(serializers.ModelSerializer):
    cliente_nombre = serializers.CharField(source='cliente.nombre', read_only=True)
    
    class Meta:
        model = DireccionEntrega
        fields = [
            'id', 'cliente', 'cliente_nombre', 'nombre', 
            'direccion_linea1', 'direccion_linea2', 'ciudad', 'distrito',
            'codigo_postal', 'telefono_contacto', 'referencia',
            'es_predeterminada', 'activa', 'fecha_creacion', 'fecha_actualizacion'
        ]

class RepartidorSerializer(serializers.ModelSerializer):
    nombre_completo = serializers.ReadOnlyField()
    usuario_username = serializers.CharField(source='usuario.username', read_only=True)
    
    class Meta:
        model = Repartidor
        fields = [
            'id', 'usuario', 'usuario_username', 'nombre', 'apellido', 'nombre_completo',
            'telefono', 'dni', 'vehiculo_tipo', 'placa_vehiculo', 'zona_asignada',
            'activo', 'en_servicio', 'latitud_actual', 'longitud_actual', 'fecha_ingreso'
        ]

class DetallePedidoOnlineSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.CharField(source='producto.nombre', read_only=True)
    producto_detalle = ProductoSerializer(source='producto', read_only=True)
    
    class Meta:
        model = DetallePedidoOnline
        fields = [
            'id', 'pedido', 'producto', 'producto_nombre', 'producto_detalle',
            'cantidad', 'precio_unitario', 'precio_total', 'notas'
        ]

class SeguimientoPedidoSerializer(serializers.ModelSerializer):
    usuario_username = serializers.CharField(source='usuario.username', read_only=True)
    estado_anterior_display = serializers.SerializerMethodField()
    estado_nuevo_display = serializers.SerializerMethodField()
    
    class Meta:
        model = SeguimientoPedido
        fields = [
            'id', 'pedido', 'estado_anterior', 'estado_anterior_display',
            'estado_nuevo', 'estado_nuevo_display', 'fecha_cambio',
            'usuario', 'usuario_username', 'notas', 'latitud', 'longitud'
        ]
    
    def get_estado_anterior_display(self, obj):
        if obj.estado_anterior:
            return dict(PedidoOnline.ESTADO_CHOICES)[obj.estado_anterior]
        return None
    
    def get_estado_nuevo_display(self, obj):
        return dict(PedidoOnline.ESTADO_CHOICES)[obj.estado_nuevo]

class PedidoOnlineSerializer(serializers.ModelSerializer):
    cliente_detalle = ClienteSerializer(source='cliente', read_only=True)
    direccion_entrega_detalle = DireccionEntregaSerializer(source='direccion_entrega', read_only=True)
    repartidor_detalle = RepartidorSerializer(source='repartidor', read_only=True)
    items = DetallePedidoOnlineSerializer(many=True, read_only=True)
    seguimiento = SeguimientoPedidoSerializer(many=True, read_only=True)
    estado_display = serializers.ReadOnlyField()
    puede_cancelar = serializers.ReadOnlyField()
    esta_en_proceso = serializers.ReadOnlyField()
    
    class Meta:
        model = PedidoOnline
        fields = [
            'id', 'numero_pedido', 'codigo_seguimiento',
            'cliente', 'cliente_detalle', 'direccion_entrega', 'direccion_entrega_detalle',
            'estado', 'estado_display', 'repartidor', 'repartidor_detalle',
            'subtotal', 'costo_delivery', 'descuento', 'total',
            'metodo_pago', 'pagado',
            'fecha_pedido', 'fecha_entrega_estimada', 'fecha_entrega_real',
            'tiempo_preparacion_estimado',
            'notas_cliente', 'notas_internas',
            'calificacion', 'comentario_calificacion',
            'puede_cancelar', 'esta_en_proceso',
            'items', 'seguimiento',
            'fecha_creacion', 'fecha_actualizacion'
        ]

class PedidoOnlineCreateSerializer(serializers.ModelSerializer):
    items = DetallePedidoOnlineSerializer(many=True)
    
    class Meta:
        model = PedidoOnline
        fields = [
            'cliente', 'direccion_entrega', 'metodo_pago',
            'notas_cliente', 'items'
        ]
    
    def create(self, validated_data):
        items_data = validated_data.pop('items')
        pedido = PedidoOnline.objects.create(**validated_data)
        
        for item_data in items_data:
            DetallePedidoOnline.objects.create(pedido=pedido, **item_data)
        
        # Crear seguimiento inicial
        SeguimientoPedido.objects.create(
            pedido=pedido,
            estado_nuevo=pedido.estado,
            notas="Pedido creado vía API"
        )
        
        return pedido

class PedidoOnlineListSerializer(serializers.ModelSerializer):
    """Serializer simplificado para listados"""
    cliente_nombre = serializers.CharField(source='cliente.nombre', read_only=True)
    repartidor_nombre = serializers.CharField(source='repartidor.nombre_completo', read_only=True)
    estado_display = serializers.ReadOnlyField()
    items_count = serializers.SerializerMethodField()
    
    class Meta:
        model = PedidoOnline
        fields = [
            'id', 'numero_pedido', 'cliente_nombre', 'estado', 'estado_display',
            'total', 'metodo_pago', 'pagado', 'fecha_pedido',
            'repartidor_nombre', 'items_count'
        ]
    
    def get_items_count(self, obj):
        return obj.items.count()

class ConfiguracionDeliverySerializer(serializers.ModelSerializer):
    class Meta:
        model = ConfiguracionDelivery
        fields = [
            'id', 'radio_cobertura_km', 'costo_delivery_base', 'costo_por_km_adicional',
            'tiempo_preparacion_promedio', 'tiempo_delivery_por_km',
            'pedido_minimo', 'delivery_gratis_desde',
            'horario_inicio', 'horario_fin', 'activo'
        ]

# Serializers específicos para diferentes vistas

class PedidoEstadoUpdateSerializer(serializers.ModelSerializer):
    """Para actualizar solo el estado del pedido"""
    notas = serializers.CharField(required=False, allow_blank=True)
    
    class Meta:
        model = PedidoOnline
        fields = ['estado', 'notas']
    
    def update(self, instance, validated_data):
        notas = validated_data.pop('notas', '')
        estado_anterior = instance.estado
        instance = super().update(instance, validated_data)
        
        # Crear seguimiento del cambio
        SeguimientoPedido.objects.create(
            pedido=instance,
            estado_anterior=estado_anterior,
            estado_nuevo=instance.estado,
            usuario=self.context['request'].user if 'request' in self.context else None,
            notas=notas or f"Estado cambiado de {estado_anterior} a {instance.estado}"
        )
        
        return instance

class RepartidorAsignacionSerializer(serializers.ModelSerializer):
    """Para asignar repartidor a pedido"""
    class Meta:
        model = PedidoOnline
        fields = ['repartidor']

class PedidoCalificacionSerializer(serializers.ModelSerializer):
    """Para que los clientes califiquen el pedido"""
    class Meta:
        model = PedidoOnline
        fields = ['calificacion', 'comentario_calificacion']
    
    def validate_calificacion(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("La calificación debe estar entre 1 y 5")
        return value