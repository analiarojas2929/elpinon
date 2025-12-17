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
    El frontend envía los items, datos del carrito y dirección.
    El pedido se creará DESPUÉS en el webhook cuando el pago sea aprobado.
    """
    if not sdk:
        return Response({
            'error': 'MercadoPago no está configurado en el servidor'
        }, status=500)
    
    try:
        data = request.data
        items = data.get('items', [])
        cart_data = data.get('cart_data', [])  # Datos del carrito para crear pedido después
        direccion_id = data.get('direccion_id')
        payer_data = data.get('payer', {})
        
        if not items:
            return Response({'error': 'Se requieren items para crear la preferencia'}, status=400)
        
        if not cart_data or not direccion_id:
            return Response({'error': 'Se requieren datos del carrito y dirección'}, status=400)
        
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
        
        # Generar un reference único para este intento de pago
        import time
        external_reference = f'mp-{request.user.id}-{int(time.time())}'
        
        # Construir preferencia con metadata para crear el pedido después
        preference_data = {
            'items': mp_items,
            'payer': {
                'email': payer_data.get('email', request.user.email),
                'name': payer_data.get('name', request.user.first_name or request.user.username),
            },
            'back_urls': {
                'success': f'{frontend_url}/checkout/mercadopago/resultado',
                'failure': f'{frontend_url}/checkout/failure',
                'pending': f'{frontend_url}/checkout/pending',
            },
            'external_reference': external_reference,
            'statement_descriptor': 'El Piñón',
        }
        
        # Intentar agregar metadata (puede tener límite de tamaño)
        try:
            preference_data['metadata'] = {
                'user_id': str(request.user.id),
                'direccion_id': str(direccion_id),
            }
        except:
            pass
        
        
        # Solo agregar auto_return si no es localhost (requiere HTTPS)
        if not is_localhost:
            preference_data['auto_return'] = 'approved'
            preference_data['notification_url'] = f'{os.getenv("BACKEND_URL", "https://elpinon-production-f267.up.railway.app")}/api/pagos/webhook/'
        
        logger.info(f"Creando preferencia MercadoPago - Usuario: {request.user.email}, Dirección: {direccion_id}, Items: {len(cart_data)}")
        
        # Crear preferencia usando el SDK
        preference_response = sdk.preference().create(preference_data)
        preference = preference_response.get('response', {})
        
        if preference_response.get('status') not in [200, 201]:
            logger.error(f"Error MercadoPago: {preference_response}")
            return Response({
                'error': 'Error al crear preferencia en MercadoPago',
                'detail': preference_response
            }, status=500)
        
        logger.info(f"✅ Preferencia creada: {preference.get('id')} - Referencia: {external_reference}")
        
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
@permission_classes([AllowAny])  # Cambiado a AllowAny porque el usuario puede perder sesión al regresar
def procesar_pago_aprobado(request):
    """
    Procesa un pago aprobado y crea el pedido si no existe.
    Se llama desde el frontend cuando el usuario regresa después del pago.
    Útil para localhost donde el webhook no funciona.
    NO REQUIERE AUTENTICACIÓN porque el usuario obtiene los datos de MercadoPago.
    """
    from pedidos.models import PedidoOnline, SeguimientoPedido, ItemPedido
    from auth_app.models import Cliente, Direccion
    from productos.models import Producto
    from django.contrib.auth import get_user_model
    
    try:
        payment_id = request.data.get('payment_id')
        cart_data = request.data.get('cart_data', [])
        direccion_id = request.data.get('direccion_id')
        
        logger.info(f"🔍 Solicitud recibida: payment_id={payment_id}, tiene_cart_data={bool(cart_data)}, direccion_id={direccion_id}")
        
        if not payment_id:
            logger.error("❌ Falta payment_id en la solicitud")
            return Response({'error': 'Se requiere payment_id'}, status=400)
        
        if not sdk:
            logger.error("❌ MercadoPago SDK no está configurado")
            return Response({'error': 'MercadoPago no está configurado'}, status=500)
        
        logger.info(f"📝 Procesando pago aprobado: payment_id={payment_id}")
        
        # Verificar si ya existe un pedido con esta referencia
        pedido_existente = PedidoOnline.objects.filter(referencia_pago=str(payment_id)).first()
        
        if pedido_existente:
            logger.info(f"✅ Pedido ya existe: {pedido_existente.numero_pedido}")
            return Response({
                'pedido_id': pedido_existente.id,
                'numero_pedido': pedido_existente.numero_pedido,
                'existe': True
            })
        
        # Obtener detalles del pago de MercadoPago
        payment_response = sdk.payment().get(payment_id)
        payment = payment_response.get('response', {})
        
        if payment_response.get('status') != 200:
            logger.error(f"Error obteniendo pago: {payment_response}")
            return Response({'error': 'No se pudo obtener información del pago'}, status=404)
        
        status = payment.get('status')
        transaction_amount = payment.get('transaction_amount')
        additional_info = payment.get('additional_info', {})
        metadata = additional_info.get('metadata', {}) if additional_info else {}
        
        logger.info(f"💳 Estado del pago: {status}, Monto: ${transaction_amount}")
        logger.info(f"📦 Metadata de MercadoPago: {metadata}")
        
        # Si el pago no está aprobado, no crear pedido
        if status != 'approved':
            logger.warning(f"⚠️ Pago {payment_id} no está aprobado: status={status}")
            return Response({
                'error': f'El pago no está aprobado. Estado: {status}',
                'status': status
            }, status=400)
        
        # Obtener user_id - primero de metadata, luego de los parámetros
        user_id = metadata.get('user_id')
        
        # Si no viene en metadata, debemos tener cart_data y direccion_id en los parámetros
        if not user_id and (not cart_data or not direccion_id):
            logger.error(f"❌ Faltan datos: user_id={user_id}, cart_data={bool(cart_data)}, direccion_id={direccion_id}")
            logger.error(f"❌ Metadata completo: {metadata}")
            return Response({
                'error': 'Faltan datos para crear el pedido. Asegúrate de enviar cart_data y direccion_id.',
                'metadata': metadata
            }, status=400)
        
        # Si tenemos user_id en metadata, podemos obtener cart_data de ahí también
        if user_id and not cart_data:
            cart_data = metadata.get('cart_data', [])
        if user_id and not direccion_id:
            direccion_id = metadata.get('direccion_id')
        
        # Si aún no tenemos user_id, intentar obtenerlo de la dirección
        if not user_id and direccion_id:
            logger.info(f"🔍 Buscando usuario desde dirección ID: {direccion_id}")
            direccion_temp = Direccion.objects.select_related('cliente').filter(id=direccion_id).first()
            if direccion_temp and direccion_temp.cliente:
                # Buscar el usuario asociado al cliente
                User = get_user_model()
                user_from_email = User.objects.filter(email=direccion_temp.cliente.email).first()
                if user_from_email:
                    user_id = user_from_email.id
                    logger.info(f"✅ Usuario encontrado desde dirección: {user_from_email.email} (ID: {user_id})")
        
        # Verificación final
        if not user_id:
            logger.error(f"❌ No se pudo obtener user_id ni desde metadata ni desde la dirección")
            return Response({
                'error': 'No se pudo identificar al usuario. Datos insuficientes.',
                'direccion_id': direccion_id,
                'metadata': metadata
            }, status=400)
        
        # Obtener usuario y cliente
        User = get_user_model()
        user = User.objects.filter(id=user_id).first()
        
        if not user:
            logger.error(f"❌ Usuario no encontrado: {user_id}")
            return Response({'error': f'Usuario con ID {user_id} no encontrado'}, status=404)
        
        cliente = Cliente.objects.filter(email=user.email).first()
        if not cliente:
            logger.error(f"❌ Cliente no encontrado para email: {user.email}")
            return Response({'error': 'Cliente no encontrado'}, status=404)
        
        logger.info(f"✅ Usuario encontrado: {user.email}, Cliente: {cliente.id}")
        
        direccion = Direccion.objects.filter(id=direccion_id, cliente=cliente).first()
        if not direccion:
            logger.error(f"❌ Dirección no encontrada: {direccion_id} para cliente {cliente.id}")
            return Response({'error': 'Dirección no encontrada'}, status=404)
        
        logger.info(f"📍 Dirección encontrada: {direccion.calle} {direccion.numero}, {direccion.comuna}")
        logger.info(f"🛒 Items en carrito: {len(cart_data)}")
        
        # CREAR EL PEDIDO
        logger.info(f"🔨 Creando pedido...")
        pedido = PedidoOnline.objects.create(
            cliente=cliente,
            direccion=direccion,
            estado='confirmado',
            estado_pago='aprobado',
            pagado=True,
            metodo_pago='mercadopago',
            referencia_pago=str(payment_id),
            total=transaction_amount,
            notas_cliente='Pago procesado con MercadoPago',
        )
        
        # Crear items del pedido
        subtotal_calculado = 0
        for item_data in cart_data:
            producto = Producto.objects.filter(id=item_data.get('producto_id')).first()
            if producto:
                cantidad = item_data.get('cantidad', 1)
                precio_unitario = item_data.get('precio_unitario', producto.precio_venta)
                
                ItemPedido.objects.create(
                    pedido=pedido,
                    producto=producto,
                    cantidad=cantidad,
                    precio_unitario=precio_unitario
                )
                
                subtotal_calculado += precio_unitario * cantidad
        
        # Actualizar total del pedido
        pedido.subtotal = subtotal_calculado
        pedido.total = subtotal_calculado
        pedido.save()
        
        # Crear seguimiento
        SeguimientoPedido.objects.create(
            pedido=pedido,
            estado_anterior='pendiente',
            estado_nuevo='confirmado',
            notas=f"✅ Pedido creado - Pago APROBADO via MercadoPago. ID Pago: {payment_id}. Monto: ${transaction_amount}"
        )
        
        logger.info(f"✅ Pedido {pedido.numero_pedido} CREADO - Pago APROBADO (ID: {payment_id}, Monto: ${transaction_amount})")
        
        # Enviar email de confirmación
        try:
            from pedidos.emails import enviar_email_cambio_estado
            enviar_email_cambio_estado(pedido)
            logger.info(f"📧 Email de confirmación enviado para pedido {pedido.numero_pedido}")
        except Exception as e:
            logger.error(f"Error enviando email de confirmación: {str(e)}")
        
        return Response({
            'pedido_id': pedido.id,
            'numero_pedido': pedido.numero_pedido,
            'estado': pedido.estado,
            'estado_pago': pedido.estado_pago,
            'total': float(pedido.total),
            'creado': True
        })
        
    except Exception as e:
        logger.error(f"Error procesando pago aprobado: {str(e)}", exc_info=True)
        return Response({'error': str(e)}, status=500)


@csrf_exempt
@api_view(['POST'])
@permission_classes([AllowAny])
def mercadopago_webhook(request):
    """
    Webhook para recibir notificaciones de MercadoPago.
    MercadoPago envía notificaciones cuando el estado de un pago cambia.
    IMPORTANTE: Aquí se CREA el pedido cuando el pago es aprobado.
    """
    from pedidos.models import PedidoOnline, SeguimientoPedido, ItemPedido
    from auth_app.models import Cliente
    from productos.models import Producto
    from auth_app.models import Direccion
    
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
                additional_info = payment.get('additional_info', {})
                metadata = additional_info.get('metadata', {}) if additional_info else {}
                
                logger.info(f"Pago {resource_id}: status={status}, reference={external_reference}, amount={transaction_amount}")
                
                # Si el pago está aprobado, CREAR el pedido
                if status == 'approved':
                    # Verificar si ya existe un pedido con esta referencia
                    pedido_existente = PedidoOnline.objects.filter(referencia_pago=str(resource_id)).first()
                    
                    if pedido_existente:
                        logger.warning(f"Ya existe un pedido con referencia de pago {resource_id}: {pedido_existente.numero_pedido}")
                        return Response({'status': 'ok', 'mensaje': 'Pedido ya procesado'})
                    
                    # Obtener datos del carrito de los metadata
                    cart_data = metadata.get('cart_data', [])
                    direccion_id = metadata.get('direccion_id')
                    user_id = metadata.get('user_id')
                    
                    if not cart_data or not direccion_id or not user_id:
                        logger.error(f"Faltan datos en metadata: cart_data={bool(cart_data)}, direccion_id={direccion_id}, user_id={user_id}")
                        return Response({'error': 'Datos incompletos en metadata'}, status=400)
                    
                    # Obtener cliente, dirección
                    from django.contrib.auth import get_user_model
                    User = get_user_model()
                    user = User.objects.filter(id=user_id).first()
                    
                    if not user:
                        logger.error(f"Usuario no encontrado: {user_id}")
                        return Response({'error': 'Usuario no encontrado'}, status=404)
                    
                    cliente = Cliente.objects.filter(email=user.email).first()
                    if not cliente:
                        logger.error(f"Cliente no encontrado para email: {user.email}")
                        return Response({'error': 'Cliente no encontrado'}, status=404)
                    
                    direccion = Direccion.objects.filter(id=direccion_id, cliente=cliente).first()
                    if not direccion:
                        logger.error(f"Dirección no encontrada: {direccion_id}")
                        return Response({'error': 'Dirección no encontrada'}, status=404)
                    
                    # CREAR EL PEDIDO
                    pedido = PedidoOnline.objects.create(
                        cliente=cliente,
                        direccion=direccion,
                        estado='confirmado',  # Ya está confirmado porque el pago fue aprobado
                        estado_pago='aprobado',
                        pagado=True,
                        metodo_pago='mercadopago',
                        referencia_pago=str(resource_id),
                        total=transaction_amount,
                        notas_cliente='Pago procesado con MercadoPago',
                    )
                    
                    # Crear items del pedido
                    subtotal_calculado = 0
                    for item_data in cart_data:
                        producto = Producto.objects.filter(id=item_data.get('producto_id')).first()
                        if producto:
                            cantidad = item_data.get('cantidad', 1)
                            precio_unitario = item_data.get('precio_unitario', producto.precio_venta)
                            
                            ItemPedido.objects.create(
                                pedido=pedido,
                                producto=producto,
                                cantidad=cantidad,
                                precio_unitario=precio_unitario
                            )
                            
                            subtotal_calculado += precio_unitario * cantidad
                    
                    # Actualizar total del pedido
                    pedido.subtotal = subtotal_calculado
                    pedido.total = subtotal_calculado  # Agregar cálculo de envío si es necesario
                    pedido.save()
                    
                    # Crear seguimiento
                    SeguimientoPedido.objects.create(
                        pedido=pedido,
                        estado_anterior='pendiente',
                        estado_nuevo='confirmado',
                        notas=f"✅ Pedido creado automáticamente - Pago APROBADO via MercadoPago. ID Pago: {resource_id}. Monto: ${transaction_amount}"
                    )
                    
                    logger.info(f"✅ Pedido {pedido.numero_pedido} CREADO - Pago APROBADO (ID: {resource_id}, Monto: ${transaction_amount})")
                    
                    # Enviar email de confirmación
                    try:
                        from pedidos.emails import enviar_email_cambio_estado
                        enviar_email_cambio_estado(pedido)
                        logger.info(f"📧 Email de confirmación enviado para pedido {pedido.numero_pedido}")
                    except Exception as e:
                        logger.error(f"Error enviando email de confirmación: {str(e)}")
                
                # Si el pago NO fue aprobado, no crear pedido (no quedan pedidos pendientes)
                elif status in ['rejected', 'cancelled', 'in_process', 'pending']:
                    logger.info(f"⚠️ Pago {resource_id} con estado {status} - NO se crea pedido")
        
        return Response({'status': 'ok'})
        
    except Exception as e:
        logger.error(f"Error en webhook: {str(e)}", exc_info=True)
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
    El pedido se creará DESPUÉS en el webhook cuando el pago sea confirmado.
    Documentación: https://www.flow.cl/docs/api.html
    """
    import requests as http_requests
    import json
    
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
        cart_data = data.get('cart_data', [])
        direccion_id = data.get('direccion_id')
        payer_email = data.get('payer_email', request.user.email)
        return_url = data.get('return_url', '')
        
        if amount <= 0:
            return Response({'error': 'El monto debe ser mayor a 0'}, status=400)
        
        if not cart_data or not direccion_id:
            return Response({'error': 'Se requieren datos del carrito y dirección'}, status=400)
        
        # Construir URL de confirmación
        backend_url = os.getenv('BACKEND_URL', 'https://elpinon-production-f267.up.railway.app')
        
        # Generar un reference único para este intento de pago
        import time
        commerce_order = f'flow-{request.user.id}-{int(time.time())}'
        
        # Guardar metadata en optional (Flow permite enviar datos opcionales)
        optional_data = json.dumps({
            'user_id': request.user.id,
            'user_email': request.user.email,
            'direccion_id': direccion_id,
            'cart_data': cart_data,
        })
        
        # Parámetros para crear el pago
        params = {
            'apiKey': FLOW_API_KEY,
            'commerceOrder': commerce_order,
            'subject': subject,
            'currency': 'CLP',
            'amount': str(amount),
            'email': payer_email,
            'urlConfirmation': f'{backend_url}/api/pagos/flow/webhook/',
            'urlReturn': return_url,
            'optional': optional_data,  # Guardar datos para crear pedido después
        }
        
        # Generar firma
        params['s'] = flow_sign(params, FLOW_SECRET_KEY)
        
        # Crear la petición a Flow
        url = f'{FLOW_API_URL}/payment/create'
        
        logger.info(f"Creando pago Flow - Usuario: {request.user.email}, Dirección: {direccion_id}, Items: {len(cart_data)}")
        
        response = http_requests.post(url, data=params)
        
        if response.status_code in [200, 201]:
            result = response.json()
            logger.info(f"✅ Pago Flow creado: {result.get('flowOrder')} - Referencia: {commerce_order}")
            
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
@api_view(['POST'])
@permission_classes([AllowAny])
def flow_webhook(request):
    """
    Webhook para recibir notificaciones de Flow.
    Flow envía notificaciones cuando el pago cambia de estado.
    IMPORTANTE: Aquí se CREA el pedido cuando el pago es pagado (status=2).
    """
    from pedidos.models import PedidoOnline, SeguimientoPedido, ItemPedido
    from auth_app.models import Cliente, Direccion
    from productos.models import Producto
    import requests as http_requests
    import json
    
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
            flow_status = result.get('status')
            commerce_order = result.get('commerceOrder')
            amount = result.get('amount')
            flow_order = result.get('flowOrder')
            optional_data = result.get('optional', '{}')
            
            logger.info(f"Pago Flow webhook: order={commerce_order}, status={flow_status}, amount={amount}, flowOrder={flow_order}")
            
            # Flow status: 1=pendiente, 2=pagado, 3=rechazado, 4=anulado
            if flow_status == 2:  # PAGADO - CREAR EL PEDIDO
                # Verificar si ya existe un pedido con esta referencia
                pedido_existente = PedidoOnline.objects.filter(referencia_pago=str(flow_order)).first()
                
                if pedido_existente:
                    logger.warning(f"Ya existe un pedido con referencia Flow {flow_order}: {pedido_existente.numero_pedido}")
                    return Response({'status': 'ok', 'mensaje': 'Pedido ya procesado'})
                
                # Parsear datos opcionales
                try:
                    metadata = json.loads(optional_data)
                except:
                    metadata = {}
                
                cart_data = metadata.get('cart_data', [])
                direccion_id = metadata.get('direccion_id')
                user_id = metadata.get('user_id')
                
                if not cart_data or not direccion_id or not user_id:
                    logger.error(f"Faltan datos en optional: cart_data={bool(cart_data)}, direccion_id={direccion_id}, user_id={user_id}")
                    return Response({'error': 'Datos incompletos en optional'}, status=400)
                
                # Obtener cliente, dirección
                from django.contrib.auth import get_user_model
                User = get_user_model()
                user = User.objects.filter(id=user_id).first()
                
                if not user:
                    logger.error(f"Usuario no encontrado: {user_id}")
                    return Response({'error': 'Usuario no encontrado'}, status=404)
                
                cliente = Cliente.objects.filter(email=user.email).first()
                if not cliente:
                    logger.error(f"Cliente no encontrado para email: {user.email}")
                    return Response({'error': 'Cliente no encontrado'}, status=404)
                
                direccion = Direccion.objects.filter(id=direccion_id, cliente=cliente).first()
                if not direccion:
                    logger.error(f"Dirección no encontrada: {direccion_id}")
                    return Response({'error': 'Dirección no encontrada'}, status=404)
                
                # CREAR EL PEDIDO
                pedido = PedidoOnline.objects.create(
                    cliente=cliente,
                    direccion=direccion,
                    estado='confirmado',  # Ya está confirmado porque el pago fue aprobado
                    estado_pago='aprobado',
                    pagado=True,
                    metodo_pago='flow',
                    referencia_pago=str(flow_order),
                    total=amount,
                    notas_cliente='Pago procesado con Flow',
                )
                
                # Crear items del pedido
                subtotal_calculado = 0
                for item_data in cart_data:
                    producto = Producto.objects.filter(id=item_data.get('producto_id')).first()
                    if producto:
                        cantidad = item_data.get('cantidad', 1)
                        precio_unitario = item_data.get('precio_unitario', producto.precio_venta)
                        
                        ItemPedido.objects.create(
                            pedido=pedido,
                            producto=producto,
                            cantidad=cantidad,
                            precio_unitario=precio_unitario
                        )
                        
                        subtotal_calculado += precio_unitario * cantidad
                
                # Actualizar total del pedido
                pedido.subtotal = subtotal_calculado
                pedido.total = subtotal_calculado
                pedido.save()
                
                # Crear seguimiento
                SeguimientoPedido.objects.create(
                    pedido=pedido,
                    estado_anterior='pendiente',
                    estado_nuevo='confirmado',
                    notas=f"✅ Pedido creado automáticamente - Pago APROBADO via Flow. Flow Order: {flow_order}. Monto: ${amount}"
                )
                
                logger.info(f"✅ Pedido {pedido.numero_pedido} CREADO - Pago APROBADO via Flow (ID: {flow_order}, Monto: ${amount})")
                
                # Enviar email de confirmación
                try:
                    from pedidos.emails import enviar_email_cambio_estado
                    enviar_email_cambio_estado(pedido)
                    logger.info(f"📧 Email de confirmación enviado para pedido {pedido.numero_pedido}")
                except Exception as e:
                    logger.error(f"Error enviando email de confirmación: {str(e)}")
            
            # Si el pago NO fue pagado, no crear pedido (no quedan pedidos pendientes)
            elif flow_status in [1, 3, 4]:  # pendiente, rechazado, anulado
                logger.info(f"⚠️ Pago Flow {flow_order} con estado {flow_status} - NO se crea pedido")
        
        return Response({'status': 'ok'})
        
    except Exception as e:
        logger.error(f"Error en webhook Flow: {str(e)}", exc_info=True)
        return Response({'error': str(e)}, status=500)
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
            
            # Enviar email de confirmación al cliente
            try:
                from pedidos.emails import enviar_email_cambio_estado
                enviar_email_cambio_estado(pedido)
                logger.info(f"📧 Email de confirmación enviado para pedido {pedido.numero_pedido}")
            except Exception as e:
                logger.error(f"Error enviando email de confirmación: {str(e)}")
            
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
