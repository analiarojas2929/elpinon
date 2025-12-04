from rest_framework import serializers
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken
from .models import UserProfile, Direccion, MetodoPago, Region, Comuna
from .emails import send_welcome_email
import logging

logger = logging.getLogger(__name__)


class RegionSerializer(serializers.ModelSerializer):
    """Serializer para regiones"""
    class Meta:
        model = Region
        fields = ['id', 'nombre', 'codigo']


class ComunaSerializer(serializers.ModelSerializer):
    """Serializer para comunas"""
    region_id = serializers.IntegerField(source='region.id', read_only=True)
    region_nombre = serializers.CharField(source='region.nombre', read_only=True)
    
    class Meta:
        model = Comuna
        fields = ['id', 'nombre', 'region_id', 'region_nombre']

class UserProfileSerializer(serializers.ModelSerializer):
    """Serializer para el perfil del usuario"""
    class Meta:
        model = UserProfile
        fields = [
            'rol', 'telefono', 'direccion', 'fecha_nacimiento', 'rut',
            'avatar', 'activo', 'vehiculo_tipo', 'placa_vehiculo', 
            'zona_asignada', 'en_servicio', 'latitud_actual', 'longitud_actual',
            'nombre_completo', 'es_cliente', 'es_admin', 'es_repartidor',
            'fecha_creacion', 'fecha_actualizacion'
        ]
        read_only_fields = [
            'nombre_completo', 'es_cliente', 'es_admin', 'es_repartidor',
            'fecha_creacion', 'fecha_actualizacion'
        ]

    def validate_rol(self, value):
        """Solo admins pueden cambiar roles"""
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            user_profile = getattr(request.user, 'profile', None)
            if user_profile and not user_profile.es_admin:
                # Los usuarios normales no pueden cambiar su rol
                if self.instance and self.instance.rol != value:
                    raise serializers.ValidationError("No tienes permisos para cambiar el rol")
        return value

class UserSerializer(serializers.ModelSerializer):
    """Serializer completo del usuario"""
    profile = UserProfileSerializer(read_only=True)
    rol = serializers.CharField(source='profile.rol', read_only=True)
    nombre_completo = serializers.CharField(source='profile.nombre_completo', read_only=True)
    es_admin = serializers.BooleanField(source='profile.es_admin', read_only=True)
    es_cliente = serializers.BooleanField(source='profile.es_cliente', read_only=True)
    es_repartidor = serializers.BooleanField(source='profile.es_repartidor', read_only=True)
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 
            'is_active', 'is_staff', 'is_superuser', 'date_joined', 
            'profile', 'rol', 'nombre_completo', 'es_admin', 'es_cliente', 'es_repartidor'
        ]
        read_only_fields = ['id', 'date_joined', 'is_staff', 'is_superuser']

class UserRegistrationSerializer(serializers.ModelSerializer):
    """Serializer para registro de nuevos usuarios"""
    password = serializers.CharField(write_only=True, min_length=6, style={'input_type': 'password'})
    password2 = serializers.CharField(write_only=True, style={'input_type': 'password'})
    telefono = serializers.CharField(required=False, allow_blank=True)
    direccion = serializers.CharField(required=False, allow_blank=True)
    rut = serializers.CharField(required=False, allow_blank=True)
    rol = serializers.ChoiceField(choices=UserProfile.ROLE_CHOICES, default='cliente')
    
    class Meta:
        model = User
        fields = [
            'username', 'email', 'first_name', 'last_name', 
            'password', 'password2', 'telefono', 'direccion', 'rut', 'rol'
        ]
    
    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Las contraseñas no coinciden"})
        return attrs
    
    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Este email ya está registrado")
        if not value:
            raise serializers.ValidationError("El email es obligatorio")
        return value
    
    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("Este nombre de usuario ya está registrado")
        return value
    
    def validate_rol(self, value):
        """Solo admins pueden crear usuarios con roles de admin o repartidor"""
        request = self.context.get('request')
        if value in ['admin', 'repartidor']:
            if request and hasattr(request, 'user'):
                user_profile = getattr(request.user, 'profile', None)
                if not user_profile or not user_profile.es_admin:
                    raise serializers.ValidationError("No tienes permisos para crear usuarios con este rol")
        return value
    
    def create(self, validated_data):
        # Extraer datos del perfil
        telefono = validated_data.pop('telefono', '')
        direccion = validated_data.pop('direccion', '')
        rut = validated_data.pop('rut', '')
        rol = validated_data.pop('rol', 'cliente')
        validated_data.pop('password2')
        
        # Crear usuario
        password = validated_data.pop('password')
        user = User.objects.create(**validated_data)
        user.set_password(password)
        user.save()
        
        # Actualizar perfil
        if hasattr(user, 'profile'):
            user.profile.telefono = telefono
            user.profile.direccion = direccion
            user.profile.rut = rut
            user.profile.rol = rol
            user.profile.save()
        
        # Enviar correo de bienvenida en segundo plano para no bloquear
        import threading
        def send_email_async():
            try:
                send_welcome_email(user)
                logger.info(f"📧 Correo de bienvenida enviado a {user.email}")
            except Exception as e:
                logger.error(f"❌ Error al enviar correo de bienvenida: {str(e)}")
        
        email_thread = threading.Thread(target=send_email_async)
        email_thread.daemon = True
        email_thread.start()
        
        return user

class LoginSerializer(serializers.Serializer):
    """Serializer para login con JWT"""
    username = serializers.CharField()
    password = serializers.CharField(write_only=True, style={'input_type': 'password'})
    access = serializers.CharField(read_only=True)
    refresh = serializers.CharField(read_only=True)
    user = serializers.DictField(read_only=True)
    
    def validate(self, attrs):
        username = attrs.get('username')
        password = attrs.get('password')
        
        if username and password:
            # Permitir login con username o email
            user = None
            if '@' in username:
                # Login con email
                try:
                    user_obj = User.objects.get(email=username)
                    user = authenticate(username=user_obj.username, password=password)
                except User.DoesNotExist:
                    pass
            else:
                # Login con username
                user = authenticate(username=username, password=password)
            
            if not user:
                raise serializers.ValidationError({'detail': 'Credenciales inválidas'})
            
            if not user.is_active:
                raise serializers.ValidationError({'detail': 'Cuenta desactivada'})
            
            # Verificar que el perfil esté activo
            if hasattr(user, 'profile') and not user.profile.activo:
                raise serializers.ValidationError({'detail': 'Cuenta desactivada'})
            
            # Generar tokens JWT
            refresh = RefreshToken.for_user(user)
            
            # Serializar el usuario antes de agregarlo a attrs
            user_serializer = UserSerializer(user)
            attrs['user'] = user_serializer.data
            attrs['access'] = str(refresh.access_token)
            attrs['refresh'] = str(refresh)
            return attrs
        else:
            raise serializers.ValidationError({'detail': 'Debe proporcionar username y password'})

class ChangePasswordSerializer(serializers.Serializer):
    """Serializer para cambio de contraseña"""
    old_password = serializers.CharField(required=True, style={'input_type': 'password'})
    new_password = serializers.CharField(required=True, min_length=6, style={'input_type': 'password'})
    new_password_confirm = serializers.CharField(required=True, style={'input_type': 'password'})
    
    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError({"new_password": "Las nuevas contraseñas no coinciden"})
        return attrs
    
    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Contraseña actual incorrecta")
        return value

class UserUpdateSerializer(serializers.ModelSerializer):
    """Serializer para actualizar datos del usuario"""
    telefono = serializers.CharField(source='profile.telefono', required=False, allow_blank=True)
    direccion = serializers.CharField(source='profile.direccion', required=False, allow_blank=True)
    fecha_nacimiento = serializers.DateField(source='profile.fecha_nacimiento', required=False, allow_null=True)
    rut = serializers.CharField(source='profile.rut', required=False, allow_blank=True)
    
    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'email', 'telefono', 'direccion', 'fecha_nacimiento', 'rut']
    
    def update(self, instance, validated_data):
        # Actualizar datos del usuario
        profile_data = validated_data.pop('profile', {})
        
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # Actualizar perfil
        if profile_data and hasattr(instance, 'profile'):
            for attr, value in profile_data.items():
                setattr(instance.profile, attr, value)
            instance.profile.save()
        
        return instance

class RepartidorSerializer(serializers.ModelSerializer):
    """Serializer específico para repartidores"""
    user_id = serializers.IntegerField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    nombre_completo = serializers.CharField(read_only=True)
    
    vehiculo_tipo = serializers.CharField(source='profile.vehiculo_tipo', required=False)
    placa_vehiculo = serializers.CharField(source='profile.placa_vehiculo', required=False)
    zona_asignada = serializers.CharField(source='profile.zona_asignada', required=False)
    en_servicio = serializers.BooleanField(source='profile.en_servicio', required=False)
    latitud_actual = serializers.DecimalField(source='profile.latitud_actual', max_digits=10, decimal_places=8, required=False)
    longitud_actual = serializers.DecimalField(source='profile.longitud_actual', max_digits=11, decimal_places=8, required=False)
    
    class Meta:
        model = User
        fields = [
            'user_id', 'username', 'first_name', 'last_name', 'nombre_completo',
            'vehiculo_tipo', 'placa_vehiculo', 'zona_asignada', 'en_servicio',
            'latitud_actual', 'longitud_actual'
        ]


class DireccionSerializer(serializers.ModelSerializer):
    """Serializer para direcciones de entrega"""
    class Meta:
        model = Direccion
        fields = [
            'id', 'apodo', 'calle', 'numero', 'comuna', 'ciudad', 'region',
            'codigo_postal', 'referencia', 'telefono', 'nombre_contacto',
            'es_principal', 'fecha_creacion', 'fecha_actualizacion'
        ]
        read_only_fields = ['id', 'fecha_creacion', 'fecha_actualizacion']

    def validate(self, attrs):
        # Validar campos requeridos
        required_fields = ['calle', 'numero', 'comuna', 'ciudad', 'region', 'telefono', 'nombre_contacto']
        for field in required_fields:
            if not attrs.get(field):
                raise serializers.ValidationError({field: f"Este campo es obligatorio"})
        return attrs


class MetodoPagoSerializer(serializers.ModelSerializer):
    """Serializer para métodos de pago"""
    class Meta:
        model = MetodoPago
        fields = [
            'id', 'tipo', 'apodo', 'banco', 'ultimos_digitos', 'email_wallet',
            'es_principal', 'verificado', 'fecha_creacion', 'fecha_actualizacion'
        ]
        read_only_fields = ['id', 'verificado', 'fecha_creacion', 'fecha_actualizacion']

    def validate(self, attrs):
        tipo = attrs.get('tipo')
        
        # Validaciones específicas por tipo
        if tipo in ['tarjeta_credito', 'tarjeta_debito']:
            if not attrs.get('ultimos_digitos'):
                raise serializers.ValidationError({'ultimos_digitos': 'Este campo es obligatorio para tarjetas'})
        elif tipo in ['mercado_pago', 'google_pay']:
            if not attrs.get('email_wallet'):
                raise serializers.ValidationError({'email_wallet': 'Este campo es obligatorio para wallets'})
        
        return attrs