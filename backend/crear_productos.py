from productos.models import Producto, Categoria

# Crear categorías
print("Creando categorías...")
cat1, _ = Categoria.objects.get_or_create(nombre='Abarrotes')
cat2, _ = Categoria.objects.get_or_create(nombre='Bebidas')  
cat3, _ = Categoria.objects.get_or_create(nombre='Lácteos')
cat4, _ = Categoria.objects.get_or_create(nombre='Panadería')
print(f"Categorías totales: {Categoria.objects.count()}")

# Crear productos de prueba
print("Creando productos...")
productos_data = [
    {
        'codigo': 'ARR001',
        'nombre': 'Arroz Costeño 1kg',
        'descripcion': 'Arroz de primera calidad, ideal para toda la familia',
        'precio_compra': 3.50,
        'precio_venta': 4.50,
        'categoria': cat1,
        'unidad_medida': 'kg',
        'stock_minimo': 10
    },
    {
        'codigo': 'ACE001',
        'nombre': 'Aceite Primor 1L',
        'descripcion': 'Aceite vegetal para cocinar, 100% natural',
        'precio_compra': 5.50,
        'precio_venta': 6.80,
        'categoria': cat1,
        'unidad_medida': 'l',
        'stock_minimo': 5
    },
    {
        'codigo': 'COC001',
        'nombre': 'Coca Cola 2L',
        'descripcion': 'Bebida gaseosa refrescante',
        'precio_compra': 6.50,
        'precio_venta': 8.50,
        'categoria': cat2,
        'unidad_medida': 'l',
        'stock_minimo': 10
    },
    {
        'codigo': 'LEC001',
        'nombre': 'Leche Gloria 1L',
        'descripcion': 'Leche evaporada entera',
        'precio_compra': 3.20,
        'precio_venta': 4.20,
        'categoria': cat3,
        'unidad_medida': 'l',
        'stock_minimo': 8
    },
    {
        'codigo': 'PAN001',
        'nombre': 'Pan Integral',
        'descripcion': 'Pan integral artesanal, recién horneado',
        'precio_compra': 2.50,
        'precio_venta': 3.50,
        'categoria': cat4,
        'unidad_medida': 'und',
        'stock_minimo': 5
    }
]

for prod_data in productos_data:
    producto, created = Producto.objects.get_or_create(
        codigo=prod_data['codigo'],
        defaults=prod_data
    )
    if created:
        print(f"Producto creado: {prod_data['nombre']}")
    else:
        print(f"Producto ya existe: {prod_data['nombre']}")

print(f"Total productos en la base de datos: {Producto.objects.count()}")
print("¡Productos creados exitosamente!")