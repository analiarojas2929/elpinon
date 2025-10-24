from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Sum, F
from django.utils import timezone
from datetime import date, timedelta
from .models import MovimientoInventario, AlertaStock
from .serializers import (
    MovimientoInventarioSerializer, MovimientoInventarioCreateSerializer,
    AlertaStockSerializer, StockProductoSerializer
)
from productos.models import Producto

class MovimientoInventarioViewSet(viewsets.ModelViewSet):
    queryset = MovimientoInventario.objects.select_related('producto', 'usuario').all()
    
    def get_serializer_class(self):
        if self.action == 'create':
            return MovimientoInventarioCreateSerializer
        return MovimientoInventarioSerializer

    def perform_create(self, serializer):
        serializer.save(usuario=self.request.user if self.request.user.is_authenticated else None)

    def get_queryset(self):
        queryset = MovimientoInventario.objects.select_related('producto', 'usuario').all()
        
        # Filtros
        producto = self.request.query_params.get('producto', None)
        tipo_movimiento = self.request.query_params.get('tipo_movimiento', None)
        fecha_desde = self.request.query_params.get('fecha_desde', None)
        fecha_hasta = self.request.query_params.get('fecha_hasta', None)

        if producto:
            queryset = queryset.filter(producto_id=producto)
        
        if tipo_movimiento:
            queryset = queryset.filter(tipo_movimiento=tipo_movimiento)
        
        if fecha_desde:
            queryset = queryset.filter(fecha_movimiento__date__gte=fecha_desde)
        
        if fecha_hasta:
            queryset = queryset.filter(fecha_movimiento__date__lte=fecha_hasta)

        return queryset

    @action(detail=False, methods=['get'])
    def reporte_stock(self, request):
        productos = Producto.objects.filter(activo=True)
        data = []

        for producto in productos:
            stock_actual = producto.stock_actual
            data.append({
                'producto_id': producto.id,
                'codigo': producto.codigo,
                'nombre': producto.nombre,
                'categoria': producto.categoria.nombre,
                'stock_actual': stock_actual,
                'stock_minimo': producto.stock_minimo,
                'necesita_reposicion': producto.necesita_reposicion,
                'precio_venta': producto.precio_venta,
            })

        serializer = StockProductoSerializer(data, many=True)
        return Response(serializer.data)

class AlertaStockViewSet(viewsets.ModelViewSet):
    queryset = AlertaStock.objects.select_related('producto').all()
    serializer_class = AlertaStockSerializer

    def get_queryset(self):
        queryset = AlertaStock.objects.select_related('producto').all()
        activa = self.request.query_params.get('activa', None)
        tipo_alerta = self.request.query_params.get('tipo_alerta', None)

        if activa is not None:
            queryset = queryset.filter(activa=activa.lower() == 'true')
        
        if tipo_alerta:
            queryset = queryset.filter(tipo_alerta=tipo_alerta)

        return queryset

    @action(detail=True, methods=['post'])
    def resolver(self, request, pk=None):
        alerta = self.get_object()
        alerta.activa = False
        alerta.fecha_resolucion = timezone.now()
        alerta.save()
        return Response({'status': 'success', 'message': 'Alerta resuelta'})
