from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q, Count, Sum
from django.utils import timezone
from datetime import datetime, timedelta
from .models import (
    DireccionEntrega, Repartidor, PedidoOnline, 
    DetallePedidoOnline, SeguimientoPedido, ConfiguracionDelivery
)
from .serializers import (
    DireccionEntregaSerializer, RepartidorSerializer, 
    PedidoOnlineSerializer, PedidoOnlineCreateSerializer, PedidoOnlineListSerializer,
    DetallePedidoOnlineSerializer, SeguimientoPedidoSerializer, 
    ConfiguracionDeliverySerializer, PedidoEstadoUpdateSerializer,
    RepartidorAsignacionSerializer, PedidoCalificacionSerializer
)
from .emails import enviar_email_cambio_estado, enviar_email_nuevo_pedido

# Permisos personalizados
class IsPedidoOwnerOrAdmin(permissions.BasePermission):
    """Permiso: Solo el dueño del pedido o admin puede ver/editar"""
    def has_object_permission(self, request, view, obj):
        # Admin puede todo
        if hasattr(request.user, 'profile') and request.user.profile.es_admin:
            return True
        # Cliente puede ver sus propios pedidos (comparar por email)
        if hasattr(obj, 'cliente') and obj.cliente:
            return obj.cliente.email == request.user.email
        return False

class IsAdminOrRepartidor(permissions.BasePermission):
    """Permiso: Solo admin o repartidor"""
    def has_permission(self, request, view):
        return (request.user and request.user.is_authenticated and 
                hasattr(request.user, 'profile') and 
                (request.user.profile.es_admin or request.user.profile.es_repartidor))

class IsOwnerOrAdmin(permissions.BasePermission):
    """Permiso: Solo el dueño o admin"""
    def has_object_permission(self, request, view, obj):
        if hasattr(request.user, 'profile') and request.user.profile.es_admin:
            return True
        if hasattr(obj, 'cliente'):
            return obj.cliente == request.user
        return False

class DireccionEntregaViewSet(viewsets.ModelViewSet):
    queryset = DireccionEntrega.objects.all()
    serializer_class = DireccionEntregaSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrAdmin]
    
    def get_queryset(self):
        queryset = super().get_queryset()
        # Cliente solo ve sus direcciones, admin ve todas
        if hasattr(self.request.user, 'profile') and not self.request.user.profile.es_admin:
            queryset = queryset.filter(cliente=self.request.user)
        
        cliente_id = self.request.query_params.get('cliente', None)
        if cliente_id and hasattr(self.request.user, 'profile') and self.request.user.profile.es_admin:
            queryset = queryset.filter(cliente=cliente_id)
        return queryset.filter(activa=True)
    
    def perform_create(self, serializer):
        # Auto-asignar el cliente actual si no es admin
        if not hasattr(self.request.user, 'profile') or not self.request.user.profile.es_admin:
            serializer.save(cliente=self.request.user)
        else:
            serializer.save()

class RepartidorViewSet(viewsets.ModelViewSet):
    queryset = Repartidor.objects.all()
    serializer_class = RepartidorSerializer
    permission_classes = [IsAuthenticated, IsAdminOrRepartidor]
    
    def get_queryset(self):
        queryset = super().get_queryset()
        activo = self.request.query_params.get('activo', None)
        en_servicio = self.request.query_params.get('en_servicio', None)
        zona = self.request.query_params.get('zona', None)
        
        if activo is not None:
            queryset = queryset.filter(activo=activo.lower() == 'true')
        if en_servicio is not None:
            queryset = queryset.filter(en_servicio=en_servicio.lower() == 'true')
        if zona:
            queryset = queryset.filter(zona_asignada__icontains=zona)
            
        return queryset

    @action(detail=True, methods=['post'])
    def cambiar_estado_servicio(self, request, pk=None):
        """Cambiar el estado en_servicio del repartidor"""
        repartidor = self.get_object()
        en_servicio = request.data.get('en_servicio')
        
        if en_servicio is not None:
            repartidor.en_servicio = en_servicio
            repartidor.save()
            return Response({'status': 'Estado actualizado'})
        
        return Response(
            {'error': 'Debe proporcionar en_servicio'}, 
            status=status.HTTP_400_BAD_REQUEST
        )

    @action(detail=True, methods=['post'])
    def actualizar_ubicacion(self, request, pk=None):
        """Actualizar ubicación del repartidor"""
        repartidor = self.get_object()
        latitud = request.data.get('latitud')
        longitud = request.data.get('longitud')
        
        if latitud and longitud:
            repartidor.latitud_actual = latitud
            repartidor.longitud_actual = longitud
            repartidor.save()
            return Response({'status': 'Ubicación actualizada'})
        
        return Response(
            {'error': 'Debe proporcionar latitud y longitud'}, 
            status=status.HTTP_400_BAD_REQUEST
        )

class PedidoOnlineViewSet(viewsets.ModelViewSet):
    queryset = PedidoOnline.objects.all()
    permission_classes = [IsAuthenticated, IsPedidoOwnerOrAdmin]
    
    def get_serializer_class(self):
        if self.action == 'create':
            return PedidoOnlineCreateSerializer
        elif self.action == 'list':
            return PedidoOnlineListSerializer
        return PedidoOnlineSerializer
    
    def perform_create(self, serializer):
        """Guardar el pedido y enviar email de confirmación"""
        import logging
        logger = logging.getLogger(__name__)
        
        try:
            logger.info(f"🔵 [PedidoOnlineViewSet] Iniciando perform_create")
            logger.info(f"🔵 [PedidoOnlineViewSet] Usuario: {self.request.user.email if self.request.user.is_authenticated else 'No autenticado'}")
            logger.info(f"🔵 [PedidoOnlineViewSet] Datos recibidos: {self.request.data}")
            
            pedido = serializer.save()
            logger.info(f"✅ [PedidoOnlineViewSet] Pedido guardado: {pedido.numero_pedido}")
            
            # Solo enviar email si NO es un pago online pendiente
            # Para Flow/MercadoPago, el email se envía cuando se confirma el pago (webhook)
            metodos_pago_online = ['flow', 'mercadopago']
            
            if pedido.metodo_pago not in metodos_pago_online:
                # Pedidos con otros métodos (WhatsApp, efectivo, etc.) sí reciben email inmediato
                try:
                    enviar_email_nuevo_pedido(pedido)
                    logger.info(f"✅ [PedidoOnlineViewSet] Email enviado para pedido {pedido.numero_pedido}")
                except Exception as e:
                    # No fallar la creación del pedido si el email falla
                    logger.error(f"❌ [PedidoOnlineViewSet] Error al enviar email: {e}")
                    print(f"Error enviando email de confirmación de nuevo pedido: {str(e)}")
            else:
                logger.info(f"⏸️ [PedidoOnlineViewSet] Email NO enviado (método pago online: {pedido.metodo_pago})")
                print(f"📧 Email NO enviado para pedido {pedido.numero_pedido} - Método: {pedido.metodo_pago} - Se enviará cuando se confirme el pago")
                
        except Exception as e:
            logger.error(f"❌ [PedidoOnlineViewSet] Error en perform_create: {str(e)}")
            logger.exception(e)
            raise
    
    def get_queryset(self):
        queryset = super().get_queryset().select_related(
            'cliente', 'direccion_entrega', 'repartidor'
        ).prefetch_related('items__producto', 'seguimiento')
        
        # Cliente solo ve sus pedidos, admin y repartidor ven todos
        if hasattr(self.request.user, 'profile'):
            if self.request.user.profile.es_cliente:
                # Filtrar por el email del usuario autenticado
                queryset = queryset.filter(cliente__email=self.request.user.email)
            elif self.request.user.profile.es_repartidor:
                # Repartidor ve pedidos asignados a él
                queryset = queryset.filter(repartidor=self.request.user)
        
        # Filtros
        estado = self.request.query_params.get('estado', None)
        estado_pago = self.request.query_params.get('estado_pago', None)
        cliente_id = self.request.query_params.get('cliente', None)
        repartidor_id = self.request.query_params.get('repartidor', None)
        fecha_desde = self.request.query_params.get('fecha_desde', None)
        fecha_hasta = self.request.query_params.get('fecha_hasta', None)
        
        if estado:
            queryset = queryset.filter(estado=estado)
        if estado_pago:
            queryset = queryset.filter(estado_pago=estado_pago)
        if cliente_id:
            queryset = queryset.filter(cliente=cliente_id)
        if repartidor_id:
            queryset = queryset.filter(repartidor=repartidor_id)
        if fecha_desde:
            queryset = queryset.filter(fecha_pedido__date__gte=fecha_desde)
        if fecha_hasta:
            queryset = queryset.filter(fecha_pedido__date__lte=fecha_hasta)
            
        return queryset

    @action(detail=True, methods=['post'])
    def cambiar_estado(self, request, pk=None):
        """Cambiar estado del pedido"""
        pedido = self.get_object()
        estado_anterior = pedido.estado
        
        print(f"\n{'='*60}")
        print(f"🔄 CAMBIANDO ESTADO DE PEDIDO")
        print(f"{'='*60}")
        print(f"Pedido: {pedido.numero_pedido}")
        print(f"Estado anterior: {estado_anterior}")
        print(f"Estado nuevo: {request.data.get('estado', 'No especificado')}")
        print(f"{'='*60}\n")
        
        serializer = PedidoEstadoUpdateSerializer(
            pedido, data=request.data, context={'request': request}
        )
        
        if serializer.is_valid():
            serializer.save()
            
            print(f"✅ Estado guardado en base de datos")
            print(f"📧 Intentando enviar email...")
            
            # Enviar email de notificación al cliente
            try:
                resultado = enviar_email_cambio_estado(pedido)
                if resultado:
                    print(f"✅ Email procesado correctamente")
                else:
                    print(f"⚠️ Email no pudo ser enviado (ver logs arriba)")
            except Exception as e:
                # Log el error pero no falla el request
                print(f"❌ EXCEPCIÓN al enviar email: {str(e)}")
                print(f"Tipo de excepción: {type(e).__name__}")
                import traceback
                traceback.print_exc()
            
            return Response(PedidoOnlineSerializer(pedido).data)
        
        print(f"❌ Error en validación: {serializer.errors}")
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def asignar_repartidor(self, request, pk=None):
        """Asignar repartidor al pedido"""
        pedido = self.get_object()
        serializer = RepartidorAsignacionSerializer(pedido, data=request.data)
        
        if serializer.is_valid():
            repartidor_anterior = pedido.repartidor
            serializer.save()
            
            # Crear seguimiento
            SeguimientoPedido.objects.create(
                pedido=pedido,
                estado_anterior=pedido.estado,
                estado_nuevo=pedido.estado,
                usuario=request.user,
                notas=f"Repartidor asignado: {pedido.repartidor.nombre_completo if pedido.repartidor else 'Sin asignar'}"
            )
            
            return Response(PedidoOnlineSerializer(pedido).data)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def calificar(self, request, pk=None):
        """Calificar pedido (solo para clientes)"""
        pedido = self.get_object()
        
        if pedido.estado != 'entregado':
            return Response(
                {'error': 'Solo se pueden calificar pedidos entregados'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        serializer = PedidoCalificacionSerializer(pedido, data=request.data)
        
        if serializer.is_valid():
            serializer.save()
            return Response(PedidoOnlineSerializer(pedido).data)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def cancelar(self, request, pk=None):
        """Cancelar pedido"""
        pedido = self.get_object()
        
        if not pedido.puede_cancelar:
            return Response(
                {'error': 'Este pedido no se puede cancelar'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        estado_anterior = pedido.estado
        pedido.estado = 'cancelado'
        pedido.save()
        
        # Crear seguimiento
        SeguimientoPedido.objects.create(
            pedido=pedido,
            estado_anterior=estado_anterior,
            estado_nuevo='cancelado',
            usuario=request.user,
            notas=request.data.get('motivo', 'Pedido cancelado')
        )
        
        return Response(PedidoOnlineSerializer(pedido).data)

    @action(detail=False, methods=['get'])
    def estadisticas(self, request):
        """Estadísticas de pedidos"""
        hoy = timezone.now().date()
        hace_7_dias = hoy - timedelta(days=7)
        hace_30_dias = hoy - timedelta(days=30)
        
        stats = {
            'total_pedidos': PedidoOnline.objects.count(),
            'pedidos_hoy': PedidoOnline.objects.filter(fecha_pedido__date=hoy).count(),
            'pedidos_semana': PedidoOnline.objects.filter(fecha_pedido__date__gte=hace_7_dias).count(),
            'pedidos_mes': PedidoOnline.objects.filter(fecha_pedido__date__gte=hace_30_dias).count(),
            'pedidos_por_estado': dict(
                PedidoOnline.objects.values('estado').annotate(count=Count('id')).values_list('estado', 'count')
            ),
            'ingresos_hoy': PedidoOnline.objects.filter(
                fecha_pedido__date=hoy, pagado=True
            ).aggregate(total=Sum('total'))['total'] or 0,
            'ingresos_mes': PedidoOnline.objects.filter(
                fecha_pedido__date__gte=hace_30_dias, pagado=True
            ).aggregate(total=Sum('total'))['total'] or 0,
        }
        
        return Response(stats)

    @action(detail=False, methods=['get'])
    def pendientes_asignacion(self, request):
        """Pedidos pendientes de asignación de repartidor"""
        pedidos = PedidoOnline.objects.filter(
            estado__in=['confirmado', 'preparando', 'listo'],
            repartidor__isnull=True
        )
        serializer = PedidoOnlineListSerializer(pedidos, many=True)
        return Response(serializer.data)

class DetallePedidoOnlineViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = DetallePedidoOnline.objects.all()
    serializer_class = DetallePedidoOnlineSerializer
    
    def get_queryset(self):
        queryset = super().get_queryset()
        pedido_id = self.request.query_params.get('pedido', None)
        if pedido_id:
            queryset = queryset.filter(pedido=pedido_id)
        return queryset

class SeguimientoPedidoViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SeguimientoPedido.objects.all()
    serializer_class = SeguimientoPedidoSerializer
    
    def get_queryset(self):
        queryset = super().get_queryset()
        pedido_id = self.request.query_params.get('pedido', None)
        if pedido_id:
            queryset = queryset.filter(pedido=pedido_id)
        return queryset

class ConfiguracionDeliveryViewSet(viewsets.ModelViewSet):
    queryset = ConfiguracionDelivery.objects.all()
    serializer_class = ConfiguracionDeliverySerializer
    
    @action(detail=False, methods=['get'])
    def activa(self, request):
        """Obtener la configuración activa"""
        config = ConfiguracionDelivery.objects.filter(activo=True).first()
        if config:
            serializer = ConfiguracionDeliverySerializer(config)
            return Response(serializer.data)
        return Response(
            {'error': 'No hay configuración activa'}, 
            status=status.HTTP_404_NOT_FOUND
        )
