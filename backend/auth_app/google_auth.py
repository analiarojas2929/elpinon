"""
Google OAuth Authentication Views
Maneja el login con Google y la gestión de roles de usuarios OAuth
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from django.conf import settings
from google.oauth2 import id_token
from google.auth.transport import requests
import os

User = get_user_model()


class GoogleLoginView(APIView):
    """
    Vista para autenticación con Google OAuth
    Recibe un token de Google, lo verifica, y crea/autentica al usuario
    """
    permission_classes = [AllowAny]

    def post(self, request):
        """
        POST /api/auth/google/login/
        Body: { "token": "google_id_token" }
        
        Returns:
        {
            "access": "jwt_access_token",
            "refresh": "jwt_refresh_token",
            "user": { user_data },
            "is_new_user": boolean
        }
        """
        token = request.data.get('token')
        
        if not token:
            return Response(
                {'error': 'Token de Google es requerido'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            # Obtener GOOGLE_CLIENT_ID de las variables de entorno
            google_client_id = os.getenv('GOOGLE_CLIENT_ID')
            
            if not google_client_id:
                return Response(
                    {'error': 'GOOGLE_CLIENT_ID no configurado en el servidor'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )

            # Verificar el token con Google
            idinfo = id_token.verify_oauth2_token(
                token, 
                requests.Request(), 
                google_client_id
            )

            # Extraer información del usuario desde Google
            email = idinfo.get('email')
            google_id = idinfo.get('sub')  # Google user ID
            first_name = idinfo.get('given_name', '')
            last_name = idinfo.get('family_name', '')
            picture = idinfo.get('picture', '')

            if not email:
                return Response(
                    {'error': 'Email no proporcionado por Google'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Verificar si el usuario ya existe
            # Usamos filter().first() en lugar de get() para manejar duplicados
            is_new_user = False
            user = User.objects.filter(email=email).first()
            
            if not user:
                # Crear nuevo usuario
                is_new_user = True
                username = email.split('@')[0]
                
                # Asegurar que el username sea único
                base_username = username
                counter = 1
                while User.objects.filter(username=username).exists():
                    username = f"{base_username}{counter}"
                    counter += 1

                user = User.objects.create_user(
                    username=username,
                    email=email,
                    first_name=first_name,
                    last_name=last_name,
                    password=None  # Los usuarios OAuth no tienen contraseña
                )
                # El perfil se crea automáticamente con rol='cliente' por la señal post_save
                
                # Refrescar el usuario para cargar el perfil creado por la señal
                user.refresh_from_db()
                
                # Actualizar el perfil con la foto de Google (guardar URL en un campo de texto)
                # Nota: avatar es un ImageField, así que guardamos la URL de Google como referencia
                if picture and hasattr(user, 'profile'):
                    # No podemos guardar una URL directamente en ImageField
                    # pero podemos guardarla en otro campo si existiera
                    pass

            # Generar tokens JWT
            refresh = RefreshToken.for_user(user)
            
            # Asegurar que el usuario tiene perfil
            if not hasattr(user, 'profile'):
                from auth_app.models import UserProfile
                UserProfile.objects.create(user=user, rol='cliente')
                user.refresh_from_db()
            
            # Preparar datos del usuario
            user_data = {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'nombre_completo': user.get_full_name() or user.username,
                'rol': user.profile.rol,
                'es_admin': user.profile.es_admin,
                'es_cliente': user.profile.es_cliente,
                'es_repartidor': user.profile.es_repartidor,
                'profile': {
                    'telefono': user.profile.telefono or '',
                    'foto': user.profile.avatar.url if user.profile.avatar else picture,
                }
            }

            return Response({
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': user_data,
                'is_new_user': is_new_user
            }, status=status.HTTP_200_OK)

        except ValueError as e:
            # Token inválido
            return Response(
                {'error': f'Token de Google inválido: {str(e)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            return Response(
                {'error': f'Error al procesar autenticación: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class GoogleRoleUpdateView(APIView):
    """
    Vista para actualizar el rol de usuarios autenticados con Google
    Solo accesible por administradores
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """
        POST /api/auth/google/update-role/
        Body: { "user_id": 123, "rol": "admin" }
        
        Requiere: Usuario autenticado con rol 'admin'
        """
        # Verificar que el usuario que hace la petición sea admin
        if not hasattr(request.user, 'profile') or request.user.profile.rol != 'admin':
            return Response(
                {'error': 'Solo los administradores pueden cambiar roles de usuario'},
                status=status.HTTP_403_FORBIDDEN
            )

        user_id = request.data.get('user_id')
        new_rol = request.data.get('rol')

        if not user_id or not new_rol:
            return Response(
                {'error': 'user_id y rol son requeridos'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if new_rol not in ['cliente', 'admin', 'repartidor']:
            return Response(
                {'error': 'Rol inválido. Debe ser: cliente, admin o repartidor'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(id=user_id)
            
            # Asegurar que el usuario tiene perfil
            if not hasattr(user, 'profile'):
                from auth_app.models import UserProfile
                UserProfile.objects.create(user=user, rol=new_rol)
                user.refresh_from_db()
            else:
                user.profile.rol = new_rol
                user.profile.save()

            user_data = {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'rol': user.profile.rol,
                'es_admin': user.profile.es_admin,
                'es_cliente': user.profile.es_cliente,
                'es_repartidor': user.profile.es_repartidor,
            }

            return Response({
                'message': f'Rol actualizado a {new_rol}',
                'user': user_data
            }, status=status.HTTP_200_OK)

        except User.DoesNotExist:
            return Response(
                {'error': 'Usuario no encontrado'},
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {'error': f'Error al actualizar rol: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
