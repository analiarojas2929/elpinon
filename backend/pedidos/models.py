from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator, MaxValueValidator
from productos.models import Producto
from ventas.models import Cliente
import uuid

class DireccionEntrega(models.Model):
    """Direcciones de entrega de los clientes"""
    cliente = models.ForeignKey(Cliente, on_delete=models.CASCADE, related_name='direcciones')
    nombre = models.CharField(max_length=100, help_text="Nombre para identificar la dirección (Casa, Oficina, etc.)")
    direccion_linea1 = models.CharField(max_length=200, help_text="Dirección principal")
    direccion_linea2 = models.CharField(max_length=200, blank=True, null=True, help_text="Apartamento, piso, referencia")
    ciudad = models.CharField(max_length=100, default='Lima')
    distrito = models.CharField(max_length=100)
    codigo_postal = models.CharField(max_length=10, blank=True, null=True)
    telefono_contacto = models.CharField(max_length=20, blank=True, null=True)
    referencia = models.TextField(blank=True, null=True, help_text="Referencias para el delivery")
    es_predeterminada = models.BooleanField(default=False)
    activa = models.BooleanField(default=True)
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    fecha_actualizacion = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Dirección de Entrega"
        verbose_name_plural = "Direcciones de Entrega"
        ordering = ['-es_predeterminada', 'nombre']

    def __str__(self):
        return f"{self.cliente.nombre} - {self.nombre}"

    def save(self, *args, **kwargs):
        # Si esta dirección se marca como predeterminada, desmarcar las otras
        if self.es_predeterminada:
            DireccionEntrega.objects.filter(
                cliente=self.cliente, 
                es_predeterminada=True
            ).exclude(id=self.id).update(es_predeterminada=False)
        super().save(*args, **kwargs)

class Repartidor(models.Model):
    """Modelo para los repartidores"""
    usuario = models.OneToOneField(User, on_delete=models.CASCADE, related_name='repartidor')
    nombre = models.CharField(max_length=100)
    apellido = models.CharField(max_length=100)
    telefono = models.CharField(max_length=20)
    dni = models.CharField(max_length=8, unique=True)
    vehiculo_tipo = models.CharField(max_length=50, choices=[
        ('moto', 'Motocicleta'),
        ('bicicleta', 'Bicicleta'),
        ('auto', 'Automóvil'),
        ('pie', 'A pie')
    ])
    placa_vehiculo = models.CharField(max_length=10, blank=True, null=True)
    zona_asignada = models.CharField(max_length=100, help_text="Zona o distrito asignado")
    activo = models.BooleanField(default=True)
    en_servicio = models.BooleanField(default=False)
    latitud_actual = models.DecimalField(max_digits=10, decimal_places=8, blank=True, null=True)
    longitud_actual = models.DecimalField(max_digits=11, decimal_places=8, blank=True, null=True)
    fecha_ingreso = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Repartidor"
        verbose_name_plural = "Repartidores"
        ordering = ['nombre', 'apellido']

    def __str__(self):
        return f"{self.nombre} {self.apellido}"

    @property
    def nombre_completo(self):
        return f"{self.nombre} {self.apellido}"

class PedidoOnline(models.Model):
    """Modelo principal para pedidos online"""
    ESTADO_CHOICES = [
        ('pendiente', 'Pendiente'),
        ('confirmado', 'Confirmado'),
        ('preparando', 'Preparando'),
        ('listo', 'Listo para Entrega'),
        ('en_camino', 'En Camino'),
        ('entregado', 'Entregado'),
        ('cancelado', 'Cancelado'),
        ('devuelto', 'Devuelto'),
    ]

    METODO_PAGO_CHOICES = [
        ('efectivo', 'Efectivo'),
        ('tarjeta', 'Tarjeta de Crédito/Débito'),
        ('transferencia', 'Transferencia Bancaria'),
        ('mercadopago', 'MercadoPago'),
        ('flow', 'Flow.cl'),
        ('yape', 'Yape'),
        ('plin', 'Plin'),
        ('digital', 'Billetera Digital'),
        ('whatsapp', 'WhatsApp'),
    ]

    ESTADO_PAGO_CHOICES = [
        ('pendiente', 'Pendiente'),
        ('procesando', 'Procesando'),  # Para pagos en proceso (Flow, MP, etc.)
        ('aprobado', 'Aprobado'),
        ('rechazado', 'Rechazado'),
        ('cancelado', 'Cancelado'),
        ('reembolsado', 'Reembolsado'),
    ]

    # Identificadores
    numero_pedido = models.CharField(max_length=20, unique=True, editable=False)
    codigo_seguimiento = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    
    # Información del cliente
    cliente = models.ForeignKey(Cliente, on_delete=models.CASCADE, related_name='pedidos_online')
    direccion_entrega = models.ForeignKey(DireccionEntrega, on_delete=models.PROTECT)
    
    # Estados y asignaciones
    estado = models.CharField(max_length=20, choices=ESTADO_CHOICES, default='pendiente')
    repartidor = models.ForeignKey(Repartidor, on_delete=models.SET_NULL, null=True, blank=True, related_name='pedidos')
    
    # Información financiera
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    costo_delivery = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    descuento = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    metodo_pago = models.CharField(max_length=20, choices=METODO_PAGO_CHOICES)
    estado_pago = models.CharField(max_length=20, choices=ESTADO_PAGO_CHOICES, default='pendiente')
    pagado = models.BooleanField(default=False)
    referencia_pago = models.CharField(max_length=200, blank=True, null=True, help_text="ID de transacción de la pasarela de pago")
    
    # Información de entrega
    fecha_pedido = models.DateTimeField(auto_now_add=True)
    fecha_entrega_estimada = models.DateTimeField(blank=True, null=True)
    fecha_entrega_real = models.DateTimeField(blank=True, null=True)
    tiempo_preparacion_estimado = models.PositiveIntegerField(default=30, help_text="Tiempo en minutos")
    
    # Observaciones y notas
    notas_cliente = models.TextField(blank=True, null=True, help_text="Notas adicionales del cliente")
    notas_internas = models.TextField(blank=True, null=True, help_text="Notas internas del negocio")
    
    # Calificación (después de la entrega)
    calificacion = models.PositiveIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)], 
        blank=True, null=True, 
        help_text="Calificación del 1 al 5"
    )
    comentario_calificacion = models.TextField(blank=True, null=True)
    
    # Auditoría
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    fecha_actualizacion = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = "Pedido Online"
        verbose_name_plural = "Pedidos Online"
        ordering = ['-fecha_pedido']

    def __str__(self):
        return f"Pedido #{self.numero_pedido} - {self.cliente.nombre}"

    def save(self, *args, **kwargs):
        if not self.numero_pedido:
            # Generar número de pedido automático
            # Usar fecha actual si fecha_pedido no está establecida (auto_now_add)
            from django.utils import timezone
            fecha_actual = self.fecha_pedido or timezone.now()
            fecha_str = fecha_actual.strftime('%y%m%d')
            
            ultimo_pedido = PedidoOnline.objects.filter(
                numero_pedido__startswith=f"PED{fecha_str}"
            ).order_by('-numero_pedido').first()
            
            if ultimo_pedido:
                ultimo_numero = int(ultimo_pedido.numero_pedido[-3:])
                nuevo_numero = ultimo_numero + 1
            else:
                nuevo_numero = 1
            
            self.numero_pedido = f"PED{fecha_str}{nuevo_numero:03d}"
        
        # Calcular total automáticamente
        self.total = self.subtotal + self.costo_delivery - self.descuento
        
        super().save(*args, **kwargs)

    @property
    def estado_display(self):
        return dict(self.ESTADO_CHOICES)[self.estado]

    @property
    def puede_cancelar(self):
        return self.estado in ['pendiente', 'confirmado']

    @property
    def esta_en_proceso(self):
        return self.estado in ['preparando', 'listo', 'en_camino']

    def calcular_totales(self):
        """Recalcular subtotal basado en los items del pedido"""
        items = self.items.all()
        self.subtotal = sum(item.precio_total for item in items)
        self.total = self.subtotal + self.costo_delivery - self.descuento

class DetallePedidoOnline(models.Model):
    """Detalle de productos en cada pedido online"""
    pedido = models.ForeignKey(PedidoOnline, on_delete=models.CASCADE, related_name='items')
    producto = models.ForeignKey(Producto, on_delete=models.CASCADE)
    cantidad = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    precio_unitario = models.DecimalField(max_digits=8, decimal_places=2)
    precio_total = models.DecimalField(max_digits=10, decimal_places=2)
    notas = models.TextField(blank=True, null=True, help_text="Notas específicas del producto")
    
    class Meta:
        verbose_name = "Detalle de Pedido Online"
        verbose_name_plural = "Detalles de Pedidos Online"
        unique_together = ['pedido', 'producto']

    def __str__(self):
        return f"{self.pedido.numero_pedido} - {self.producto.nombre}"

    def save(self, *args, **kwargs):
        self.precio_total = self.cantidad * self.precio_unitario
        super().save(*args, **kwargs)
        # Actualizar totales del pedido
        self.pedido.calcular_totales()
        self.pedido.save()

class SeguimientoPedido(models.Model):
    """Historial de estados del pedido para seguimiento"""
    pedido = models.ForeignKey(PedidoOnline, on_delete=models.CASCADE, related_name='seguimiento')
    estado_anterior = models.CharField(max_length=20, choices=PedidoOnline.ESTADO_CHOICES, blank=True, null=True)
    estado_nuevo = models.CharField(max_length=20, choices=PedidoOnline.ESTADO_CHOICES)
    fecha_cambio = models.DateTimeField(auto_now_add=True)
    usuario = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    notas = models.TextField(blank=True, null=True)
    latitud = models.DecimalField(max_digits=10, decimal_places=8, blank=True, null=True)
    longitud = models.DecimalField(max_digits=11, decimal_places=8, blank=True, null=True)

    class Meta:
        verbose_name = "Seguimiento de Pedido"
        verbose_name_plural = "Seguimientos de Pedidos"
        ordering = ['-fecha_cambio']

    def __str__(self):
        return f"{self.pedido.numero_pedido} - {self.estado_nuevo} ({self.fecha_cambio.strftime('%d/%m/%Y %H:%M')})"

class ConfiguracionDelivery(models.Model):
    """Configuraciones del sistema de delivery"""
    radio_cobertura_km = models.DecimalField(max_digits=5, decimal_places=2, default=10.0)
    costo_delivery_base = models.DecimalField(max_digits=8, decimal_places=2, default=5.00)
    costo_por_km_adicional = models.DecimalField(max_digits=8, decimal_places=2, default=1.50)
    tiempo_preparacion_promedio = models.PositiveIntegerField(default=30, help_text="Minutos")
    tiempo_delivery_por_km = models.PositiveIntegerField(default=5, help_text="Minutos por kilómetro")
    pedido_minimo = models.DecimalField(max_digits=8, decimal_places=2, default=20.00)
    delivery_gratis_desde = models.DecimalField(max_digits=8, decimal_places=2, default=50.00)
    horario_inicio = models.TimeField(default='08:00')
    horario_fin = models.TimeField(default='22:00')
    activo = models.BooleanField(default=True)
    
    class Meta:
        verbose_name = "Configuración de Delivery"
        verbose_name_plural = "Configuraciones de Delivery"

    def __str__(self):
        return f"Configuración Delivery - Radio: {self.radio_cobertura_km}km"

    def save(self, *args, **kwargs):
        # Solo permitir una configuración activa
        if self.activo:
            ConfiguracionDelivery.objects.filter(activo=True).exclude(id=self.id).update(activo=False)
        super().save(*args, **kwargs)
