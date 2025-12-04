from django.db import models
from django.contrib.auth.models import User
from django.core.validators import RegexValidator


class Region(models.Model):
    """Regiones de Chile"""
    nombre = models.CharField(max_length=100, unique=True)
    codigo = models.CharField(max_length=2, unique=True)
    
    class Meta:
        verbose_name = "Región"
        verbose_name_plural = "Regiones"
        ordering = ['id']
    
    def __str__(self):
        return self.nombre


class Comuna(models.Model):
    """Comunas de Chile"""
    nombre = models.CharField(max_length=100)
    region = models.ForeignKey(Region, on_delete=models.CASCADE, related_name='comunas')
    
    class Meta:
        verbose_name = "Comuna"
        verbose_name_plural = "Comunas"
        ordering = ['nombre']
        unique_together = ['nombre', 'region']
    
    def __str__(self):
        return f"{self.nombre} ({self.region.nombre})"

class UserProfile(models.Model):
    """Perfil extendido del usuario con sistema de roles"""
    
    ROLE_CHOICES = [
        ('cliente', 'Cliente'),
        ('admin', 'Administrador'),
        ('repartidor', 'Repartidor'),
    ]
    
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    
    # Rol del usuario (un usuario solo puede tener UN rol)
    rol = models.CharField(max_length=20, choices=ROLE_CHOICES, default='cliente')
    
    # Información personal
    telefono = models.CharField(
        max_length=20, 
        blank=True, 
        null=True,
        validators=[RegexValidator(
            regex=r'^\+?[\d\s\-\(\)]+$', 
            message="Número de teléfono inválido. Use solo números, espacios, guiones o paréntesis."
        )]
    )
    direccion = models.TextField(blank=True, null=True)
    fecha_nacimiento = models.DateField(blank=True, null=True)
    rut = models.CharField(max_length=15, blank=True, null=True, unique=True, help_text="RUT chileno formato: 12.345.678-9")
    
    # Información adicional
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    activo = models.BooleanField(default=True)
    
    # Información específica para repartidores
    vehiculo_tipo = models.CharField(
        max_length=50, 
        blank=True, 
        null=True,
        choices=[
            ('moto', 'Motocicleta'),
            ('bicicleta', 'Bicicleta'),
            ('auto', 'Automóvil'),
            ('pie', 'A pie')
        ],
        help_text="Solo para repartidores"
    )
    placa_vehiculo = models.CharField(max_length=10, blank=True, null=True)
    zona_asignada = models.CharField(max_length=100, blank=True, null=True, help_text="Solo para repartidores")
    en_servicio = models.BooleanField(default=False, help_text="Solo para repartidores")
    
    # Ubicación en tiempo real (para repartidores)
    latitud_actual = models.DecimalField(max_digits=10, decimal_places=8, blank=True, null=True)
    longitud_actual = models.DecimalField(max_digits=11, decimal_places=8, blank=True, null=True)
    
    # Auditoría
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Perfil de Usuario"
        verbose_name_plural = "Perfiles de Usuario"
        ordering = ['-fecha_creacion']

    def __str__(self):
        return f"{self.user.username} ({self.get_rol_display()})"

    @property
    def nombre_completo(self):
        """Retorna el nombre completo del usuario"""
        if self.user.first_name and self.user.last_name:
            return f"{self.user.first_name} {self.user.last_name}"
        return self.user.username

    @property
    def es_cliente(self):
        """Verifica si el usuario es cliente"""
        return self.rol == 'cliente'
    
    @property
    def es_admin(self):
        """Verifica si el usuario es administrador"""
        return self.rol == 'admin' or self.user.is_superuser or self.user.is_staff
    
    @property
    def es_repartidor(self):
        """Verifica si el usuario es repartidor"""
        return self.rol == 'repartidor'

    def puede_ver_pedidos_todos(self):
        """Verifica si el usuario puede ver todos los pedidos"""
        return self.es_admin

    def puede_modificar_productos(self):
        """Verifica si el usuario puede modificar productos"""
        return self.es_admin

    def puede_asignar_repartidor(self):
        """Verifica si el usuario puede asignar repartidores"""
        return self.es_admin

    def puede_recibir_pedidos(self):
        """Verifica si el repartidor puede recibir pedidos"""
        return self.es_repartidor and self.activo and self.en_servicio

# Señales para crear y actualizar el perfil automáticamente
from django.db.models.signals import post_save
from django.dispatch import receiver

@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    """Crear perfil automáticamente cuando se crea un usuario"""
    if created:
        # Por defecto todos los usuarios nuevos son clientes
        UserProfile.objects.create(user=instance, rol='cliente')

@receiver(post_save, sender=User)
def save_user_profile(sender, instance, **kwargs):
    """Guardar perfil cuando se guarda el usuario"""
    if hasattr(instance, 'profile'):
        instance.profile.save()
    else:
        # Si no tiene perfil, crearlo
        UserProfile.objects.create(user=instance, rol='cliente')


class Direccion(models.Model):
    """Direcciones de entrega de los usuarios"""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='direcciones')
    apodo = models.CharField(max_length=100, blank=True, help_text="Ej: Casa, Oficina")
    calle = models.CharField(max_length=200)
    numero = models.CharField(max_length=20)
    comuna = models.CharField(max_length=100)
    ciudad = models.CharField(max_length=100)
    region = models.CharField(max_length=100)
    codigo_postal = models.CharField(max_length=20, blank=True)
    referencia = models.TextField(blank=True, help_text="Referencias para encontrar la dirección")
    telefono = models.CharField(max_length=20)
    nombre_contacto = models.CharField(max_length=200)
    es_principal = models.BooleanField(default=False)
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Dirección"
        verbose_name_plural = "Direcciones"
        ordering = ['-es_principal', '-fecha_actualizacion']

    def __str__(self):
        return f"{self.apodo or 'Dirección'} - {self.user.username}"

    def save(self, *args, **kwargs):
        # Si esta dirección se marca como principal, desmarcar las demás
        if self.es_principal:
            Direccion.objects.filter(user=self.user, es_principal=True).update(es_principal=False)
        super().save(*args, **kwargs)


class MetodoPago(models.Model):
    """Métodos de pago guardados de los usuarios"""
    TIPO_CHOICES = [
        ('tarjeta_credito', 'Tarjeta de Crédito'),
        ('tarjeta_debito', 'Tarjeta de Débito'),
        ('mercado_pago', 'MercadoPago'),
        ('google_pay', 'Google Pay'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='metodos_pago')
    tipo = models.CharField(max_length=20, choices=TIPO_CHOICES)
    apodo = models.CharField(max_length=100, blank=True, help_text="Ej: Visa Personal")
    banco = models.CharField(max_length=100, blank=True)
    ultimos_digitos = models.CharField(max_length=4, blank=True)
    email_wallet = models.EmailField(blank=True, help_text="Para Google Pay o MercadoPago")
    es_principal = models.BooleanField(default=False)
    verificado = models.BooleanField(default=False)
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Método de Pago"
        verbose_name_plural = "Métodos de Pago"
        ordering = ['-es_principal', '-fecha_actualizacion']

    def __str__(self):
        return f"{self.get_tipo_display()} - {self.user.username}"

    def save(self, *args, **kwargs):
        # Si este método se marca como principal, desmarcar los demás
        if self.es_principal:
            MetodoPago.objects.filter(user=self.user, es_principal=True).update(es_principal=False)
        super().save(*args, **kwargs)


class CodigoVerificacion(models.Model):
    """Códigos de verificación para registro de usuarios"""
    email = models.EmailField()
    codigo = models.CharField(max_length=6)
    creado = models.DateTimeField(auto_now_add=True)
    expira = models.DateTimeField()
    usado = models.BooleanField(default=False)
    intentos = models.IntegerField(default=0)
    
    class Meta:
        verbose_name = "Código de Verificación"
        verbose_name_plural = "Códigos de Verificación"
        ordering = ['-creado']
    
    def __str__(self):
        return f"{self.email} - {self.codigo}"
    
    @property
    def es_valido(self):
        from django.utils import timezone
        return not self.usado and self.expira > timezone.now() and self.intentos < 5
