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
