from productos.models import Producto

print("Actualizando precios a miles de pesos chilenos...")

# Nuevos precios en miles de pesos chilenos según tipo de producto
precios_actualizados = {
    'ARR001': {'compra': 2500, 'venta': 3500},  # Arroz
    'ACE001': {'compra': 3200, 'venta': 4500},  # Aceite
    'COC001': {'compra': 1800, 'venta': 2500},  # Coca Cola
    'LEC001': {'compra': 1200, 'venta': 1800},  # Leche
    'PAN001': {'compra': 800, 'venta': 1200},   # Pan
}

productos_actualizados = 0
for codigo, precios in precios_actualizados.items():
    try:
        producto = Producto.objects.get(codigo=codigo)
        producto.precio_compra = precios['compra']
        producto.precio_venta = precios['venta']
        producto.save()
        print(f"✅ {producto.nombre}: ${precios['venta']:,}")
        productos_actualizados += 1
    except Producto.DoesNotExist:
        print(f"❌ Producto con código {codigo} no encontrado")

print(f"\nProductos actualizados: {productos_actualizados}")

# Actualizar también otros productos existentes con precios apropiados
otros_productos = Producto.objects.exclude(codigo__in=precios_actualizados.keys())

precios_por_categoria = {
    'Abarrotes': {'base': 2000, 'rango': (1500, 4000)},
    'Bebidas': {'base': 2200, 'rango': (1800, 3500)},
    'Lácteos': {'base': 1800, 'rango': (1200, 2800)},
    'Panadería': {'base': 1000, 'rango': (800, 1500)},
}

import random

for producto in otros_productos:
    categoria_config = precios_por_categoria.get(producto.categoria.nombre, {'base': 2000, 'rango': (1500, 3000)})
    
    # Generar precio base aleatorio dentro del rango
    precio_venta = random.randint(categoria_config['rango'][0], categoria_config['rango'][1])
    precio_compra = int(precio_venta * 0.7)  # 30% de margen
    
    producto.precio_compra = precio_compra
    producto.precio_venta = precio_venta
    producto.save()
    
    print(f"✅ {producto.nombre}: ${precio_venta:,}")
    productos_actualizados += 1

print(f"\nTotal productos actualizados: {productos_actualizados}")
print("💰 Todos los precios ahora están en miles de pesos chilenos")

# Mostrar resumen de productos con precios
print("\n--- RESUMEN DE PRECIOS ---")
for producto in Producto.objects.all().order_by('categoria__nombre', 'nombre'):
    print(f"{producto.categoria.nombre} - {producto.nombre}: ${int(producto.precio_venta):,} (Stock: {producto.stock_actual})")