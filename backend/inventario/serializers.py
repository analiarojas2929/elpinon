from rest_framework import serializers
from .models import MovimientoInventario, AlertaStock
from productos.models import Producto

class MovimientoInventarioSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.CharField(source='producto.nombre', read_only=True)
    producto_codigo = serializers.CharField(source='producto.codigo', read_only=True)
    usuario_nombre = serializers.SerializerMethodField()

    class Meta:
        model = MovimientoInventario
        fields = [
            'id', 'producto', 'producto_nombre', 'producto_codigo',
            'tipo_movimiento', 'motivo', 'cantidad', 'precio_unitario',
            'fecha_movimiento', 'fecha_vencimiento', 'usuario', 'usuario_nombre',
            'observaciones', 'numero_factura', 'lote'
        ]
    
    def get_usuario_nombre(self, obj):
        """Devolver nombre del usuario o 'Sistema' si es null"""
        if obj.usuario:
            return obj.usuario.username
        return 'Sistema'

class MovimientoInventarioCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = MovimientoInventario
        fields = [
            'producto', 'tipo_movimiento', 'motivo', 'cantidad',
            'precio_unitario', 'fecha_vencimiento', 'observaciones',
            'numero_factura', 'lote'
        ]

    def validate(self, data):
        producto = data['producto']
        tipo_movimiento = data['tipo_movimiento']
        cantidad = data['cantidad']

        # Validar stock suficiente para salidas
        if tipo_movimiento == 'salida':
            stock_actual = producto.stock_actual
            if cantidad > stock_actual:
                raise serializers.ValidationError(
                    f"Stock insuficiente. Stock disponible: {stock_actual}"
                )

        return data

class AlertaStockSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.CharField(source='producto.nombre', read_only=True)
    producto_codigo = serializers.CharField(source='producto.codigo', read_only=True)

    class Meta:
        model = AlertaStock
        fields = [
            'id', 'producto', 'producto_nombre', 'producto_codigo',
            'tipo_alerta', 'mensaje', 'activa', 'fecha_creacion',
            'fecha_resolucion'
        ]

class StockProductoSerializer(serializers.Serializer):
    producto_id = serializers.IntegerField()
    codigo = serializers.CharField()
    nombre = serializers.CharField()
    categoria = serializers.CharField()
    stock_actual = serializers.IntegerField()
    stock_minimo = serializers.IntegerField()
    necesita_reposicion = serializers.BooleanField()
    precio_venta = serializers.DecimalField(max_digits=10, decimal_places=2)