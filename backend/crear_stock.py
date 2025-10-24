from productos.models import Producto
from inventario.models import MovimientoInventario

print("Creando stock inicial para productos...")

productos = Producto.objects.all()
for producto in productos:
    # Verificar si ya existe stock para este producto
    if MovimientoInventario.objects.filter(producto=producto).exists():
        print(f"Stock ya existe para {producto.nombre}")
        continue
        
    # Crear movimiento de entrada para stock inicial
    stock_inicial = 50 if producto.codigo in ['ARR001', 'COC001'] else 30
    
    movimiento = MovimientoInventario.objects.create(
        producto=producto,
        tipo_movimiento='entrada',
        motivo='inventario_inicial',
        cantidad=stock_inicial,
        precio_unitario=producto.precio_compra,
        observaciones=f'Stock inicial para {producto.nombre}'
    )
    
    print(f"Stock creado para {producto.nombre}: {stock_inicial} unidades")

print(f"Movimientos de inventario totales: {MovimientoInventario.objects.count()}")
print("¡Stock inicial creado exitosamente!")

# Mostrar stock actual de cada producto
print("\n--- RESUMEN DE STOCK ---")
for producto in productos:
    print(f"{producto.nombre}: {producto.stock_actual} unidades (Mínimo: {producto.stock_minimo})")