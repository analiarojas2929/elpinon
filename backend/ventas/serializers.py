from rest_framework import serializers
from django.db import models
from .models import Cliente, Venta, DetalleVenta
from productos.models import Producto

class ClienteSerializer(serializers.ModelSerializer):
    ventas_count = serializers.SerializerMethodField()
    total_compras = serializers.SerializerMethodField()

    class Meta:
        model = Cliente
        fields = [
            'id', 'nombre', 'apellido', 'dni', 'ruc', 'telefono',
            'email', 'direccion', 'activo', 'fecha_registro',
            'ventas_count', 'total_compras'
        ]

    def get_ventas_count(self, obj):
        return obj.ventas.filter(estado='completada').count()

    def get_total_compras(self, obj):
        total = obj.ventas.filter(estado='completada').aggregate(
            total=models.Sum('total')
        )['total']
        return total or 0

class DetalleVentaSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.CharField(source='producto.nombre', read_only=True)
    producto_codigo = serializers.CharField(source='producto.codigo', read_only=True)

    class Meta:
        model = DetalleVenta
        fields = [
            'id', 'producto', 'producto_nombre', 'producto_codigo',
            'cantidad', 'precio_unitario', 'subtotal'
        ]

class DetalleVentaCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = DetalleVenta
        fields = ['producto', 'cantidad', 'precio_unitario']

    def validate(self, data):
        producto = data['producto']
        cantidad = data['cantidad']

        # Verificar stock disponible
        if cantidad > producto.stock_actual:
            raise serializers.ValidationError(
                f"Stock insuficiente para {producto.nombre}. "
                f"Stock disponible: {producto.stock_actual}"
            )

        return data

class VentaSerializer(serializers.ModelSerializer):
    detalles = DetalleVentaSerializer(many=True, read_only=True)
    cliente_nombre = serializers.SerializerMethodField()
    vendedor_nombre = serializers.CharField(source='vendedor.username', read_only=True)

    class Meta:
        model = Venta
        fields = [
            'id', 'numero_venta', 'cliente', 'cliente_nombre',
            'vendedor', 'vendedor_nombre', 'fecha_venta', 'estado',
            'tipo_comprobante', 'subtotal', 'descuento', 'igv',
            'total', 'observaciones', 'detalles'
        ]

    def get_cliente_nombre(self, obj):
        if obj.cliente:
            return str(obj.cliente)
        return "Cliente General"

class VentaCreateSerializer(serializers.ModelSerializer):
    detalles = DetalleVentaCreateSerializer(many=True)

    class Meta:
        model = Venta
        fields = [
            'cliente', 'tipo_comprobante', 'descuento',
            'observaciones', 'detalles'
        ]

    def create(self, validated_data):
        detalles_data = validated_data.pop('detalles')
        venta = Venta.objects.create(**validated_data)

        for detalle_data in detalles_data:
            DetalleVenta.objects.create(venta=venta, **detalle_data)

        venta.calcular_totales()
        return venta

    def validate_detalles(self, value):
        if not value:
            raise serializers.ValidationError("La venta debe tener al menos un producto.")
        return value

class VentaReporteSerializer(serializers.Serializer):
    fecha = serializers.DateField()
    total_ventas = serializers.DecimalField(max_digits=10, decimal_places=2)
    cantidad_ventas = serializers.IntegerField()
    productos_vendidos = serializers.IntegerField()