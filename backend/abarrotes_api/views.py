from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.http import JsonResponse, HttpResponse
from django.utils import timezone

@api_view(['GET'])
def api_root(request):
    """
    Vista principal de la API que muestra los endpoints disponibles
    """
    # Si es una petición JSON o API, devolver JSON
    if 'application/json' in request.META.get('HTTP_ACCEPT', ''):
        return Response({
            'message': 'Bienvenido a la API de El Piñón - Hacienda Las Araucarias',
            'version': '2.0.0',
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
                'pedidos': {
                    'pedidos': '/api/pedidos/pedidos-online/',
                    'direcciones': '/api/pedidos/direcciones-entrega/',
                    'repartidores': '/api/pedidos/repartidores/',
                    'detalles': '/api/pedidos/detalles-pedido/',
                    'seguimiento': '/api/pedidos/seguimiento/',
                    'configuracion_delivery': '/api/pedidos/configuracion-delivery/',
                    'filtros': {
                        'por_estado': '/api/pedidos/pedidos-online/?estado=confirmado',
                        'por_estado_pago': '/api/pedidos/pedidos-online/?estado_pago=aprobado',
                        'por_fecha': '/api/pedidos/pedidos-online/?fecha_desde=2024-12-01',
                    },
                    'acciones': {
                        'cambiar_estado': '/api/pedidos/pedidos-online/{id}/cambiar_estado/',
                        'asignar_repartidor': '/api/pedidos/pedidos-online/{id}/asignar_repartidor/',
                        'calificar': '/api/pedidos/pedidos-online/{id}/calificar/',
                        'cancelar': '/api/pedidos/pedidos-online/{id}/cancelar/',
                    }
                },
                'pagos': {
                    'mercadopago': {
                        'crear_preferencia': '/api/pagos/mercadopago/create_preference/',
                        'verificar_pago': '/api/pagos/mercadopago/payment/{payment_id}/',
                        'verificar_pedido': '/api/pagos/mercadopago/verificar-pedido/{pedido_id}/',
                        'webhook': '/api/pagos/mercadopago/webhook/',
                        'diagnostico': '/api/pagos/mercadopago/diagnostico/',
                    },
                    'flow': {
                        'crear_pago': '/api/pagos/flow/crear/',
                        'confirmar_pago': '/api/pagos/flow/confirmar/',
                        'verificar_pedido': '/api/pagos/flow/verificar-pedido/{pedido_id}/',
                        'webhook': '/api/pagos/flow/webhook/',
                        'estado': '/api/pagos/flow/estado/',
                    }
                },
                'auth': {
                    'login': '/api/auth/login/',
                    'register': '/api/auth/register/',
                    'google': '/api/auth/google/',
                    'verify_email': '/api/auth/verificar-email/',
                    'profile': '/api/auth/perfil/',
                },
                'dashboard': {
                    'stats': '/api/dashboard/stats/',
                    'productos': '/api/dashboard/productos/',
                    'categorias': '/api/dashboard/categorias/',
                    'usuarios': '/api/dashboard/usuarios/',
                },
                'admin': '/admin/',
            },
            'features': {
                'pagos': {
                    'mercadopago': 'Integración completa con MercadoPago',
                    'flow': 'Integración completa con Flow.cl (Chile)',
                    'estados': ['pendiente', 'aprobado', 'rechazado', 'cancelado', 'reembolsado'],
                },
                'pedidos': {
                    'estados': ['pendiente', 'confirmado', 'preparando', 'listo', 'en_camino', 'entregado', 'cancelado'],
                    'seguimiento': 'Sistema completo de seguimiento de pedidos',
                    'delivery': 'Gestión de repartidores y rutas',
                },
                'auth': {
                    'email': 'Login con email y contraseña',
                    'google': 'Login con Google OAuth',
                    'perfiles': 'Gestión de perfiles de usuario',
                }
            },
            'documentation': {
                'sistema_pagos': 'Ver SISTEMA_PAGOS.md en la raíz del proyecto',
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
        <h1>🌲 El Piñón - Hacienda Las Araucarias</h1>
        
        <div class="status">
            ✅ API funcionando correctamente - v2.0.0
        </div>
        
        <h2>Endpoints Principales:</h2>
        
        <div class="section">
            <strong>🛒 Productos:</strong> <a href="/api/productos/">/api/productos/</a>
            <ul>
                <li>Categorías: <a href="/api/productos/categorias/">/api/productos/categorias/</a></li>
                <li>Proveedores: <a href="/api/productos/proveedores/">/api/productos/proveedores/</a></li>
                <li>Productos: <a href="/api/productos/productos/">/api/productos/productos/</a></li>
            </ul>
        </div>
        
        <div class="section">
            <strong>📦 Pedidos Online:</strong> <a href="/api/pedidos/">/api/pedidos/</a>
            <ul>
                <li>Pedidos: <a href="/api/pedidos/pedidos-online/">/api/pedidos/pedidos-online/</a></li>
                <li>Direcciones: <a href="/api/pedidos/direcciones-entrega/">/api/pedidos/direcciones-entrega/</a></li>
                <li>Repartidores: <a href="/api/pedidos/repartidores/">/api/pedidos/repartidores/</a></li>
                <li>Detalles: <a href="/api/pedidos/detalles-pedido/">/api/pedidos/detalles-pedido/</a></li>
                <li>Seguimiento: <a href="/api/pedidos/seguimiento/">/api/pedidos/seguimiento/</a></li>
                <li>Config Delivery: <a href="/api/pedidos/configuracion-delivery/">/api/pedidos/configuracion-delivery/</a></li>
                <li>Filtros:
                    <ul>
                        <li>Por estado: <code>?estado=confirmado</code></li>
                        <li>Por estado de pago: <code>?estado_pago=aprobado</code></li>
                        <li>Por fecha: <code>?fecha_desde=2024-12-01</code></li>
                    </ul>
                </li>
                <li>Acciones sobre pedidos:
                    <ul>
                        <li>Cambiar estado: <code>POST /api/pedidos/pedidos-online/{id}/cambiar_estado/</code></li>
                        <li>Asignar repartidor: <code>POST /api/pedidos/pedidos-online/{id}/asignar_repartidor/</code></li>
                        <li>Calificar: <code>POST /api/pedidos/pedidos-online/{id}/calificar/</code></li>
                        <li>Cancelar: <code>POST /api/pedidos/pedidos-online/{id}/cancelar/</code></li>
                    </ul>
                </li>
            </ul>
        </div>
        
        <div class="section">
            <strong>💳 Pagos:</strong> <a href="/api/pagos/">/api/pagos/</a>
            <ul>
                <li><strong>MercadoPago:</strong>
                    <ul>
                        <li>Crear preferencia: <code>/api/pagos/mercadopago/create_preference/</code></li>
                        <li>Verificar pedido: <code>/api/pagos/mercadopago/verificar-pedido/{id}/</code></li>
                        <li>Diagnóstico: <a href="/api/pagos/mercadopago/diagnostico/">/api/pagos/mercadopago/diagnostico/</a></li>
                    </ul>
                </li>
                <li><strong>Flow.cl (Chile):</strong>
                    <ul>
                        <li>Crear pago: <code>/api/pagos/flow/crear/</code></li>
                        <li>Verificar pedido: <code>/api/pagos/flow/verificar-pedido/{id}/</code></li>
                        <li>Estado: <a href="/api/pagos/flow/estado/">/api/pagos/flow/estado/</a></li>
                    </ul>
                </li>
                <li><strong>Estados de pago:</strong> pendiente, aprobado, rechazado, cancelado, reembolsado</li>
            </ul>
        </div>
        
        <div class="section">
            <strong>🔐 Autenticación:</strong> <a href="/api/auth/">/api/auth/</a>
            <ul>
                <li>Login: <code>/api/auth/login/</code></li>
                <li>Registro: <code>/api/auth/register/</code></li>
                <li>Google OAuth: <code>/api/auth/google/</code></li>
                <li>Perfil: <code>/api/auth/perfil/</code></li>
            </ul>
        </div>
        
        <div class="section">
            <strong>📊 Dashboard:</strong> <a href="/api/dashboard/">/api/dashboard/</a>
            <ul>
                <li>Estadísticas: <a href="/api/dashboard/stats/">/api/dashboard/stats/</a></li>
                <li>Productos: <a href="/api/dashboard/productos/">/api/dashboard/productos/</a></li>
                <li>Categorías: <a href="/api/dashboard/categorias/">/api/dashboard/categorias/</a></li>
                <li>Usuarios: <a href="/api/dashboard/usuarios/">/api/dashboard/usuarios/</a></li>
            </ul>
        </div>
        
        <div class="section">
            <strong>📦 Inventario:</strong> <a href="/api/inventario/">/api/inventario/</a>
            <ul>
                <li>Movimientos: <a href="/api/inventario/movimientos/">/api/inventario/movimientos/</a></li>
                <li>Alertas: <a href="/api/inventario/alertas/">/api/inventario/alertas/</a></li>
            </ul>
        </div>
        
        <div class="section">
            <strong>💰 Ventas:</strong> <a href="/api/ventas/">/api/ventas/</a>
            <ul>
                <li>Clientes: <a href="/api/ventas/clientes/">/api/ventas/clientes/</a></li>
                <li>Ventas: <a href="/api/ventas/ventas/">/api/ventas/ventas/</a></li>
            </ul>
        </div>
        
        <div class="section">
            <strong>⚙️ Admin:</strong> <a href="/admin/">/admin/</a>
            <p>Panel de administración de Django</p>
        </div>
        
        <h2>🚀 Nuevas Funcionalidades:</h2>
        <div class="section">
            <ul>
                <li>✅ Sistema completo de pedidos online con estados</li>
                <li>✅ Integración con MercadoPago (Latinoamérica)</li>
                <li>✅ Integración con Flow.cl (Chile)</li>
                <li>✅ Gestión de estados de pago (aprobado/rechazado/cancelado)</li>
                <li>✅ Seguimiento de pedidos en tiempo real</li>
                <li>✅ Sistema de delivery con repartidores</li>
                <li>✅ Autenticación con Google OAuth</li>
                <li>✅ Webhooks para pagos automáticos</li>
                <li>✅ Endpoints de verificación de pagos</li>
            </ul>
        </div>
        
        <h2>Frontend React:</h2>
        <div class="section">
            El frontend está disponible en: <a href="http://localhost:3000">http://localhost:3000</a>
        </div>
        
        <h2>Estado del Sistema:</h2>
        <div class="section">
            <ul>
                <li>✅ Django Backend: Activo</li>
                <li>✅ Base de datos: Configurada</li>
                <li>✅ API REST: Disponible</li>
                <li>✅ Pagos: MercadoPago + Flow</li>
                <li>✅ Autenticación: Email + Google</li>
                <li>✅ Pedidos Online: Activo</li>
                <li>✅ Webhooks: Configurados</li>
            </ul>
        </div>
        
        <h2>📖 Documentación:</h2>
        <div class="section">
            <p>Para documentación completa del sistema de pagos, consulta:</p>
            <ul>
                <li><strong>SISTEMA_PAGOS.md</strong> - Documentación completa de MercadoPago y Flow</li>
                <li><strong>API Endpoints</strong> - Accede a <a href="/api/">/api/</a> con <code>Accept: application/json</code></li>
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
        'message': 'El Piñón - Hacienda Las Araucarias',
        'description': 'Sistema de gestión y comercio electrónico',
        'version': '2.0.0',
        'api': '/api/',
        'admin': '/admin/',
        'status': 'active',
        'features': [
            'Pedidos Online',
            'Pagos: MercadoPago + Flow.cl',
            'Sistema de Delivery',
            'Gestión de Inventario',
            'Autenticación con Google'
        ]
    })


def health_check(request):
    """
    Health check endpoint para Railway y monitoreo
    """
    return JsonResponse({
        'status': 'healthy',
        'service': 'elpinon-api',
        'version': '2.0.0',
        'timestamp': timezone.now().isoformat(),
        'features': {
            'pagos': True,
            'pedidos': True,
            'delivery': True,
            'auth': True
        }
    })