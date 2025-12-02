#!/usr/bin/env python
"""
Script para probar el envío de emails
"""
import os
import django

# Configurar Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'abarrotes_api.settings')
django.setup()

from django.conf import settings
from django.core.mail import send_mail, EmailMultiAlternatives

def test_email_config():
    """Verifica la configuración de email"""
    print("=" * 60)
    print("CONFIGURACIÓN DE EMAIL")
    print("=" * 60)
    print(f"DEBUG: {settings.DEBUG}")
    print(f"EMAIL_BACKEND: {settings.EMAIL_BACKEND}")
    print(f"EMAIL_HOST: {settings.EMAIL_HOST}")
    print(f"EMAIL_PORT: {settings.EMAIL_PORT}")
    print(f"EMAIL_USE_TLS: {settings.EMAIL_USE_TLS}")
    print(f"EMAIL_USE_SSL: {settings.EMAIL_USE_SSL}")
    print(f"EMAIL_HOST_USER: {settings.EMAIL_HOST_USER}")
    print(f"EMAIL_HOST_PASSWORD: {'***' if settings.EMAIL_HOST_PASSWORD else '(vacío)'}")
    print(f"DEFAULT_FROM_EMAIL: {settings.DEFAULT_FROM_EMAIL}")
    print(f"STORE_NAME: {settings.STORE_NAME}")
    print(f"STORE_URL: {getattr(settings, 'STORE_URL', 'No configurado')}")
    print("=" * 60)

def test_simple_email():
    """Envía un email de prueba simple"""
    print("\n" + "=" * 60)
    print("ENVIANDO EMAIL DE PRUEBA")
    print("=" * 60)
    
    try:
        send_mail(
            subject='Email de Prueba - El Piñón',
            message='Este es un email de prueba del sistema de notificaciones.',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=['test@example.com'],  # Cambia esto por un email real para probar
            fail_silently=False,
        )
        print("✅ Email enviado exitosamente!")
        return True
    except Exception as e:
        print(f"❌ Error al enviar email: {str(e)}")
        print(f"Tipo de error: {type(e).__name__}")
        import traceback
        traceback.print_exc()
        return False

def test_pedido_email():
    """Prueba el envío de email para un pedido real"""
    from pedidos.models import PedidoOnline
    from pedidos.emails import enviar_email_cambio_estado
    
    print("\n" + "=" * 60)
    print("PROBANDO EMAIL DE PEDIDO")
    print("=" * 60)
    
    # Buscar un pedido
    pedidos = PedidoOnline.objects.all().order_by('-id')[:5]
    
    if not pedidos:
        print("❌ No hay pedidos en la base de datos")
        return False
    
    print(f"\nPedidos encontrados: {len(pedidos)}")
    for i, pedido in enumerate(pedidos, 1):
        cliente_email = pedido.cliente.email if pedido.cliente else None
        print(f"{i}. Pedido #{pedido.numero_pedido} - Cliente: {cliente_email or '(sin email)'} - Estado: {pedido.estado}")
    
    # Tomar el primer pedido con email
    pedido_con_email = None
    for pedido in pedidos:
        if pedido.cliente and pedido.cliente.email:
            pedido_con_email = pedido
            break
    
    if not pedido_con_email:
        print("\n❌ No se encontró ningún pedido con email de cliente")
        return False
    
    print(f"\nProbando con pedido #{pedido_con_email.numero_pedido}")
    print(f"Email del cliente: {pedido_con_email.cliente.email}")
    
    # Enviar email
    resultado = enviar_email_cambio_estado(pedido_con_email)
    
    if resultado:
        print("✅ Email enviado correctamente!")
    else:
        print("❌ El email no se pudo enviar")
    
    return resultado

if __name__ == '__main__':
    print("\n🔍 DIAGNÓSTICO DEL SISTEMA DE EMAIL\n")
    
    # 1. Verificar configuración
    test_email_config()
    
    # 2. Probar email simple
    print("\n¿Deseas probar un email simple? (s/n): ", end='')
    if input().lower() == 's':
        print("Ingresa un email de destino: ", end='')
        email_destino = input().strip()
        if email_destino:
            send_mail(
                subject='Email de Prueba - El Piñón',
                message='Este es un email de prueba del sistema de notificaciones.',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email_destino],
                fail_silently=False,
            )
            print(f"✅ Email enviado a {email_destino}")
    
    # 3. Probar email de pedido
    print("\n¿Deseas probar el email de un pedido real? (s/n): ", end='')
    if input().lower() == 's':
        test_pedido_email()
    
    print("\n✅ Diagnóstico completado!")
