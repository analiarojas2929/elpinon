"""
Script para Verificar y Reparar Pedidos Pendientes de Flow

Este script consulta Flow.cl directamente para verificar el estado real de pagos
que quedaron marcados como 'pendiente' en el sistema.

Uso:
    python verificar_pagos_flow.py

    # Ver solo pendientes sin actualizar
    python verificar_pagos_flow.py --dry-run

    # Verificar un pedido específico
    python verificar_pagos_flow.py --pedido 31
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

from django.conf import settings
from pedidos.models import PedidoOnline, SeguimientoPedido
import requests
import hmac
import hashlib


def flow_sign(params, secret_key):
    """Genera firma HMAC para Flow"""
    ordered_params = sorted(params.items())
    string_to_sign = ''.join([f"{k}{v}" for k, v in ordered_params])
    signature = hmac.new(
        secret_key.encode('utf-8'),
        string_to_sign.encode('utf-8'),
        hashlib.sha256
    ).hexdigest()
    return signature


def verificar_pedido_flow(pedido, dry_run=False):
    """
    Verifica el estado de un pedido en Flow y lo actualiza si es necesario
    
    Returns:
        dict: Información sobre la verificación
    """
    FLOW_API_KEY = getattr(settings, 'FLOW_API_KEY', None)
    FLOW_SECRET_KEY = getattr(settings, 'FLOW_SECRET_KEY', None)
    FLOW_API_URL = getattr(settings, 'FLOW_API_URL', 'https://www.flow.cl/api')
    
    if not FLOW_API_KEY or not FLOW_SECRET_KEY:
        return {
            'pedido_id': pedido.id,
            'numero_pedido': pedido.numero_pedido,
            'error': 'Flow no está configurado',
            'actualizado': False
        }
    
    if not pedido.referencia_pago:
        return {
            'pedido_id': pedido.id,
            'numero_pedido': pedido.numero_pedido,
            'error': 'Pedido no tiene referencia de pago (flowOrder)',
            'actualizado': False
        }
    
    try:
        # Consultar Flow API
        params = {
            'apiKey': FLOW_API_KEY,
            'flowOrder': pedido.referencia_pago,
        }
        params['s'] = flow_sign(params, FLOW_SECRET_KEY)
        
        url = f'{FLOW_API_URL}/payment/getStatusByFlowOrder'
        response = requests.post(url, data=params, timeout=10)
        
        if response.status_code != 200:
            return {
                'pedido_id': pedido.id,
                'numero_pedido': pedido.numero_pedido,
                'error': f'Flow API error: {response.status_code} - {response.text}',
                'actualizado': False
            }
        
        result = response.json()
        flow_status = result.get('status')
        flow_order = result.get('flowOrder')
        amount = result.get('amount')
        payer = result.get('payer')
        
        # Mapear estados
        flow_status_map = {
            1: ('pendiente', 'Pendiente'),
            2: ('aprobado', 'Pagado'),
            3: ('rechazado', 'Rechazado'),
            4: ('cancelado', 'Anulado')
        }
        
        nuevo_estado_pago, flow_status_text = flow_status_map.get(flow_status, ('desconocido', 'Desconocido'))
        estado_anterior = pedido.estado_pago
        pedido_estado_anterior = pedido.estado
        
        resultado = {
            'pedido_id': pedido.id,
            'numero_pedido': pedido.numero_pedido,
            'estado_anterior': estado_anterior,
            'estado_flow': nuevo_estado_pago,
            'flow_status_code': flow_status,
            'flow_status_text': flow_status_text,
            'flow_order': flow_order,
            'amount': amount,
            'payer': payer,
            'actualizado': False,
            'cambios': []
        }
        
        # Verificar si necesita actualización
        if estado_anterior != nuevo_estado_pago:
            resultado['cambios'].append(f'Estado pago: {estado_anterior} → {nuevo_estado_pago}')
            
            if not dry_run:
                # Actualizar pedido
                pedido.estado_pago = nuevo_estado_pago
                
                if flow_status == 2:  # Pagado
                    pedido.pagado = True
                    pedido.estado = 'confirmado'
                    resultado['cambios'].append(f'Estado pedido: {pedido_estado_anterior} → confirmado')
                    resultado['cambios'].append('Marcado como pagado')
                elif flow_status in [3, 4]:  # Rechazado o anulado
                    pedido.pagado = False
                
                pedido.save()
                
                # Crear seguimiento
                notas = (
                    f"✅ Estado sincronizado desde Flow (script de verificación masiva)\n"
                    f"Flow Order: {flow_order}\n"
                    f"Estado Flow: {flow_status_text} ({flow_status})\n"
                    f"Monto: ${amount}\n"
                    f"Pagador: {payer}"
                )
                
                SeguimientoPedido.objects.create(
                    pedido=pedido,
                    estado_anterior=pedido_estado_anterior,
                    estado_nuevo=pedido.estado,
                    notas=notas
                )
                
                resultado['actualizado'] = True
        
        return resultado
        
    except requests.Timeout:
        return {
            'pedido_id': pedido.id,
            'numero_pedido': pedido.numero_pedido,
            'error': 'Timeout al consultar Flow API',
            'actualizado': False
        }
    except Exception as e:
        return {
            'pedido_id': pedido.id,
            'numero_pedido': pedido.numero_pedido,
            'error': f'Error inesperado: {str(e)}',
            'actualizado': False
        }


def main():
    parser = argparse.ArgumentParser(description='Verificar y reparar pedidos pendientes de Flow')
    parser.add_argument('--dry-run', action='store_true', help='Solo mostrar qué se haría, sin actualizar')
    parser.add_argument('--pedido', type=int, help='ID de pedido específico a verificar')
    parser.add_argument('--dias', type=int, default=7, help='Verificar pedidos de los últimos N días (default: 7)')
    args = parser.parse_args()
    
    print("=" * 80)
    print("🔍 VERIFICADOR DE PAGOS FLOW")
    print("=" * 80)
    
    if args.dry_run:
        print("⚠️  MODO DRY-RUN: No se realizarán cambios en la base de datos\n")
    
    # Filtrar pedidos
    if args.pedido:
        pedidos = PedidoOnline.objects.filter(id=args.pedido)
        print(f"📋 Verificando pedido específico: #{args.pedido}\n")
    else:
        fecha_limite = datetime.now() - timedelta(days=args.dias)
        pedidos = PedidoOnline.objects.filter(
            metodo_pago='flow',
            estado_pago='pendiente',
            referencia_pago__isnull=False,
            fecha_pedido__gte=fecha_limite
        ).order_by('-fecha_pedido')
        
        print(f"📋 Buscando pedidos de Flow pendientes de los últimos {args.dias} días...")
        print(f"   Encontrados: {pedidos.count()} pedidos\n")
    
    if not pedidos.exists():
        print("✅ No hay pedidos para verificar")
        return
    
    # Estadísticas
    stats = {
        'total': 0,
        'actualizados': 0,
        'sin_cambios': 0,
        'errores': 0,
        'aprobados': 0,
        'rechazados': 0,
        'cancelados': 0
    }
    
    # Verificar cada pedido
    for pedido in pedidos:
        stats['total'] += 1
        
        print(f"\n{'─' * 80}")
        print(f"📦 Pedido #{pedido.id} - {pedido.numero_pedido}")
        print(f"   Fecha: {pedido.fecha_pedido.strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"   Cliente: {pedido.cliente.nombre} ({pedido.cliente.email})")
        print(f"   Total: ${pedido.total}")
        print(f"   Estado actual: {pedido.estado_pago}")
        print(f"   Flow Order: {pedido.referencia_pago}")
        
        resultado = verificar_pedido_flow(pedido, dry_run=args.dry_run)
        
        if resultado.get('error'):
            print(f"   ❌ ERROR: {resultado['error']}")
            stats['errores'] += 1
        elif resultado['actualizado']:
            print(f"   ✅ ACTUALIZADO")
            for cambio in resultado['cambios']:
                print(f"      • {cambio}")
            stats['actualizados'] += 1
            
            if resultado['estado_flow'] == 'aprobado':
                stats['aprobados'] += 1
            elif resultado['estado_flow'] == 'rechazado':
                stats['rechazados'] += 1
            elif resultado['estado_flow'] == 'cancelado':
                stats['cancelados'] += 1
        elif resultado['estado_anterior'] != resultado['estado_flow']:
            print(f"   ⚠️  CAMBIO DETECTADO (dry-run, no aplicado):")
            print(f"      • Estado pago: {resultado['estado_anterior']} → {resultado['estado_flow']}")
            print(f"      • Flow status: {resultado['flow_status_text']} ({resultado['flow_status_code']})")
            stats['actualizados'] += 1  # Contar como "necesita actualización"
        else:
            print(f"   ⏸️  Sin cambios (estado correcto: {resultado['estado_flow']})")
            stats['sin_cambios'] += 1
    
    # Resumen
    print(f"\n{'═' * 80}")
    print("📊 RESUMEN")
    print(f"{'═' * 80}")
    print(f"Total verificados:      {stats['total']}")
    print(f"Actualizados:          {stats['actualizados']} {'(serían actualizados)' if args.dry_run else ''}")
    print(f"  • Aprobados:         {stats['aprobados']}")
    print(f"  • Rechazados:        {stats['rechazados']}")
    print(f"  • Cancelados:        {stats['cancelados']}")
    print(f"Sin cambios:           {stats['sin_cambios']}")
    print(f"Errores:               {stats['errores']}")
    print(f"{'═' * 80}")
    
    if args.dry_run and stats['actualizados'] > 0:
        print(f"\n💡 Ejecuta sin --dry-run para aplicar los {stats['actualizados']} cambios detectados")


if __name__ == '__main__':
    main()
