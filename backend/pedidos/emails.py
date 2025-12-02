"""
Servicio de envío de correos electrónicos para notificaciones de pedidos
"""
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from django.template.loader import render_to_string
import logging
import socket

logger = logging.getLogger(__name__)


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

        # HTML del correo
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    line-height: 1.6;
                    color: #333;
                    max-width: 600px;
                    margin: 0 auto;
                    padding: 20px;
                    background-color: #f5f5f5;
                }}
                .container {{
                    background: white;
                    border-radius: 10px;
                    overflow: hidden;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                }}
                .header {{
                    background: linear-gradient(135deg, {info_estado['color']} 0%, {info_estado['color']}dd 100%);
                    color: white;
                    padding: 40px 30px;
                    text-align: center;
                }}
                .header .emoji {{
                    font-size: 60px;
                    margin-bottom: 15px;
                }}
                .header h1 {{
                    margin: 0;
                    font-size: 28px;
                    font-weight: 600;
                }}
                .header p {{
                    margin: 10px 0 0 0;
                    font-size: 16px;
                    opacity: 0.9;
                }}
                .content {{
                    padding: 30px;
                }}
                .greeting {{
                    font-size: 18px;
                    margin-bottom: 20px;
                    color: #2e5a33;
                }}
                .status-box {{
                    background: #f8f9fa;
                    padding: 20px;
                    border-radius: 8px;
                    margin: 20px 0;
                    border-left: 4px solid {info_estado['color']};
                }}
                .status-box p {{
                    margin: 5px 0;
                    font-size: 15px;
                }}
                .order-details {{
                    background: #fff;
                    border: 1px solid #e0e0e0;
                    border-radius: 8px;
                    padding: 20px;
                    margin: 20px 0;
                }}
                .order-details h3 {{
                    margin-top: 0;
                    color: #2e5a33;
                    font-size: 18px;
                }}
                .detail-row {{
                    display: flex;
                    justify-content: space-between;
                    padding: 10px 0;
                    border-bottom: 1px solid #f0f0f0;
                }}
                .detail-row:last-child {{
                    border-bottom: none;
                }}
                .detail-label {{
                    font-weight: 600;
                    color: #666;
                }}
                .detail-value {{
                    color: #333;
                }}
                .tracking-code {{
                    background: linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%);
                    color: white;
                    padding: 15px;
                    border-radius: 8px;
                    text-align: center;
                    margin: 20px 0;
                }}
                .tracking-code strong {{
                    font-size: 20px;
                    letter-spacing: 2px;
                }}
                .cta-button {{
                    display: inline-block;
                    background: linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%);
                    color: white !important;
                    padding: 15px 30px;
                    text-decoration: none;
                    border-radius: 8px;
                    margin: 20px 0;
                    font-weight: 600;
                    text-align: center;
                }}
                .footer {{
                    background: #f8f9fa;
                    padding: 20px;
                    text-align: center;
                    color: #666;
                    font-size: 14px;
                }}
                .footer a {{
                    color: #2e5a33;
                    text-decoration: none;
                }}
                .timeline {{
                    margin: 20px 0;
                }}
                .timeline-step {{
                    padding: 10px 0;
                    position: relative;
                    padding-left: 30px;
                }}
                .timeline-step::before {{
                    content: "";
                    position: absolute;
                    left: 8px;
                    top: 0;
                    bottom: 0;
                    width: 2px;
                    background: #e0e0e0;
                }}
                .timeline-step.active::before {{
                    background: {info_estado['color']};
                }}
                .timeline-step::after {{
                    content: "";
                    position: absolute;
                    left: 4px;
                    top: 15px;
                    width: 10px;
                    height: 10px;
                    border-radius: 50%;
                    background: #e0e0e0;
                    border: 2px solid white;
                }}
                .timeline-step.active::after {{
                    background: {info_estado['color']};
                }}
                .timeline-step:last-child::before {{
                    display: none;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <!-- Header -->
                <div class="header">
                    <div class="emoji">{info_estado['emoji']}</div>
                    <h1>{info_estado['titulo']}</h1>
                    <p>Pedido #{context['numero_pedido']}</p>
                </div>

                <!-- Content -->
                <div class="content">
                    <p class="greeting">Hola {context['cliente_nombre']},</p>
                    
                    <div class="status-box">
                        <p><strong>{info_estado['mensaje']}</strong></p>
                        <p>{info_estado['descripcion']}</p>
                    </div>

                    <!-- Código de Seguimiento -->
                    <div class="tracking-code">
                        <p style="margin: 0 0 5px 0; font-size: 14px;">Código de Seguimiento</p>
                        <strong>{context['codigo_seguimiento']}</strong>
                    </div>

                    <!-- Detalles del Pedido -->
                    <div class="order-details">
                        <h3>📦 Detalles del Pedido</h3>
                        <div class="detail-row">
                            <span class="detail-label">Número de Pedido:</span>
                            <span class="detail-value">#{context['numero_pedido']}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Total de Productos:</span>
                            <span class="detail-value">{context['items_count']} items</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Total a Pagar:</span>
                            <span class="detail-value" style="font-weight: bold; color: #2e5a33;">${context['total']}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Método de Pago:</span>
                            <span class="detail-value">{context['metodo_pago']}</span>
                        </div>
                        <div class="detail-row">
                            <span class="detail-label">Dirección de Entrega:</span>
                            <span class="detail-value">{context['direccion_entrega']}</span>
                        </div>
                    </div>

                    <!-- Timeline de Estados -->
                    <div class="order-details">
                        <h3>🔄 Estado del Pedido</h3>
                        <div class="timeline">
                            <div class="timeline-step {'active' if estado_actual in ['pendiente', 'confirmado', 'preparando', 'en_camino', 'entregado'] else ''}">
                                <strong>Pedido Recibido</strong>
                            </div>
                            <div class="timeline-step {'active' if estado_actual in ['confirmado', 'preparando', 'en_camino', 'entregado'] else ''}">
                                <strong>Confirmado</strong>
                            </div>
                            <div class="timeline-step {'active' if estado_actual in ['preparando', 'en_camino', 'entregado'] else ''}">
                                <strong>Preparando</strong>
                            </div>
                            <div class="timeline-step {'active' if estado_actual in ['en_camino', 'entregado'] else ''}">
                                <strong>En Camino</strong>
                            </div>
                            <div class="timeline-step {'active' if estado_actual == 'entregado' else ''}">
                                <strong>Entregado</strong>
                            </div>
                        </div>
                    </div>

                    <!-- CTA Button -->
                    <center>
                        <a href="{context['store_url']}/mi-cuenta/pedidos" class="cta-button">
                            Ver Detalles del Pedido
                        </a>
                    </center>

                    <p style="margin-top: 30px; color: #666; font-size: 14px;">
                        Si tienes alguna pregunta sobre tu pedido, no dudes en contactarnos.
                    </p>
                </div>

                <!-- Footer -->
                <div class="footer">
                    <p><strong>{context['store_name']}</strong></p>
                    <p>
                        <a href="{context['store_url']}">Visitar Tienda</a> | 
                        <a href="{context['store_url']}/contacto">Contacto</a>
                    </p>
                    <p style="margin-top: 10px; font-size: 12px; color: #999;">
                        Este es un correo automático, por favor no responder.
                    </p>
                </div>
            </div>
        </body>
        </html>
        """

        # Crear el correo
        print(f"Creando email...")
        print(f"Subject: {subject}")
        print(f"From: {settings.DEFAULT_FROM_EMAIL}")
        print(f"To: {email_cliente}")
        
        # Mostrar configuración SMTP para diagnóstico
        print(f"\n📧 Configuración SMTP:")
        print(f"  EMAIL_BACKEND: {settings.EMAIL_BACKEND}")
        print(f"  EMAIL_HOST: {settings.EMAIL_HOST}")
        print(f"  EMAIL_PORT: {settings.EMAIL_PORT}")
        print(f"  EMAIL_USE_TLS: {settings.EMAIL_USE_TLS}")
        print(f"  EMAIL_HOST_USER: {settings.EMAIL_HOST_USER}")
        print(f"  EMAIL_HOST_PASSWORD: {'***configurado***' if settings.EMAIL_HOST_PASSWORD else '❌ NO CONFIGURADO ❌'}")
        print(f"")
        
        email = EmailMultiAlternatives(
            subject=subject,
            body=f"Estado del pedido #{pedido.numero_pedido}: {info_estado['titulo']}",
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[email_cliente]
        )
        email.attach_alternative(html_content, "text/html")
        
        # Enviar el correo con captura de errores SMTP específicos
        print(f"Enviando email...")
        try:
            # Intentar envío con logging detallado
            print(f"  → Conectando a {settings.EMAIL_HOST}:{settings.EMAIL_PORT}...")
            
            # Usar conexión SMTP manual para mejor diagnóstico
            import smtplib
            from email.mime.multipart import MIMEMultipart
            from email.mime.text import MIMEText
            
            print(f"  → Creando conexión SMTP...")
            
            # Crear mensaje MIME
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = settings.DEFAULT_FROM_EMAIL
            msg['To'] = email_cliente
            
            # Adjuntar versión texto y HTML
            part1 = MIMEText(f"Estado del pedido #{pedido.numero_pedido}: {info_estado['titulo']}", 'plain')
            part2 = MIMEText(html_content, 'html')
            msg.attach(part1)
            msg.attach(part2)
            
            # Conectar con timeout
            print(f"  → Estableciendo conexión (timeout 30s)...")
            if settings.EMAIL_USE_TLS:
                server = smtplib.SMTP(settings.EMAIL_HOST, settings.EMAIL_PORT, timeout=30)
                print(f"  → Iniciando TLS...")
                server.starttls()
            else:
                server = smtplib.SMTP_SSL(settings.EMAIL_HOST, settings.EMAIL_PORT, timeout=30)
            
            print(f"  → Autenticando con {settings.EMAIL_HOST_USER}...")
            server.login(settings.EMAIL_HOST_USER, settings.EMAIL_HOST_PASSWORD)
            
            print(f"  → Enviando mensaje...")
            server.send_message(msg)
            
            print(f"  → Cerrando conexión...")
            server.quit()
            
            print(f"✅ Email enviado exitosamente a {email_cliente}")
            logger.info(f"Email de cambio de estado enviado para pedido {pedido.numero_pedido} a {email_cliente}")
            return True
            
        except smtplib.SMTPAuthenticationError as auth_error:
            print(f"\n❌ ERROR DE AUTENTICACIÓN SMTP:")
            print(f"  Código: {auth_error.smtp_code}")
            print(f"  Mensaje: {auth_error.smtp_error}")
            print(f"\n🔍 SOLUCIÓN:")
            print(f"  1. Verifica la contraseña de email en Hostinger")
            print(f"  2. Regenera la contraseña y actualiza EMAIL_HOST_PASSWORD en Railway")
            print(f"  3. Asegúrate de que la cuenta de email existe")
            raise
            
        except smtplib.SMTPConnectError as conn_error:
            print(f"\n❌ ERROR DE CONEXIÓN SMTP:")
            print(f"  No se puede conectar a {settings.EMAIL_HOST}:{settings.EMAIL_PORT}")
            print(f"\n🔍 SOLUCIÓN:")
            print(f"  1. Verifica que el servidor SMTP de Hostinger esté activo")
            print(f"  2. Prueba cambiar EMAIL_PORT a 465 con SSL")
            print(f"  3. Verifica que Railway no bloquee el puerto")
            raise
            
        except smtplib.SMTPException as smtp_error:
            print(f"\n❌ ERROR SMTP:")
            print(f"  Tipo: {type(smtp_error).__name__}")
            print(f"  Mensaje: {str(smtp_error)}")
            raise
            
        except socket.timeout:
            print(f"\n❌ TIMEOUT:")
            print(f"  La conexión tardó más de 30 segundos")
            print(f"\n🔍 POSIBLES CAUSAS:")
            print(f"  1. El servidor SMTP está muy lento")
            print(f"  2. Railway o Hostinger están bloqueando la conexión")
            print(f"  3. Problema de red temporal")
            raise
            
        except Exception as smtp_error:
            print(f"\n❌ ERROR SMTP al intentar enviar:")
            print(f"  Tipo: {type(smtp_error).__name__}")
            print(f"  Mensaje: {str(smtp_error)}")
            
            # Errores comunes y sus soluciones
            error_str = str(smtp_error).lower()
            if 'authentication' in error_str or '535' in error_str:
                print(f"\n🔍 DIAGNÓSTICO: Error de autenticación SMTP")
                print(f"  ⚠️  El servidor rechazó las credenciales")
                print(f"  ✅ Verifica que EMAIL_HOST_PASSWORD esté correcto en Railway")
                print(f"  ✅ Verifica que EMAIL_HOST_USER sea: {settings.EMAIL_HOST_USER}")
            elif 'connection' in error_str or 'timeout' in error_str:
                print(f"\n🔍 DIAGNÓSTICO: Error de conexión")
                print(f"  ⚠️  No se puede conectar a {settings.EMAIL_HOST}:{settings.EMAIL_PORT}")
                print(f"  ✅ Verifica EMAIL_HOST y EMAIL_PORT en Railway")
            elif 'password' in error_str:
                print(f"\n🔍 DIAGNÓSTICO: Problema con la contraseña")
                print(f"  ⚠️  EMAIL_HOST_PASSWORD puede estar vacío o incorrecto")
                print(f"  ✅ Configura EMAIL_HOST_PASSWORD en Railway")
            
            import traceback
            traceback.print_exc()
            raise  # Re-lanzar para que el except exterior lo capture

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
