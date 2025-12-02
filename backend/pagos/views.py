import os
import logging
import mercadopago
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)

# Configuración de MercadoPago
MERCADOPAGO_ACCESS_TOKEN = os.getenv('MERCADOPAGO_ACCESS_TOKEN')
MERCADOPAGO_PUBLIC_KEY = os.getenv('MERCADOPAGO_PUBLIC_KEY')

# Inicializar SDK de MercadoPago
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
    """Obtiene información de un pago específico"""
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
                        
                        if status == 'approved':
                            pedido.pagado = True
                            pedido.estado = 'confirmado'
                            pedido.metodo_pago = 'mercadopago'
                            pedido.save()
                            
                            # Crear seguimiento
                            SeguimientoPedido.objects.create(
                                pedido=pedido,
                                estado_anterior=estado_anterior,
                                estado_nuevo='confirmado',
                                notas=f"Pago aprobado via MercadoPago. ID Pago: {resource_id}. Monto: ${transaction_amount}"
                            )
                            logger.info(f"Pedido {pedido.numero_pedido} actualizado a confirmado y pagado")
                            
                        elif status == 'rejected':
                            # No cambiar estado, solo registrar el intento fallido
                            SeguimientoPedido.objects.create(
                                pedido=pedido,
                                estado_anterior=estado_anterior,
                                estado_nuevo=estado_anterior,
                                notas=f"Pago rechazado via MercadoPago. ID Pago: {resource_id}"
                            )
                            logger.info(f"Pago rechazado para pedido {pedido.numero_pedido}")
                            
                        elif status in ['pending', 'in_process']:
                            # Pago pendiente
                            SeguimientoPedido.objects.create(
                                pedido=pedido,
                                estado_anterior=estado_anterior,
                                estado_nuevo=estado_anterior,
                                notas=f"Pago pendiente via MercadoPago. ID Pago: {resource_id}. Estado: {status}"
                            )
                            logger.info(f"Pago pendiente para pedido {pedido.numero_pedido}")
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
