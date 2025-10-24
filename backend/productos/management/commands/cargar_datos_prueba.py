from django.core.management.base import BaseCommand
from productos.models import Categoria, Proveedor, Producto
from inventario.models import MovimientoInventario
from decimal import Decimal

class Command(BaseCommand):
    help = 'Carga datos de prueba para el sistema de abarrotes'

    def handle(self, *args, **options):
        self.stdout.write('Creando datos de prueba...')

        # Crear categorías
        categorias_data = [
            {'nombre': 'Menestras', 'descripcion': 'Frijoles, lentejas, garbanzos, etc.'},
            {'nombre': 'Cereales', 'descripcion': 'Arroz, quinua, avena, etc.'},
            {'nombre': 'Enlatados', 'descripcion': 'Conservas y productos enlatados'},
            {'nombre': 'Aceites y Vinagres', 'descripcion': 'Aceites vegetales y vinagres'},
            {'nombre': 'Condimentos', 'descripcion': 'Sal, pimienta, especias'},
            {'nombre': 'Lácteos', 'descripcion': 'Leche, quesos, yogurt'},
            {'nombre': 'Bebidas', 'descripcion': 'Gaseosas, jugos, agua'},
            {'nombre': 'Limpieza', 'descripcion': 'Detergentes y productos de limpieza'},
        ]

        categorias = {}
        for cat_data in categorias_data:
            categoria, created = Categoria.objects.get_or_create(**cat_data)
            categorias[cat_data['nombre']] = categoria
            if created:
                self.stdout.write(f'✓ Categoría creada: {categoria.nombre}')

        # Crear proveedores
        proveedores_data = [
            {
                'nombre': 'Distribuidora San Martín',
                'ruc': '20123456789',
                'contacto': 'Juan Pérez',
                'telefono': '01-234-5678',
                'email': 'contacto@sanmartin.com'
            },
            {
                'nombre': 'Abarrotes del Norte SAC',
                'ruc': '20987654321',
                'contacto': 'María García',
                'telefono': '01-987-6543',
                'email': 'ventas@abarrotesdelnorte.com'
            },
            {
                'nombre': 'Alicorp S.A.',
                'ruc': '20100055237',
                'contacto': 'Carlos Rodriguez',
                'telefono': '01-315-0900',
                'email': 'ventas@alicorp.com.pe'
            },
        ]

        proveedores = {}
        for prov_data in proveedores_data:
            proveedor, created = Proveedor.objects.get_or_create(**prov_data)
            proveedores[prov_data['nombre']] = proveedor
            if created:
                self.stdout.write(f'✓ Proveedor creado: {proveedor.nombre}')

        # Crear productos
        productos_data = [
            # Menestras
            {
                'codigo': 'MEN001',
                'nombre': 'Frijol Canario',
                'descripcion': 'Frijol canario de calidad premium',
                'categoria': categorias['Menestras'],
                'proveedor': proveedores['Distribuidora San Martín'],
                'precio_compra': Decimal('3.50'),
                'precio_venta': Decimal('4.20'),
                'unidad_medida': 'kg',
                'stock_minimo': 10,
            },
            {
                'codigo': 'MEN002',
                'nombre': 'Lentejas',
                'descripcion': 'Lentejas importadas',
                'categoria': categorias['Menestras'],
                'proveedor': proveedores['Distribuidora San Martín'],
                'precio_compra': Decimal('4.00'),
                'precio_venta': Decimal('4.80'),
                'unidad_medida': 'kg',
                'stock_minimo': 15,
            },
            {
                'codigo': 'MEN003',
                'nombre': 'Garbanzo',
                'descripcion': 'Garbanzo extra grande',
                'categoria': categorias['Menestras'],
                'proveedor': proveedores['Abarrotes del Norte SAC'],
                'precio_compra': Decimal('5.50'),
                'precio_venta': Decimal('6.50'),
                'unidad_medida': 'kg',
                'stock_minimo': 8,
            },
            # Cereales
            {
                'codigo': 'CER001',
                'nombre': 'Arroz Superior',
                'descripcion': 'Arroz grano largo superior',
                'categoria': categorias['Cereales'],
                'proveedor': proveedores['Alicorp S.A.'],
                'precio_compra': Decimal('2.80'),
                'precio_venta': Decimal('3.30'),
                'unidad_medida': 'kg',
                'stock_minimo': 20,
            },
            {
                'codigo': 'CER002',
                'nombre': 'Quinua Blanca',
                'descripcion': 'Quinua blanca orgánica',
                'categoria': categorias['Cereales'],
                'proveedor': proveedores['Distribuidora San Martín'],
                'precio_compra': Decimal('8.00'),
                'precio_venta': Decimal('9.50'),
                'unidad_medida': 'kg',
                'stock_minimo': 5,
            },
            # Aceites
            {
                'codigo': 'ACE001',
                'nombre': 'Aceite Vegetal Primor',
                'descripcion': 'Aceite vegetal 1 litro',
                'categoria': categorias['Aceites y Vinagres'],
                'proveedor': proveedores['Alicorp S.A.'],
                'precio_compra': Decimal('4.50'),
                'precio_venta': Decimal('5.40'),
                'unidad_medida': 'l',
                'stock_minimo': 12,
            },
            # Condimentos
            {
                'codigo': 'CON001',
                'nombre': 'Sal Marina',
                'descripcion': 'Sal marina refinada 1kg',
                'categoria': categorias['Condimentos'],
                'proveedor': proveedores['Abarrotes del Norte SAC'],
                'precio_compra': Decimal('1.20'),
                'precio_venta': Decimal('1.50'),
                'unidad_medida': 'kg',
                'stock_minimo': 25,
            },
            {
                'codigo': 'CON002',
                'nombre': 'Azúcar Blanca',
                'descripcion': 'Azúcar blanca refinada',
                'categoria': categorias['Condimentos'],
                'proveedor': proveedores['Alicorp S.A.'],
                'precio_compra': Decimal('2.20'),
                'precio_venta': Decimal('2.60'),
                'unidad_medida': 'kg',
                'stock_minimo': 30,
            },
        ]

        productos = []
        for prod_data in productos_data:
            producto, created = Producto.objects.get_or_create(
                codigo=prod_data['codigo'],
                defaults=prod_data
            )
            productos.append(producto)
            if created:
                self.stdout.write(f'✓ Producto creado: {producto.nombre}')

        # Crear movimientos de inventario inicial
        self.stdout.write('Creando inventario inicial...')
        for producto in productos:
            # Entrada inicial de inventario
            MovimientoInventario.objects.get_or_create(
                producto=producto,
                tipo_movimiento='entrada',
                motivo='inventario_inicial',
                cantidad=50,  # Stock inicial
                precio_unitario=producto.precio_compra,
                observaciones='Inventario inicial del sistema'
            )

        self.stdout.write('✓ Datos de prueba creados exitosamente!')
        self.stdout.write(f'✓ {len(categorias)} categorías creadas')
        self.stdout.write(f'✓ {len(proveedores)} proveedores creados')
        self.stdout.write(f'✓ {len(productos)} productos creados')
        self.stdout.write(f'✓ Inventario inicial configurado')