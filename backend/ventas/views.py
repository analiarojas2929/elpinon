from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import models
from django.db.models import Sum, Count, Q
from django.utils import timezone
from datetime import date, timedelta
from .models import Cliente, Venta, DetalleVenta
from .serializers import (
    ClienteSerializer, VentaSerializer, VentaCreateSerializer,
    DetalleVentaSerializer, VentaReporteSerializer
)
from inventario.models import MovimientoInventario

class ClienteViewSet(viewsets.ModelViewSet):
    queryset = Cliente.objects.all()
    serializer_class = ClienteSerializer

    def get_queryset(self):
        queryset = Cliente.objects.all()
        activo = self.request.query_params.get('activo', None)
        search = self.request.query_params.get('search', None)

        if activo is not None:
            queryset = queryset.filter(activo=activo.lower() == 'true')
        
        if search:
            queryset = queryset.filter(
                Q(nombre__icontains=search) |
                Q(apellido__icontains=search) |
                Q(dni__icontains=search) |
                Q(ruc__icontains=search)
            )

        return queryset

    @action(detail=True, methods=['post'])
    def toggle_status(self, request, pk=None):
        cliente = self.get_object()
        cliente.activo = not cliente.activo
        cliente.save()
        return Response({'status': 'success', 'activo': cliente.activo})

class VentaViewSet(viewsets.ModelViewSet):
    queryset = Venta.objects.select_related('cliente', 'vendedor').prefetch_related('detalles__producto').all()
    
    def get_serializer_class(self):
        if self.action == 'create':
            return VentaCreateSerializer
        return VentaSerializer

    def perform_create(self, serializer):
        venta = serializer.save(vendedor=self.request.user if self.request.user.is_authenticated else None)
        
        # Crear movimientos de inventario para cada detalle
        for detalle in venta.detalles.all():
            MovimientoInventario.objects.create(
                producto=detalle.producto,
                tipo_movimiento='salida',
                motivo='venta',
                cantidad=detalle.cantidad,
                precio_unitario=detalle.precio_unitario,
                usuario=self.request.user if self.request.user.is_authenticated else None,
                observaciones=f'Venta {venta.numero_venta}'
            )
        
        # Actualizar estado de la venta
        venta.estado = 'completada'
        venta.save()

    def get_queryset(self):
        queryset = Venta.objects.select_related('cliente', 'vendedor').prefetch_related('detalles__producto').all()
        
        # Filtros
        estado = self.request.query_params.get('estado', None)
        fecha_desde = self.request.query_params.get('fecha_desde', None)
        fecha_hasta = self.request.query_params.get('fecha_hasta', None)
        cliente = self.request.query_params.get('cliente', None)

        if estado:
            queryset = queryset.filter(estado=estado)
        
        if fecha_desde:
            queryset = queryset.filter(fecha_venta__date__gte=fecha_desde)
        
        if fecha_hasta:
            queryset = queryset.filter(fecha_venta__date__lte=fecha_hasta)
        
        if cliente:
            queryset = queryset.filter(cliente_id=cliente)

        return queryset

    @action(detail=False, methods=['get'])
    def reporte_diario(self, request):
        fecha = request.query_params.get('fecha', date.today())
        
        ventas = Venta.objects.filter(
            fecha_venta__date=fecha,
            estado='completada'
        )
        
        total_ventas = ventas.aggregate(total=Sum('total'))['total'] or 0
        cantidad_ventas = ventas.count()
        productos_vendidos = DetalleVenta.objects.filter(
            venta__in=ventas
        ).aggregate(total=Sum('cantidad'))['total'] or 0

        data = {
            'fecha': fecha,
            'total_ventas': total_ventas,
            'cantidad_ventas': cantidad_ventas,
            'productos_vendidos': productos_vendidos
        }

        serializer = VentaReporteSerializer(data)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def reporte_semanal(self, request):
        fecha_fin = date.today()
        fecha_inicio = fecha_fin - timedelta(days=7)
        
        ventas = Venta.objects.filter(
            fecha_venta__date__range=[fecha_inicio, fecha_fin],
            estado='completada'
        )
        
        total_ventas = ventas.aggregate(total=Sum('total'))['total'] or 0
        cantidad_ventas = ventas.count()
        
        return Response({
            'periodo': f'{fecha_inicio} - {fecha_fin}',
            'total_ventas': total_ventas,
            'cantidad_ventas': cantidad_ventas
        })

class DetalleVentaViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = DetalleVenta.objects.select_related('venta', 'producto').all()
    serializer_class = DetalleVentaSerializer
