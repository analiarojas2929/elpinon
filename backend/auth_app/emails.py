"""
Servicio de envío de correos electrónicos para auth_app
"""
from django.core.mail import send_mail, EmailMultiAlternatives
from django.template.loader import render_to_string
from django.utils.html import strip_tags
from django.conf import settings
import logging
import os

logger = logging.getLogger(__name__)


def send_email_sendgrid(to_email, subject, html_content, text_content=None):
    """
    Envía un email usando la API nativa de SendGrid (más rápida que SMTP)
    """
    try:
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail, Email, To, Content
        
        api_key = os.getenv('SENDGRID_API_KEY', '')
        if not api_key:
            print("❌ SENDGRID_API_KEY no está configurada")
            return False
        
        from_email = settings.DEFAULT_FROM_EMAIL
        
        message = Mail(
            from_email=from_email,
            to_emails=to_email,
            subject=subject,
            html_content=html_content
        )
        
        if text_content:
            message.add_content(Content("text/plain", text_content))
        
        sg = SendGridAPIClient(api_key)
        response = sg.send(message)
        
        print(f"✅ Email enviado via SendGrid API. Status: {response.status_code}")
        return response.status_code == 202
        
    except ImportError:
        print("⚠️ Librería sendgrid no instalada, usando SMTP...")
        return None
    except Exception as e:
        print(f"❌ Error SendGrid API: {str(e)}")
        return False


def send_welcome_email(user):
    """
    Envía un correo de bienvenida al usuario recién registrado
    """
    try:
        subject = f'¡Bienvenido/a a {settings.STORE_NAME}! 🌲'
        
        # Contexto para el template
        context = {
            'user': user,
            'nombre': user.first_name or user.username,
            'store_name': settings.STORE_NAME,
            'store_url': getattr(settings, 'STORE_URL', 'https://elpinon.almacenlocal.com'),
        }
        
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
                }}
                .header {{
                    background: linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%);
                    color: white;
                    padding: 30px;
                    text-align: center;
                    border-radius: 10px 10px 0 0;
                }}
                .header h1 {{
                    margin: 0;
                    font-size: 28px;
                }}
                .header .emoji {{
                    font-size: 50px;
                    margin-bottom: 10px;
                }}
                .content {{
                    background: #fff;
                    padding: 30px;
                    border: 1px solid #e0e0e0;
                    border-top: none;
                }}
                .welcome-text {{
                    font-size: 18px;
                    color: #2e5a33;
                    margin-bottom: 20px;
                }}
                .benefits {{
                    background: #f8f9fa;
                    padding: 20px;
                    border-radius: 8px;
                    margin: 20px 0;
                }}
                .benefits h3 {{
                    color: #2e5a33;
                    margin-top: 0;
                }}
                .benefits ul {{
                    list-style: none;
                    padding: 0;
                }}
                .benefits li {{
                    padding: 8px 0;
                    border-bottom: 1px solid #e9ecef;
                }}
                .benefits li:last-child {{
                    border-bottom: none;
                }}
                .benefits li::before {{
                    content: "✓ ";
                    color: #2e5a33;
                    font-weight: bold;
                }}
                .cta-button {{
                    display: inline-block;
                    background: linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%);
                    color: white !important;
                    padding: 15px 30px;
                    text-decoration: none;
                    border-radius: 8px;
                    font-weight: bold;
                    margin: 20px 0;
                }}
                .footer {{
                    background: #f8f9fa;
                    padding: 20px;
                    text-align: center;
                    font-size: 12px;
                    color: #666;
                    border-radius: 0 0 10px 10px;
                    border: 1px solid #e0e0e0;
                    border-top: none;
                }}
                .social-links {{
                    margin: 15px 0;
                }}
                .social-links a {{
                    margin: 0 10px;
                    color: #2e5a33;
                    text-decoration: none;
                }}
            </style>
        </head>
        <body>
            <div class="header">
                <div class="emoji">🌲</div>
                <h1>¡Bienvenido/a a El Piñón!</h1>
                <p>Hacienda Las Araucarias</p>
            </div>
            
            <div class="content">
                <p class="welcome-text">
                    ¡Hola <strong>{context['nombre']}</strong>! 👋
                </p>
                
                <p>
                    Gracias por registrarte en <strong>{settings.STORE_NAME}</strong>. 
                    Estamos muy contentos de tenerte como parte de nuestra familia.
                </p>
                
                <div class="benefits">
                    <h3>🎁 Como miembro, podrás disfrutar de:</h3>
                    <ul>
                        <li>Productos frescos de nuestra hacienda</li>
                        <li>Ofertas y descuentos exclusivos</li>
                        <li>Seguimiento de tus pedidos en tiempo real</li>
                        <li>Historial de compras y favoritos</li>
                        <li>Atención personalizada</li>
                    </ul>
                </div>
                
                <p style="text-align: center;">
                    <a href="{context['store_url']}" class="cta-button">
                        🛒 Comenzar a Comprar
                    </a>
                </p>
                
                <p>
                    Si tienes alguna pregunta o necesitas ayuda, no dudes en contactarnos.
                    ¡Estamos aquí para servirte!
                </p>
                
                <p>
                    Con cariño,<br>
                    <strong>El equipo de El Piñón</strong> 🌲
                </p>
            </div>
            
            <div class="footer">
                <p>
                    <strong>{settings.STORE_NAME}</strong><br>
                    Productos frescos desde nuestra hacienda a tu mesa
                </p>
                <div class="social-links">
                    <a href="#">📱 Instagram</a>
                    <a href="#">📘 Facebook</a>
                    <a href="#">💬 WhatsApp</a>
                </div>
                <p style="margin-top: 15px; font-size: 11px; color: #999;">
                    Este correo fue enviado porque te registraste en {settings.STORE_NAME}.<br>
                    © 2025 {settings.STORE_NAME}. Todos los derechos reservados.
                </p>
            </div>
        </body>
        </html>
        """
        
        # Versión de texto plano
        text_content = f"""
        ¡Bienvenido/a a {settings.STORE_NAME}!
        
        Hola {context['nombre']}!
        
        Gracias por registrarte en {settings.STORE_NAME}. 
        Estamos muy contentos de tenerte como parte de nuestra familia.
        
        Como miembro, podrás disfrutar de:
        - Productos frescos de nuestra hacienda
        - Ofertas y descuentos exclusivos
        - Seguimiento de tus pedidos en tiempo real
        - Historial de compras y favoritos
        - Atención personalizada
        
        Visítanos en: {context['store_url']}
        
        Si tienes alguna pregunta, no dudes en contactarnos.
        
        Con cariño,
        El equipo de El Piñón
        """
        
        # Enviar correo
        email = EmailMultiAlternatives(
            subject=subject,
            body=text_content,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[user.email],
        )
        email.attach_alternative(html_content, "text/html")
        email.send(fail_silently=False)
        
        logger.info(f"✅ Correo de bienvenida enviado a {user.email}")
        return True
        
    except Exception as e:
        logger.error(f"❌ Error al enviar correo de bienvenida a {user.email}: {str(e)}")
        return False


def send_password_reset_link_email(user, reset_url):
    """
    Envía un correo con enlace para restablecer la contraseña (método antiguo con link)
    NOTA: Esta función está deprecada, usa send_password_reset_email con código
    """
    try:
        subject = f'Restablecer contraseña - {settings.STORE_NAME}'
        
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
                }}
                .header {{
                    background: linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%);
                    color: white;
                    padding: 30px;
                    text-align: center;
                    border-radius: 10px 10px 0 0;
                }}
                .content {{
                    background: #fff;
                    padding: 30px;
                    border: 1px solid #e0e0e0;
                }}
                .cta-button {{
                    display: inline-block;
                    background: linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%);
                    color: white !important;
                    padding: 15px 30px;
                    text-decoration: none;
                    border-radius: 8px;
                    font-weight: bold;
                    margin: 20px 0;
                }}
                .warning {{
                    background: #fff3cd;
                    border: 1px solid #ffc107;
                    padding: 15px;
                    border-radius: 8px;
                    margin: 20px 0;
                }}
            </style>
        </head>
        <body>
            <div class="header">
                <h1>🔐 Restablecer Contraseña</h1>
            </div>
            
            <div class="content">
                <p>Hola <strong>{user.first_name or user.username}</strong>,</p>
                
                <p>
                    Recibimos una solicitud para restablecer la contraseña de tu cuenta 
                    en <strong>{settings.STORE_NAME}</strong>.
                </p>
                
                <p style="text-align: center;">
                    <a href="{reset_url}" class="cta-button">
                        Restablecer Contraseña
                    </a>
                </p>
                
                <div class="warning">
                    ⚠️ <strong>Importante:</strong> Este enlace expirará en 24 horas.
                    Si no solicitaste este cambio, puedes ignorar este correo.
                </div>
                
                <p>
                    Saludos,<br>
                    El equipo de {settings.STORE_NAME}
                </p>
            </div>
        </body>
        </html>
        """
        
        text_content = f"""
        Restablecer Contraseña - {settings.STORE_NAME}
        
        Hola {user.first_name or user.username},
        
        Recibimos una solicitud para restablecer tu contraseña.
        
        Haz clic en el siguiente enlace: {reset_url}
        
        Este enlace expirará en 24 horas.
        Si no solicitaste este cambio, ignora este correo.
        
        Saludos,
        El equipo de {settings.STORE_NAME}
        """
        
        email = EmailMultiAlternatives(
            subject=subject,
            body=text_content,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[user.email],
        )
        email.attach_alternative(html_content, "text/html")
        email.send(fail_silently=False)
        
        logger.info(f"✅ Correo de reset enviado a {user.email}")
        return True
        
    except Exception as e:
        logger.error(f"❌ Error al enviar correo de reset a {user.email}: {str(e)}")
        return False


def send_order_confirmation_email(user, order):
    """
    Envía un correo de confirmación de pedido
    """
    try:
        subject = f'Pedido #{order.id} confirmado - {settings.STORE_NAME}'
        
        # TODO: Implementar template de confirmación de pedido
        text_content = f"""
        ¡Gracias por tu pedido!
        
        Pedido #{order.id}
        Total: ${order.total}
        
        Te notificaremos cuando tu pedido esté en camino.
        
        Saludos,
        El equipo de {settings.STORE_NAME}
        """
        
        send_mail(
            subject=subject,
            message=text_content,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )
        
        logger.info(f"✅ Correo de confirmación de pedido enviado a {user.email}")
        return True
        
    except Exception as e:
        logger.error(f"❌ Error al enviar correo de pedido a {user.email}: {str(e)}")
        return False


def send_verification_code_email(email, codigo):
    """
    Envía un correo con el código de verificación para registro
    """
    try:
        subject = f'Tu código de verificación - {settings.STORE_NAME}'
        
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
                    background: #fff;
                    border-radius: 12px;
                    box-shadow: 0 4px 15px rgba(0,0,0,0.1);
                    overflow: hidden;
                }}
                .header {{
                    background: linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%);
                    color: white;
                    padding: 30px;
                    text-align: center;
                }}
                .header h1 {{
                    margin: 0;
                    font-size: 24px;
                }}
                .content {{
                    padding: 30px;
                    text-align: center;
                }}
                .code-box {{
                    background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
                    border: 2px dashed #2e5a33;
                    border-radius: 12px;
                    padding: 25px;
                    margin: 25px 0;
                }}
                .code {{
                    font-size: 36px;
                    font-weight: bold;
                    color: #2e5a33;
                    letter-spacing: 8px;
                    font-family: 'Courier New', monospace;
                }}
                .warning {{
                    background: #fff3cd;
                    border-left: 4px solid #ffc107;
                    padding: 12px 15px;
                    margin: 20px 0;
                    text-align: left;
                    border-radius: 0 8px 8px 0;
                    font-size: 14px;
                }}
                .footer {{
                    background: #f8f9fa;
                    padding: 20px;
                    text-align: center;
                    font-size: 12px;
                    color: #666;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🔐 Código de Verificación</h1>
                </div>
                <div class="content">
                    <p>Hola,</p>
                    <p>Has solicitado crear una cuenta en <strong>{settings.STORE_NAME}</strong>.</p>
                    <p>Tu código de verificación es:</p>
                    
                    <div class="code-box">
                        <div class="code">{codigo}</div>
                    </div>
                    
                    <div class="warning">
                        ⏱️ <strong>Este código expira en 10 minutos.</strong><br>
                        Si no solicitaste este código, ignora este correo.
                    </div>
                    
                    <p>Ingresa este código en el formulario de registro para verificar tu email.</p>
                </div>
                <div class="footer">
                    <p>© {settings.STORE_NAME} - Hacienda Las Araucarias</p>
                    <p>Este es un correo automático, por favor no respondas.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        text_content = f"""
        Tu código de verificación para {settings.STORE_NAME}
        
        Código: {codigo}
        
        Este código expira en 10 minutos.
        Si no solicitaste este código, ignora este correo.
        
        Saludos,
        El equipo de {settings.STORE_NAME}
        """
        
        print(f"📤 Preparando email para {email}...")
        print(f"📤 FROM: {settings.DEFAULT_FROM_EMAIL}")
        
        # Intentar primero con SendGrid API (más rápido)
        result = send_email_sendgrid(email, subject, html_content, text_content)
        if result is True:
            logger.info(f"✅ Código de verificación enviado a {email} via SendGrid API")
            return True
        elif result is False:
            raise Exception("Error al enviar via SendGrid API")
        
        # Fallback a SMTP si SendGrid API no está disponible
        print(f"📤 Enviando via SMTP...")
        msg = EmailMultiAlternatives(
            subject=subject,
            body=text_content,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[email]
        )
        msg.attach_alternative(html_content, "text/html")
        
        result = msg.send(fail_silently=False)
        print(f"📤 Resultado del envío SMTP: {result}")
        
        logger.info(f"✅ Código de verificación enviado a {email}")
        print(f"✅ Código de verificación enviado exitosamente a {email}")
        return True
        
    except Exception as e:
        import traceback
        logger.error(f"❌ Error al enviar código de verificación a {email}: {str(e)}")
        print(f"❌ Error al enviar código: {str(e)}")
        print(f"❌ Traceback completo: {traceback.format_exc()}")
        raise e


def send_password_reset_email(email, codigo):
    """
    Envía un correo con el código de recuperación de contraseña
    """
    try:
        subject = f'Recuperación de contraseña - {settings.STORE_NAME}'
        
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
                    background: #fff;
                    border-radius: 12px;
                    box-shadow: 0 4px 15px rgba(0,0,0,0.1);
                    overflow: hidden;
                }}
                .header {{
                    background: linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%);
                    color: white;
                    padding: 30px;
                    text-align: center;
                }}
                .header h1 {{
                    margin: 0;
                    font-size: 24px;
                }}
                .content {{
                    padding: 30px;
                    text-align: center;
                }}
                .code-box {{
                    background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
                    border: 2px dashed #dc3545;
                    border-radius: 12px;
                    padding: 25px;
                    margin: 25px 0;
                }}
                .code {{
                    font-size: 36px;
                    font-weight: bold;
                    color: #dc3545;
                    letter-spacing: 8px;
                    font-family: 'Courier New', monospace;
                }}
                .warning {{
                    background: #fff3cd;
                    border-left: 4px solid #ffc107;
                    padding: 12px 15px;
                    margin: 20px 0;
                    text-align: left;
                    border-radius: 0 8px 8px 0;
                    font-size: 14px;
                }}
                .security-note {{
                    background: #f8d7da;
                    border-left: 4px solid #dc3545;
                    padding: 12px 15px;
                    margin: 20px 0;
                    text-align: left;
                    border-radius: 0 8px 8px 0;
                    font-size: 14px;
                }}
                .footer {{
                    background: #f8f9fa;
                    padding: 20px;
                    text-align: center;
                    font-size: 12px;
                    color: #666;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>🔒 Recuperación de Contraseña</h1>
                </div>
                <div class="content">
                    <p>Hola,</p>
                    <p>Has solicitado recuperar tu contraseña en <strong>{settings.STORE_NAME}</strong>.</p>
                    <p>Tu código de verificación es:</p>
                    
                    <div class="code-box">
                        <div class="code">{codigo}</div>
                    </div>
                    
                    <div class="warning">
                        ⏱️ <strong>Este código expira en 15 minutos.</strong><br>
                        Tienes un máximo de 5 intentos para ingresar el código correcto.
                    </div>
                    
                    <div class="security-note">
                        🔐 <strong>Nota de seguridad:</strong><br>
                        Si no solicitaste recuperar tu contraseña, ignora este correo y considera cambiar tu contraseña por seguridad.
                    </div>
                    
                    <p>Ingresa este código en el formulario de recuperación para continuar.</p>
                </div>
                <div class="footer">
                    <p>© {settings.STORE_NAME} - Hacienda Las Araucarias</p>
                    <p>Este es un correo automático, por favor no respondas.</p>
                </div>
            </div>
        </body>
        </html>
        """
        
        text_content = f"""
        Recuperación de contraseña - {settings.STORE_NAME}
        
        Has solicitado recuperar tu contraseña.
        
        Tu código de verificación es: {codigo}
        
        Este código expira en 15 minutos.
        Tienes un máximo de 5 intentos para ingresar el código.
        
        Si no solicitaste recuperar tu contraseña, ignora este correo y considera cambiar tu contraseña por seguridad.
        
        Saludos,
        El equipo de {settings.STORE_NAME}
        """
        
        print(f"📤 Preparando email de recuperación para {email}...")
        print(f"📤 FROM: {settings.DEFAULT_FROM_EMAIL}")
        
        # Intentar primero con SendGrid API (más rápido)
        result = send_email_sendgrid(email, subject, html_content, text_content)
        if result is True:
            logger.info(f"✅ Código de recuperación enviado a {email} via SendGrid API")
            return True
        elif result is False:
            raise Exception("Error al enviar via SendGrid API")
        
        # Fallback a SMTP si SendGrid API no está disponible
        print(f"📤 Enviando via SMTP...")
        msg = EmailMultiAlternatives(
            subject=subject,
            body=text_content,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[email]
        )
        msg.attach_alternative(html_content, "text/html")
        
        result = msg.send(fail_silently=False)
        print(f"📤 Resultado del envío SMTP: {result}")
        
        logger.info(f"✅ Código de recuperación enviado a {email}")
        print(f"✅ Código de recuperación enviado exitosamente a {email}")
        return True
        
    except Exception as e:
        import traceback
        logger.error(f"❌ Error al enviar código de recuperación a {email}: {str(e)}")
        print(f"❌ Error al enviar código de recuperación: {str(e)}")
        print(f"❌ Traceback completo: {traceback.format_exc()}")
        raise e
