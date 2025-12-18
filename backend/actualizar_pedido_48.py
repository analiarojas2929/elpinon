"""
Script para actualizar manualmente el pedido #48 que fue pagado en Flow
pero el webhook no actualizó la base de datos.
"""
import os
import django

# Configurar Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'abarrotes_api.settings')
django.setup()

from pedidos.models import PedidoOnline, SeguimientoPedido

def actualizar_pedido_48():
    try:
        # Buscar el pedido
        pedido = PedidoOnline.objects.get(numero_pedido='PED251218008')
        
        print(f"📦 Pedido encontrado: {pedido.numero_pedido}")
        print(f"   Estado actual: {pedido.estado}")
        print(f"   Estado pago actual: {pedido.estado_pago}")
        print(f"   Pagado: {pedido.pagado}")
        
        # Actualizar estado según Flow
        estado_anterior = pedido.estado
        estado_pago_anterior = pedido.estado_pago
        
        pedido.pagado = True
        pedido.estado_pago = 'aprobado'
        pedido.estado = 'confirmado'
        pedido.metodo_pago = 'flow'
        pedido.referencia_pago = '154193483'  # Flow Order del email
        pedido.save()
        
        print(f"\n✅ Pedido actualizado exitosamente:")
        print(f"   Estado: {estado_anterior} → {pedido.estado}")
        print(f"   Estado pago: {estado_pago_anterior} → {pedido.estado_pago}")
        print(f"   Pagado: False → {pedido.pagado}")
        print(f"   Referencia: {pedido.referencia_pago}")
        
        # Crear seguimiento
        SeguimientoPedido.objects.create(
            pedido=pedido,
            estado_anterior=estado_anterior,
            estado_nuevo='confirmado',
            notas=f"Pago APROBADO manualmente. Flow Order: 154193483. Webhook no ejecutado correctamente."
        )
        
        print(f"\n📝 Seguimiento creado")
        
        # Enviar email de confirmación
        try:
            from pedidos.emails import enviar_email_cambio_estado
            enviar_email_cambio_estado(pedido)
            print(f"📧 Email de confirmación enviado a {pedido.cliente_detalle.email}")
        except Exception as e:
            print(f"⚠️ Error enviando email: {e}")
        
        print(f"\n🎉 ¡Listo! El pedido {pedido.numero_pedido} ahora está marcado como pagado.")
        
    except PedidoOnline.DoesNotExist:
        print("❌ Error: No se encontró el pedido PED251218008")
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == '__main__':
    print("=" * 60)
    print("🔧 ACTUALIZACIÓN MANUAL DE PEDIDO #48")
    print("=" * 60)
    actualizar_pedido_48()
