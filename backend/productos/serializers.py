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
    proveedor_nombre = serializers.CharField(source='proveedor.nombre', read_only=True, allow_null=True)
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

    def to_representation(self, instance):
        """Personalizar la representación para manejar imágenes de Cloudinary"""
        data = super().to_representation(instance)
        # Si la imagen existe y es de Cloudinary, ya tiene URL completa
        if instance.imagen:
            imagen_url = str(instance.imagen.url) if hasattr(instance.imagen, 'url') else str(instance.imagen)
            # Si ya es una URL completa (Cloudinary), usarla directamente
            if imagen_url.startswith('http'):
                data['imagen'] = imagen_url
            else:
                # URL local, construir URL completa
                request = self.context.get('request')
                if request:
                    data['imagen'] = request.build_absolute_uri(imagen_url)
                else:
                    data['imagen'] = imagen_url
        else:
            data['imagen'] = None
        return data

class ProductoCreateSerializer(serializers.ModelSerializer):
    stock_inicial = serializers.IntegerField(write_only=True, required=False, default=0)
    agregar_stock = serializers.IntegerField(write_only=True, required=False, default=0)
    ajustar_stock = serializers.IntegerField(write_only=True, required=False, default=0)  # Diferencia de stock
    
    class Meta:
        model = Producto
        fields = [
            'codigo', 'nombre', 'descripcion', 'categoria', 'proveedor',
            'precio_compra', 'precio_venta', 'unidad_medida', 'stock_minimo',
            'imagen', 'activo', 'stock_inicial', 'agregar_stock', 'ajustar_stock'
        ]

    def validate_codigo(self, value):
        # Si estamos actualizando, permitir el código actual del producto
        instance = self.instance
        if instance and instance.codigo == value:
            return value
        
        # Si es un producto nuevo o el código cambió, verificar que no exista
        if Producto.objects.filter(codigo=value).exists():
            raise serializers.ValidationError("Ya existe un producto con este código.")
        return value

    def validate(self, data):
        # Obtener los valores actuales si estamos actualizando
        instance = self.instance
        precio_compra = data.get('precio_compra')
        precio_venta = data.get('precio_venta')
        
        # Si estamos actualizando y falta algún precio, usar el valor actual
        if instance:
            if precio_compra is None:
                precio_compra = instance.precio_compra
            if precio_venta is None:
                precio_venta = instance.precio_venta
        
        # Validar que el precio de venta sea mayor al precio de compra
        if precio_compra and precio_venta and precio_venta <= precio_compra:
            raise serializers.ValidationError("El precio de venta debe ser mayor al precio de compra.")
        return data

    def create(self, validated_data):
        # Extraer campos de stock antes de crear el producto (no pertenecen al modelo)
        stock_inicial = validated_data.pop('stock_inicial', 0)
        validated_data.pop('agregar_stock', 0)  # Remover si viene
        validated_data.pop('ajustar_stock', 0)  # Remover si viene
        
        # Crear el producto
        producto = Producto.objects.create(**validated_data)
        
        # Si hay stock inicial, crear movimiento de inventario
        if stock_inicial > 0:
            from inventario.models import MovimientoInventario
            MovimientoInventario.objects.create(
                producto=producto,
                tipo_movimiento='entrada',
                cantidad=stock_inicial,
                motivo='inventario_inicial'
            )
        
        return producto

    def update(self, instance, validated_data):
        # Extraer campos de stock antes de actualizar
        agregar_stock = validated_data.pop('agregar_stock', 0)
        ajustar_stock = validated_data.pop('ajustar_stock', 0)  # Diferencia de stock
        validated_data.pop('stock_inicial', 0)  # Remover si viene
        
        # Actualizar el producto
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        from inventario.models import MovimientoInventario
        
        # Si hay ajuste de stock (diferencia), crear movimiento
        if ajustar_stock != 0:
            tipo = 'entrada' if ajustar_stock > 0 else 'salida'
            MovimientoInventario.objects.create(
                producto=instance,
                tipo_movimiento=tipo,
                cantidad=abs(ajustar_stock),
                motivo='ajuste_inventario'
            )
        # Si hay stock a agregar (método antiguo), crear movimiento de entrada
        elif agregar_stock > 0:
            MovimientoInventario.objects.create(
                producto=instance,
                tipo_movimiento='entrada',
                cantidad=agregar_stock,
                motivo='ajuste_inventario'
            )
        
        return instance