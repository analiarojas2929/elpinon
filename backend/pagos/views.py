import os
import logging
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

logger = logging.getLogger(__name__)

# ============================================================
# PAGOS CON TARJETA COMENTADO
# ============================================================
# Todo el código de MercadoPago/Flow ha sido comentado
# Ahora solo se procesan pedidos por WhatsApp con pago presencial o transferencia
# Los pedidos se registran en el dashboard para confirmación manual

@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """Health check endpoint para Railway"""
    return Response({'status': 'ok', 'message': 'Pagos deshabilitados - Solo WhatsApp'})

"""
CODIGO COMENTADO DE MERCADOPAGO - Para reactivar, descomentar desde aquí hasta el final del archivo

import mercadopago
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from dotenv import load_dotenv

load_dotenv()

MERCADOPAGO_ACCESS_TOKEN = os.getenv('MERCADOPAGO_ACCESS_TOKEN')
MERCADOPAGO_PUBLIC_KEY = os.getenv('MERCADOPAGO_PUBLIC_KEY')
sdk = None
if MERCADOPAGO_ACCESS_TOKEN:
    sdk = mercadopago.SDK(MERCADOPAGO_ACCESS_TOKEN)


@api_view(['GET'])
@permission_classes([AllowAny])
def mercadopago_config(request):
    """Retorna la configuración pública de MercadoPago para el frontend"""
    return Response({
        'public_key': MERCADOPAGO_PUBLIC_KEY,
        'configured': bool(MERCADOPAGO_ACCESS_TOKEN and MERCADOPAGO_PUBLIC_KEY)
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_preference(request):
    """
    Crea una preferencia de pago en MercadoPago.
    El frontend envía los items y datos del pedido, el backend crea la preferencia segura.
    """
    if not sdk:
        return Response({
            'error': 'MercadoPago no está configurado en el servidor'
        }, status=500)
    
    try:
        data = request.data
        items = data.get('items', [])
        payer_data = data.get('payer', {})
        order_id = data.get('order_id')
        
        if not items:
            return Response({'error': 'Se requieren items para crear la preferencia'}, status=400)
        
        # Obtener URLs base del frontend - verificar múltiples fuentes
        frontend_url = os.getenv('FRONTEND_URL')
        if not frontend_url:
            # Intentar obtener del header Origin o Referer
            origin = request.META.get('HTTP_ORIGIN', '')
            referer = request.META.get('HTTP_REFERER', '')
            if origin:
                frontend_url = origin
            elif referer:
                # Extraer el dominio base del referer
                from urllib.parse import urlparse
                parsed = urlparse(referer)
                frontend_url = f"{parsed.scheme}://{parsed.netloc}"
            else:
                # Fallback a producción
                frontend_url = 'https://elpinon.almacenlocal.com'
        
        is_localhost = 'localhost' in frontend_url or '127.0.0.1' in frontend_url
        
        logger.info(f"URLs de retorno configuradas para: {frontend_url}")
        
        # Construir items para MercadoPago
        mp_items = []
        for item in items:
            mp_items.append({
                'title': item.get('title', 'Producto'),
                'quantity': int(item.get('quantity', 1)),
                'unit_price': int(item.get('unit_price', 0)),  # MercadoPago CLP usa enteros
                'currency_id': 'CLP',
            })
        
        # Construir preferencia
        preference_data = {
            'items': mp_items,
            'payer': {
                'email': payer_data.get('email', request.user.email),
                'name': payer_data.get('name', request.user.first_name or request.user.username),
            },
            'back_urls': {
                'success': f'{frontend_url}/checkout/success',
                'failure': f'{frontend_url}/checkout/failure',
                'pending': f'{frontend_url}/checkout/pending',
            },
            'external_reference': str(order_id) if order_id else f'order-{request.user.id}-{os.urandom(4).hex()}',
            'statement_descriptor': 'El Piñón',
        }
        
        # Solo agregar auto_return si no es localhost (requiere HTTPS)
        if not is_localhost:
            preference_data['auto_return'] = 'approved'
            preference_data['notification_url'] = f'{os.getenv("BACKEND_URL", "https://elpinon-production-f267.up.railway.app")}/api/pagos/webhook/'
        
        logger.info(f"Creando preferencia MercadoPago con back_urls: success={preference_data['back_urls']['success']}, failure={preference_data['back_urls']['failure']}, pending={preference_data['back_urls']['pending']}")
        logger.info(f"Auto return: {'enabled' if not is_localhost else 'disabled'} (is_localhost={is_localhost})")
        
        # Crear preferencia usando el SDK
        preference_response = sdk.preference().create(preference_data)
        preference = preference_response.get('response', {})
        
        if preference_response.get('status') not in [200, 201]:
            logger.error(f"Error MercadoPago: {preference_response}")
            return Response({
                'error': 'Error al crear preferencia en MercadoPago',
                'detail': preference_response
            }, status=500)
        
        logger.info(f"Preferencia creada exitosamente: {preference.get('id')}")
        
        return Response({
            'preference_id': preference.get('id'),
            'init_point': preference.get('init_point'),
            'sandbox_init_point': preference.get('sandbox_init_point'),
        })
        
    except Exception as e:
        logger.error(f"Error creando preferencia: {str(e)}")
        return Response({'error': str(e)}, status=500)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_payment(request, payment_id):
    """Obtiene información de un pago específico y actualiza el pedido si es necesario"""
    from pedidos.models import PedidoOnline, SeguimientoPedido
    
    if not sdk:
        return Response({'error': 'MercadoPago no está configurado'}, status=500)
    
    try:
        payment_response = sdk.payment().get(payment_id)
        payment = payment_response.get('response', {})
        
        if payment_response.get('status') != 200:
            return Response({
                'error': 'Pago no encontrado',
                'detail': payment_response
            }, status=404)
        
        # Datos del pago
        payment_status = payment.get('status')
        external_reference = payment.get('external_reference')
        
        # Intentar actualizar el pedido si existe
        if external_reference:
            try:
                pedido_id = int(external_reference)
                pedido = PedidoOnline.objects.filter(id=pedido_id).first()
                
                if pedido:
                    # Actualizar estado del pago según lo que dice MercadoPago
                    estado_pago_nuevo = None
                    if payment_status == 'approved':
                        estado_pago_nuevo = 'aprobado'
                        pedido.pagado = True
                        pedido.estado = 'confirmado'
                    elif payment_status in ['rejected', 'cancelled']:
                        estado_pago_nuevo = 'rechazado' if payment_status == 'rejected' else 'cancelado'
                        pedido.pagado = False
                    elif payment_status in ['in_process', 'pending']:
                        estado_pago_nuevo = 'pendiente'
                        pedido.pagado = False
                    
                    if estado_pago_nuevo and pedido.estado_pago != estado_pago_nuevo:
                        pedido.estado_pago = estado_pago_nuevo
                        pedido.referencia_pago = str(payment_id)
                        pedido.save()
                        logger.info(f"Pedido {pedido.numero_pedido} actualizado al verificar pago. Estado pago: {estado_pago_nuevo}")
            except (ValueError, TypeError):
                pass
        
        return Response({
            'id': payment.get('id'),
            'status': payment.get('status'),
            'status_detail': payment.get('status_detail'),
            'amount': payment.get('transaction_amount'),
            'currency': payment.get('currency_id'),
            'payment_method': payment.get('payment_method_id'),
            'external_reference': payment.get('external_reference'),
            'date_created': payment.get('date_created'),
            'date_approved': payment.get('date_approved'),
        })
        
    except Exception as e:
        logger.error(f"Error obteniendo pago: {str(e)}")
        return Response({'error': str(e)}, status=500)


@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
def mercadopago_webhook(request):
    """
    Webhook para recibir notificaciones de MercadoPago.
    MercadoPago envía notificaciones cuando el estado de un pago cambia.
    """
    from pedidos.models import PedidoOnline, SeguimientoPedido
    
    try:
        data = request.data
        logger.info(f"Webhook MercadoPago recibido: {data}")
        
        # MercadoPago envía el tipo de notificación
        topic = data.get('type') or request.GET.get('topic')
        resource_id = data.get('data', {}).get('id') or request.GET.get('id')
        
        if topic == 'payment' and resource_id:
            # Obtener detalles del pago
            if sdk:
                payment_response = sdk.payment().get(resource_id)
                payment = payment_response.get('response', {})
                
                status = payment.get('status')
                external_reference = payment.get('external_reference')
                transaction_amount = payment.get('transaction_amount')
                
                logger.info(f"Pago {resource_id}: status={status}, order={external_reference}, amount={transaction_amount}")
                
                # Actualizar el estado del pedido en la base de datos
                if external_reference:
                    # El external_reference puede ser el ID o el número de pedido
                    pedido = None
                    try:
                        # Intentar buscar por ID numérico
                        pedido_id = int(external_reference)
                        pedido = PedidoOnline.objects.filter(id=pedido_id).first()
                    except ValueError:
                        # Si no es numérico, buscar por número de pedido
                        pedido = PedidoOnline.objects.filter(numero_pedido=external_reference).first()
                    
                    if pedido:
                        estado_anterior = pedido.estado
                        estado_pago_anterior = pedido.estado_pago
                        
                        if status == 'approved':
                            # Pago aprobado - confirmar pedido
                            pedido.pagado = True
                            pedido.estado_pago = 'aprobado'
                            pedido.estado = 'confirmado'
                            pedido.metodo_pago = 'mercadopago'
                            pedido.referencia_pago = str(resource_id)
                            pedido.save()
                            
                            # Crear seguimiento
                            SeguimientoPedido.objects.create(
                                pedido=pedido,
                                estado_anterior=estado_anterior,
                                estado_nuevo='confirmado',
                                notas=f"Pago APROBADO via MercadoPago. ID Pago: {resource_id}. Monto: ${transaction_amount}"
                            )
                            logger.info(f"✅ Pedido {pedido.numero_pedido} - Pago APROBADO (estado_pago: aprobado, estado: confirmado)")
                            
                            # Enviar email de confirmación al cliente SOLO si pago está aprobado
                            if pedido.estado_pago == 'aprobado' and pedido.pagado:
                                try:
                                    from pedidos.emails import enviar_email_cambio_estado
                                    enviar_email_cambio_estado(pedido)
                                    logger.info(f"📧 Email de confirmación enviado para pedido {pedido.numero_pedido}")
                                except Exception as e:
                                    logger.error(f"Error enviando email de confirmación: {str(e)}")
                            else:
                                logger.info(f"📧 Email NO enviado - Estado pago: {pedido.estado_pago}, Pagado: {pedido.pagado}")
                            
                        elif status == 'rejected' or status == 'cancelled':
                            # Pago rechazado o cancelado - marcar como rechazado/cancelado pero NO eliminar pedido
                            pedido.pagado = False
                            pedido.estado_pago = 'rechazado' if status == 'rejected' else 'cancelado'
                            pedido.referencia_pago = str(resource_id)
                            # NO cambiar el estado del pedido, mantenerlo como estaba (probablemente 'pendiente')
                            pedido.save()
                            
                            SeguimientoPedido.objects.create(
                                pedido=pedido,
                                estado_anterior=estado_anterior,
                                estado_nuevo=estado_anterior,  # Estado del pedido no cambia
                                notas=f"Pago {'RECHAZADO' if status == 'rejected' else 'CANCELADO'} via MercadoPago. ID Pago: {resource_id}. Detalle: {payment.get('status_detail', 'N/A')}"
                            )
                            logger.warning(f"❌ Pedido {pedido.numero_pedido} - Pago {'RECHAZADO' if status == 'rejected' else 'CANCELADO'} (estado_pago: {pedido.estado_pago})")
                            
                        elif status == 'in_process' or status == 'pending':
                            # Pago en proceso o pendiente - mantener como pendiente
                            pedido.pagado = False
                            pedido.estado_pago = 'pendiente'
                            pedido.referencia_pago = str(resource_id)
                            pedido.save()
                            
                            SeguimientoPedido.objects.create(
                                pedido=pedido,
                                estado_anterior=estado_anterior,
                                estado_nuevo=estado_anterior,
                                notas=f"Pago en proceso/pendiente via MercadoPago. ID Pago: {resource_id}. Estado: {status}. Detalle: {payment.get('status_detail', 'N/A')}"
                            )
                            logger.info(f"⏳ Pedido {pedido.numero_pedido} - Pago PENDIENTE (estado_pago: pendiente)")
                        
                        else:
                            # Estado no reconocido - registrar en seguimiento
                            pedido.referencia_pago = str(resource_id)
                            pedido.save()
                            
                            SeguimientoPedido.objects.create(
                                pedido=pedido,
                                estado_anterior=estado_anterior,
                                estado_nuevo=estado_anterior,
                                notas=f"Estado de pago no reconocido: {status}. ID Pago: {resource_id}"
                            )
                            logger.warning(f"⚠️ Pedido {pedido.numero_pedido} - Estado de pago no reconocido: {status}")
                    else:
                        logger.warning(f"No se encontró pedido con referencia: {external_reference}")
        
        return Response({'status': 'ok'})
        
    except Exception as e:
        logger.error(f"Error en webhook: {str(e)}")
        return Response({'error': str(e)}, status=500)


@api_view(['GET'])
@permission_classes([AllowAny])
def diagnostico_mercadopago(request):
    """Endpoint de diagnóstico para verificar la configuración de MercadoPago"""
    resultado = {
        'configurado': bool(sdk),
        'credenciales': {
            'access_token': bool(MERCADOPAGO_ACCESS_TOKEN),
            'public_key': bool(MERCADOPAGO_PUBLIC_KEY),
        }
    }
    
    if sdk:
        try:
            # Verificar credenciales obteniendo info del usuario
            user_response = sdk.user().get()
            user = user_response.get('response', {})
            
            resultado['cuenta'] = {
                'id': user.get('id'),
                'email': user.get('email'),
                'site_id': user.get('site_id'),
                'country_id': user.get('country_id'),
            }
            resultado['status'] = 'OK'
        except Exception as e:
            resultado['status'] = 'ERROR'
            resultado['error'] = str(e)
    else:
        resultado['status'] = 'NO_CONFIGURADO'
        resultado['mensaje'] = 'Configura MERCADOPAGO_ACCESS_TOKEN en las variables de entorno'
    
    return Response(resultado)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def verificar_estado_pago_pedido(request, pedido_id):
    """
    Verifica el estado actual del pago de un pedido en MercadoPago.
    Útil para sincronizar el estado cuando el webhook no llegó.
    """
    from pedidos.models import PedidoOnline, SeguimientoPedido
    
    if not sdk:
        return Response({'error': 'MercadoPago no está configurado'}, status=500)
    
    try:
        # Obtener el pedido
        pedido = PedidoOnline.objects.filter(id=pedido_id).first()
        
        if not pedido:
            return Response({'error': 'Pedido no encontrado'}, status=404)
        
        # Verificar permisos - solo el dueño o admin puede verificar
        if hasattr(request.user, 'profile'):
            if not request.user.profile.es_admin and pedido.cliente.email != request.user.email:
                return Response({'error': 'No tienes permiso para verificar este pedido'}, status=403)
        
        # Si el pedido no tiene referencia de pago, no hay nada que verificar
        if not pedido.referencia_pago:
            return Response({
                'pedido_id': pedido.id,
                'numero_pedido': pedido.numero_pedido,
                'estado_pago': pedido.estado_pago,
                'mensaje': 'Este pedido no tiene referencia de pago de MercadoPago'
            })
        
        # Consultar el pago en MercadoPago
        payment_response = sdk.payment().get(pedido.referencia_pago)
        payment = payment_response.get('response', {})
        
        if payment_response.get('status') != 200:
            return Response({
                'error': 'No se pudo obtener información del pago',
                'pedido_id': pedido.id,
                'estado_pago_actual': pedido.estado_pago
            }, status=500)
        
        # Estado en MercadoPago
        mp_status = payment.get('status')
        estado_pago_anterior = pedido.estado_pago
        
        # Sincronizar estado si es diferente
        actualizado = False
        if mp_status == 'approved' and pedido.estado_pago != 'aprobado':
            pedido.pagado = True
            pedido.estado_pago = 'aprobado'
            pedido.estado = 'confirmado'
            actualizado = True
            
            SeguimientoPedido.objects.create(
                pedido=pedido,
                estado_anterior=pedido.estado,
                estado_nuevo='confirmado',
                notas=f"Estado sincronizado desde MercadoPago: APROBADO"
            )
            
        elif mp_status in ['rejected', 'cancelled'] and pedido.estado_pago not in ['rechazado', 'cancelado']:
            pedido.pagado = False
            pedido.estado_pago = 'rechazado' if mp_status == 'rejected' else 'cancelado'
            actualizado = True
            
            SeguimientoPedido.objects.create(
                pedido=pedido,
                estado_anterior=pedido.estado,
                estado_nuevo=pedido.estado,
                notas=f"Estado sincronizado desde MercadoPago: {'RECHAZADO' if mp_status == 'rejected' else 'CANCELADO'}"
            )
        
        elif mp_status in ['pending', 'in_process'] and pedido.estado_pago != 'pendiente':
            pedido.estado_pago = 'pendiente'
            actualizado = True
        
        if actualizado:
            pedido.save()
            logger.info(f"Estado de pago actualizado para pedido {pedido.numero_pedido}: {estado_pago_anterior} -> {pedido.estado_pago}")
        
        return Response({
            'pedido_id': pedido.id,
            'numero_pedido': pedido.numero_pedido,
            'estado_pago_anterior': estado_pago_anterior,
            'estado_pago_actual': pedido.estado_pago,
            'mercadopago_status': mp_status,
            'actualizado': actualizado,
            'pago_detalle': {
                'id': payment.get('id'),
                'status': mp_status,
                'status_detail': payment.get('status_detail'),
                'amount': payment.get('transaction_amount'),
                'date_approved': payment.get('date_approved'),
            }
        })
        
    except Exception as e:
        logger.error(f"Error verificando estado de pago: {str(e)}")
        return Response({'error': str(e)}, status=500)
    """
