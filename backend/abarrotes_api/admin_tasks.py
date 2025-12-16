"""
Views para tareas administrativas automáticas
"""
import logging
from django.utils import timezone
from datetime import timedelta
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from pedidos.models import PedidoOnline, SeguimientoPedido

logger = logging.getLogger(__name__)


@api_view(['POST', 'GET'])
@permission_classes([AllowAny])
def cancelar_pedidos_abandonados_endpoint(request):
    """
    Endpoint para cancelar pedidos abandonados automáticamente.
    Se puede llamar desde servicios de cron externos (EasyCron, cron-job.org, etc.)
    
    Query params:
        - horas: Número de horas después de las cuales se considera abandonado (default: 1)
        - token: Token de seguridad para autenticar (opcional pero recomendado)
    
    Ejemplo:
        POST https://elpinon-production-f267.up.railway.app/api/admin/cancelar-abandonados/?horas=1&token=SECRET
    """
    import os
    
    # Verificar token de seguridad si está configurado
    expected_token = os.getenv('CRON_TOKEN', '')
    provided_token = request.GET.get('token', '')
    
    if expected_token and provided_token != expected_token:
        logger.warning(f"🚫 Intento de acceso no autorizado a cancelar-abandonados desde {request.META.get('REMOTE_ADDR')}")
        return Response({
            'error': 'Token de seguridad inválido'
        }, status=403)
    
    # Obtener parámetros
    try:
        horas = float(request.GET.get('horas', 1))
    except ValueError:
        horas = 1
    
    # Calcular fecha límite
    fecha_limite = timezone.now() - timedelta(hours=horas)
    
    # Buscar pedidos abandonados
    pedidos_abandonados = PedidoOnline.objects.filter(
        estado_pago='pendiente',
        metodo_pago__in=['flow', 'mercadopago'],
        pagado=False,
        fecha_pedido__lt=fecha_limite
    ).exclude(
        estado='cancelado'
    ).order_by('fecha_pedido')
    
    total = pedidos_abandonados.count()
    
    logger.info(f"🧹 Ejecutando cancelación automática de pedidos abandonados (últimas {horas} horas)")
    logger.info(f"📋 Encontrados: {total} pedidos pendientes")
    
    if total == 0:
        return Response({
            'success': True,
            'message': 'No hay pedidos abandonados para cancelar',
            'total_encontrados': 0,
            'cancelados': 0,
            'fecha_limite': fecha_limite.isoformat(),
            'horas': horas
        })
    
    # Estadísticas
    cancelados = 0
    errores = 0
    pedidos_procesados = []
    
    # Procesar cada pedido
    for pedido in pedidos_abandonados:
        tiempo_transcurrido = timezone.now() - pedido.fecha_pedido
        horas_transcurridas = int(tiempo_transcurrido.total_seconds() / 3600)
        minutos_transcurridos = int((tiempo_transcurrido.total_seconds() % 3600) / 60)
        
        try:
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
                notas=f"❌ Pedido cancelado automáticamente por abandono (endpoint REST).\n"
                      f"Tiempo sin completar: {horas_transcurridas}h {minutos_transcurridos}m\n"
                      f"Método de pago: {pedido.metodo_pago}\n"
                      f"El usuario inició el proceso de pago pero no lo completó."
            )
            
            logger.info(f"❌ Pedido {pedido.numero_pedido} cancelado (${pedido.total}, {horas_transcurridas}h {minutos_transcurridos}m)")
            
            pedidos_procesados.append({
                'id': pedido.id,
                'numero_pedido': pedido.numero_pedido,
                'total': float(pedido.total),
                'metodo_pago': pedido.metodo_pago,
                'horas_transcurridas': horas_transcurridas,
                'minutos_transcurridos': minutos_transcurridos
            })
            
            cancelados += 1
            
        except Exception as e:
            logger.error(f"❌ Error cancelando pedido {pedido.numero_pedido}: {str(e)}")
            errores += 1
    
    # Respuesta
    response_data = {
        'success': True,
        'message': f'Se cancelaron {cancelados} pedidos abandonados',
        'total_encontrados': total,
        'cancelados': cancelados,
        'errores': errores,
        'fecha_limite': fecha_limite.isoformat(),
        'horas': horas,
        'pedidos': pedidos_procesados[:10]  # Máximo 10 para no saturar respuesta
    }
    
    logger.info(f"✅ Cancelación completada: {cancelados} pedidos cancelados, {errores} errores")
    
    return Response(response_data)


@api_view(['POST', 'GET'])
@permission_classes([AllowAny])
def verificar_pagos_pendientes_endpoint(request):
    """
    Endpoint para verificar y sincronizar pagos pendientes con Flow.
    Se puede llamar desde servicios de cron externos.
    
    Query params:
        - dias: Número de días hacia atrás a verificar (default: 7)
        - token: Token de seguridad para autenticar (opcional pero recomendado)
    
    Ejemplo:
        POST https://elpinon-production-f267.up.railway.app/api/admin/verificar-pagos/?dias=7&token=SECRET
    """
    import os
    
    # Verificar token de seguridad
    expected_token = os.getenv('CRON_TOKEN', '')
    provided_token = request.GET.get('token', '')
    
    if expected_token and provided_token != expected_token:
        logger.warning(f"🚫 Intento de acceso no autorizado a verificar-pagos desde {request.META.get('REMOTE_ADDR')}")
        return Response({
            'error': 'Token de seguridad inválido'
        }, status=403)
    
    # Obtener parámetros
    try:
        dias = int(request.GET.get('dias', 7))
    except ValueError:
        dias = 7
    
    fecha_limite = timezone.now() - timedelta(days=dias)
    
    # Buscar pedidos pendientes de Flow con referencia de pago
    pedidos_pendientes = PedidoOnline.objects.filter(
        metodo_pago='flow',
        estado_pago='pendiente',
        referencia_pago__isnull=False,
        fecha_pedido__gte=fecha_limite
    ).order_by('-fecha_pedido')
    
    total = pedidos_pendientes.count()
    
    logger.info(f"🔍 Verificando pagos pendientes de Flow (últimos {dias} días)")
    logger.info(f"📋 Encontrados: {total} pedidos")
    
    if total == 0:
        return Response({
            'success': True,
            'message': 'No hay pedidos pendientes para verificar',
            'total_encontrados': 0,
            'actualizados': 0,
            'fecha_limite': fecha_limite.isoformat(),
            'dias': dias
        })
    
    # Importar función de verificación
    from pagos.views import verificar_pedido_flow_interno
    
    actualizados = 0
    errores = 0
    pedidos_procesados = []
    
    for pedido in pedidos_pendientes[:20]:  # Límite de 20 para no saturar
        try:
            resultado = verificar_pedido_flow_interno(pedido)
            
            if resultado.get('actualizado'):
                actualizados += 1
                pedidos_procesados.append({
                    'numero_pedido': pedido.numero_pedido,
                    'estado_anterior': resultado.get('estado_anterior'),
                    'estado_nuevo': resultado.get('estado_nuevo'),
                    'flow_status': resultado.get('flow_status_text')
                })
                logger.info(f"✅ Pedido {pedido.numero_pedido} actualizado: {resultado.get('estado_anterior')} → {resultado.get('estado_nuevo')}")
            
        except Exception as e:
            logger.error(f"❌ Error verificando pedido {pedido.numero_pedido}: {str(e)}")
            errores += 1
    
    response_data = {
        'success': True,
        'message': f'Verificación completada: {actualizados} pedidos actualizados',
        'total_encontrados': total,
        'actualizados': actualizados,
        'errores': errores,
        'fecha_limite': fecha_limite.isoformat(),
        'dias': dias,
        'pedidos': pedidos_procesados
    }
    
    logger.info(f"✅ Verificación completada: {actualizados} actualizados, {errores} errores")
    
    return Response(response_data)
