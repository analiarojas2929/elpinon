"""
Servicio de envío de correos electrónicos para notificaciones de pedidos
Usa SendGrid API HTTP (no SMTP) para evitar bloqueos de firewall en Railway
"""
from django.conf import settings
import logging
import requests
import os

logger = logging.getLogger(__name__)

# API Key de SendGrid
SENDGRID_API_KEY = os.getenv('SENDGRID_API_KEY', '')


def formatear_clp(valor):
    """
    Formatea un valor a pesos chilenos (CLP) sin decimales
    Ejemplo: 1500.00 -> $1.500
    """
    try:
        # Convertir a entero para quitar decimales
        valor_int = int(float(valor))
        # Formatear con separador de miles (punto)
        return f"${valor_int:,}".replace(',', '.')
    except (ValueError, TypeError):
        return f"${valor}"


def enviar_con_sendgrid_api(to_email, subject, html_content, text_content=None):
    """
    Envía email usando la API HTTP de SendGrid (no SMTP)
    Esto evita problemas de firewall en Railway
    """
    if not SENDGRID_API_KEY:
        print("❌ SENDGRID_API_KEY no está configurado")
        return False
    
    url = "https://api.sendgrid.com/v3/mail/send"
    
    headers = {
        "Authorization": f"Bearer {SENDGRID_API_KEY}",
        "Content-Type": "application/json"
    }
    
    from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'El Piñón <admin@elpinon.almacenlocal.com>')
    
    # Parsear el from_email si tiene formato "Nombre <email>"
    if '<' in from_email and '>' in from_email:
        from_name = from_email.split('<')[0].strip()
        from_addr = from_email.split('<')[1].replace('>', '').strip()
    else:
        from_name = "El Piñón"
        from_addr = from_email
    
    data = {
        "personalizations": [
            {
                "to": [{"email": to_email}],
                "subject": subject
            }
        ],
        "from": {
            "email": from_addr,
            "name": from_name
        },
        "content": [
            {
                "type": "text/plain",
                "value": text_content or "Ver este email en un cliente que soporte HTML"
            },
            {
                "type": "text/html",
                "value": html_content
            }
        ]
    }
    
    try:
        print(f"  → Enviando via SendGrid API...")
        response = requests.post(url, json=data, headers=headers, timeout=30)
        
        if response.status_code in [200, 201, 202]:
            print(f"✅ Email enviado exitosamente via SendGrid API")
            return True
        else:
            print(f"❌ Error SendGrid API: {response.status_code}")
            print(f"   Respuesta: {response.text}")
            return False
            
    except requests.exceptions.Timeout:
        print(f"❌ Timeout al conectar con SendGrid API")
        return False
    except Exception as e:
        print(f"❌ Error al enviar via SendGrid API: {str(e)}")
        return False


def enviar_email_cambio_estado(pedido):
    """
    Envía un correo al cliente cuando cambia el estado de su pedido
    """
    try:
        # Protección: si se llama con None, salir limpiamente
        if pedido is None:
            logger.warning("enviar_email_cambio_estado llamado con pedido=None")
            print("⚠️ enviar_email_cambio_estado: pedido es None, abortando.")
            return False
        # Log para debugging
        print(f"=== INICIANDO ENVÍO DE EMAIL ===")
        print(f"Pedido: {pedido.numero_pedido}")
        print(f"Estado actual: {pedido.estado}")
        
        # Obtener el email del cliente
        email_cliente = pedido.cliente.email if pedido.cliente else None
        
        print(f"Email del cliente: {email_cliente}")
        
        if not email_cliente:
            logger.warning(f"Pedido {pedido.numero_pedido} no tiene email de cliente")
            print(f"❌ ERROR: Pedido {pedido.numero_pedido} no tiene email de cliente")
            return False

        # Mapear estados a mensajes amigables
        estados_info = {
            'pendiente': {
                'titulo': 'Pedido Recibido',
                'mensaje': 'Hemos recibido tu pedido y lo estamos procesando.',
                'color': '#ff8f00',
                'emoji': '📋',
                'descripcion': 'Tu pedido ha sido registrado correctamente y pronto será confirmado.'
            },
            'confirmado': {
                'titulo': 'Pedido Confirmado',
                'mensaje': 'Tu pedido ha sido confirmado y pronto comenzaremos a prepararlo.',
                'color': '#1976d2',
                'emoji': '✅',
                'descripcion': 'Hemos confirmado tu pedido y verificado todos los productos.'
            },
            'preparando': {
                'titulo': 'Preparando tu Pedido',
                'mensaje': 'Estamos preparando cuidadosamente tu pedido.',
                'color': '#9c27b0',
                'emoji': '📦',
                'descripcion': 'Nuestro equipo está seleccionando y empacando tus productos.'
            },
            'en_camino': {
                'titulo': 'Pedido En Camino',
                'mensaje': '¡Tu pedido está en camino!',
                'color': '#2196f3',
                'emoji': '🚚',
                'descripcion': 'El repartidor está en camino a tu dirección.'
            },
            'entregado': {
                'titulo': 'Pedido Entregado',
                'mensaje': '¡Tu pedido ha sido entregado exitosamente!',
                'color': '#4caf50',
                'emoji': '🎉',
                'descripcion': 'Esperamos que disfrutes tus productos. ¡Gracias por tu compra!'
            },
            'cancelado': {
                'titulo': 'Pedido Cancelado',
                'mensaje': 'Tu pedido ha sido cancelado.',
                'color': '#f44336',
                'emoji': '❌',
                'descripcion': 'Si tienes dudas, contáctanos.'
            }
        }

        estado_actual = pedido.estado
        info_estado = estados_info.get(estado_actual, estados_info['pendiente'])

        # Obtener dirección de entrega
        direccion = pedido.direccion_entrega
        direccion_completa = f"{direccion.direccion_linea1}, {direccion.ciudad}" if direccion else "No especificada"

        # Construir nombre del cliente de forma segura
        cliente_nombre = None
        try:
            if pedido.cliente:
                # El modelo Cliente tiene campos `nombre` y `apellido`
                nombre = getattr(pedido.cliente, 'nombre', None)
                apellido = getattr(pedido.cliente, 'apellido', None)
                if nombre and apellido:
                    cliente_nombre = f"{nombre} {apellido}"
                elif nombre:
                    cliente_nombre = nombre
                else:
                    # Fallback al email
                    cliente_nombre = getattr(pedido.cliente, 'email', None) or 'Cliente'
            else:
                cliente_nombre = 'Cliente'
        except Exception:
            cliente_nombre = getattr(pedido.cliente, 'email', 'Cliente') if pedido.cliente else 'Cliente'

        # Contexto para el template
        context = {
            'pedido': pedido,
            'cliente_nombre': cliente_nombre,
            'numero_pedido': pedido.numero_pedido,
            'estado_titulo': info_estado['titulo'],
            'estado_mensaje': info_estado['mensaje'],
            'estado_color': info_estado['color'],
            'estado_emoji': info_estado['emoji'],
            'estado_descripcion': info_estado['descripcion'],
            'direccion_entrega': direccion_completa,
            'total': pedido.total,
            'items_count': pedido.items.count(),
            'metodo_pago': pedido.get_metodo_pago_display(),
            'store_name': getattr(settings, 'STORE_NAME', 'El Piñón'),
            'store_url': getattr(settings, 'STORE_URL', 'https://elpinon.almacenlocal.com'),
            'codigo_seguimiento': pedido.codigo_seguimiento,
        }

        # Asunto del correo
        subject = f"{info_estado['emoji']} {info_estado['titulo']} - Pedido #{pedido.numero_pedido}"

        # Generar filas de items para la tabla de productos
        items_html = ""
        for item in pedido.items.all():
            producto_nombre = item.producto.nombre if item.producto else "Producto"
            precio_unitario = item.precio_unitario
            cantidad = item.cantidad
            subtotal = item.precio_total  # El modelo usa precio_total, no subtotal
            items_html += f"""
                <tr>
                    <td style="padding: 12px 15px; border-bottom: 1px solid #eee; font-size: 14px;">{producto_nombre}</td>
                    <td style="padding: 12px 15px; border-bottom: 1px solid #eee; text-align: center; font-size: 14px;">{cantidad}</td>
                    <td style="padding: 12px 15px; border-bottom: 1px solid #eee; text-align: right; font-size: 14px;">{formatear_clp(precio_unitario)}</td>
                    <td style="padding: 12px 15px; border-bottom: 1px solid #eee; text-align: right; font-weight: 600; font-size: 14px;">{formatear_clp(subtotal)}</td>
                </tr>
            """

        # HTML del correo - Diseño Premium con soporte Dark Mode
        html_content = f"""
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <meta name="color-scheme" content="light dark">
            <meta name="supported-color-schemes" content="light dark">
            <title>{info_estado['titulo']} - El Piñón</title>
            <style>
                /* Soporte para modo oscuro */
                :root {{
                    color-scheme: light dark;
                    supported-color-schemes: light dark;
                }}
                
                /* Modo claro (por defecto) */
                .email-body {{
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                }}
                .main-container {{
                    background: #ffffff;
                }}
                .content-text {{
                    color: #1a1a2e;
                }}
                .content-secondary {{
                    color: #666666;
                }}
                .info-box {{
                    background: linear-gradient(135deg, #f8fffe 0%, #f0f9f4 100%);
                }}
                .detail-box {{
                    background: #f8f9fa;
                }}
                .table-header {{
                    background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
                }}
                .table-row {{
                    border-bottom: 1px solid #eee;
                }}
                .timeline-inactive {{
                    background: #e0e0e0;
                }}
                
                /* Modo oscuro */
                @media (prefers-color-scheme: dark) {{
                    .email-body {{
                        background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%) !important;
                    }}
                    .main-container {{
                        background: #1e1e2e !important;
                    }}
                    .content-text {{
                        color: #ffffff !important;
                    }}
                    .content-secondary {{
                        color: #b0b0b0 !important;
                    }}
                    .info-box {{
                        background: linear-gradient(135deg, #252538 0%, #1e2a3a 100%) !important;
                    }}
                    .detail-box {{
                        background: #252538 !important;
                    }}
                    .table-header {{
                        background: linear-gradient(135deg, #252538 0%, #1e2a3a 100%) !important;
                    }}
                    .table-row {{
                        border-bottom: 1px solid #3a3a4a !important;
                    }}
                    .table-row td {{
                        color: #e0e0e0 !important;
                    }}
                    .timeline-inactive {{
                        background: #3a3a4a !important;
                    }}
                }}
            </style>
        </head>
        <body class="email-body" style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
            
            <!--[if mso]>
            <style type="text/css">
                body, table, td {{font-family: Arial, Helvetica, sans-serif !important;}}
            </style>
            <![endif]-->
            
            <!-- Wrapper -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="min-height: 100vh;">
                <tr>
                    <td align="center" style="padding: 40px 20px;">
                        
                        <!-- Main Container -->
                        <table role="presentation" class="main-container" width="600" cellspacing="0" cellpadding="0" style="max-width: 600px; width: 100%; background: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);">
                            
                            <!-- Header con Logo -->
                            <tr>
                                <td style="background: linear-gradient(135deg, #2e5a33 0%, #4a7c59 50%, #6b9b74 100%); padding: 30px 40px; text-align: center;">
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                        <tr>
                                            <td align="center">
                                                <!-- Logo/Nombre de la tienda -->
                                                <div style="display: inline-block; background: rgba(255,255,255,0.15); padding: 12px 25px; border-radius: 50px; margin-bottom: 15px;">
                                                    <span style="color: #ffffff; font-size: 24px; font-weight: 700; letter-spacing: 1px;">🌲 El Piñón</span>
                                                </div>
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                            
                            <!-- Estado Banner -->
                            <tr>
                                <td style="background: {info_estado['color']}; padding: 40px 40px 50px;">
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                        <tr>
                                            <td align="center">
                                                <!-- Emoji grande animado -->
                                                <div style="font-size: 72px; margin-bottom: 20px; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.2));">
                                                    {info_estado['emoji']}
                                                </div>
                                                <!-- Título del estado -->
                                                <h1 style="color: #ffffff; font-size: 32px; font-weight: 700; margin: 0 0 10px 0; text-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                                                    {info_estado['titulo']}
                                                </h1>
                                                <!-- Mensaje -->
                                                <p style="color: rgba(255,255,255,0.9); font-size: 16px; margin: 0; font-weight: 400;">
                                                    {info_estado['mensaje']}
                                                </p>
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                            
                            <!-- Código de Seguimiento (destacado) -->
                            <tr>
                                <td style="padding: 0 40px;">
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top: -30px;">
                                        <tr>
                                            <td style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); border-radius: 16px; padding: 25px; text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,0.15);">
                                                <p style="color: rgba(255,255,255,0.7); font-size: 12px; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 8px 0;">
                                                    Código de Seguimiento
                                                </p>
                                                <p style="color: #ffffff; font-size: 22px; font-weight: 700; letter-spacing: 3px; margin: 0; font-family: 'Courier New', monospace;">
                                                    {context['codigo_seguimiento']}
                                                </p>
                                            </td>
                                        </tr>
                                    </table>
                                </td>
                            </tr>
                            
                            <!-- Contenido principal -->
                            <tr>
                                <td style="padding: 35px 40px;">
                                    
                                    <!-- Saludo -->
                                    <p class="content-text" style="font-size: 18px; color: #1a1a2e; margin: 0 0 25px 0;">
                                        Hola <strong style="color: #2e5a33;">{context['cliente_nombre']}</strong> 👋
                                    </p>
                                    
                                    <!-- Descripción del estado -->
                                    <div class="info-box" style="background: linear-gradient(135deg, #f8fffe 0%, #f0f9f4 100%); border-radius: 12px; padding: 20px; margin-bottom: 30px; border-left: 4px solid {info_estado['color']};">
                                        <p class="content-text" style="color: #333; font-size: 15px; line-height: 1.6; margin: 0;">
                                            {info_estado['descripcion']}
                                        </p>
                                    </div>
                                    
                                    <!-- Timeline de Estados -->
                                    <div style="margin-bottom: 30px;">
                                        <h3 class="content-text" style="color: #1a1a2e; font-size: 16px; font-weight: 600; margin: 0 0 20px 0;">
                                            <span style="margin-right: 8px;">📍</span> Seguimiento del Pedido
                                        </h3>
                                        
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                            <tr>
                                                <!-- Paso 1: Recibido -->
                                                <td width="20%" align="center" style="padding: 0 5px;">
                                                    <div style="width: 40px; height: 40px; border-radius: 50%; background: {'linear-gradient(135deg, #4CAF50, #45a049)' if estado_actual in ['pendiente', 'confirmado', 'preparando', 'en_camino', 'entregado'] else '#e0e0e0'}; margin: 0 auto 8px; display: flex; align-items: center; justify-content: center;">
                                                        <span style="color: white; font-size: 16px;">{'✓' if estado_actual in ['pendiente', 'confirmado', 'preparando', 'en_camino', 'entregado'] else '1'}</span>
                                                    </div>
                                                    <p class="content-secondary" style="font-size: 11px; color: {'#4CAF50' if estado_actual in ['pendiente', 'confirmado', 'preparando', 'en_camino', 'entregado'] else '#999'}; margin: 0; font-weight: {'600' if estado_actual == 'pendiente' else '400'};">Recibido</p>
                                                </td>
                                                <!-- Línea conectora -->
                                                <td width="5%" style="padding-bottom: 20px;">
                                                    <div class="{'timeline-active' if estado_actual in ['confirmado', 'preparando', 'en_camino', 'entregado'] else 'timeline-inactive'}" style="height: 3px; background: {'#4CAF50' if estado_actual in ['confirmado', 'preparando', 'en_camino', 'entregado'] else '#e0e0e0'}; border-radius: 2px;"></div>
                                                </td>
                                                <!-- Paso 2: Confirmado -->
                                                <td width="20%" align="center" style="padding: 0 5px;">
                                                    <div style="width: 40px; height: 40px; border-radius: 50%; background: {'linear-gradient(135deg, #2196F3, #1976D2)' if estado_actual in ['confirmado', 'preparando', 'en_camino', 'entregado'] else '#e0e0e0'}; margin: 0 auto 8px;">
                                                        <span style="color: white; font-size: 16px; line-height: 40px;">{'✓' if estado_actual in ['confirmado', 'preparando', 'en_camino', 'entregado'] else '2'}</span>
                                                    </div>
                                                    <p class="content-secondary" style="font-size: 11px; color: {'#2196F3' if estado_actual in ['confirmado', 'preparando', 'en_camino', 'entregado'] else '#999'}; margin: 0; font-weight: {'600' if estado_actual == 'confirmado' else '400'};">Confirmado</p>
                                                </td>
                                                <!-- Línea conectora -->
                                                <td width="5%" style="padding-bottom: 20px;">
                                                    <div class="{'timeline-active' if estado_actual in ['preparando', 'en_camino', 'entregado'] else 'timeline-inactive'}" style="height: 3px; background: {'#9C27B0' if estado_actual in ['preparando', 'en_camino', 'entregado'] else '#e0e0e0'}; border-radius: 2px;"></div>
                                                </td>
                                                <!-- Paso 3: Preparando -->
                                                <td width="20%" align="center" style="padding: 0 5px;">
                                                    <div style="width: 40px; height: 40px; border-radius: 50%; background: {'linear-gradient(135deg, #9C27B0, #7B1FA2)' if estado_actual in ['preparando', 'en_camino', 'entregado'] else '#e0e0e0'}; margin: 0 auto 8px;">
                                                        <span style="color: white; font-size: 16px; line-height: 40px;">{'✓' if estado_actual in ['preparando', 'en_camino', 'entregado'] else '3'}</span>
                                                    </div>
                                                    <p class="content-secondary" style="font-size: 11px; color: {'#9C27B0' if estado_actual in ['preparando', 'en_camino', 'entregado'] else '#999'}; margin: 0; font-weight: {'600' if estado_actual == 'preparando' else '400'};">Preparando</p>
                                                </td>
                                                <!-- Línea conectora -->
                                                <td width="5%" style="padding-bottom: 20px;">
                                                    <div class="{'timeline-active' if estado_actual in ['en_camino', 'entregado'] else 'timeline-inactive'}" style="height: 3px; background: {'#FF9800' if estado_actual in ['en_camino', 'entregado'] else '#e0e0e0'}; border-radius: 2px;"></div>
                                                </td>
                                                <!-- Paso 4: En Camino -->
                                                <td width="20%" align="center" style="padding: 0 5px;">
                                                    <div style="width: 40px; height: 40px; border-radius: 50%; background: {'linear-gradient(135deg, #FF9800, #F57C00)' if estado_actual in ['en_camino', 'entregado'] else '#e0e0e0'}; margin: 0 auto 8px;">
                                                        <span style="color: white; font-size: 16px; line-height: 40px;">{'🚚' if estado_actual in ['en_camino', 'entregado'] else '4'}</span>
                                                    </div>
                                                    <p class="content-secondary" style="font-size: 11px; color: {'#FF9800' if estado_actual in ['en_camino', 'entregado'] else '#999'}; margin: 0; font-weight: {'600' if estado_actual == 'en_camino' else '400'};">En Camino</p>
                                                </td>
                                                <!-- Línea conectora -->
                                                <td width="5%" style="padding-bottom: 20px;">
                                                    <div class="{'timeline-active' if estado_actual == 'entregado' else 'timeline-inactive'}" style="height: 3px; background: {'#4CAF50' if estado_actual == 'entregado' else '#e0e0e0'}; border-radius: 2px;"></div>
                                                </td>
                                                <!-- Paso 5: Entregado -->
                                                <td width="20%" align="center" style="padding: 0 5px;">
                                                    <div style="width: 40px; height: 40px; border-radius: 50%; background: {'linear-gradient(135deg, #4CAF50, #388E3C)' if estado_actual == 'entregado' else '#e0e0e0'}; margin: 0 auto 8px;">
                                                        <span style="color: white; font-size: 16px; line-height: 40px;">{'🎉' if estado_actual == 'entregado' else '5'}</span>
                                                    </div>
                                                    <p class="content-secondary" style="font-size: 11px; color: {'#4CAF50' if estado_actual == 'entregado' else '#999'}; margin: 0; font-weight: {'600' if estado_actual == 'entregado' else '400'};">Entregado</p>
                                                </td>
                                            </tr>
                                        </table>
                                    </div>
                                    
                                    <!-- Productos del Pedido -->
                                    <div style="margin-bottom: 30px;">
                                        <h3 class="content-text" style="color: #1a1a2e; font-size: 16px; font-weight: 600; margin: 0 0 15px 0;">
                                            <span style="margin-right: 8px;">🛒</span> Productos en tu Pedido
                                        </h3>
                                        
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border: 1px solid #e8e8e8; border-radius: 12px; overflow: hidden;">
                                            <thead>
                                                <tr class="table-header" style="background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);">
                                                    <th style="padding: 12px 15px; text-align: left; font-size: 12px; font-weight: 600; color: #666; text-transform: uppercase; letter-spacing: 0.5px;">Producto</th>
                                                    <th style="padding: 12px 15px; text-align: center; font-size: 12px; font-weight: 600; color: #666; text-transform: uppercase; letter-spacing: 0.5px;">Cant.</th>
                                                    <th style="padding: 12px 15px; text-align: right; font-size: 12px; font-weight: 600; color: #666; text-transform: uppercase; letter-spacing: 0.5px;">Precio</th>
                                                    <th style="padding: 12px 15px; text-align: right; font-size: 12px; font-weight: 600; color: #666; text-transform: uppercase; letter-spacing: 0.5px;">Subtotal</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {items_html}
                                            </tbody>
                                            <tfoot>
                                                <tr style="background: linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%);">
                                                    <td colspan="3" style="padding: 15px; text-align: right; color: #ffffff; font-size: 16px; font-weight: 600;">Total a Pagar:</td>
                                                    <td style="padding: 15px; text-align: right; color: #ffffff; font-size: 20px; font-weight: 700;">{formatear_clp(context['total'])}</td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                    
                                    <!-- Info de entrega -->
                                    <div class="detail-box" style="background: #f8f9fa; border-radius: 12px; padding: 20px; margin-bottom: 25px;">
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                            <tr>
                                                <td width="50%" style="padding-right: 10px; vertical-align: top;">
                                                    <p class="content-secondary" style="color: #999; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 5px 0;">📍 Dirección de Entrega</p>
                                                    <p class="content-text" style="color: #333; font-size: 14px; margin: 0; font-weight: 500;">{context['direccion_entrega']}</p>
                                                </td>
                                                <td width="50%" style="padding-left: 10px; vertical-align: top;">
                                                    <p class="content-secondary" style="color: #999; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; margin: 0 0 5px 0;">💳 Método de Pago</p>
                                                    <p class="content-text" style="color: #333; font-size: 14px; margin: 0; font-weight: 500;">{context['metodo_pago']}</p>
                                                </td>
                                            </tr>
                                        </table>
                                    </div>
                                    
                                    <!-- CTA Button -->
                                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                        <tr>
                                            <td align="center">
                                                <a href="{context['store_url']}/mi-cuenta/pedidos" style="display: inline-block; background: linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 50px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 15px rgba(46, 90, 51, 0.3); transition: all 0.3s ease;">
                                                    Ver Detalles del Pedido →
                                                </a>
                                            </td>
                                        </tr>
                                    </table>
                                    
                                </td>
                            </tr>
                            
                            <!-- Footer -->
                            <tr>
                                <td style="background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%); padding: 35px 40px; text-align: center;">
                                    <!-- Logo footer -->
                                    <p style="color: #ffffff; font-size: 20px; font-weight: 700; margin: 0 0 15px 0;">
                                        🌲 El Piñón
                                    </p>
                                    <p style="color: rgba(255,255,255,0.6); font-size: 14px; margin: 0 0 20px 0;">
                                        Tu tienda de confianza
                                    </p>
                                    
                                    <!-- Links -->
                                    <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 0 auto;">
                                        <tr>
                                            <td style="padding: 0 10px;">
                                                <a href="{context['store_url']}" style="color: rgba(255,255,255,0.8); text-decoration: none; font-size: 13px;">Visitar Tienda</a>
                                            </td>
                                            <td style="color: rgba(255,255,255,0.3);">|</td>
                                            <td style="padding: 0 10px;">
                                                <a href="{context['store_url']}/contacto" style="color: rgba(255,255,255,0.8); text-decoration: none; font-size: 13px;">Contacto</a>
                                            </td>
                                            <td style="color: rgba(255,255,255,0.3);">|</td>
                                            <td style="padding: 0 10px;">
                                                <a href="{context['store_url']}/mi-cuenta" style="color: rgba(255,255,255,0.8); text-decoration: none; font-size: 13px;">Mi Cuenta</a>
                                            </td>
                                        </tr>
                                    </table>
                                    
                                    <p style="color: rgba(255,255,255,0.4); font-size: 11px; margin: 25px 0 0 0;">
                                        Este es un correo automático. Por favor no responder.<br>
                                        © 2025 El Piñón. Todos los derechos reservados.
                                    </p>
                                </td>
                            </tr>
                            
                        </table>
                        
                    </td>
                </tr>
            </table>
            
        </body>
        </html>
        """

        # Crear el correo
        print(f"Creando email...")
        print(f"Subject: {subject}")
        print(f"From: {settings.DEFAULT_FROM_EMAIL}")
        print(f"To: {email_cliente}")
        
        # Usar SendGrid API HTTP (evita bloqueos de firewall)
        print(f"\n📧 Usando SendGrid API HTTP...")
        print(f"  SENDGRID_API_KEY: {'***configurado***' if SENDGRID_API_KEY else '❌ NO CONFIGURADO ❌'}")
        
        text_content = f"""
Estado del pedido #{pedido.numero_pedido}: {info_estado['titulo']}

Hola {context['cliente_nombre']},

{info_estado['mensaje']}
{info_estado['descripcion']}

Código de Seguimiento: {context['codigo_seguimiento']}

Detalles del Pedido:
- Número: #{context['numero_pedido']}
- Total: {formatear_clp(context['total'])}
- Método de Pago: {context['metodo_pago']}
- Dirección: {context['direccion_entrega']}

Ver detalles en: {context['store_url']}/mi-cuenta/pedidos

Gracias por tu compra,
El Piñón
        """
        
        resultado = enviar_con_sendgrid_api(
            to_email=email_cliente,
            subject=subject,
            html_content=html_content,
            text_content=text_content
        )
        
        if resultado:
            logger.info(f"Email de cambio de estado enviado para pedido {pedido.numero_pedido} a {email_cliente}")
            return True
        else:
            logger.error(f"Error al enviar email para pedido {pedido.numero_pedido}")
            return False

    except Exception as e:
        print(f"\n❌ ERROR GENERAL al enviar email: {str(e)}")
        print(f"Tipo de error: {type(e).__name__}")
        import traceback
        traceback.print_exc()
        logger.error(f"Error al enviar email de cambio de estado para pedido {pedido.numero_pedido}: {str(e)}")
        return False


def enviar_email_nuevo_pedido(pedido):
    """
    Envía un correo de confirmación cuando se crea un nuevo pedido
    """
    return enviar_email_cambio_estado(pedido)
