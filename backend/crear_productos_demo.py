#!/usr/bin/env python
import os
import sys
import django

# Configurar Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'abarrotes_api.settings')
sys.path.append('C:\\Users\\anali\\OneDrive\\Documentos\\negocio\\abarrotes-proyecto\\backend')
django.setup()

from productos.models import Producto, Categoria

def crear_productos_demo():
    print("Creando productos de demostración...")
    
    # Crear categorías si no existen
    categorias = [
        'Abarrotes',
        'Bebidas',
        'Lácteos',
        'Panadería',
        'Frutas y Verduras',
        'Carnes',
        'Limpieza'
    ]
    
    for cat_nombre in categorias:
        categoria, created = Categoria.objects.get_or_create(nombre=cat_nombre)
        if created:
            print(f"Categoría creada: {cat_nombre}")
    
    # Crear productos de demostración
    productos_demo = [
        {
            'nombre': 'Arroz Costeño 1kg',
            'descripcion': 'Arroz de primera calidad, ideal para toda la familia',
            'precio': 4.50,
            'categoria': 'Abarrotes',
            'stock': 50,
            'codigo_barras': '7751234567890'
        },
        {
            'nombre': 'Aceite Primor 1L',
            'descripcion': 'Aceite vegetal para cocinar, 100% natural',
            'precio': 6.80,
            'categoria': 'Abarrotes',
            'stock': 30,
            'codigo_barras': '7751234567891'
        },
        {
            'nombre': 'Coca Cola 2L',
            'descripcion': 'Bebida gaseosa refrescante',
            'precio': 8.50,
            'categoria': 'Bebidas',
            'stock': 25,
            'codigo_barras': '7751234567892'
        },
        {
            'nombre': 'Leche Gloria 1L',
            'descripcion': 'Leche evaporada entera',
            'precio': 4.20,
            'categoria': 'Lácteos',
            'stock': 40,
            'codigo_barras': '7751234567893'
        },
        {
            'nombre': 'Pan Integral',
            'descripcion': 'Pan integral artesanal, recién horneado',
            'precio': 3.50,
            'categoria': 'Panadería',
            'stock': 15,
            'codigo_barras': '7751234567894'
        },
        {
            'nombre': 'Manzanas 1kg',
            'descripcion': 'Manzanas rojas frescas y jugosas',
            'precio': 5.90,
            'categoria': 'Frutas y Verduras',
            'stock': 20,
            'codigo_barras': '7751234567895'
        },
        {
            'nombre': 'Pollo Entero',
            'descripcion': 'Pollo fresco de granja, aprox 2kg',
            'precio': 18.50,
            'categoria': 'Carnes',
            'stock': 10,
            'codigo_barras': '7751234567896'
        },
        {
            'nombre': 'Detergente Ace 1kg',
            'descripcion': 'Detergente en polvo para ropa',
            'precio': 12.90,
            'categoria': 'Limpieza',
            'stock': 35,
            'codigo_barras': '7751234567897'
        },
        {
            'nombre': 'Azúcar Rubia 1kg',
            'descripcion': 'Azúcar rubia refinada',
            'precio': 3.80,
            'categoria': 'Abarrotes',
            'stock': 60,
            'codigo_barras': '7751234567898'
        },
        {
            'nombre': 'Atún San Fernando',
            'descripcion': 'Atún en aceite vegetal, lata de 170g',
            'precio': 4.90,
            'categoria': 'Abarrotes',
            'stock': 45,
            'codigo_barras': '7751234567899'
        }
    ]
    
    for producto_data in productos_demo:
        # Verificar si el producto ya existe
        if not Producto.objects.filter(codigo_barras=producto_data['codigo_barras']).exists():
            producto = Producto.objects.create(**producto_data)
            print(f"Producto creado: {producto.nombre}")
        else:
            print(f"Producto ya existe: {producto_data['nombre']}")
    
    print(f"\nTotal de productos en la base de datos: {Producto.objects.count()}")
    print("¡Productos de demostración creados exitosamente!")

if __name__ == '__main__':
    crear_productos_demo()