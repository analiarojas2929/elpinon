from rest_framework import serializers
from .models import Categoria, Proveedor, Producto

class CategoriaSerializer(serializers.ModelSerializer):
    productos_count = serializers.SerializerMethodField()

    class Meta:
        model = Categoria
        fields = ['id', 'nombre', 'descripcion', 'activo', 'fecha_creacion', 'fecha_actualizacion', 'productos_count']

    def get_productos_count(self, obj):
        return obj.productos.filter(activo=True).count()

class ProveedorSerializer(serializers.ModelSerializer):
    productos_count = serializers.SerializerMethodField()

    class Meta:
        model = Proveedor
        fields = ['id', 'nombre', 'ruc', 'contacto', 'telefono', 'email', 'direccion', 'activo', 'fecha_creacion', 'productos_count']

    def get_productos_count(self, obj):
        return obj.productos.filter(activo=True).count()

class ProductoSerializer(serializers.ModelSerializer):
    categoria_nombre = serializers.CharField(source='categoria.nombre', read_only=True)
    proveedor_nombre = serializers.CharField(source='proveedor.nombre', read_only=True)
    stock_actual = serializers.ReadOnlyField()
    necesita_reposicion = serializers.ReadOnlyField()
    margen_ganancia = serializers.ReadOnlyField()

    class Meta:
        model = Producto
        fields = [
            'id', 'codigo', 'nombre', 'descripcion', 'categoria', 'categoria_nombre',
            'proveedor', 'proveedor_nombre', 'precio_compra', 'precio_venta',
            'unidad_medida', 'stock_minimo', 'imagen', 'activo',
            'fecha_creacion', 'fecha_actualizacion', 'stock_actual',
            'necesita_reposicion', 'margen_ganancia'
        ]

class ProductoCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Producto
        fields = [
            'codigo', 'nombre', 'descripcion', 'categoria', 'proveedor',
            'precio_compra', 'precio_venta', 'unidad_medida', 'stock_minimo',
            'imagen', 'activo'
        ]

    def validate_codigo(self, value):
        if Producto.objects.filter(codigo=value).exists():
            raise serializers.ValidationError("Ya existe un producto con este código.")
        return value

    def validate(self, data):
        if data['precio_venta'] <= data['precio_compra']:
            raise serializers.ValidationError("El precio de venta debe ser mayor al precio de compra.")
        return data