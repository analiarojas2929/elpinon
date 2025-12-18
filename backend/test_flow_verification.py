"""
Script para probar la verificación de pagos Flow

Uso:
    python test_flow_verification.py
"""

import os
import sys
import django

# Configurar Django
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'abarrotes_api.settings')
django.setup()

from pedidos.models import PedidoOnline

def test_verification():
    print("=" * 80)
    print("🧪 TEST DE VERIFICACIÓN DE PAGOS FLOW")
    print("=" * 80)
    
    # Buscar pedidos pendientes con Flow
    pedidos_flow = PedidoOnline.objects.filter(
        metodo_pago='flow',
        estado_pago='pendiente'
    ).order_by('-fecha_pedido')[:5]
    
    if not pedidos_flow.exists():
        print("\n✅ No hay pedidos pendientes de Flow para verificar")
        return
    
    print(f"\n📋 Encontrados {pedidos_flow.count()} pedidos pendientes de Flow:\n")
    
    for pedido in pedidos_flow:
        print(f"  • Pedido #{pedido.id} - {pedido.numero_pedido}")
        print(f"    Cliente: {pedido.cliente.email}")
        print(f"    Total: ${pedido.total}")
        print(f"    Estado pago: {pedido.estado_pago}")
        print(f"    Referencia: {pedido.referencia_pago or '(sin referencia)'}")
        print(f"    Fecha: {pedido.fecha_pedido}")
        print()
    
    print("\n💡 Para verificar estos pedidos manualmente:")
    print("   1. Usa el endpoint: GET /api/pagos/flow/verificar-pedido/{pedido_id}/")
    print("   2. O desde el navegador: https://tudominio.com/api/pagos/flow/verificar-pedido/{pedido_id}/")
    print("   3. O usa el script: python manage.py shell")
    print()
    print("Ejemplo:")
    if pedidos_flow.exists():
        primer_pedido = pedidos_flow.first()
        print(f"   curl https://elpinon-production-f267.up.railway.app/api/pagos/flow/verificar-pedido/{primer_pedido.id}/")


if __name__ == '__main__':
    test_verification()
