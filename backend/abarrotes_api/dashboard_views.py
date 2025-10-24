from django.http import JsonResponse, HttpResponse

def api_info(request):
    """Vista que muestra información sobre la API"""
    return JsonResponse({
        'message': 'API de Sistema de Abarrotes',
        'version': '1.0.0',
        'endpoints': {
            'productos': '/api/productos/',
            'inventario': '/api/inventario/',
            'ventas': '/api/ventas/',
            'admin': '/admin/',
        },
        'description': 'Sistema completo de gestión para tiendas de abarrotes y menestras'
    })

def dashboard_view(request):
    """Vista simple para mostrar el dashboard en el navegador"""
    html = """
    <!DOCTYPE html>
    <html>
    <head>
        <title>Sistema de Abarrotes - API</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 40px; }
            .container { max-width: 800px; margin: 0 auto; }
            .endpoint { background: #f5f5f5; padding: 10px; margin: 10px 0; border-radius: 5px; }
            .status { color: green; font-weight: bold; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>🏪 Sistema de Gestión de Abarrotes</h1>
            <p class="status">✅ API funcionando correctamente</p>
            
            <h2>Endpoints Disponibles:</h2>
            <div class="endpoint">
                <strong>Productos:</strong> <a href="/api/productos/">/api/productos/</a>
                <ul>
                    <li>Categorías: <a href="/api/productos/categorias/">/api/productos/categorias/</a></li>
                    <li>Proveedores: <a href="/api/productos/proveedores/">/api/productos/proveedores/</a></li>
                    <li>Productos: <a href="/api/productos/productos/">/api/productos/productos/</a></li>
                </ul>
            </div>
            
            <div class="endpoint">
                <strong>Inventario:</strong> <a href="/api/inventario/">/api/inventario/</a>
                <ul>
                    <li>Movimientos: <a href="/api/inventario/movimientos/">/api/inventario/movimientos/</a></li>
                    <li>Alertas: <a href="/api/inventario/alertas/">/api/inventario/alertas/</a></li>
                </ul>
            </div>
            
            <div class="endpoint">
                <strong>Ventas:</strong> <a href="/api/ventas/">/api/ventas/</a>
                <ul>
                    <li>Clientes: <a href="/api/ventas/clientes/">/api/ventas/clientes/</a></li>
                    <li>Ventas: <a href="/api/ventas/ventas/">/api/ventas/ventas/</a></li>
                </ul>
            </div>
            
            <div class="endpoint">
                <strong>Admin:</strong> <a href="/admin/">/admin/</a>
                <p>Panel de administración de Django</p>
            </div>
            
            <h2>Frontend React:</h2>
            <p>El frontend está disponible en: <a href="http://localhost:3000">http://localhost:3000</a></p>
            
            <h2>Estado del Sistema:</h2>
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