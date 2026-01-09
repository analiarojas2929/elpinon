from rest_framework import serializers
from .models import (
    DireccionEntrega, Repartidor, PedidoOnline, 
    DetallePedidoOnline, SeguimientoPedido, ConfiguracionDelivery
)
from productos.serializers import ProductoSerializer
from ventas.serializers import ClienteSerializer

class DireccionEntregaSerializer(serializers.ModelSerializer):
    cliente_nombre = serializers.CharField(source='cliente.nombre', read_only=True)
    
    class Meta:
        model = DireccionEntrega
        fields = [
            'id', 'cliente', 'cliente_nombre', 'nombre', 
            'direccion_linea1', 'direccion_linea2', 'ciudad', 'distrito',
            'codigo_postal', 'telefono_contacto', 'referencia',
            'es_predeterminada', 'activa', 'fecha_creacion', 'fecha_actualizacion'
        ]

class RepartidorSerializer(serializers.ModelSerializer):
    nombre_completo = serializers.ReadOnlyField()
    usuario_username = serializers.CharField(source='usuario.username', read_only=True)
    
    class Meta:
        model = Repartidor
        fields = [
            'id', 'usuario', 'usuario_username', 'nombre', 'apellido', 'nombre_completo',
            'telefono', 'dni', 'vehiculo_tipo', 'placa_vehiculo', 'zona_asignada',
            'activo', 'en_servicio', 'latitud_actual', 'longitud_actual', 'fecha_ingreso'
        ]

class DetallePedidoOnlineSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.CharField(source='producto.nombre', read_only=True)
    producto_detalle = ProductoSerializer(source='producto', read_only=True)
    
    class Meta:
        model = DetallePedidoOnline
        fields = [
            'id', 'pedido', 'producto', 'producto_nombre', 'producto_detalle',
            'cantidad', 'precio_unitario', 'precio_total', 'notas'
        ]


class DetallePedidoOnlineCreateSerializer(serializers.ModelSerializer):
    """Serializer simplificado para crear items del pedido - precio_total se calcula automáticamente"""
    class Meta:
        model = DetallePedidoOnline
        fields = ['producto', 'cantidad', 'precio_unitario', 'notas']
        extra_kwargs = {
            'notas': {'required': False, 'allow_blank': True}
        }
    
    def create(self, validated_data):
        # Calcular precio_total automáticamente
        validated_data['precio_total'] = validated_data['cantidad'] * validated_data['precio_unitario']
        return super().create(validated_data)

class SeguimientoPedidoSerializer(serializers.ModelSerializer):
    usuario_username = serializers.CharField(source='usuario.username', read_only=True)
    estado_anterior_display = serializers.SerializerMethodField()
    estado_nuevo_display = serializers.SerializerMethodField()
    
    class Meta:
        model = SeguimientoPedido
        fields = [
            'id', 'pedido', 'estado_anterior', 'estado_anterior_display',
            'estado_nuevo', 'estado_nuevo_display', 'fecha_cambio',
            'usuario', 'usuario_username', 'notas', 'latitud', 'longitud'
        ]
    
    def get_estado_anterior_display(self, obj):
        if obj.estado_anterior:
            return dict(PedidoOnline.ESTADO_CHOICES)[obj.estado_anterior]
        return None
    
    def get_estado_nuevo_display(self, obj):
        return dict(PedidoOnline.ESTADO_CHOICES)[obj.estado_nuevo]

class PedidoOnlineSerializer(serializers.ModelSerializer):
    cliente_detalle = ClienteSerializer(source='cliente', read_only=True)
    direccion_entrega_detalle = DireccionEntregaSerializer(source='direccion_entrega', read_only=True)
    repartidor_detalle = RepartidorSerializer(source='repartidor', read_only=True)
    items = DetallePedidoOnlineSerializer(many=True, read_only=True)
    seguimiento = SeguimientoPedidoSerializer(many=True, read_only=True)
    estado_display = serializers.ReadOnlyField()
    estado_pago_display = serializers.SerializerMethodField()
    puede_cancelar = serializers.ReadOnlyField()
    esta_en_proceso = serializers.ReadOnlyField()
    
    class Meta:
        model = PedidoOnline
        fields = [
            'id', 'numero_pedido', 'codigo_seguimiento',
            'cliente', 'cliente_detalle', 'direccion_entrega', 'direccion_entrega_detalle',
            'estado', 'estado_display', 'repartidor', 'repartidor_detalle',
            'subtotal', 'costo_delivery', 'descuento', 'total',
            'metodo_pago', 'estado_pago', 'estado_pago_display', 'pagado', 'referencia_pago',
            'fecha_pedido', 'fecha_entrega_estimada', 'fecha_entrega_real',
            'tiempo_preparacion_estimado',
            'notas_cliente', 'notas_internas',
            'calificacion', 'comentario_calificacion',
            'puede_cancelar', 'esta_en_proceso',
            'items', 'seguimiento',
            'fecha_creacion', 'fecha_actualizacion'
        ]
    
    def get_estado_pago_display(self, obj):
        return dict(PedidoOnline.ESTADO_PAGO_CHOICES).get(obj.estado_pago, obj.estado_pago)

class PedidoOnlineCreateSerializer(serializers.ModelSerializer):
    items = DetallePedidoOnlineCreateSerializer(many=True)
    # Permitir que se pase la dirección del modelo auth_app.Direccion
    direccion_id = serializers.IntegerField(write_only=True, required=True, 
                                            error_messages={'required': 'Debe seleccionar una dirección de entrega'})
    # Campos de solo lectura para la respuesta
    id = serializers.IntegerField(read_only=True)
    numero_pedido = serializers.CharField(read_only=True)
    codigo_seguimiento = serializers.UUIDField(read_only=True)
    estado = serializers.CharField(read_only=True)
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    costo_delivery = serializers.DecimalField(max_digits=8, decimal_places=2, read_only=True)
    descuento = serializers.DecimalField(max_digits=8, decimal_places=2, read_only=True)
    total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    cliente_id = serializers.IntegerField(required=False, write_only=True, allow_null=True)
    
    class Meta:
        model = PedidoOnline
        fields = [
            'id', 'numero_pedido', 'codigo_seguimiento', 'estado',
            'direccion_entrega', 'direccion_id', 'metodo_pago', 'estado_pago',
            'notas_cliente', 'items', 'subtotal', 'costo_delivery', 
            'descuento', 'total', 'cliente_id'
        ]
        extra_kwargs = {
            'direccion_entrega': {'required': False},
            'notas_cliente': {'required': False, 'allow_blank': True}
        }
    
    def create(self, validated_data):
        import logging
        logger = logging.getLogger(__name__)
        
        try:
            logger.info(f"🔵 [PedidoOnlineCreateSerializer] Iniciando create con validated_data: {validated_data}")
            
            items_data = validated_data.pop('items')
            logger.info(f"🔵 [PedidoOnlineCreateSerializer] Items extraídos: {items_data}")
            
            direccion_id = validated_data.pop('direccion_id', None)
            logger.info(f"🔵 [PedidoOnlineCreateSerializer] direccion_id: {direccion_id}")
            
            cliente_id = validated_data.pop('cliente_id', None)
            logger.info(f"🔵 [PedidoOnlineCreateSerializer] cliente_id: {cliente_id}")
            
            # Obtener el usuario y request
            request = self.context.get('request')
            if not request or not request.user.is_authenticated:
                logger.error(f"❌ [PedidoOnlineCreateSerializer] Usuario no autenticado")
                raise serializers.ValidationError({'error': 'Usuario no autenticado'})
            
            logger.info(f"🔵 [PedidoOnlineCreateSerializer] Usuario autenticado: {request.user.email}")
            
            # Verificar si es admin y está creando pedido para otro cliente
            es_admin = hasattr(request.user, 'profile') and request.user.profile.es_admin
            logger.info(f"🔵 [PedidoOnlineCreateSerializer] Es admin: {es_admin}")
            
            # Buscar o crear el cliente
            from ventas.models import Cliente
            
            # Obtener datos del perfil del usuario si existe
            telefono = None
            rut = None
            try:
                if hasattr(request.user, 'profile') and request.user.profile:
                    telefono = request.user.profile.telefono
                    rut_raw = request.user.profile.rut
                    # Truncar RUT a 11 caracteres (límite del modelo Cliente)
                    # Quitar puntos y guiones para dejar solo números y último dígito
                    if rut_raw:
                        rut = rut_raw.replace('.', '').replace('-', '')[:11]
                    logger.info(f"🔵 [PedidoOnlineCreateSerializer] Datos del perfil - telefono: {telefono}, rut: {rut}")
            except Exception as e:
                logger.warning(f"⚠️ [PedidoOnlineCreateSerializer] Error al obtener perfil: {e}")
            
            # Si es admin y se proporcionó cliente_id, obtener ese cliente
            if es_admin and cliente_id:
                try:
                    cliente = Cliente.objects.get(id=cliente_id)
                    logger.info(f"🔵 [PedidoOnlineCreateSerializer] Cliente obtenido por ID (admin): {cliente.id} - {cliente.nombre} {cliente.apellido}")
                except Cliente.DoesNotExist:
                    logger.error(f"❌ [PedidoOnlineCreateSerializer] Cliente {cliente_id} no encontrado")
                    raise serializers.ValidationError({'cliente_id': 'Cliente no encontrado'})
            else:
                # Cliente normal o admin sin cliente_id: usar usuario autenticado
                # Separar nombre y apellido del full_name
                full_name = request.user.get_full_name() or request.user.username
                nombre_parts = full_name.split(' ', 1)
                nombre = nombre_parts[0]
                apellido = nombre_parts[1] if len(nombre_parts) > 1 else ''
                
                logger.info(f"🔵 [PedidoOnlineCreateSerializer] Buscando/creando cliente para email: {request.user.email}")
                
                cliente, created = Cliente.objects.get_or_create(
                    email=request.user.email,
                    defaults={
                        'nombre': nombre,
                        'apellido': apellido,
                        'telefono': telefono or '',
                        'ruc': rut or '',  # En Chile usamos RUT, guardado en campo ruc
                    }
                )
                logger.info(f"🔵 [PedidoOnlineCreateSerializer] Cliente {'creado' if created else 'obtenido'}: {cliente.id} - {cliente.nombre} {cliente.apellido}")
                
                # Si el cliente ya existía, actualizar datos si están vacíos
                if not created:
                    updated = False
                    if not cliente.apellido and apellido:
                        cliente.apellido = apellido
                        updated = True
                    if not cliente.telefono and telefono:
                        cliente.telefono = telefono[:20]  # Truncar a 20 caracteres
                        updated = True
                    if not cliente.ruc and rut:
                        cliente.ruc = rut[:11]  # Truncar a 11 caracteres
                        updated = True
                    if updated:
                        cliente.save()
                        logger.info(f"🔵 [PedidoOnlineCreateSerializer] Cliente actualizado con nuevos datos")
            
            validated_data['cliente'] = cliente
            
            # Si se pasó direccion_id (del modelo auth_app.Direccion), crear/obtener DireccionEntrega
            if not direccion_id:
                logger.error(f"❌ [PedidoOnlineCreateSerializer] direccion_id no proporcionado")
                raise serializers.ValidationError({'direccion_id': 'Debe proporcionar una dirección de entrega'})
            
            from auth_app.models import Direccion as AuthDireccion
            try:
                # Si es admin creando para otro cliente, buscar por el user del cliente
                if es_admin and cliente_id:
                    # Obtener el user del cliente por su email
                    from django.contrib.auth import get_user_model
                    User = get_user_model()
                    try:
                        cliente_user = User.objects.get(email=cliente.email)
                        auth_direccion = AuthDireccion.objects.get(id=direccion_id, user=cliente_user)
                        logger.info(f"🔵 [PedidoOnlineCreateSerializer] Dirección auth encontrada (admin para cliente {cliente.email}): {auth_direccion.calle} {auth_direccion.numero}")
                    except User.DoesNotExist:
                        # Si no existe el user, buscar la dirección sin filtrar por user (solo por ID)
                        logger.warning(f"⚠️ [PedidoOnlineCreateSerializer] User con email {cliente.email} no encontrado, buscando dirección por ID solamente")
                        auth_direccion = AuthDireccion.objects.get(id=direccion_id)
                        logger.info(f"🔵 [PedidoOnlineCreateSerializer] Dirección auth encontrada por ID: {auth_direccion.calle} {auth_direccion.numero}")
                else:
                    # Cliente normal: buscar por request.user
                    auth_direccion = AuthDireccion.objects.get(id=direccion_id, user=request.user)
                    logger.info(f"🔵 [PedidoOnlineCreateSerializer] Dirección auth encontrada: {auth_direccion.calle} {auth_direccion.numero}")
                
                # Buscar o crear DireccionEntrega equivalente
                direccion_entrega, _ = DireccionEntrega.objects.get_or_create(
                    cliente=cliente,
                    nombre=auth_direccion.apodo or 'Dirección',
                    direccion_linea1=f"{auth_direccion.calle} {auth_direccion.numero}",
                    defaults={
                        'direccion_linea2': auth_direccion.referencia or '',
                        'ciudad': auth_direccion.ciudad or '',
                        'distrito': auth_direccion.comuna or '',
                        'codigo_postal': auth_direccion.codigo_postal or '',
                        'telefono_contacto': auth_direccion.telefono or '',
                        'referencia': auth_direccion.referencia or '',
                        'es_predeterminada': auth_direccion.es_principal,
                    }
                )
                validated_data['direccion_entrega'] = direccion_entrega
                logger.info(f"🔵 [PedidoOnlineCreateSerializer] DireccionEntrega asignada: {direccion_entrega.id}")
            except AuthDireccion.DoesNotExist:
                logger.error(f"❌ [PedidoOnlineCreateSerializer] Dirección {direccion_id} no encontrada para usuario {request.user.email}")
                raise serializers.ValidationError({'direccion_id': 'Dirección no encontrada'})
            except Exception as e:
                logger.error(f"❌ [PedidoOnlineCreateSerializer] Error al procesar dirección: {e}")
                raise serializers.ValidationError({'direccion_id': f'Error al procesar dirección: {str(e)}'})
        
            # Establecer valores por defecto si no vienen en validated_data
            if 'costo_delivery' not in validated_data or validated_data.get('costo_delivery') is None:
                # Intentar obtener el costo de delivery de la configuración
                try:
                    config = ConfiguracionDelivery.objects.first()
                    if config:
                        validated_data['costo_delivery'] = config.costo_base
                    else:
                        validated_data['costo_delivery'] = 0
                except:
                    validated_data['costo_delivery'] = 0
            
            if 'descuento' not in validated_data or validated_data.get('descuento') is None:
                validated_data['descuento'] = 0
            
            # Si el método de pago es Flow, Mercado Pago o similar, marcar como 'procesando'
            metodo_pago = validated_data.get('metodo_pago', '')
            if metodo_pago in ['flow', 'mercadopago', 'webpay', 'khipu']:
                validated_data['estado_pago'] = 'procesando'
                logger.info(f"🔵 [PedidoOnlineCreateSerializer] Método de pago {metodo_pago} - estado_pago: procesando")
            else:
                # Para otros métodos (whatsapp, efectivo, etc.) mantener como pendiente
                if 'estado_pago' not in validated_data:
                    validated_data['estado_pago'] = 'pendiente'
            
            logger.info(f"🔵 [PedidoOnlineCreateSerializer] Creando pedido con: cliente={validated_data['cliente'].id}, direccion={validated_data['direccion_entrega'].id}, estado_pago={validated_data.get('estado_pago', 'pendiente')}")
            
            pedido = PedidoOnline.objects.create(**validated_data)
            logger.info(f"🔵 [PedidoOnlineCreateSerializer] Pedido creado: {pedido.numero_pedido} (ID: {pedido.id})")
            
            for item_data in items_data:
                # Calcular precio_total si no viene en los datos
                if 'precio_total' not in item_data:
                    item_data['precio_total'] = item_data['cantidad'] * item_data['precio_unitario']
                DetallePedidoOnline.objects.create(pedido=pedido, **item_data)
                logger.info(f"🔵 [PedidoOnlineCreateSerializer] Item agregado: producto={item_data['producto']}, cantidad={item_data['cantidad']}")
            
            # Recalcular totales
            pedido.calcular_totales()
            pedido.save()
            logger.info(f"🔵 [PedidoOnlineCreateSerializer] Totales recalculados - subtotal={pedido.subtotal}, total={pedido.total}")
            
            # Crear seguimiento inicial
            SeguimientoPedido.objects.create(
                pedido=pedido,
                estado_nuevo=pedido.estado,
                usuario=request.user if request else None,
                notas="Pedido creado vía API"
            )
            logger.info(f"✅ [PedidoOnlineCreateSerializer] Pedido completado: {pedido.numero_pedido}")
            
            return pedido
            
        except serializers.ValidationError as e:
            logger.error(f"❌ [PedidoOnlineCreateSerializer] Error de validación: {e}")
            raise
        except Exception as e:
            logger.error(f"❌ [PedidoOnlineCreateSerializer] Error inesperado: {e}")
            import traceback
            logger.error(f"❌ [PedidoOnlineCreateSerializer] Traceback: {traceback.format_exc()}")
            raise serializers.ValidationError({'error': f'Error al crear pedido: {str(e)}'})
    
    def to_representation(self, instance):
        """
        Usar PedidoOnlineSerializer para la representación completa,
        incluyendo items con detalles de productos
        """
        return PedidoOnlineSerializer(instance, context=self.context).data

class PedidoOnlineListSerializer(serializers.ModelSerializer):
    """Serializer para listados con datos completos del cliente"""
    cliente_detalle = ClienteSerializer(source='cliente', read_only=True)
    direccion_entrega_detalle = DireccionEntregaSerializer(source='direccion_entrega', read_only=True)
    repartidor_nombre = serializers.CharField(source='repartidor.nombre_completo', read_only=True)
    estado_display = serializers.ReadOnlyField()
    estado_pago_display = serializers.SerializerMethodField()
    items_count = serializers.SerializerMethodField()
    items = DetallePedidoOnlineSerializer(many=True, read_only=True)
    
    class Meta:
        model = PedidoOnline
        fields = [
            'id', 'numero_pedido', 'codigo_seguimiento',
            'cliente', 'cliente_detalle', 
            'direccion_entrega', 'direccion_entrega_detalle',
            'estado', 'estado_display',
            'subtotal', 'costo_delivery', 'descuento', 'total', 
            'metodo_pago', 'estado_pago', 'estado_pago_display', 'pagado', 'referencia_pago', 'fecha_pedido',
            'repartidor_nombre', 'items_count', 'items'
        ]
    
    def get_items_count(self, obj):
        return obj.items.count()
    
    def get_estado_pago_display(self, obj):
        return dict(PedidoOnline.ESTADO_PAGO_CHOICES).get(obj.estado_pago, obj.estado_pago)

class ConfiguracionDeliverySerializer(serializers.ModelSerializer):
    class Meta:
        model = ConfiguracionDelivery
        fields = [
            'id', 'radio_cobertura_km', 'costo_delivery_base', 'costo_por_km_adicional',
            'tiempo_preparacion_promedio', 'tiempo_delivery_por_km',
            'pedido_minimo', 'delivery_gratis_desde',
            'horario_inicio', 'horario_fin', 'activo'
        ]

# Serializers específicos para diferentes vistas

class PedidoEstadoUpdateSerializer(serializers.ModelSerializer):
    """Para actualizar solo el estado del pedido"""
    notas = serializers.CharField(required=False, allow_blank=True)
    
    class Meta:
        model = PedidoOnline
        fields = ['estado', 'notas']
    
    def update(self, instance, validated_data):
        notas = validated_data.pop('notas', '')
        estado_anterior = instance.estado
        instance = super().update(instance, validated_data)
        
        # Crear seguimiento del cambio
        SeguimientoPedido.objects.create(
            pedido=instance,
            estado_anterior=estado_anterior,
            estado_nuevo=instance.estado,
            usuario=self.context['request'].user if 'request' in self.context else None,
            notas=notas or f"Estado cambiado de {estado_anterior} a {instance.estado}"
        )
        
        return instance

class RepartidorAsignacionSerializer(serializers.ModelSerializer):
    """Para asignar repartidor a pedido"""
    class Meta:
        model = PedidoOnline
        fields = ['repartidor']

class PedidoCalificacionSerializer(serializers.ModelSerializer):
    """Para que los clientes califiquen el pedido"""
    class Meta:
        model = PedidoOnline
        fields = ['calificacion', 'comentario_calificacion']
    
    def validate_calificacion(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("La calificación debe estar entre 1 y 5")
        return value