from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.http import JsonResponse, HttpResponse

@api_view(['GET'])
def api_root(request):
    """
    Vista principal de la API que muestra los endpoints disponibles
    """
    # Si es una petición JSON o API, devolver JSON
    if 'application/json' in request.META.get('HTTP_ACCEPT', ''):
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
                'dashboard': {
                    'stats': '/api/dashboard/stats/',
                    'productos': '/api/dashboard/productos/',
                    'categorias': '/api/dashboard/categorias/',
                    'usuarios': '/api/dashboard/usuarios/',
                },
                'admin': '/admin/',
                'auth': '/api-auth/',
            },
            'documentation': {
                'swagger': 'Próximamente disponible',
                'postman_collection': 'Próximamente disponible',
            }
        })
    
    # Si es una petición desde el navegador, devolver HTML simple
    html = """
    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>API - Sistema de Gestión de Abarrotes</title>
        <style>
            body {
                font-family: Arial, sans-serif;
                max-width: 800px;
                margin: 50px auto;
                padding: 20px;
                background-color: #f5f5f5;
            }
            h1 {
                color: #333;
                border-bottom: 3px solid #4CAF50;
                padding-bottom: 10px;
            }
            h2 {
                color: #555;
                margin-top: 30px;
            }
            .status {
                background-color: #4CAF50;
                color: white;
                padding: 10px;
                border-radius: 5px;
                margin: 20px 0;
            }
            .section {
                background-color: white;
                padding: 20px;
                margin: 20px 0;
                border-radius: 5px;
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            ul {
                list-style-type: none;
                padding-left: 0;
            }
            li {
                margin: 10px 0;
            }
            a {
                color: #2196F3;
                text-decoration: none;
            }
            a:hover {
                text-decoration: underline;
            }
            .endpoint-title {
                font-weight: bold;
            }
        </style>
    </head>
    <body>
        <h1>🏪 Sistema de Gestión de Abarrotes</h1>
        
        <div class="status">
            ✅ API funcionando correctamente
        </div>
        
        <h2>Endpoints Disponibles:</h2>
        
        <div class="section">
            <strong>Productos:</strong> <a href="/api/productos/">/api/productos/</a>
            <ul>
                <li>Categorías: <a href="/api/productos/categorias/">/api/productos/categorias/</a></li>
                <li>Proveedores: <a href="/api/productos/proveedores/">/api/productos/proveedores/</a></li>
                <li>Productos: <a href="/api/productos/productos/">/api/productos/productos/</a></li>
            </ul>
        </div>
        
        <div class="section">
            <strong>Dashboard:</strong> <a href="/api/dashboard/">/api/dashboard/</a>
            <ul>
                <li>Estadísticas: <a href="/api/dashboard/stats/">/api/dashboard/stats/</a></li>
                <li>Productos: <a href="/api/dashboard/productos/">/api/dashboard/productos/</a></li>
                <li>Categorías: <a href="/api/dashboard/categorias/">/api/dashboard/categorias/</a></li>
                <li>Usuarios: <a href="/api/dashboard/usuarios/">/api/dashboard/usuarios/</a></li>
            </ul>
        </div>
        
        <div class="section">
            <strong>Inventario:</strong> <a href="/api/inventario/">/api/inventario/</a>
            <ul>
                <li>Movimientos: <a href="/api/inventario/movimientos/">/api/inventario/movimientos/</a></li>
                <li>Alertas: <a href="/api/inventario/alertas/">/api/inventario/alertas/</a></li>
            </ul>
        </div>
        
        <div class="section">
            <strong>Ventas:</strong> <a href="/api/ventas/">/api/ventas/</a>
            <ul>
                <li>Clientes: <a href="/api/ventas/clientes/">/api/ventas/clientes/</a></li>
                <li>Ventas: <a href="/api/ventas/ventas/">/api/ventas/ventas/</a></li>
            </ul>
        </div>
        
        <div class="section">
            <strong>Admin:</strong> <a href="/admin/">/admin/</a>
            <p>Panel de administración de Django</p>
        </div>
        
        <h2>Frontend React:</h2>
        <div class="section">
            El frontend está disponible en: <a href="http://localhost:3000">http://localhost:3000</a>
        </div>
        
        <h2>Estado del Sistema:</h2>
        <div class="section">
            <ul>
                <li>✅ Django Backend: Activo</li>
                <li>✅ Base de datos: SQLite configurada</li>
                <li>✅ Datos de prueba: Cargados</li>
                <li>✅ API REST: Disponible</li>
            </ul>
        </div>
    </body>
    </html>
    """
    return HttpResponse(html)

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


def health_check(request):
    """
    Health check endpoint para Railway y monitoreo
    """
    return JsonResponse({
        'status': 'healthy',
        'service': 'abarrotes-api',
        'version': '1.0.0'
    })