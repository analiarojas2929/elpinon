import os
import requests
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from dotenv import load_dotenv

load_dotenv()

MERCADOPAGO_ACCESS_TOKEN = os.getenv('MERCADOPAGO_ACCESS_TOKEN')
MERCADOPAGO_PUBLIC_KEY = os.getenv('MERCADOPAGO_PUBLIC_KEY')
MERCADOPAGO_CLIENT_ID = os.getenv('MERCADOPAGO_CLIENT_ID')


@api_view(['GET'])
@permission_classes([AllowAny])
def diagnostico_mercadopago(request):
    """
    Endpoint de diagnóstico para verificar el estado de MercadoPago
    """
    resultado = {
        'credenciales_configuradas': {
            'access_token': bool(MERCADOPAGO_ACCESS_TOKEN),
            'public_key': bool(MERCADOPAGO_PUBLIC_KEY),
            'client_id': bool(MERCADOPAGO_CLIENT_ID),
        },
        'tests': {}
    }

    if not MERCADOPAGO_ACCESS_TOKEN:
        return JsonResponse({
            'error': 'MERCADOPAGO_ACCESS_TOKEN no configurado en .env',
            'resultado': resultado
        }, status=500)

    try:
        # 1. Verificar el Access Token obteniendo info del usuario
        print('🔐 Verificando Access Token...')
        user_response = requests.get(
            'https://api.mercadopago.com/users/me',
            headers={'Authorization': f'Bearer {MERCADOPAGO_ACCESS_TOKEN}'}
        )
        
        if user_response.status_code == 200:
            user_data = user_response.json()
            resultado['tests']['user_info'] = {
                'status': 'OK',
                'data': {
                    'id': user_data.get('id'),
                    'email': user_data.get('email'),
                    'nickname': user_data.get('nickname'),
                    'country_id': user_data.get('country_id'),
                    'site_id': user_data.get('site_id'),
                    'live_mode': user_data.get('live_mode'),
                    'tags': user_data.get('tags', []),
                    'status': user_data.get('status'),
                }
            }
            print(f'✅ Usuario: {user_data.get("email")}')
            print(f'✅ Modo: {"PRODUCCIÓN" if user_data.get("live_mode") else "SANDBOX"}')
            print(f'✅ País: {user_data.get("country_id")}')
            print(f'✅ Tags: {user_data.get("tags", [])}')
        else:
            resultado['tests']['user_info'] = {
                'status': 'ERROR',
                'error': user_response.text,
                'status_code': user_response.status_code
            }
            print(f'❌ Error al verificar usuario: {user_response.status_code}')

        # 2. Verificar medios de pago
        print('\n💳 Verificando medios de pago...')
        payment_methods_response = requests.get(
            f'https://api.mercadopago.com/v1/payment_methods?public_key={MERCADOPAGO_PUBLIC_KEY}'
        )
        
        if payment_methods_response.status_code == 200:
            payment_methods = payment_methods_response.json()
            credit_cards = [pm for pm in payment_methods if pm.get('payment_type_id') == 'credit_card']
            resultado['tests']['payment_methods'] = {
                'status': 'OK',
                'total': len(payment_methods),
                'credit_cards': len(credit_cards),
                'cards': [{'id': pm.get('id'), 'name': pm.get('name')} for pm in credit_cards]
            }
            print(f'✅ {len(payment_methods)} medios de pago disponibles')
            print(f'✅ {len(credit_cards)} tarjetas de crédito')
        else:
            resultado['tests']['payment_methods'] = {
                'status': 'ERROR',
                'error': payment_methods_response.text,
                'status_code': payment_methods_response.status_code
            }
            print(f'❌ Error al verificar medios de pago: {payment_methods_response.status_code}')

        # 3. Crear preferencia de prueba
        print('\n🧪 Creando preferencia de prueba...')
        test_preference = {
            'items': [{
                'title': 'Test - Diagnóstico',
                'quantity': 1,
                'unit_price': 100,
                'currency_id': 'CLP',
            }],
            'payer': {
                'email': 'test@test.com',
            },
            'back_urls': {
                'success': 'http://localhost:3000/checkout/success',
                'failure': 'http://localhost:3000/checkout/failure',
                'pending': 'http://localhost:3000/checkout/pending',
            },
            'external_reference': f'TEST-DIAGNOSTICO-{os.urandom(8).hex()}',
            'statement_descriptor': 'El Piñón Test',
        }

        preference_response = requests.post(
            'https://api.mercadopago.com/checkout/preferences',
            headers={
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {MERCADOPAGO_ACCESS_TOKEN}',
            },
            json=test_preference
        )

        if preference_response.status_code in [200, 201]:
            preference_data = preference_response.json()
            resultado['tests']['create_preference'] = {
                'status': 'OK',
                'preference_id': preference_data.get('id'),
                'init_point': preference_data.get('init_point'),
                'sandbox_init_point': preference_data.get('sandbox_init_point'),
            }
            print(f'✅ Preferencia creada: {preference_data.get("id")}')
            print(f'✅ Init Point: {preference_data.get("init_point")}')
        else:
            resultado['tests']['create_preference'] = {
                'status': 'ERROR',
                'error': preference_response.text,
                'status_code': preference_response.status_code
            }
            print(f'❌ Error al crear preferencia: {preference_response.status_code}')
            print(f'   Respuesta: {preference_response.text}')

        # Resumen
        resultado['resumen'] = {
            'todo_ok': all(
                test.get('status') == 'OK' 
                for test in resultado['tests'].values()
            ),
            'tests_ejecutados': len(resultado['tests']),
            'tests_exitosos': sum(
                1 for test in resultado['tests'].values() 
                if test.get('status') == 'OK'
            )
        }

        print('\n' + '='*50)
        print('📊 RESUMEN DEL DIAGNÓSTICO')
        print('='*50)
        print(f'Tests ejecutados: {resultado["resumen"]["tests_ejecutados"]}')
        print(f'Tests exitosos: {resultado["resumen"]["tests_exitosos"]}')
        print(f'Estado general: {"✅ TODO OK" if resultado["resumen"]["todo_ok"] else "❌ HAY ERRORES"}')
        print('='*50)

        return JsonResponse(resultado)

    except Exception as e:
        print(f'❌ Error inesperado: {str(e)}')
        return JsonResponse({
            'error': str(e),
            'resultado': resultado
        }, status=500)


@api_view(['POST'])
@permission_classes([AllowAny])
def create_preference(request):
    """
    Endpoint seguro para crear una preferencia de MercadoPago desde el servidor.
    Recibe JSON con: transaccion_id, items (array), payer { email, name? }, return_urls? 
    Devuelve: preference id e init_point (o error).
    """
    try:
        data = request.data
        transaccion_id = data.get('transaccion_id')
        items = data.get('items')
        payer = data.get('payer', {})
        return_urls = data.get('return_urls')

        print(f'\n🔍 DEBUG - Datos recibidos:')
        print(f'   transaccion_id: {transaccion_id}')
        print(f'   items: {len(items) if items else 0}')
        print(f'   payer: {payer}')
        print(f'   return_urls: {return_urls}')

        if not transaccion_id or not items:
            return JsonResponse({'error': 'transaccion_id e items son requeridos'}, status=400)

        # Separar nombre en name y surname si viene
        payer_name = payer.get('name', '').strip()
        name_parts = payer_name.split(' ', 1) if payer_name else ['', '']
        
        # Obtener teléfono y dirección si vienen
        payer_phone = payer.get('phone', '912345678')
        payer_address = payer.get('address', 'Dirección de envío')
        
        # Construir objeto payer completo con todos los campos requeridos
        payer_info = {
            'email': payer.get('email'),
            'name': name_parts[0] if len(name_parts) > 0 else 'Comprador',
            'surname': name_parts[1] if len(name_parts) > 1 else '',
            'phone': {
                'area_code': '56',
                'number': payer_phone
            },
            'address': {
                'zip_code': '8320000',
                'street_name': payer_address,
                'street_number': 100
            }
        }
        
        # Agregar identification si está disponible (RUT chileno)
        # MercadoPago requiere esto para habilitar el botón de pago
        if payer.get('identification'):
            payer_info['identification'] = {
                'type': payer.get('identification', {}).get('type', 'RUT'),
                'number': payer.get('identification', {}).get('number', '11111111-1')
            }
            print(f'   ✅ Identification agregado: {payer_info["identification"]}')
        
        preference = {
            'items': [
                {
                    'title': it.get('title'),
                    'quantity': int(it.get('quantity', 1)),
                    'unit_price': float(it.get('unit_price', 0)),
                    'currency_id': it.get('currency_id', 'CLP')
                }
                for it in items
            ],
            'payer': payer_info,
            'external_reference': transaccion_id,
            'statement_descriptor': 'El Piñón',
            'payment_methods': {
                'installments': 12,  # Permitir hasta 12 cuotas
                'default_installments': 1
            },
            'shipments': {
                'cost': 0,
                'mode': 'not_specified'
            }
        }

        # back urls si vienen - ANTES de auto_return
        if return_urls and isinstance(return_urls, dict):
            preference['back_urls'] = {
                'success': return_urls.get('success'),
                'failure': return_urls.get('failure'),
                'pending': return_urls.get('pending')
            }
            # NO agregar auto_return en desarrollo (localhost no es HTTPS)
            # preference['auto_return'] = 'approved'
            print(f'✅ back_urls agregadas: {preference["back_urls"]}')
        else:
            print(f'⚠️  NO se agregaron back_urls (return_urls={return_urls})')

        print(f'\n📤 Enviando preferencia a MercadoPago:')
        print(f'   Items: {len(preference["items"])}')
        print(f'   Payer: {preference["payer"]}')
        print(f'   External reference: {preference["external_reference"]}')

        # Llamada a MercadoPago usando el token del servidor
        mp_response = requests.post(
            'https://api.mercadopago.com/checkout/preferences',
            headers={
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {MERCADOPAGO_ACCESS_TOKEN}',
            },
            json=preference,
            timeout=15
        )

        if mp_response.status_code not in (200, 201):
            return JsonResponse({
                'error': 'MercadoPago error',
                'status_code': mp_response.status_code,
                'detail': mp_response.text
            }, status=502)

        mp_data = mp_response.json()

        # Retornar solo los campos necesarios al frontend
        return JsonResponse({
            'preference_id': mp_data.get('id'),
            'init_point': mp_data.get('init_point'),
            'sandbox_init_point': mp_data.get('sandbox_init_point')
        })

    except Exception as e:
        print('Error creando preferencia en backend:', str(e))
        return JsonResponse({'error': str(e)}, status=500)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_payment(request, payment_id):
    """
    Endpoint para obtener detalles de un pago desde MercadoPago usando el token del servidor.
    GET /api/pagos/mercadopago/payment/<payment_id>/
    """
    try:
        # Aceptar payment_id vía path o como query param fallback
        pid = payment_id or request.GET.get('payment_id')
        print(f"Obtener pago MercadoPago - payment_id recibido: {pid}")

        if not pid:
            return JsonResponse({'error': 'payment_id requerido'}, status=400)

        mp_response = requests.get(
            f'https://api.mercadopago.com/v1/payments/{pid}',
            headers={'Authorization': f'Bearer {MERCADOPAGO_ACCESS_TOKEN}'},
            timeout=10
        )

        # Si MercadoPago devuelve 404, reenviamos el JSON de error con 404
        if mp_response.status_code == 404:
            try:
                err_json = mp_response.json()
            except Exception:
                err_json = {'error': 'resource not found', 'detail': mp_response.text}
            return JsonResponse({'error': 'resource not found', 'mercadopago': err_json}, status=404)

        if mp_response.status_code != 200:
            # intentar parsear JSON de error
            try:
                detail = mp_response.json()
            except Exception:
                detail = mp_response.text
            return JsonResponse({'error': 'MercadoPago error', 'status_code': mp_response.status_code, 'detail': detail}, status=502)

        return JsonResponse(mp_response.json())
    except Exception as e:
        print('Error obteniendo pago en backend:', str(e))
        return JsonResponse({'error': str(e)}, status=500)
