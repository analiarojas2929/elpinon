from rest_framework import status, permissions, generics, viewsets
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.utils import timezone
from datetime import timedelta
import random
import string
from .models import UserProfile, Direccion, MetodoPago, Region, Comuna, CodigoVerificacion
from .serializers import (
    UserSerializer, UserRegistrationSerializer, LoginSerializer,
    ChangePasswordSerializer, UserProfileSerializer, RepartidorSerializer,
    DireccionSerializer, MetodoPagoSerializer, RegionSerializer, ComunaSerializer
)


class LoginView(APIView):
    """Vista para login de usuarios con JWT"""
    permission_classes = [AllowAny]
    
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        
        if serializer.is_valid():
            return Response(serializer.validated_data, status=status.HTTP_200_OK)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class RegisterView(APIView):
    """Vista para registro de usuarios"""
    permission_classes = [AllowAny]
    
    def post(self, request):
        serializer = UserRegistrationSerializer(data=request.data)
        
        if serializer.is_valid():
            user = serializer.save()
            refresh = RefreshToken.for_user(user)
            
            # Obtener datos del usuario recién creado
            user_serializer = UserSerializer(user)
            
            return Response({
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': user_serializer.data,
                'message': 'Usuario registrado exitosamente'
            }, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class UserProfileView(APIView):
    """Vista para obtener y actualizar perfil del usuario"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)
    
    def put(self, request):
        # Actualizar perfil del usuario
        profile_data = {k: v for k, v in request.data.items() 
                       if k in ['telefono', 'direccion', 'fecha_nacimiento', 'rut', 
                               'avatar', 'vehiculo_tipo', 'placa_vehiculo', 
                               'zona_asignada', 'en_servicio', 'latitud_actual', 
                               'longitud_actual']}
        
        serializer = UserProfileSerializer(request.user.profile, data=profile_data, partial=True)
        
        if serializer.is_valid():
            serializer.save()
            # Devolver datos actualizados del usuario completo
            user_serializer = UserSerializer(request.user)
            return Response({
                'user': user_serializer.data,
                'message': 'Perfil actualizado exitosamente'
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ChangePasswordView(APIView):
    """Vista para cambiar contraseña"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        
        if serializer.is_valid():
            user = request.user
            user.set_password(serializer.validated_data['new_password'])
            user.save()
            
            return Response({
                'message': 'Contraseña cambiada exitosamente'
            })
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class LogoutView(APIView):
    """Vista para cerrar sesión"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        try:
            refresh_token = request.data["refresh"]
            token = RefreshToken(refresh_token)
            token.blacklist()
            
            return Response({
                'message': 'Sesión cerrada exitosamente'
            })
        except Exception as e:
            return Response({
                'error': 'Token inválido'
            }, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def check_auth(request):
    """Verificar si el usuario está autenticado"""
    user_serializer = UserSerializer(request.user)
    return Response({
        'authenticated': True,
        'user': user_serializer.data
    })

@api_view(['GET'])
@permission_classes([AllowAny])
def check_username(request):
    """Verificar si un username está disponible"""
    username = request.GET.get('username', '')
    
    if not username:
        return Response({
            'error': 'Username requerido'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    exists = User.objects.filter(username=username).exists()
    
    return Response({
        'username': username,
        'available': not exists
    })

@api_view(['GET'])
@permission_classes([AllowAny])
def check_email(request):
    """Verificar si un email está disponible"""
    email = request.GET.get('email', '')
    
    if not email:
        return Response({
            'error': 'Email requerido'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    exists = User.objects.filter(email=email).exists()
    
    return Response({
        'email': email,
        'available': not exists
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def send_verification_code(request):
    """Enviar código de verificación al email"""
    from .emails import send_verification_code_email
    from django.conf import settings
    import threading
    
    email = request.data.get('email', '')
    
    if not email:
        return Response({
            'error': 'Email requerido'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Verificar si el email ya está registrado
    if User.objects.filter(email=email).exists():
        return Response({
            'error': 'Este email ya está registrado'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Generar código de 6 dígitos
    codigo = ''.join(random.choices(string.digits, k=6))
    
    # Invalidar códigos anteriores para este email
    CodigoVerificacion.objects.filter(email=email, usado=False).update(usado=True)
    
    # Crear nuevo código (expira en 10 minutos)
    expiracion = timezone.now() + timedelta(minutes=10)
    CodigoVerificacion.objects.create(
        email=email,
        codigo=codigo,
        expira=expiracion
    )
    
    # Log de configuración de email para debugging
    print(f"📧 Intentando enviar código a {email}")
    print(f"📧 EMAIL_HOST: {getattr(settings, 'EMAIL_HOST', 'no configurado')}")
    print(f"📧 EMAIL_PORT: {getattr(settings, 'EMAIL_PORT', 'no configurado')}")
    print(f"📧 EMAIL_HOST_USER: {getattr(settings, 'EMAIL_HOST_USER', 'no configurado')}")
    print(f"📧 EMAIL_BACKEND: {getattr(settings, 'EMAIL_BACKEND', 'no configurado')}")
    
    # Enviar email en un thread separado para no bloquear la respuesta
    def send_email_async():
        try:
            print(f"🔄 Iniciando envío de código a {email}...")
            send_verification_code_email(email, codigo)
            print(f"✅ Código {codigo} enviado exitosamente a {email}")
        except Exception as e:
            import traceback
            print(f"❌ Error al enviar código a {email}: {str(e)}")
            print(f"❌ Traceback: {traceback.format_exc()}")
    
    # Iniciar el envío en segundo plano
    email_thread = threading.Thread(target=send_email_async)
    email_thread.daemon = True
    email_thread.start()
    
    # Responder inmediatamente
    return Response({
        'message': 'Código enviado correctamente',
        'email': email,
        'debug_code': codigo if settings.DEBUG else None  # Solo en desarrollo
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def send_reset_code(request):
    """Enviar código de verificación para recuperación de contraseña"""
    from .emails import send_password_reset_email
    from django.conf import settings
    import threading
    import time
    
    print("=" * 80)
    print("🚀 ENDPOINT send_reset_code LLAMADO")
    print("=" * 80)
    
    email = request.data.get('email', '')
    print(f"📥 Email recibido: {email}")
    
    if not email:
        print("❌ Email vacío")
        return Response({
            'error': 'Email requerido'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Verificar si el email existe en el sistema
    user_exists = User.objects.filter(email=email).exists()
    print(f"👤 Usuario existe: {user_exists}")
    
    if not user_exists:
        print(f"❌ No existe cuenta con email: {email}")
        return Response({
            'error': 'No existe una cuenta con este email'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Generar código de 6 dígitos
    codigo = ''.join(random.choices(string.digits, k=6))
    print(f"🔢 Código generado: {codigo}")
    
    # Invalidar códigos anteriores para este email
    old_codes = CodigoVerificacion.objects.filter(email=email, usado=False).count()
    CodigoVerificacion.objects.filter(email=email, usado=False).update(usado=True)
    print(f"🗑️  Códigos anteriores invalidados: {old_codes}")
    
    # Crear nuevo código (expira en 15 minutos)
    expiracion = timezone.now() + timedelta(minutes=15)
    CodigoVerificacion.objects.create(
        email=email,
        codigo=codigo,
        expira=expiracion
    )
    print(f"💾 Código guardado en BD - Expira: {expiracion}")
    
    # Log de configuración de email para debugging
    print(f"📧 EMAIL_BACKEND: {getattr(settings, 'EMAIL_BACKEND', 'no configurado')}")
    print(f"📧 SENDGRID_API_KEY configurado: {'Sí' if getattr(settings, 'SENDGRID_API_KEY', '') else 'No'}")
    
    # Enviar email en un thread separado para no bloquear la respuesta
    def send_email_async():
        try:
            print(f"🔄 [THREAD] Iniciando envío de código a {email}...")
            print(f"🔄 [THREAD] Llamando send_password_reset_email({email}, {codigo})")
            
            send_password_reset_email(email, codigo)
            
            print(f"✅ [THREAD] Código {codigo} enviado exitosamente a {email}")
        except Exception as e:
            import traceback
            print(f"❌ [THREAD] Error al enviar código a {email}: {str(e)}")
            print(f"❌ [THREAD] Traceback: {traceback.format_exc()}")
    
    print("🧵 Creando thread para envío de email...")
    email_thread = threading.Thread(target=send_email_async)
    email_thread.daemon = True
    email_thread.start()
    print("🧵 Thread iniciado")
    
    # Dar tiempo al thread para que se ejecute antes de responder
    time.sleep(0.5)
    
    print("✅ Respuesta enviada al cliente")
    print("=" * 80)
    
    # Responder inmediatamente
    return Response({
        'message': 'Código de recuperación enviado correctamente',
        'email': email,
        'debug_code': codigo if settings.DEBUG else None  # Solo en desarrollo
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def verify_reset_code(request):
    """Verificar código de recuperación de contraseña"""
    email = request.data.get('email', '')
    codigo = request.data.get('code', '')
    
    if not email or not codigo:
        return Response({
            'error': 'Email y código son requeridos'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Buscar código válido
    try:
        verificacion = CodigoVerificacion.objects.filter(
            email=email,
            usado=False
        ).latest('creado')
    except CodigoVerificacion.DoesNotExist:
        return Response({
            'error': 'No hay código de verificación pendiente para este email',
            'valid': False
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Verificar si expiró
    if verificacion.expira < timezone.now():
        return Response({
            'error': 'El código ha expirado. Solicita uno nuevo.',
            'valid': False
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Incrementar intentos
    verificacion.intentos += 1
    verificacion.save()
    
    # Verificar máximo de intentos
    if verificacion.intentos > 5:
        return Response({
            'error': 'Demasiados intentos. Solicita un nuevo código.',
            'valid': False
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Verificar código
    if verificacion.codigo != codigo:
        return Response({
            'error': 'Código incorrecto',
            'valid': False,
            'intentos_restantes': 5 - verificacion.intentos
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Código válido - NO marcar como usado todavía (se usará en reset-password)
    return Response({
        'message': 'Código verificado correctamente',
        'valid': True
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password(request):
    """Restablecer contraseña con código verificado"""
    email = request.data.get('email', '')
    codigo = request.data.get('code', '')
    new_password = request.data.get('new_password', '')
    
    if not email or not codigo or not new_password:
        return Response({
            'error': 'Email, código y nueva contraseña son requeridos'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Validar longitud de contraseña
    if len(new_password) < 6:
        return Response({
            'error': 'La contraseña debe tener al menos 6 caracteres'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Verificar que el usuario existe
    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({
            'error': 'No existe una cuenta con este email'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Buscar código válido
    try:
        verificacion = CodigoVerificacion.objects.filter(
            email=email,
            usado=False
        ).latest('creado')
    except CodigoVerificacion.DoesNotExist:
        return Response({
            'error': 'No hay código de verificación pendiente para este email'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Verificar si expiró
    if verificacion.expira < timezone.now():
        return Response({
            'error': 'El código ha expirado. Solicita uno nuevo.'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Verificar código
    if verificacion.codigo != codigo:
        return Response({
            'error': 'Código incorrecto'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Cambiar la contraseña
    user.set_password(new_password)
    user.save()
    
    # Marcar código como usado
    verificacion.usado = True
    verificacion.save()
    
    print(f"✅ Contraseña restablecida para {email}")
    
    return Response({
        'message': 'Contraseña restablecida exitosamente'
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def verify_code(request):
    """Verificar código de verificación"""
    email = request.data.get('email', '')
    codigo = request.data.get('codigo', '')
    
    if not email or not codigo:
        return Response({
            'error': 'Email y código son requeridos'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Buscar código válido
    try:
        verificacion = CodigoVerificacion.objects.filter(
            email=email,
            usado=False
        ).latest('creado')
    except CodigoVerificacion.DoesNotExist:
        return Response({
            'error': 'No hay código de verificación pendiente para este email',
            'valid': False
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Verificar si expiró
    if timezone.now() > verificacion.expira:
        return Response({
            'error': 'El código ha expirado. Solicita uno nuevo.',
            'valid': False,
            'expired': True
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Verificar intentos
    if verificacion.intentos >= 5:
        return Response({
            'error': 'Demasiados intentos fallidos. Solicita un nuevo código.',
            'valid': False,
            'too_many_attempts': True
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Verificar código
    if verificacion.codigo != codigo:
        verificacion.intentos += 1
        verificacion.save()
        intentos_restantes = 5 - verificacion.intentos
        return Response({
            'error': f'Código incorrecto. Te quedan {intentos_restantes} intentos.',
            'valid': False,
            'attempts_remaining': intentos_restantes
        }, status=status.HTTP_400_BAD_REQUEST)
    
    # Código correcto - marcar como usado
    verificacion.usado = True
    verificacion.save()
    
    return Response({
        'message': 'Email verificado correctamente',
        'valid': True,
        'email': email
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def repartidores_disponibles(request):
    """Obtener lista de repartidores disponibles (en servicio)"""
    # Solo admins pueden ver esta información
    if not request.user.profile.es_admin:
        return Response({
            'error': 'No tienes permisos para ver esta información'
        }, status=status.HTTP_403_FORBIDDEN)
    
    repartidores = UserProfile.objects.filter(
        rol='repartidor',
        activo=True,
        en_servicio=True
    ).select_related('user')
    
    serializer = RepartidorSerializer(repartidores, many=True)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def todos_repartidores(request):
    """Obtener lista de todos los repartidores"""
    # Solo admins pueden ver esta información
    if not request.user.profile.es_admin:
        return Response({
            'error': 'No tienes permisos para ver esta información'
        }, status=status.HTTP_403_FORBIDDEN)
    
    repartidores = UserProfile.objects.filter(
        rol='repartidor'
    ).select_related('user')
    
    serializer = RepartidorSerializer(repartidores, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def actualizar_ubicacion_repartidor(request):
    """Actualizar ubicación GPS del repartidor"""
    # Solo repartidores pueden usar este endpoint
    if not request.user.profile.es_repartidor:
        return Response({
            'error': 'Solo repartidores pueden actualizar su ubicación'
        }, status=status.HTTP_403_FORBIDDEN)
    
    latitud = request.data.get('latitud')
    longitud = request.data.get('longitud')
    en_servicio = request.data.get('en_servicio')
    
    if latitud is None or longitud is None:
        return Response({
            'error': 'Latitud y longitud son requeridas'
        }, status=status.HTTP_400_BAD_REQUEST)
    
    profile = request.user.profile
    profile.latitud_actual = latitud
    profile.longitud_actual = longitud
    
    if en_servicio is not None:
        profile.en_servicio = en_servicio
    
    profile.save()
    
    serializer = RepartidorSerializer(profile)
    return Response({
        'message': 'Ubicación actualizada',
        'repartidor': serializer.data
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def usuarios_list(request):
    """Obtener lista de todos los usuarios (solo admins)"""
    if not request.user.profile.es_admin:
        return Response({
            'error': 'No tienes permisos para ver esta información'
        }, status=status.HTTP_403_FORBIDDEN)
    
    usuarios = User.objects.all().select_related('profile')
    serializer = UserSerializer(usuarios, many=True)
    return Response(serializer.data)


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def usuario_update(request, user_id):
    """Actualizar o eliminar un usuario (solo admins)"""
    if not request.user.profile.es_admin:
        return Response({
            'error': 'No tienes permisos para realizar esta acción'
        }, status=status.HTTP_403_FORBIDDEN)
    
    try:
        usuario = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({
            'error': 'Usuario no encontrado'
        }, status=status.HTTP_404_NOT_FOUND)
    
    # Manejar eliminación permanente
    if request.method == 'DELETE':
        # No permitir eliminar el propio usuario
        if usuario.id == request.user.id:
            return Response({
                'error': 'No puedes eliminarte a ti mismo'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        username = usuario.username
        usuario.delete()
        return Response({
            'message': f'Usuario "{username}" eliminado permanentemente'
        }, status=status.HTTP_200_OK)
    
    # Actualizar datos del usuario (PATCH)
    if 'username' in request.data:
        usuario.username = request.data['username']
    if 'email' in request.data:
        usuario.email = request.data['email']
    if 'first_name' in request.data:
        usuario.first_name = request.data['first_name']
    if 'last_name' in request.data:
        usuario.last_name = request.data['last_name']
    if 'is_active' in request.data:
        usuario.is_active = request.data['is_active']
    
    usuario.save()
    
    # Actualizar perfil
    profile = usuario.profile
    
    # Actualizar rol directamente (es un campo CharField, no @property)
    if 'rol' in request.data:
        rol = request.data['rol'].lower()
        if rol in ['admin', 'administrador']:
            profile.rol = 'admin'
        elif rol == 'cliente':
            profile.rol = 'cliente'
        elif rol == 'repartidor':
            profile.rol = 'repartidor'
    
    # También soportar el formato anidado profile.rol
    if 'profile' in request.data:
        profile_data = request.data['profile']
        if 'rol' in profile_data:
            rol = profile_data['rol'].lower()
            if rol in ['admin', 'administrador']:
                profile.rol = 'admin'
            elif rol == 'cliente':
                profile.rol = 'cliente'
            elif rol == 'repartidor':
                profile.rol = 'repartidor'
        
        # Actualizar otros campos del perfil
        if 'activo' in profile_data:
            profile.activo = profile_data['activo']
        if 'telefono' in profile_data:
            profile.telefono = profile_data['telefono']
    
    # Actualizar activo directamente si viene en el request
    if 'activo' in request.data:
        profile.activo = request.data['activo']
    
    profile.save()
    
    # Retornar el usuario actualizado
    serializer = UserSerializer(usuario)
    return Response({
        'message': 'Usuario actualizado correctamente',
        'usuario': serializer.data
    })


class DireccionViewSet(viewsets.ModelViewSet):
    """ViewSet para gestión de direcciones de usuario"""
    serializer_class = DireccionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Retornar solo las direcciones del usuario autenticado"""
        return Direccion.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        """Asociar la dirección al usuario autenticado"""
        serializer.save(user=self.request.user)

    @action(detail=False, methods=['get'], url_path='por-email')
    def por_email(self, request):
        """Obtener direcciones de un usuario por su email (solo para admins)"""
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        email = request.query_params.get('email')
        if not email:
            return Response({'error': 'Email es requerido'}, status=400)
        
        # Solo permitir a admins o al propio usuario
        if not request.user.is_staff and request.user.email != email:
            return Response({'error': 'No tienes permiso para ver estas direcciones'}, status=403)
        
        try:
            user = User.objects.get(email=email)
            direcciones = Direccion.objects.filter(user=user, activa=True)
            serializer = self.get_serializer(direcciones, many=True)
            return Response(serializer.data)
        except User.DoesNotExist:
            return Response({'error': 'Usuario no encontrado'}, status=404)

    @action(detail=True, methods=['post'])
    def set_principal(self, request, pk=None):
        """Marcar una dirección como principal"""
        direccion = self.get_object()
        # Desmarcar todas las demás
        Direccion.objects.filter(user=request.user, es_principal=True).update(es_principal=False)
        # Marcar esta como principal
        direccion.es_principal = True
        direccion.save()
        serializer = self.get_serializer(direccion)
        return Response(serializer.data)


class MetodoPagoViewSet(viewsets.ModelViewSet):
    """ViewSet para gestión de métodos de pago de usuario"""
    serializer_class = MetodoPagoSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """Retornar solo los métodos de pago del usuario autenticado"""
        return MetodoPago.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        """Asociar el método de pago al usuario autenticado"""
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['post'])
    def set_principal(self, request, pk=None):
        """Marcar un método de pago como principal"""
        metodo = self.get_object()
        # Desmarcar todos los demás
        MetodoPago.objects.filter(user=request.user, es_principal=True).update(es_principal=False)
        # Marcar este como principal
        metodo.es_principal = True
        metodo.save()
        serializer = self.get_serializer(metodo)
        return Response(serializer.data)


class RegionViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet para consultar regiones (solo lectura)"""
    queryset = Region.objects.all()
    serializer_class = RegionSerializer
    permission_classes = [AllowAny]
    pagination_class = None  # Deshabilitar paginación para regiones


class ComunaViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet para consultar comunas (solo lectura)"""
    queryset = Comuna.objects.all()
    serializer_class = ComunaSerializer
    permission_classes = [AllowAny]
    pagination_class = None  # Deshabilitar paginación para comunas
    
    def get_queryset(self):
        """Filtrar comunas por región si se proporciona el parámetro"""
        queryset = Comuna.objects.all()
        region_id = self.request.query_params.get('region', None)
        if region_id:
            queryset = queryset.filter(region_id=region_id)
        return queryset
