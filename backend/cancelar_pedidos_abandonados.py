"""
Script para Cancelar Automáticamente Pedidos Abandonados

Este script cancela pedidos que quedaron en estado 'pendiente' después de un tiempo
sin que el usuario complete el pago en Flow o MercadoPago.

Casos que maneja:
1. Usuario abre Flow pero cierra sin pagar
2. Usuario es redirigido a Flow pero no completa el proceso
3. Usuario tiene problemas técnicos y abandona el pago

Uso:
    # Cancelar pedidos pendientes de más de 1 hora
    python cancelar_pedidos_abandonados.py

    # Cancelar solo pedidos de más de X horas
    python cancelar_pedidos_abandonados.py --horas 2

    # Ver qué se cancelaría sin modificar
    python cancelar_pedidos_abandonados.py --dry-run

    # Ejecutar como tarea programada (cron/scheduled task)
    # Cada hora: 0 * * * * python cancelar_pedidos_abandonados.py
"""

import os
import sys
import django
import argparse
from datetime import datetime, timedelta

# Configurar Django
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'abarrotes_api.settings')
django.setup()

from django.utils import timezone
from pedidos.models import PedidoOnline, SeguimientoPedido


def cancelar_pedidos_abandonados(horas=1, dry_run=False):
    """
    Cancela pedidos pendientes que no se han completado en el tiempo especificado
    
    Args:
        horas: Número de horas después de las cuales se considera abandonado
        dry_run: Si es True, solo muestra qué haría sin modificar
    """
    print("=" * 80)
    print("🧹 CANCELADOR DE PEDIDOS ABANDONADOS")
    print("=" * 80)
    
    if dry_run:
        print("⚠️  MODO DRY-RUN: No se realizarán cambios en la base de datos\n")
    
    # Calcular fecha límite
    fecha_limite = timezone.now() - timedelta(hours=horas)
    
    # Buscar pedidos abandonados:
    # - estado_pago = 'pendiente'
    # - metodo_pago en ('flow', 'mercadopago') - solo pagos online
    # - pagado = False
    # - fecha_pedido < fecha_limite
    pedidos_abandonados = PedidoOnline.objects.filter(
        estado_pago='pendiente',
        metodo_pago__in=['flow', 'mercadopago'],
        pagado=False,
        fecha_pedido__lt=fecha_limite
    ).exclude(
        estado='cancelado'  # No procesar los ya cancelados
    ).order_by('fecha_pedido')
    
    total = pedidos_abandonados.count()
    
    print(f"📋 Buscando pedidos pendientes de más de {horas} hora(s)...")
    print(f"   Fecha límite: {fecha_limite.strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"   Encontrados: {total} pedidos\n")
    
    if total == 0:
        print("✅ No hay pedidos abandonados para cancelar")
        return
    
    # Estadísticas
    stats = {
        'total': total,
        'cancelados': 0,
        'flow': 0,
        'mercadopago': 0,
        'errores': 0
    }
    
    # Procesar cada pedido
    for pedido in pedidos_abandonados:
        tiempo_transcurrido = timezone.now() - pedido.fecha_pedido
        horas_transcurridas = int(tiempo_transcurrido.total_seconds() / 3600)
        minutos_transcurridos = int((tiempo_transcurrido.total_seconds() % 3600) / 60)
        
        print(f"\n{'─' * 80}")
        print(f"📦 Pedido #{pedido.id} - {pedido.numero_pedido}")
        print(f"   Cliente: {pedido.cliente.nombre} ({pedido.cliente.email})")
        print(f"   Fecha creación: {pedido.fecha_pedido.strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"   Tiempo transcurrido: {horas_transcurridas}h {minutos_transcurridos}m")
        print(f"   Total: ${pedido.total}")
        print(f"   Método de pago: {pedido.metodo_pago}")
        print(f"   Estado actual: {pedido.estado_pago}")
        
        if pedido.referencia_pago:
            print(f"   Referencia pago: {pedido.referencia_pago}")
        
        try:
            if not dry_run:
                estado_anterior = pedido.estado
                
                # Cancelar el pedido
                pedido.estado = 'cancelado'
                pedido.estado_pago = 'cancelado'
                pedido.save()
                
                # Crear seguimiento
                SeguimientoPedido.objects.create(
                    pedido=pedido,
                    estado_anterior=estado_anterior,
                    estado_nuevo='cancelado',
                    notas=f"❌ Pedido cancelado automáticamente por abandono.\n"
                          f"Tiempo sin completar: {horas_transcurridas}h {minutos_transcurridos}m\n"
                          f"Método de pago: {pedido.metodo_pago}\n"
                          f"El usuario inició el proceso de pago pero no lo completó."
                )
                
                print(f"   ❌ CANCELADO automáticamente")
                stats['cancelados'] += 1
                
                if pedido.metodo_pago == 'flow':
                    stats['flow'] += 1
                elif pedido.metodo_pago == 'mercadopago':
                    stats['mercadopago'] += 1
            else:
                print(f"   ⚠️  SERÍA CANCELADO (dry-run)")
                stats['cancelados'] += 1
                
        except Exception as e:
            print(f"   ❌ ERROR: {str(e)}")
            stats['errores'] += 1
    
    # Resumen
    print(f"\n{'═' * 80}")
    print("📊 RESUMEN")
    print(f"{'═' * 80}")
    print(f"Total encontrados:     {stats['total']}")
    print(f"Cancelados:           {stats['cancelados']} {'(serían cancelados)' if dry_run else ''}")
    print(f"  • Flow:             {stats['flow']}")
    print(f"  • MercadoPago:      {stats['mercadopago']}")
    print(f"Errores:              {stats['errores']}")
    print(f"{'═' * 80}")
    
    if dry_run and stats['cancelados'] > 0:
        print(f"\n💡 Ejecuta sin --dry-run para cancelar los {stats['cancelados']} pedidos detectados")
    elif stats['cancelados'] > 0:
        print(f"\n✅ Se cancelaron {stats['cancelados']} pedidos abandonados exitosamente")


def main():
    parser = argparse.ArgumentParser(
        description='Cancelar pedidos abandonados que no se completaron'
    )
    parser.add_argument(
        '--horas',
        type=int,
        default=1,
        help='Número de horas después de las cuales se considera abandonado (default: 1)'
    )
    parser.add_argument(
        '--dry-run',
        action='store_true',
        help='Solo mostrar qué se haría, sin cancelar pedidos'
    )
    
    args = parser.parse_args()
    
    if args.horas < 0.5:
        print("⚠️  ADVERTENCIA: Menos de 30 minutos puede cancelar pedidos legítimos")
        print("   Se recomienda usar al menos 1 hora\n")
    
    cancelar_pedidos_abandonados(horas=args.horas, dry_run=args.dry_run)


if __name__ == '__main__':
    main()
