from django.contrib import admin
from django.contrib.auth.models import User
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import UserProfile, Direccion, MetodoPago

# Inline para mostrar el perfil dentro del usuario
class UserProfileInline(admin.StackedInline):
    model = UserProfile
    can_delete = False
    verbose_name = 'Perfil'
    verbose_name_plural = 'Perfil'
    fk_name = 'user'
    fields = [
        'rol', 'activo',
        'telefono', 'direccion', 'fecha_nacimiento', 'dni', 'avatar',
        'vehiculo_tipo', 'placa_vehiculo', 'zona_asignada', 'en_servicio',
        'latitud_actual', 'longitud_actual'
    ]

# Extender el UserAdmin para incluir el perfil
class CustomUserAdmin(BaseUserAdmin):
    inlines = (UserProfileInline,)
    
    list_display = ['username', 'email', 'first_name', 'last_name', 'get_rol', 'is_active', 'is_staff', 'date_joined']
    list_filter = ['is_active', 'is_staff', 'is_superuser', 'profile__rol']
    search_fields = ['username', 'email', 'first_name', 'last_name', 'profile__telefono']
    
    def get_rol(self, obj):
        """Obtener el rol del perfil"""
        if hasattr(obj, 'profile'):
            return obj.profile.get_rol_display()
        return 'Sin perfil'
    get_rol.short_description = 'Rol'
    get_rol.admin_order_field = 'profile__rol'
    
    fieldsets = (
        (None, {'fields': ('username', 'password')}),
        ('Información Personal', {'fields': ('first_name', 'last_name', 'email')}),
        ('Permisos', {
            'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions'),
        }),
        ('Fechas Importantes', {'fields': ('last_login', 'date_joined')}),
    )

# Desregistrar el UserAdmin original y registrar el personalizado
admin.site.unregister(User)
admin.site.register(User, CustomUserAdmin)

@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    """Administración de perfiles de usuario"""
    
    list_display = ['get_username', 'get_email', 'rol', 'telefono', 'activo', 'fecha_creacion']
    list_filter = ['rol', 'activo', 'en_servicio']
    search_fields = ['user__username', 'user__email', 'user__first_name', 'user__last_name', 'telefono']
    
    def get_username(self, obj):
        return obj.user.username
    get_username.short_description = 'Usuario'
    get_username.admin_order_field = 'user__username'
    
    def get_email(self, obj):
        return obj.user.email
    get_email.short_description = 'Email'
    get_email.admin_order_field = 'user__email'
    
    fieldsets = (
        ('Usuario', {
            'fields': ('user', 'rol', 'activo')
        }),
        ('Información Personal', {
            'fields': ('telefono', 'direccion', 'fecha_nacimiento', 'dni', 'avatar')
        }),
        ('Información de Repartidor', {
            'fields': ('vehiculo_tipo', 'placa_vehiculo', 'zona_asignada', 'en_servicio', 'latitud_actual', 'longitud_actual'),
            'classes': ('collapse',)
        }),
        ('Auditoría', {
            'fields': ('fecha_creacion', 'fecha_actualizacion'),
            'classes': ('collapse',)
        }),
    )
    
    readonly_fields = ['fecha_creacion', 'fecha_actualizacion']


@admin.register(Direccion)
class DireccionAdmin(admin.ModelAdmin):
    """Administración de direcciones"""
    list_display = ['get_usuario', 'apodo', 'calle', 'numero', 'comuna', 'region', 'es_principal']
    list_filter = ['es_principal', 'region', 'comuna']
    search_fields = ['user__username', 'user__email', 'apodo', 'calle', 'comuna']
    
    def get_usuario(self, obj):
        return obj.user.username
    get_usuario.short_description = 'Usuario'
    get_usuario.admin_order_field = 'user__username'
    
    fieldsets = (
        ('Usuario', {
            'fields': ('user', 'es_principal')
        }),
        ('Identificación', {
            'fields': ('apodo',)
        }),
        ('Dirección', {
            'fields': ('calle', 'numero', 'comuna', 'ciudad', 'region', 'codigo_postal')
        }),
        ('Contacto', {
            'fields': ('nombre_contacto', 'telefono', 'referencia')
        }),
    )
    
    readonly_fields = ['fecha_creacion', 'fecha_actualizacion']


@admin.register(MetodoPago)
class MetodoPagoAdmin(admin.ModelAdmin):
    """Administración de métodos de pago"""
    list_display = ['get_usuario', 'tipo', 'apodo', 'ultimos_digitos', 'es_principal', 'verificado']
    list_filter = ['tipo', 'es_principal', 'verificado']
    search_fields = ['user__username', 'user__email', 'apodo', 'banco']
    
    def get_usuario(self, obj):
        return obj.user.username
    get_usuario.short_description = 'Usuario'
    get_usuario.admin_order_field = 'user__username'
    
    fieldsets = (
        ('Usuario', {
            'fields': ('user', 'es_principal', 'verificado')
        }),
        ('Información del Método', {
            'fields': ('tipo', 'apodo')
        }),
        ('Detalles de Tarjeta', {
            'fields': ('banco', 'ultimos_digitos'),
            'classes': ('collapse',)
        }),
        ('Detalles de Wallet', {
            'fields': ('email_wallet',),
            'classes': ('collapse',)
        }),
    )
    
    readonly_fields = ['fecha_creacion', 'fecha_actualizacion']
