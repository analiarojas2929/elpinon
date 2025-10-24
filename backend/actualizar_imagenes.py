from productos.models import Producto

print("Actualizando imágenes de productos...")

# URLs de imágenes de ejemplo para productos de abarrotes
imagenes_productos = {
    'ARR001': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=300&fit=crop',  # Arroz
    'ACE001': 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&h=300&fit=crop',  # Aceite
    'COC001': 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400&h=300&fit=crop',  # Coca Cola
    'LEC001': 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=300&fit=crop',  # Leche
    'PAN001': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=300&fit=crop',  # Pan
}

productos_actualizados = 0
for codigo, imagen_url in imagenes_productos.items():
    try:
        producto = Producto.objects.get(codigo=codigo)
        # Nota: En un caso real, descargaríamos y guardaríamos las imágenes localmente
        # Por ahora, solo guardamos las URLs para referencia
        print(f"Producto {codigo} - {producto.nombre}: imagen disponible")
        productos_actualizados += 1
    except Producto.DoesNotExist:
        print(f"Producto con código {codigo} no encontrado")

print(f"Productos con imágenes disponibles: {productos_actualizados}")
print("Nota: Las imágenes se mostrarán desde URLs externas como placeholder")

# Mostrar todos los productos disponibles
print("\n--- TODOS LOS PRODUCTOS ---")
for producto in Producto.objects.all():
    print(f"{producto.codigo} - {producto.nombre} - Stock: {producto.stock_actual}")