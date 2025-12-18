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
        
        # Si no viene order_id, generar uno único
        if not order_id:
            import time
            order_id = f'flow-{request.user.id}-{int(time.time())}'
            logger.info(f"📝 Generando order_id automático: {order_id}")
        
        if amount <= 0:
            return Response({'error': 'El monto debe ser mayor a 0'}, status=400)
        
        # Obtener datos adicionales para crear el pedido después
        cart_data = data.get('cart_data', [])
        direccion_id = data.get('direccion_id')
        
        # Construir URL de confirmación
        backend_url = os.getenv('BACKEND_URL', 'https://elpinon-production-f267.up.railway.app')
        
        # Preparar datos opcionales para recuperar en el webhook (JSON string)
        import json
        optional_data = json.dumps({
            'cart_data': cart_data,
            'direccion_id': direccion_id,
            'user_id': request.user.id,
        })
        
        logger.info(f"📝 Creando pago Flow con order_id: {order_id}, user: {request.user.email}")
        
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
            'optional': optional_data,  # Datos para recuperar en el webhook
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
            
            # Intentar parsear el error de Flow
            error_message = 'Error al crear pago en Flow'
            error_detail = None
            try:
                error_data = response.json()
                error_code = error_data.get('code')
                flow_message = error_data.get('message', '')
                
                # Mapear códigos de error comunes a mensajes amigables
                error_messages = {
                    1901: f'El monto mínimo para pagar con Flow es de $350 CLP. El monto actual es ${amount} CLP.',
                    1902: 'El monto supera el máximo permitido por Flow.',
                    1903: 'El correo electrónico es inválido.',
                    1904: 'La orden de comercio ya existe.',
                    2001: 'API Key inválida. Contacta al administrador.',
                    2002: 'Firma inválida. Contacta al administrador.',
                }
                
                if error_code in error_messages:
                    error_message = error_messages[error_code]
                else:
                    error_message = f'{flow_message} (Código: {error_code})'
                
                error_detail = {
                    'code': error_code,
                    'message': flow_message,
                    'friendly_message': error_message
                }
            except:
                error_message = f'Error al crear pago en Flow: {response.text}'
            
            return Response({
                'error': error_message,
                'detail': error_detail,
                'min_amount_clp': 350 if error_detail and error_detail.get('code') == 1901 else None
            }, status=400 if response.status_code >= 400 else response.status_code)
            
    except Exception as e:
        logger.error(f"Error creando pago Flow: {str(e)}")
        return Response({'error': str(e)}, status=500)


@api_view(['POST'])
@permission_classes([AllowAny])
def flow_confirm_payment(request):
    """
    Confirma y obtiene el estado de un pago en Flow.
    También actualiza el pedido si se proporciona el commerce_order.
    """
    from pedidos.models import PedidoOnline, SeguimientoPedido
    import requests as http_requests
    
    token = request.data.get('token', '')
    
    logger.info(f"🔍 Flow confirm payment - Token recibido: {token[:20] if token else 'VACIO'}...")
    logger.info(f"🔍 Request data completo: {request.data}")
    
    if not token:
        logger.error("❌ Token no proporcionado en request")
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
        
        logger.info(f"📡 Flow API response status: {response.status_code}")
        logger.info(f"📡 Flow API response text: {response.text[:500]}")
        
        if response.status_code == 200:
            result = response.json()
            flow_status = result.get('status')
            commerce_order = result.get('commerceOrder')
            
            logger.info(f"✅ Estado pago Flow: order={commerce_order}, status={flow_status}, description={result.get('statusDescription')}")
            
            # Intentar actualizar el pedido si existe
            if commerce_order:
                try:
                    pedido = PedidoOnline.objects.get(id=int(commerce_order))
                    estado_anterior = pedido.estado
                    
                    # Flow status: 1=pendiente, 2=pagado, 3=rechazado, 4=anulado
                    if flow_status == 2:  # Pagado
                        pedido.pagado = True
                        pedido.estado_pago = 'aprobado'
                        pedido.estado = 'confirmado'
                        pedido.metodo_pago = 'flow'
                        pedido.referencia_pago = str(result.get('flowOrder', ''))
                        pedido.save()
                        
                        SeguimientoPedido.objects.create(
                            pedido=pedido,
                            estado_anterior=estado_anterior,
                            estado_nuevo='confirmado',
                            notas=f"Pago APROBADO via Flow.cl. Flow Order: {result.get('flowOrder')}. Monto: ${result.get('amount')}"
                        )
                        logger.info(f"✅ Pedido {pedido.numero_pedido} - Pago APROBADO via Flow (estado_pago: aprobado)")
                        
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
                        
                    elif flow_status == 3:  # Rechazado
                        pedido.pagado = False
                        pedido.estado_pago = 'rechazado'
                        pedido.referencia_pago = str(result.get('flowOrder', ''))
                        pedido.save()
                        
                        SeguimientoPedido.objects.create(
                            pedido=pedido,
                            estado_anterior=estado_anterior,
                            estado_nuevo=estado_anterior,
                            notas=f"Pago RECHAZADO via Flow.cl. Flow Order: {result.get('flowOrder')}"
                        )
                        logger.warning(f"❌ Pedido {pedido.numero_pedido} - Pago RECHAZADO via Flow (estado_pago: rechazado)")
                        
                    elif flow_status == 4:  # Anulado
                        pedido.pagado = False
                        pedido.estado_pago = 'cancelado'
                        pedido.referencia_pago = str(result.get('flowOrder', ''))
                        pedido.save()
                        
                        SeguimientoPedido.objects.create(
                            pedido=pedido,
                            estado_anterior=estado_anterior,
                            estado_nuevo=estado_anterior,
                            notas=f"Pago CANCELADO/ANULADO via Flow.cl. Flow Order: {result.get('flowOrder')}"
                        )
                        logger.warning(f"🚫 Pedido {pedido.numero_pedido} - Pago CANCELADO via Flow (estado_pago: cancelado)")
                        
                    elif flow_status == 1:  # Pendiente
                        pedido.estado_pago = 'pendiente'
                        pedido.referencia_pago = str(result.get('flowOrder', ''))
                        pedido.save()
                        
                        logger.info(f"⏳ Pedido {pedido.numero_pedido} - Pago PENDIENTE via Flow (estado_pago: pendiente)")
                        
                except PedidoOnline.DoesNotExist:
                    logger.warning(f"Pedido no encontrado: {commerce_order}")
                except ValueError:
                    logger.warning(f"Commerce order inválido: {commerce_order}")
            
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
            logger.error(f"❌ Flow API error: status={response.status_code}, text={response.text}")
            
            # Intentar parsear el error de Flow
            try:
                error_data = response.json()
                error_msg = error_data.get('message', error_data.get('error', response.text))
            except:
                error_msg = response.text
            
            return Response({
                'error': f'Error al verificar pago con Flow: {error_msg}',
                'status': 0
            }, status=400)
            
    except Exception as e:
        logger.error(f"❌ Exception verificando pago Flow: {str(e)}")
        logger.exception(e)
        return Response({'error': str(e), 'status': 0}, status=500)


@csrf_exempt
@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def flow_webhook(request):
    """
    Webhook para recibir notificaciones de Flow.
    Flow envía notificaciones cuando el pago cambia de estado.
    
    IMPORTANTE: Flow hace una verificación GET inicial para comprobar que el webhook está disponible.
    Debe responder con HTTP 200 tanto a GET como a POST.
    """
    from pedidos.models import PedidoOnline, SeguimientoPedido
    import requests as http_requests
    
    # LOGS DETALLADOS PARA DEBUG (usando print para Railway)
    print("=" * 80)
    print(f"🔔 WEBHOOK FLOW - Método: {request.method}")
    print(f"🔔 URL completa: {request.build_absolute_uri()}")
    print(f"🔔 Headers: {dict(request.headers)}")
    print(f"🔔 GET params: {request.GET.dict()}")
    print(f"🔔 POST data: {request.POST.dict()}")
    print(f"🔔 Body data: {request.data}")
    print(f"🔔 Content-Type: {request.content_type}")
    print("=" * 80)
    
    logger.info("=" * 80)
    logger.info(f"🔔 WEBHOOK FLOW - Método: {request.method}")
    logger.info(f"🔔 URL completa: {request.build_absolute_uri()}")
    logger.info(f"🔔 Headers: {dict(request.headers)}")
    logger.info(f"🔔 GET params: {request.GET.dict()}")
    logger.info(f"🔔 POST data: {request.POST.dict()}")
    logger.info(f"🔔 Body data: {request.data}")
    logger.info(f"🔔 Content-Type: {request.content_type}")
    logger.info("=" * 80)
    
    # Si es una verificación GET de Flow, responder OK
    if request.method == 'GET':
        print("✅ Webhook Flow - Verificación GET recibida")
        logger.info("✅ Webhook Flow - Verificación GET recibida")
        return Response({'status': 'ok', 'message': 'Webhook activo'})
    
    try:
        # Flow envía el token como parámetro GET en la URL: /webhook/?token=abc123
        # Primero intentar GET params, luego POST data, luego request body
        token = request.GET.get('token', '') or request.POST.get('token', '') or request.data.get('token', '')
        
        print(f"🔑 Token recibido: {token[:20] if token else 'NINGUNO'}...")
        print(f"🔑 Fuente del token: GET={bool(request.GET.get('token'))}, POST={bool(request.POST.get('token'))}, DATA={bool(request.data.get('token'))}")
        
        logger.info(f"🔑 Token recibido: {token[:20] if token else 'NINGUNO'}...")
        logger.info(f"🔑 Fuente del token: GET={bool(request.GET.get('token'))}, POST={bool(request.POST.get('token'))}, DATA={bool(request.data.get('token'))}")
        
        if not token:
            print("❌ No se recibió token en el webhook")
            print(f"❌ Debugging - GET: {request.GET.dict()}, POST: {request.POST.dict()}, DATA: {request.data}")
            logger.error("❌ No se recibió token en el webhook")
            logger.error(f"❌ Debugging - GET: {request.GET.dict()}, POST: {request.POST.dict()}, DATA: {request.data}")
            return Response({'error': 'Token no recibido'}, status=400)
        
        if not FLOW_API_KEY or not FLOW_SECRET_KEY:
            logger.warning("⚠️ Flow no configurado, ignorando webhook")
            return Response({'status': 'ok', 'demo_mode': True})
        
        # Obtener estado del pago desde Flow
        params = {
            'apiKey': FLOW_API_KEY,
            'token': token,
        }
        params['s'] = flow_sign(params, FLOW_SECRET_KEY)
        
        url = f'{FLOW_API_URL}/payment/getStatus'
        print(f"📡 Consultando estado a Flow API: {url}")
        logger.info(f"📡 Consultando estado a Flow API: {url}")
        
        response = http_requests.post(url, data=params)
        print(f"📡 Flow API respondió con status: {response.status_code}")
        logger.info(f"📡 Flow API respondió con status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"📡 Flow API response JSON: {result}")
            
            flow_status = result.get('status')
            commerce_order = result.get('commerceOrder')
            amount = result.get('amount')
            flow_order = result.get('flowOrder')
            optional_data_str = result.get('optional', '{}')
            
            print(f"🔔 DATOS DEL PAGO:")
            print(f"   - Commerce Order (pedido_id): {commerce_order}")
            print(f"   - Flow Status: {flow_status}")
            print(f"   - Amount: ${amount}")
            print(f"   - Flow Order: {flow_order}")
            print(f"   - Optional data: {optional_data_str}")
            
            logger.info(f"🔔 DATOS DEL PAGO:")
            logger.info(f"   - Commerce Order (pedido_id): {commerce_order}")
            logger.info(f"   - Flow Status: {flow_status}")
            logger.info(f"   - Amount: ${amount}")
            logger.info(f"   - Flow Order: {flow_order}")
            logger.info(f"   - Optional data: {optional_data_str}")
            
            # Parsear datos opcionales
            try:
                import json
                optional_data = json.loads(optional_data_str) if optional_data_str else {}
                cart_data = optional_data.get('cart_data', [])
                direccion_id = optional_data.get('direccion_id')
                user_id = optional_data.get('user_id')
                logger.info(f"📦 Optional parsed: cart_items={len(cart_data)}, direccion_id={direccion_id}, user_id={user_id}")
            except json.JSONDecodeError as e:
                logger.warning(f"⚠️ Error parseando optional data: {e}")
                cart_data = []
                direccion_id = None
                user_id = None
            
            # Intentar encontrar pedido existente
            pedido = None
            if commerce_order:
                print(f"🔍 Buscando pedido con ID: {commerce_order}")
                logger.info(f"🔍 Buscando pedido con ID: {commerce_order}")
                try:
                    pedido = PedidoOnline.objects.get(id=int(commerce_order))
                    print(f"✅ Pedido encontrado: {pedido.numero_pedido} (ID: {pedido.id})")
                    logger.info(f"✅ Pedido encontrado: {pedido.numero_pedido}")
                except PedidoOnline.DoesNotExist:
                    print(f"⚠️ No se encontró pedido con ID: {commerce_order}")
                    logger.warning(f"⚠️ Pedido con ID {commerce_order} no encontrado")
                except Exception as e:
                    print(f"❌ Error buscando pedido: {str(e)}")
                    logger.error(f"Error buscando pedido: {str(e)}")
                    logger.info(f"✅ Pedido existente encontrado: {pedido.numero_pedido}")
                except (PedidoOnline.DoesNotExist, ValueError):
                    logger.info(f"🆕 No existe pedido con ID {commerce_order}, se creará uno nuevo si pago aprobado")
            
            # Si el pago fue aprobado y no existe el pedido, crearlo
            if flow_status == 2 and not pedido and cart_data and direccion_id and user_id:
                try:
                    from django.contrib.auth import get_user_model
                    from auth_app.models import Direccion as AuthDireccion
                    from ventas.models import Cliente
                    from productos.models import Producto
                    from pedidos.models import DetallePedidoOnline, DireccionEntrega, ConfiguracionDelivery
                    
                    User = get_user_model()
                    user = User.objects.get(id=user_id)
                    auth_direccion = AuthDireccion.objects.get(id=direccion_id, user=user)
                    
                    logger.info(f"📦 Webhook creando pedido para user: {user.email}, direccion: {auth_direccion.calle}")
                    
                    # Buscar o crear Cliente (igual que en el serializer)
                    apellido = user.last_name if hasattr(user, 'last_name') else ''
                    telefono = None
                    rut = None
                    if hasattr(user, 'profile'):
                        telefono = user.profile.telefono
                        rut = user.profile.rut
                    
                    cliente, created = Cliente.objects.get_or_create(
                        email=user.email,
                        defaults={
                            'nombre': user.first_name or user.username,
                            'apellido': apellido,
                            'telefono': telefono or '',
                            'ruc': rut or '',
                        }
                    )
                    logger.info(f"{'✅ Cliente creado' if created else '✅ Cliente encontrado'}: {cliente.email}")
                    
                    # Buscar o crear DireccionEntrega (igual que en el serializer)
                    direccion_entrega, created = DireccionEntrega.objects.get_or_create(
                        cliente=cliente,
                        nombre=auth_direccion.apodo or 'Dirección',
                        direccion_linea1=f"{auth_direccion.calle} {auth_direccion.numero}",
                        defaults={
                            'direccion_linea2': auth_direccion.referencia,
                            'ciudad': auth_direccion.ciudad,
                            'distrito': auth_direccion.comuna,
                            'codigo_postal': auth_direccion.codigo_postal or '',
                            'telefono_contacto': auth_direccion.telefono,
                            'referencia': auth_direccion.referencia or '',
                            'es_predeterminada': auth_direccion.es_principal,
                        }
                    )
                    logger.info(f"{'✅ DireccionEntrega creada' if created else '✅ DireccionEntrega encontrada'}: {direccion_entrega.id}")
                    
                    # Calcular subtotal y obtener costo de delivery
                    subtotal = sum(float(item.get('precio', 0)) * int(item.get('quantity', 0)) for item in cart_data)
                    try:
                        config = ConfiguracionDelivery.objects.first()
                        costo_delivery = float(config.costo_base) if config else 0
                    except:
                        costo_delivery = 0
                    
                    # Crear el pedido
                    pedido = PedidoOnline.objects.create(
                        cliente=cliente,
                        direccion_entrega=direccion_entrega,
                        subtotal=subtotal,
                        costo_delivery=costo_delivery,
                        descuento=0,
                        total=amount,
                        estado='confirmado',
                        estado_pago='aprobado',
                        pagado=True,
                        metodo_pago='flow',
                        referencia_pago=str(flow_order)
                    )
                    
                    logger.info(f"✅ Pedido base creado: {pedido.numero_pedido}")
                    
                    # Crear items del pedido
                    for item in cart_data:
                        try:
                            producto = Producto.objects.get(id=item['id'])
                            DetallePedidoOnline.objects.create(
                                pedido=pedido,
                                producto=producto,
                                cantidad=item['quantity'],
                                precio_unitario=item['precio']
                            )
                            logger.info(f"  ✅ Item agregado: {producto.nombre} x{item['quantity']}")
                        except Producto.DoesNotExist:
                            logger.warning(f"  ⚠️ Producto {item['id']} no encontrado")
                        except Exception as e:
                            logger.error(f"  ❌ Error agregando producto {item.get('id')}: {str(e)}")
                    
                    # Crear seguimiento
                    SeguimientoPedido.objects.create(
                        pedido=pedido,
                        estado_anterior='pendiente',
                        estado_nuevo='confirmado',
                        notas=f"Pedido creado automáticamente por webhook Flow. Flow Order: {flow_order}. Monto: ${amount}"
                    )
                    
                    logger.info(f"🎉 Pedido {pedido.numero_pedido} CREADO exitosamente via webhook Flow (ID: {pedido.id})")
                    
                    # Enviar email
                    try:
                        from pedidos.emails import enviar_email_cambio_estado
                        enviar_email_cambio_estado(pedido)
                        logger.info(f"📧 Email de confirmación enviado para pedido {pedido.numero_pedido}")
                    except Exception as e:
                        logger.error(f"❌ Error enviando email: {str(e)}")
                        
                except Exception as e:
                    logger.error(f"❌ Error creando pedido desde webhook: {str(e)}")
                    logger.exception(e)
                    
            # Si existe el pedido, actualizarlo
            elif pedido:
                try:
                    print(f"🔄 ACTUALIZANDO PEDIDO EXISTENTE: {pedido.numero_pedido}")
                    print(f"   Estado actual: {pedido.estado}, Estado pago: {pedido.estado_pago}, Pagado: {pedido.pagado}")
                    
                    estado_anterior = pedido.estado
                    estado_pago_anterior = pedido.estado_pago
                    
                    # Flow status: 1=pendiente, 2=pagado, 3=rechazado, 4=anulado
                    if flow_status == 2:  # Pagado
                        print(f"💰 Flow status=2 (PAGADO) - Actualizando pedido...")
                        
                        pedido.pagado = True
                        pedido.estado_pago = 'aprobado'
                        pedido.estado = 'confirmado'
                        pedido.metodo_pago = 'flow'
                        pedido.referencia_pago = str(flow_order)
                        pedido.save()
                        
                        print(f"✅ Pedido actualizado: pagado={pedido.pagado}, estado_pago={pedido.estado_pago}, estado={pedido.estado}")
                        
                        SeguimientoPedido.objects.create(
                            pedido=pedido,
                            estado_anterior=estado_anterior,
                            estado_nuevo='confirmado',
                            notas=f"Pago APROBADO via Flow.cl. Flow Order: {flow_order}. Monto: ${amount}"
                        )
                        logger.info(f"✅ Pedido {pedido.numero_pedido} - Pago APROBADO via Flow (estado_pago: aprobado, estado: confirmado)")
                        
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
                        
                    elif flow_status == 3:  # Rechazado
                        pedido.pagado = False
                        pedido.estado_pago = 'rechazado'
                        pedido.referencia_pago = str(flow_order)
                        pedido.save()
                        
                        SeguimientoPedido.objects.create(
                            pedido=pedido,
                            estado_anterior=estado_anterior,
                            estado_nuevo=estado_anterior,
                            notas=f"Pago RECHAZADO via Flow.cl. Flow Order: {flow_order}"
                        )
                        logger.warning(f"❌ Pedido {pedido.numero_pedido} - Pago RECHAZADO via Flow (estado_pago: rechazado)")
                        
                    elif flow_status == 4:  # Anulado
                        pedido.pagado = False
                        pedido.estado_pago = 'cancelado'
                        pedido.referencia_pago = str(flow_order)
                        pedido.save()
                        
                        SeguimientoPedido.objects.create(
                            pedido=pedido,
                            estado_anterior=estado_anterior,
                            estado_nuevo=estado_anterior,
                            notas=f"Pago CANCELADO/ANULADO via Flow.cl. Flow Order: {flow_order}"
                        )
                        logger.warning(f"🚫 Pedido {pedido.numero_pedido} - Pago CANCELADO via Flow (estado_pago: cancelado)")
                        
                    elif flow_status == 1:  # Pendiente
                        pedido.estado_pago = 'pendiente'
                        pedido.referencia_pago = str(flow_order)
                        pedido.save()
                        
                        SeguimientoPedido.objects.create(
                            pedido=pedido,
                            estado_anterior=estado_anterior,
                            estado_nuevo=estado_anterior,
                            notas=f"Pago en proceso/pendiente via Flow.cl. Flow Order: {flow_order}. Estado: {flow_status}"
                        )
                        logger.info(f"⏳ Pedido {pedido.numero_pedido} - Pago PENDIENTE via Flow (estado_pago: pendiente)")
                    
                    else:
                        # Estado no reconocido
                        pedido.referencia_pago = str(flow_order)
                        pedido.save()
                        
                        SeguimientoPedido.objects.create(
                            pedido=pedido,
                            estado_anterior=estado_anterior,
                            estado_nuevo=estado_anterior,
                            notas=f"Estado de pago no reconocido: {flow_status}. Flow Order: {flow_order}"
                        )
                        logger.warning(f"⚠️ Pedido {pedido.numero_pedido} - Estado de pago no reconocido: {flow_status}")
                        
                except Exception as e:
                    print(f"❌ Error actualizando pedido existente: {str(e)}")
                    logger.error(f"❌ Error actualizando pedido existente: {str(e)}")
                    logger.exception(e)
        else:
            print(f"❌ Flow API respondió con error {response.status_code}: {response.text}")
            logger.error(f"❌ Flow API error {response.status_code}: {response.text}")
        
        return Response({'status': 'ok'})
        
    except Exception as e:
        print("=" * 80)
        print(f"❌ ERROR CRÍTICO EN WEBHOOK FLOW")
        print(f"❌ Error: {str(e)}")
        import traceback
        print(traceback.format_exc())
        print("=" * 80)
        
        logger.error("=" * 80)
        logger.error(f"❌ ERROR CRÍTICO EN WEBHOOK FLOW")
        logger.error(f"❌ Error: {str(e)}")
        logger.error("❌ Traceback completo:")
        logger.error(traceback.format_exc())
        logger.error("=" * 80)
        # Siempre retornar 200 a Flow para que no reintente
        return Response({'status': 'error', 'message': str(e)}, status=200)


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


@api_view(['GET'])
@permission_classes([AllowAny])  # Cambiado a AllowAny para permitir verificación sin autenticación
def verificar_estado_pago_flow(request, pedido_id):
    """
    Verifica el estado actual del pago de un pedido en Flow.cl.
    Útil para sincronizar el estado cuando el webhook no llegó.
    Acepta un parámetro 'token' para verificar usando el token de Flow directamente.
    """
    from pedidos.models import PedidoOnline, SeguimientoPedido
    import requests as http_requests
    
    if not FLOW_API_KEY or not FLOW_SECRET_KEY:
        return Response({'error': 'Flow no está configurado'}, status=500)
    
    try:
        # Obtener el pedido
        pedido = PedidoOnline.objects.filter(id=pedido_id).first()
        
        if not pedido:
            return Response({'error': 'Pedido no encontrado'}, status=404)
        
        # Verificar permisos solo si el usuario está autenticado
        if request.user.is_authenticated and hasattr(request.user, 'profile'):
            if not request.user.profile.es_admin and pedido.cliente.email != request.user.email:
                return Response({'error': 'No tienes permiso para verificar este pedido'}, status=403)
        
        # Obtener el token del query parameter si se proporciona
        flow_token = request.GET.get('token', '')
        
        if flow_token:
            # Verificar usando el token directamente
            logger.info(f"🔍 Verificando pedido {pedido_id} usando token Flow...")
            
            params = {
                'apiKey': FLOW_API_KEY,
                'token': flow_token,
            }
            params['s'] = flow_sign(params, FLOW_SECRET_KEY)
            
            url = f'{FLOW_API_URL}/payment/getStatus'
            response = http_requests.post(url, data=params)
            
            if response.status_code != 200:
                logger.error(f"❌ Flow API error al verificar token: {response.status_code} - {response.text}")
                return Response({
                    'error': 'No se pudo obtener información del pago',
                    'pedido_id': pedido.id,
                    'estado_pago_actual': pedido.estado_pago
                }, status=500)
            
            result = response.json()
            flow_status = result.get('status')
            flow_order = result.get('flowOrder')
            commerce_order = result.get('commerceOrder')
            
            logger.info(f"✅ Flow API response: order={commerce_order}, status={flow_status}, flowOrder={flow_order}")
            
        elif pedido.referencia_pago:
            # Verificar usando el flowOrder de la referencia
            logger.info(f"🔍 Verificando pedido {pedido_id} usando flowOrder: {pedido.referencia_pago}")
            
            params = {
                'apiKey': FLOW_API_KEY,
                'flowOrder': pedido.referencia_pago,
            }
            params['s'] = flow_sign(params, FLOW_SECRET_KEY)
            
            url = f'{FLOW_API_URL}/payment/getStatusByFlowOrder'
            response = http_requests.post(url, data=params)
            
            if response.status_code != 200:
                logger.error(f"❌ Flow API error al verificar flowOrder: {response.status_code} - {response.text}")
                return Response({
                    'error': 'No se pudo obtener información del pago',
                    'pedido_id': pedido.id,
                    'estado_pago_actual': pedido.estado_pago
                }, status=500)
            
            result = response.json()
            flow_status = result.get('status')
            flow_order = result.get('flowOrder')
            
        else:
            # No hay token ni referencia de pago
            return Response({
                'pedido_id': pedido.id,
                'numero_pedido': pedido.numero_pedido,
                'estado_pago': pedido.estado_pago,
                'mensaje': 'Este pedido no tiene referencia de pago de Flow ni token proporcionado'
            })
        
        estado_pago_anterior = pedido.estado_pago
        estado_anterior = pedido.estado
        
        # Sincronizar estado si es diferente
        actualizado = False
        
        # Flow status: 1=pendiente, 2=pagado, 3=rechazado, 4=anulado
        if flow_status == 2 and pedido.estado_pago != 'aprobado':
            pedido.pagado = True
            pedido.estado_pago = 'aprobado'
            pedido.estado = 'confirmado'
            pedido.referencia_pago = str(flow_order)
            actualizado = True
            
            SeguimientoPedido.objects.create(
                pedido=pedido,
                estado_anterior=estado_anterior,
                estado_nuevo='confirmado',
                notas=f"Estado sincronizado desde Flow: APROBADO (verificación manual). Flow Order: {flow_order}"
            )
            logger.info(f"✅ Pedido {pedido.numero_pedido} actualizado: {estado_pago_anterior} -> aprobado (verificación manual)")
            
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
            
        elif flow_status == 3 and pedido.estado_pago != 'rechazado':
            pedido.pagado = False
            pedido.estado_pago = 'rechazado'
            pedido.referencia_pago = str(flow_order)
            actualizado = True
            
            SeguimientoPedido.objects.create(
                pedido=pedido,
                estado_anterior=estado_anterior,
                estado_nuevo=estado_anterior,
                notas=f"Estado sincronizado desde Flow: RECHAZADO (verificación manual). Flow Order: {flow_order}"
            )
            logger.warning(f"❌ Pedido {pedido.numero_pedido} actualizado: {estado_pago_anterior} -> rechazado (verificación manual)")
            
        elif flow_status == 4 and pedido.estado_pago != 'cancelado':
            pedido.pagado = False
            pedido.estado_pago = 'cancelado'
            pedido.referencia_pago = str(flow_order)
            actualizado = True
            
            SeguimientoPedido.objects.create(
                pedido=pedido,
                estado_anterior=estado_anterior,
                estado_nuevo=estado_anterior,
                notas=f"Estado sincronizado desde Flow: CANCELADO/ANULADO (verificación manual). Flow Order: {flow_order}"
            )
            logger.warning(f"🚫 Pedido {pedido.numero_pedido} actualizado: {estado_pago_anterior} -> cancelado (verificación manual)")
            
        elif flow_status == 1 and pedido.estado_pago != 'pendiente':
            pedido.estado_pago = 'pendiente'
            pedido.referencia_pago = str(flow_order)
            actualizado = True
            logger.info(f"⏳ Pedido {pedido.numero_pedido} actualizado: {estado_pago_anterior} -> pendiente (verificación manual)")
        
        if actualizado:
            pedido.save()
        
        # Mapear estado de Flow a texto legible
        flow_status_text = {
            1: 'Pendiente',
            2: 'Pagado',
            3: 'Rechazado',
            4: 'Anulado'
        }.get(flow_status, 'Desconocido')
        
        return Response({
            'pedido_id': pedido.id,
            'numero_pedido': pedido.numero_pedido,
            'estado_pago_anterior': estado_pago_anterior,
            'estado_pago_actual': pedido.estado_pago,
            'flow_status': flow_status,
            'flow_status_text': flow_status_text,
            'actualizado': actualizado,
            'pago_detalle': {
                'flowOrder': result.get('flowOrder'),
                'status': flow_status,
                'status_description': result.get('statusDescription'),
                'amount': result.get('amount'),
                'payer': result.get('payer'),
            }
        })
        
    except Exception as e:
        logger.error(f"❌ Error verificando estado de pago Flow: {str(e)}")
        logger.exception(e)
        return Response({'error': str(e)}, status=500)


def verificar_pedido_flow_interno(pedido):
    """
    Función interna para verificar un pedido con Flow (sin HTTP request/response).
    Usada por tareas automáticas.
    
    Args:
        pedido: Instancia de PedidoOnline
        
    Returns:
        dict con resultado de la verificación
    """
    from pedidos.models import SeguimientoPedido
    import requests as http_requests
    
    if not FLOW_API_KEY or not FLOW_SECRET_KEY:
        return {
            'error': 'Flow no está configurado',
            'actualizado': False
        }
    
    if not pedido.referencia_pago:
        return {
            'error': 'Pedido no tiene referencia de pago',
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
        response = http_requests.post(url, data=params, timeout=10)
        
        if response.status_code != 200:
            return {
                'error': f'Flow API error: {response.status_code}',
                'actualizado': False
            }
        
        result = response.json()
        flow_status = result.get('status')
        flow_order = result.get('flowOrder')
        
        estado_pago_anterior = pedido.estado_pago
        estado_anterior = pedido.estado
        actualizado = False
        
        # Flow status: 1=pendiente, 2=pagado, 3=rechazado, 4=anulado
        if flow_status == 2 and pedido.estado_pago != 'aprobado':
            pedido.pagado = True
            pedido.estado_pago = 'aprobado'
            pedido.estado = 'confirmado'
            pedido.referencia_pago = str(flow_order)
            actualizado = True
            
            SeguimientoPedido.objects.create(
                pedido=pedido,
                estado_anterior=estado_anterior,
                estado_nuevo='confirmado',
                notas=f"Estado sincronizado desde Flow: APROBADO (verificación automática). Flow Order: {flow_order}"
            )
            
        elif flow_status == 3 and pedido.estado_pago != 'rechazado':
            pedido.pagado = False
            pedido.estado_pago = 'rechazado'
            pedido.referencia_pago = str(flow_order)
            actualizado = True
            
            SeguimientoPedido.objects.create(
                pedido=pedido,
                estado_anterior=estado_anterior,
                estado_nuevo=estado_anterior,
                notas=f"Estado sincronizado desde Flow: RECHAZADO (verificación automática). Flow Order: {flow_order}"
            )
            
        elif flow_status == 4 and pedido.estado_pago != 'cancelado':
            pedido.pagado = False
            pedido.estado_pago = 'cancelado'
            pedido.referencia_pago = str(flow_order)
            actualizado = True
            
            SeguimientoPedido.objects.create(
                pedido=pedido,
                estado_anterior=estado_anterior,
                estado_nuevo=estado_anterior,
                notas=f"Estado sincronizado desde Flow: CANCELADO/ANULADO (verificación automática). Flow Order: {flow_order}"
            )
        
        if actualizado:
            pedido.save()
        
        flow_status_map = {
            1: 'Pendiente',
            2: 'Pagado',
            3: 'Rechazado',
            4: 'Anulado'
        }
        
        return {
            'actualizado': actualizado,
            'estado_anterior': estado_pago_anterior,
            'estado_nuevo': pedido.estado_pago,
            'flow_status': flow_status,
            'flow_status_text': flow_status_map.get(flow_status, 'Desconocido')
        }
        
    except Exception as e:
        return {
            'error': str(e),
            'actualizado': False
        }


@api_view(['POST'])
@permission_classes([AllowAny])
def fix_pedido_manual(request):
    """
    ENDPOINT DE EMERGENCIA: Actualizar manualmente un pedido que fue pagado 
    pero el webhook no se ejecutó correctamente.
    
    POST /api/pagos/fix-pedido/
    Body: {
        "pedido_id": 48,
        "flow_order": "154193483",
        "secret": "fix_webhook_2025"
    }
    """
    from pedidos.models import PedidoOnline, SeguimientoPedido
    
    try:
        data = request.data
        pedido_id = data.get('pedido_id')
        flow_order = data.get('flow_order')
        secret = data.get('secret')
        
        # Validar secreto de seguridad
        if secret != 'fix_webhook_2025':
            return Response({'error': 'Secreto inválido'}, status=403)
        
        if not pedido_id:
            return Response({'error': 'pedido_id requerido'}, status=400)
        
        # Buscar el pedido
        pedido = PedidoOnline.objects.get(id=pedido_id)
        
        logger.info(f"🔧 FIX MANUAL - Actualizando pedido {pedido.numero_pedido}")
        
        # Guardar estados anteriores
        estado_anterior = pedido.estado
        estado_pago_anterior = pedido.estado_pago
        pagado_anterior = pedido.pagado
        
        # Actualizar a pagado/aprobado
        pedido.pagado = True
        pedido.estado_pago = 'aprobado'
        pedido.estado = 'confirmado'
        pedido.referencia_pago = str(flow_order) if flow_order else 'MANUAL_FIX'
        pedido.save()
        
        logger.info(f"✅ Pedido {pedido.numero_pedido} actualizado manualmente")
        
        # Crear seguimiento
        SeguimientoPedido.objects.create(
            pedido=pedido,
            estado_anterior=estado_anterior,
            estado_nuevo='confirmado',
            notas=f"Pago APROBADO manualmente (Fix webhook). Flow Order: {flow_order}. "
                  f"Estados anteriores - Estado: {estado_anterior}, Estado Pago: {estado_pago_anterior}, Pagado: {pagado_anterior}"
        )
        
        # Intentar enviar email
        try:
            from pedidos.emails import enviar_email_cambio_estado
            enviar_email_cambio_estado(pedido)
            logger.info(f"📧 Email enviado a {pedido.cliente_detalle.email}")
            email_enviado = True
        except Exception as e:
            logger.error(f"❌ Error enviando email: {e}")
            email_enviado = False
        
        return Response({
            'success': True,
            'mensaje': f'Pedido {pedido.numero_pedido} actualizado exitosamente',
            'pedido': {
                'id': pedido.id,
                'numero_pedido': pedido.numero_pedido,
                'estado_anterior': estado_anterior,
                'estado_nuevo': pedido.estado,
                'estado_pago_anterior': estado_pago_anterior,
                'estado_pago_nuevo': pedido.estado_pago,
                'pagado_anterior': pagado_anterior,
                'pagado_nuevo': pedido.pagado,
                'referencia_pago': pedido.referencia_pago,
            },
            'email_enviado': email_enviado
        })
        
    except PedidoOnline.DoesNotExist:
        return Response({'error': f'Pedido {pedido_id} no encontrado'}, status=404)
    except Exception as e:
        logger.error(f"❌ Error en fix_pedido_manual: {str(e)}")
        import traceback
        logger.error(traceback.format_exc())
        return Response({'error': str(e)}, status=500)
