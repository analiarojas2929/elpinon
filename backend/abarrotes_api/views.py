from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.http import JsonResponse

@api_view(['GET'])
def api_root(request):
    """
    Vista principal de la API que muestra los endpoints disponibles
    """
    return Response({
        'message': 'Bienvenido a la API del Sistema de Gestión de Abarrotes',
        'version': '1.0.0',
        'endpoints': {
            'productos': {
                'categorias': '/api/productos/categorias/',
                'proveedores': '/api/productos/proveedores/',
                'productos': '/api/productos/productos/',
            },
            'inventario': {
                'movimientos': '/api/inventario/movimientos/',
                'alertas': '/api/inventario/alertas/',
                'reporte_stock': '/api/inventario/movimientos/reporte_stock/',
            },
            'ventas': {
                'clientes': '/api/ventas/clientes/',
                'ventas': '/api/ventas/ventas/',
                'detalles': '/api/ventas/detalles/',
                'reporte_diario': '/api/ventas/ventas/reporte_diario/',
                'reporte_semanal': '/api/ventas/ventas/reporte_semanal/',
            },
            'admin': '/admin/',
            'auth': '/api-auth/',
        },
        'documentation': {
            'swagger': 'Próximamente disponible',
            'postman_collection': 'Próximamente disponible',
        }
    })

def home(request):
    """
    Vista simple para la raíz del sitio
    """
    return JsonResponse({
        'message': 'Sistema de Gestión de Abarrotes',
        'api': '/api/',
        'admin': '/admin/',
        'status': 'active'
    })