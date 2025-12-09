import os
import logging
import hashlib
import hmac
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
                                notas=f"Pago aprobado via MercadoPago. ID Pago: {resource_id}. Monto: ${transaction_amount}"
                            )
                            logger.info(f"Pedido {pedido.numero_pedido} actualizado a confirmado y pagado (estado_pago: aprobado)")
                            
                        elif status == 'rejected':
                            # Marcar pago como rechazado pero mantener pedido
                            pedido.estado_pago = 'rechazado'
                            pedido.referencia_pago = str(resource_id)
                            pedido.save()
                            
                            SeguimientoPedido.objects.create(
                                pedido=pedido,
                                estado_anterior=estado_anterior,
                                estado_nuevo=estado_anterior,
                                notas=f"Pago rechazado via MercadoPago. ID Pago: {resource_id}"
                            )
                            logger.info(f"Pago rechazado para pedido {pedido.numero_pedido} (estado_pago: rechazado)")
                            
                        elif status == 'cancelled':
                            # Marcar pago como cancelado
                            pedido.estado_pago = 'cancelado'
                            pedido.referencia_pago = str(resource_id)
                            pedido.save()
                            
                            SeguimientoPedido.objects.create(
                                pedido=pedido,
                                estado_anterior=estado_anterior,
                                estado_nuevo=estado_anterior,
                                notas=f"Pago cancelado via MercadoPago. ID Pago: {resource_id}"
                            )
                            logger.info(f"Pago cancelado para pedido {pedido.numero_pedido} (estado_pago: cancelado)")
                            
                        elif status == 'refunded':
                            # Marcar pago como reembolsado
                            pedido.estado_pago = 'reembolsado'
                            pedido.pagado = False
                            pedido.referencia_pago = str(resource_id)
                            pedido.save()
                            
                            SeguimientoPedido.objects.create(
                                pedido=pedido,
                                estado_anterior=estado_anterior,
                                estado_nuevo=estado_anterior,
                                notas=f"Pago reembolsado via MercadoPago. ID Pago: {resource_id}"
                            )
                            logger.info(f"Pago reembolsado para pedido {pedido.numero_pedido} (estado_pago: reembolsado)")
                            
                        elif status in ['pending', 'in_process']:
                            # Mantener pago pendiente
                            pedido.estado_pago = 'pendiente'
                            pedido.referencia_pago = str(resource_id)
                            pedido.save()
                            
                            SeguimientoPedido.objects.create(
                                pedido=pedido,
                                estado_anterior=estado_anterior,
                                estado_nuevo=estado_anterior,
                                notas=f"Pago pendiente via MercadoPago. ID Pago: {resource_id}. Estado: {status}"
                            )
                            logger.info(f"Pago pendiente para pedido {pedido.numero_pedido} (estado_pago: pendiente)")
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


# ============================================================
# FLOW.CL - Pasarela de Pagos para Chile
# ============================================================
# Credenciales configuradas - Para producción usar https://www.flow.cl/api

FLOW_API_KEY = os.getenv('FLOW_API_KEY', '27F181CB-6BE4-4F07-A76E-1L83D7FC953E')
FLOW_SECRET_KEY = os.getenv('FLOW_SECRET_KEY', '165fc0d9f6087802272f1b8300fbeb11745cf3b2')
FLOW_API_URL = os.getenv('FLOW_API_URL', 'https://www.flow.cl/api')  # Producción


def flow_sign(params, secret_key):
    """Genera la firma para las peticiones a Flow"""
    # Ordenar parámetros alfabéticamente
    sorted_params = sorted(params.items())
    # Crear string para firmar
    to_sign = ''.join([f"{k}{v}" for k, v in sorted_params])
    # Generar firma HMAC-SHA256
    signature = hmac.new(
        secret_key.encode('utf-8'),
        to_sign.encode('utf-8'),
        hashlib.sha256
    ).hexdigest()
    return signature


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def flow_create_payment(request):
    """
    Crea un pago en Flow.cl
    Documentación: https://www.flow.cl/docs/api.html
    """
    import requests as http_requests
    
    if not FLOW_API_KEY or not FLOW_SECRET_KEY:
        return Response({
            'error': 'Flow no está configurado. Configura FLOW_API_KEY y FLOW_SECRET_KEY',
            'demo_mode': True,
            # En modo demo, simular una respuesta exitosa
            'token': f'demo-{os.urandom(8).hex()}',
            'url': 'https://sandbox.flow.cl/app/web/pay.php',
            'flowOrder': 0,
        }, status=200)
    
    try:
        data = request.data
        amount = int(data.get('amount', 0))
        subject = data.get('subject', 'Pago El Piñón')
        order_id = str(data.get('order_id', ''))
        payer_email = data.get('payer_email', request.user.email)
        return_url = data.get('return_url', '')
        
        if amount <= 0:
            return Response({'error': 'El monto debe ser mayor a 0'}, status=400)
        
        # Construir URL de confirmación
        backend_url = os.getenv('BACKEND_URL', 'https://elpinon-production-f267.up.railway.app')
        
        # Parámetros para crear el pago
        params = {
            'apiKey': FLOW_API_KEY,
            'commerceOrder': order_id,
            'subject': subject,
            'currency': 'CLP',
            'amount': str(amount),
            'email': payer_email,
            'urlConfirmation': f'{backend_url}/api/pagos/flow/webhook/',
            'urlReturn': return_url,
        }
        
        # Generar firma
        params['s'] = flow_sign(params, FLOW_SECRET_KEY)
        
        # Crear la petición a Flow
        url = f'{FLOW_API_URL}/payment/create'
        
        response = http_requests.post(url, data=params)
        
        if response.status_code in [200, 201]:
            result = response.json()
            logger.info(f"Pago Flow creado: {result.get('flowOrder')}")
            
            return Response({
                'token': result.get('token'),
                'url': result.get('url'),
                'flowOrder': result.get('flowOrder'),
            })
        else:
            logger.error(f"Error Flow: {response.status_code} - {response.text}")
            return Response({
                'error': f'Error al crear pago en Flow: {response.text}'
            }, status=response.status_code)
            
    except Exception as e:
        logger.error(f"Error creando pago Flow: {str(e)}")
        return Response({'error': str(e)}, status=500)


@api_view(['POST'])
@permission_classes([AllowAny])
def flow_confirm_payment(request):
    """
    Confirma y obtiene el estado de un pago en Flow
    """
    import requests as http_requests
    
    token = request.data.get('token', '')
    
    if not token:
        return Response({'error': 'Token no proporcionado'}, status=400)
    
    # Modo demo
    if token.startswith('demo-') or not FLOW_API_KEY:
        return Response({
            'status': 2,  # Pagado
            'status_text': 'Pago simulado completado',
            'amount': 0,
            'flowOrder': 0,
            'commerceOrder': token.replace('demo-', ''),
            'paymentMethod': '1',
            'payer': 'demo@example.com',
            'demo_mode': True,
        })
    
    try:
        params = {
            'apiKey': FLOW_API_KEY,
            'token': token,
        }
        params['s'] = flow_sign(params, FLOW_SECRET_KEY)
        
        url = f'{FLOW_API_URL}/payment/getStatus'
        response = http_requests.post(url, data=params)
        
        if response.status_code == 200:
            result = response.json()
            logger.info(f"Estado pago Flow: order={result.get('commerceOrder')}, status={result.get('status')}")
            
            # Flow status: 1=pendiente, 2=pagado, 3=rechazado, 4=anulado
            return Response({
                'status': result.get('status'),
                'status_text': result.get('statusDescription', ''),
                'amount': result.get('amount'),
                'flowOrder': result.get('flowOrder'),
                'commerceOrder': result.get('commerceOrder'),
                'paymentMethod': result.get('paymentData', {}).get('media', ''),
                'payer': result.get('payer', ''),
            })
        else:
            return Response({
                'error': f'Error al verificar pago: {response.text}',
                'status': 0
            }, status=response.status_code)
            
    except Exception as e:
        logger.error(f"Error verificando pago Flow: {str(e)}")
        return Response({'error': str(e), 'status': 0}, status=500)


@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
def flow_webhook(request):
    """
    Webhook para recibir notificaciones de Flow.
    Flow envía notificaciones cuando el pago cambia de estado.
    """
    from pedidos.models import PedidoOnline, SeguimientoPedido
    import requests as http_requests
    
    try:
        # Flow envía el token en el webhook
        token = request.data.get('token', '') or request.POST.get('token', '')
        
        logger.info(f"Webhook Flow recibido con token: {token[:20] if token else 'none'}...")
        
        if not token:
            return Response({'error': 'Token no recibido'}, status=400)
        
        if not FLOW_API_KEY or not FLOW_SECRET_KEY:
            logger.warning("Flow no configurado, ignorando webhook")
            return Response({'status': 'ok', 'demo_mode': True})
        
        # Obtener estado del pago
        params = {
            'apiKey': FLOW_API_KEY,
            'token': token,
        }
        params['s'] = flow_sign(params, FLOW_SECRET_KEY)
        
        url = f'{FLOW_API_URL}/payment/getStatus'
        response = http_requests.post(url, data=params)
        
        if response.status_code == 200:
            result = response.json()
            status = result.get('status')
            commerce_order = result.get('commerceOrder')
            amount = result.get('amount')
            
            logger.info(f"Pago Flow: order={commerce_order}, status={status}, amount={amount}")
            
            if commerce_order:
                try:
                    pedido = PedidoOnline.objects.get(id=int(commerce_order))
                    estado_anterior = pedido.estado
                    
                    if status == 2:  # Pagado
                        pedido.pagado = True
                        pedido.estado = 'confirmado'
                        pedido.metodo_pago = 'flow'
                        pedido.save()
                        
                        SeguimientoPedido.objects.create(
                            pedido=pedido,
                            estado_anterior=estado_anterior,
                            estado_nuevo='confirmado',
                            notas=f"Pago confirmado via Flow.cl. Monto: ${amount}"
                        )
                        logger.info(f"Pedido {pedido.numero_pedido} pagado con Flow")
                        
                    elif status == 3:  # Rechazado
                        SeguimientoPedido.objects.create(
                            pedido=pedido,
                            estado_anterior=estado_anterior,
                            estado_nuevo=estado_anterior,
                            notas=f"Pago rechazado via Flow.cl"
                        )
                        logger.info(f"Pago rechazado para pedido {pedido.numero_pedido}")
                        
                except PedidoOnline.DoesNotExist:
                    logger.warning(f"Pedido no encontrado: {commerce_order}")
                except Exception as e:
                    logger.error(f"Error actualizando pedido: {str(e)}")
        
        return Response({'status': 'ok'})
        
    except Exception as e:
        logger.error(f"Error en webhook Flow: {str(e)}")
        return Response({'error': str(e)}, status=500)


@api_view(['GET'])
@permission_classes([AllowAny])
def flow_status(request):
    """Verifica el estado de configuración de Flow"""
    is_sandbox = 'sandbox' in FLOW_API_URL
    return Response({
        'configured': bool(FLOW_API_KEY and FLOW_SECRET_KEY),
        'api_key_set': bool(FLOW_API_KEY),
        'secret_key_set': bool(FLOW_SECRET_KEY),
        'environment': 'sandbox' if is_sandbox else 'production',
        'message': 'Flow configurado correctamente' if (FLOW_API_KEY and FLOW_SECRET_KEY) else 'Configura FLOW_API_KEY y FLOW_SECRET_KEY para habilitar pagos con Flow'
    })
