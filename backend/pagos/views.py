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


# ============================================================
# WEBPAY (TRANSBANK) - Integración para Chile
# ============================================================
# Para producción necesitas:
# 1. Registrarte en https://www.transbankdevelopers.cl/
# 2. Obtener credenciales de producción
# 3. Configurar WEBPAY_COMMERCE_CODE y WEBPAY_API_KEY en .env

WEBPAY_COMMERCE_CODE = os.getenv('WEBPAY_COMMERCE_CODE', '597055555532')  # Código de integración por defecto
WEBPAY_API_KEY = os.getenv('WEBPAY_API_KEY', '579B532A7440BB0C9079DED94D31EA1615BACEB56610332264630D42D0A36B1C')  # API Key de integración
WEBPAY_ENVIRONMENT = os.getenv('WEBPAY_ENVIRONMENT', 'integration')  # 'integration' o 'production'


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def webpay_create_transaction(request):
    """
    Crea una transacción de pago en Webpay Plus.
    Requiere instalar: pip install transbank-sdk
    """
    try:
        # Intentar importar transbank-sdk
        try:
            from transbank.webpay.webpay_plus.transaction import Transaction
            from transbank.common.integration_type import IntegrationType
            from transbank.common.options import WebpayOptions
        except ImportError:
            # Si no está instalado, simular para desarrollo
            logger.warning("transbank-sdk no instalado. Usando modo simulado.")
            
            data = request.data
            amount = data.get('amount', 0)
            order_id = data.get('order_id', f'order-{os.urandom(4).hex()}')
            return_url = data.get('return_url', '')
            
            # En modo desarrollo sin SDK, retornar URL simulada
            # En producción DEBES instalar: pip install transbank-sdk
            return Response({
                'url': 'https://webpay3gint.transbank.cl/webpayserver/initTransaction',
                'token': f'SIMULATED_TOKEN_{order_id}',
                'message': 'Webpay en modo desarrollo. Instala transbank-sdk para producción.',
                'simulated': True
            })
        
        data = request.data
        amount = int(data.get('amount', 0))
        order_id = str(data.get('order_id', f'order-{os.urandom(4).hex()}'))
        return_url = data.get('return_url', '')
        
        if amount <= 0:
            return Response({'error': 'El monto debe ser mayor a 0'}, status=400)
        
        if not return_url:
            return Response({'error': 'Se requiere return_url'}, status=400)
        
        # Configurar Webpay según ambiente
        if WEBPAY_ENVIRONMENT == 'production':
            options = WebpayOptions(WEBPAY_COMMERCE_CODE, WEBPAY_API_KEY, IntegrationType.LIVE)
        else:
            # Modo integración (testing)
            options = WebpayOptions(WEBPAY_COMMERCE_CODE, WEBPAY_API_KEY, IntegrationType.TEST)
        
        # Crear transacción
        tx = Transaction(options)
        session_id = f'session-{request.user.id}-{os.urandom(4).hex()}'
        
        response = tx.create(
            buy_order=order_id,
            session_id=session_id,
            amount=amount,
            return_url=return_url
        )
        
        logger.info(f"Transacción Webpay creada: order={order_id}, token={response.token[:20]}...")
        
        return Response({
            'url': response.url,
            'token': response.token
        })
        
    except Exception as e:
        logger.error(f"Error al crear transacción Webpay: {str(e)}")
        return Response({'error': str(e)}, status=500)


@api_view(['POST', 'GET'])
@permission_classes([AllowAny])
def webpay_confirm_transaction(request):
    """
    Confirma una transacción de Webpay después del retorno del usuario.
    """
    try:
        # Obtener token de la respuesta
        token = request.data.get('token_ws') or request.GET.get('token_ws')
        
        if not token:
            return Response({'error': 'Token no proporcionado', 'status': 'error'}, status=400)
        
        try:
            from transbank.webpay.webpay_plus.transaction import Transaction
            from transbank.common.integration_type import IntegrationType
            from transbank.common.options import WebpayOptions
        except ImportError:
            # Modo simulado
            if token.startswith('SIMULATED_TOKEN_'):
                order_id = token.replace('SIMULATED_TOKEN_', '')
                return Response({
                    'status': 'AUTHORIZED',
                    'amount': 0,
                    'buy_order': order_id,
                    'authorization_code': 'SIMULATED',
                    'payment_type_code': 'VD',
                    'simulated': True
                })
            return Response({'error': 'Token inválido'}, status=400)
        
        # Configurar Webpay
        if WEBPAY_ENVIRONMENT == 'production':
            options = WebpayOptions(WEBPAY_COMMERCE_CODE, WEBPAY_API_KEY, IntegrationType.LIVE)
        else:
            options = WebpayOptions(WEBPAY_COMMERCE_CODE, WEBPAY_API_KEY, IntegrationType.TEST)
        
        tx = Transaction(options)
        response = tx.commit(token)
        
        logger.info(f"Transacción Webpay confirmada: {response.buy_order}, status={response.status}")
        
        # Actualizar pedido si la transacción fue exitosa
        if response.status == 'AUTHORIZED':
            try:
                from pedidos.models import PedidoOnline
                pedido = PedidoOnline.objects.get(id=int(response.buy_order.replace('order-', '')))
                pedido.pagado = True
                pedido.metodo_pago = 'webpay'
                pedido.save()
                logger.info(f"Pedido {pedido.id} marcado como pagado via Webpay")
            except Exception as e:
                logger.error(f"Error al actualizar pedido: {str(e)}")
        
        return Response({
            'status': response.status,
            'amount': response.amount,
            'buy_order': response.buy_order,
            'authorization_code': response.authorization_code,
            'payment_type_code': response.payment_type_code,
            'response_code': response.response_code,
            'installments_number': response.installments_number,
            'card_number': response.card_detail.get('card_number', '') if hasattr(response, 'card_detail') else '',
        })
        
    except Exception as e:
        logger.error(f"Error al confirmar transacción Webpay: {str(e)}")
        return Response({'error': str(e), 'status': 'error'}, status=500)


@api_view(['GET'])
@permission_classes([AllowAny])
def webpay_status(request):
    """Verifica el estado de configuración de Webpay"""
    try:
        from transbank.webpay.webpay_plus.transaction import Transaction
        sdk_installed = True
    except ImportError:
        sdk_installed = False
    
    return Response({
        'sdk_installed': sdk_installed,
        'environment': WEBPAY_ENVIRONMENT,
        'commerce_code_configured': bool(os.getenv('WEBPAY_COMMERCE_CODE')),
        'api_key_configured': bool(os.getenv('WEBPAY_API_KEY')),
        'message': 'Para producción, registra tu comercio en transbankdevelopers.cl' if not sdk_installed else 'Webpay configurado correctamente'
    })


# ============================================================
# KHIPU - Transferencia Bancaria para Chile
# ============================================================
# Para producción:
# 1. Registrarte en https://khipu.com/
# 2. Crear una cuenta de cobrador
# 3. Obtener KHIPU_RECEIVER_ID y KHIPU_SECRET
# 4. Configurar las variables de entorno

import hashlib
import hmac
import json
from urllib.parse import urlencode

KHIPU_RECEIVER_ID = os.getenv('KHIPU_RECEIVER_ID', '')
KHIPU_SECRET = os.getenv('KHIPU_SECRET', '')
KHIPU_API_URL = 'https://khipu.com/api/2.0'


def khipu_sign(method, url, params, secret):
    """Genera la firma HMAC-SHA256 para las peticiones a Khipu"""
    # Ordenar parámetros alfabéticamente
    sorted_params = sorted(params.items())
    query_string = '&'.join([f"{k}={v}" for k, v in sorted_params])
    
    # Crear string para firmar
    to_sign = f"{method}&{url}&{query_string}"
    
    # Generar firma
    signature = hmac.new(
        secret.encode('utf-8'),
        to_sign.encode('utf-8'),
        hashlib.sha256
    ).hexdigest()
    
    return signature


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def khipu_create_payment(request):
    """
    Crea un pago en Khipu.
    Documentación: https://khipu.com/page/api
    """
    import requests as http_requests
    
    if not KHIPU_RECEIVER_ID or not KHIPU_SECRET:
        return Response({
            'error': 'Khipu no está configurado. Configura KHIPU_RECEIVER_ID y KHIPU_SECRET',
            'demo_mode': True,
            # En modo demo, simular una respuesta exitosa
            'payment_id': f'demo-{os.urandom(8).hex()}',
            'payment_url': 'https://khipu.com/payment/info/demo',
            'simplified_transfer_url': None,
            'transfer_url': None,
        }, status=200)
    
    try:
        data = request.data
        amount = int(data.get('amount', 0))
        subject = data.get('subject', 'Pago El Piñón')
        order_id = str(data.get('order_id', ''))
        payer_email = data.get('payer_email', request.user.email)
        return_url = data.get('return_url', '')
        cancel_url = data.get('cancel_url', '')
        
        if amount <= 0:
            return Response({'error': 'El monto debe ser mayor a 0'}, status=400)
        
        # Parámetros para crear el pago
        params = {
            'receiver_id': KHIPU_RECEIVER_ID,
            'subject': subject,
            'body': f'Pedido #{order_id}',
            'amount': str(amount),
            'currency': 'CLP',
            'transaction_id': order_id,
            'payer_email': payer_email,
            'return_url': return_url,
            'cancel_url': cancel_url,
            'notify_url': f'{os.getenv("BACKEND_URL", "https://elpinon-production-f267.up.railway.app")}/api/pagos/khipu/webhook/',
            'notify_api_version': '1.3',
        }
        
        # Crear la petición a Khipu
        url = f'{KHIPU_API_URL}/payments'
        
        headers = {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': f'Bearer {KHIPU_SECRET}',
        }
        
        response = http_requests.post(url, data=params, headers=headers)
        
        if response.status_code in [200, 201]:
            result = response.json()
            logger.info(f"Pago Khipu creado: {result.get('payment_id')}")
            
            return Response({
                'payment_id': result.get('payment_id'),
                'payment_url': result.get('payment_url'),
                'simplified_transfer_url': result.get('simplified_transfer_url'),
                'transfer_url': result.get('transfer_url'),
                'app_url': result.get('app_url'),
            })
        else:
            logger.error(f"Error Khipu: {response.status_code} - {response.text}")
            return Response({
                'error': f'Error al crear pago en Khipu: {response.text}'
            }, status=response.status_code)
            
    except Exception as e:
        logger.error(f"Error creando pago Khipu: {str(e)}")
        return Response({'error': str(e)}, status=500)


@api_view(['GET'])
@permission_classes([AllowAny])
def khipu_verify_payment(request, payment_id):
    """Verifica el estado de un pago en Khipu"""
    import requests as http_requests
    
    if not KHIPU_RECEIVER_ID or not KHIPU_SECRET:
        # Modo demo
        if payment_id.startswith('demo-'):
            return Response({
                'status': 'done',
                'status_detail': 'Pago simulado completado',
                'amount': 0,
                'payment_id': payment_id,
                'demo_mode': True,
            })
        return Response({'error': 'Khipu no está configurado'}, status=500)
    
    try:
        url = f'{KHIPU_API_URL}/payments/{payment_id}'
        headers = {
            'Authorization': f'Bearer {KHIPU_SECRET}',
        }
        
        response = http_requests.get(url, headers=headers)
        
        if response.status_code == 200:
            result = response.json()
            
            # Mapear estado de Khipu
            status = result.get('status', '')
            status_detail = result.get('status_detail', '')
            
            return Response({
                'status': status,
                'status_detail': status_detail,
                'amount': result.get('amount'),
                'payment_id': result.get('payment_id'),
                'transaction_id': result.get('transaction_id'),
                'payer_email': result.get('payer_email'),
                'bank': result.get('bank'),
                'bank_id': result.get('bank_id'),
            })
        else:
            return Response({
                'error': f'Error al verificar pago: {response.text}',
                'status': 'error'
            }, status=response.status_code)
            
    except Exception as e:
        logger.error(f"Error verificando pago Khipu: {str(e)}")
        return Response({'error': str(e), 'status': 'error'}, status=500)


@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
def khipu_webhook(request):
    """
    Webhook para recibir notificaciones de Khipu.
    Khipu envía notificaciones cuando el pago cambia de estado.
    """
    from pedidos.models import PedidoOnline, SeguimientoPedido
    
    try:
        data = request.data
        logger.info(f"Webhook Khipu recibido: {data}")
        
        notification_token = data.get('notification_token')
        
        if not notification_token and not KHIPU_SECRET:
            # Modo demo
            return Response({'status': 'ok', 'demo_mode': True})
        
        # Verificar el pago con el token de notificación
        import requests as http_requests
        
        url = f'{KHIPU_API_URL}/payments'
        headers = {
            'Authorization': f'Bearer {KHIPU_SECRET}',
        }
        params = {
            'notification_token': notification_token
        }
        
        response = http_requests.get(url, params=params, headers=headers)
        
        if response.status_code == 200:
            payment = response.json()
            status = payment.get('status')
            transaction_id = payment.get('transaction_id')  # Este es nuestro order_id
            amount = payment.get('amount')
            
            logger.info(f"Pago Khipu verificado: order={transaction_id}, status={status}, amount={amount}")
            
            if transaction_id:
                try:
                    pedido = PedidoOnline.objects.get(id=int(transaction_id))
                    estado_anterior = pedido.estado
                    
                    if status == 'done':
                        pedido.pagado = True
                        pedido.estado = 'confirmado'
                        pedido.metodo_pago = 'khipu'
                        pedido.save()
                        
                        SeguimientoPedido.objects.create(
                            pedido=pedido,
                            estado_anterior=estado_anterior,
                            estado_nuevo='confirmado',
                            notas=f"Pago confirmado via Khipu. Monto: ${amount}"
                        )
                        logger.info(f"Pedido {pedido.numero_pedido} pagado con Khipu")
                        
                except PedidoOnline.DoesNotExist:
                    logger.warning(f"Pedido no encontrado: {transaction_id}")
                except Exception as e:
                    logger.error(f"Error actualizando pedido: {str(e)}")
        
        return Response({'status': 'ok'})
        
    except Exception as e:
        logger.error(f"Error en webhook Khipu: {str(e)}")
        return Response({'error': str(e)}, status=500)


@api_view(['GET'])
@permission_classes([AllowAny])
def khipu_status(request):
    """Verifica el estado de configuración de Khipu"""
    return Response({
        'configured': bool(KHIPU_RECEIVER_ID and KHIPU_SECRET),
        'receiver_id_set': bool(KHIPU_RECEIVER_ID),
        'secret_set': bool(KHIPU_SECRET),
        'message': 'Khipu configurado correctamente' if (KHIPU_RECEIVER_ID and KHIPU_SECRET) else 'Configura KHIPU_RECEIVER_ID y KHIPU_SECRET para habilitar pagos con Khipu'
    })
