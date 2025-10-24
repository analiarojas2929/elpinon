from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q
from .models import Categoria, Proveedor, Producto
from .serializers import CategoriaSerializer, ProveedorSerializer, ProductoSerializer, ProductoCreateSerializer

class CategoriaViewSet(viewsets.ModelViewSet):
    queryset = Categoria.objects.all()
    serializer_class = CategoriaSerializer

    def get_queryset(self):
        queryset = Categoria.objects.all()
        activo = self.request.query_params.get('activo', None)
        if activo is not None:
            queryset = queryset.filter(activo=activo.lower() == 'true')
        return queryset

    @action(detail=True, methods=['post'])
    def toggle_status(self, request, pk=None):
        categoria = self.get_object()
        categoria.activo = not categoria.activo
        categoria.save()
        return Response({'status': 'success', 'activo': categoria.activo})

class ProveedorViewSet(viewsets.ModelViewSet):
    queryset = Proveedor.objects.all()
    serializer_class = ProveedorSerializer

    def get_queryset(self):
        queryset = Proveedor.objects.all()
        activo = self.request.query_params.get('activo', None)
        if activo is not None:
            queryset = queryset.filter(activo=activo.lower() == 'true')
        return queryset

    @action(detail=True, methods=['post'])
    def toggle_status(self, request, pk=None):
        proveedor = self.get_object()
        proveedor.activo = not proveedor.activo
        proveedor.save()
        return Response({'status': 'success', 'activo': proveedor.activo})

class ProductoViewSet(viewsets.ModelViewSet):
    queryset = Producto.objects.all()
    
    def get_serializer_class(self):
        if self.action == 'create' or self.action == 'update':
            return ProductoCreateSerializer
        return ProductoSerializer

    def get_queryset(self):
        queryset = Producto.objects.select_related('categoria', 'proveedor').all()
        
        # Filtros
        activo = self.request.query_params.get('activo', None)
        categoria = self.request.query_params.get('categoria', None)
        proveedor = self.request.query_params.get('proveedor', None)
        search = self.request.query_params.get('search', None)
        stock_bajo = self.request.query_params.get('stock_bajo', None)

        if activo is not None:
            queryset = queryset.filter(activo=activo.lower() == 'true')
        
        if categoria:
            queryset = queryset.filter(categoria_id=categoria)
        
        if proveedor:
            queryset = queryset.filter(proveedor_id=proveedor)
        
        if search:
            queryset = queryset.filter(
                Q(nombre__icontains=search) |
                Q(codigo__icontains=search) |
                Q(descripcion__icontains=search)
            )
        
        if stock_bajo and stock_bajo.lower() == 'true':
            # Filtrar productos con stock bajo (necesitaremos implementar esto)
            pass

        return queryset

    @action(detail=False, methods=['get'])
    def stock_bajo(self, request):
        productos = Producto.objects.filter(activo=True)
        productos_stock_bajo = [p for p in productos if p.necesita_reposicion]
        serializer = self.get_serializer(productos_stock_bajo, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def toggle_status(self, request, pk=None):
        producto = self.get_object()
        producto.activo = not producto.activo
        producto.save()
        return Response({'status': 'success', 'activo': producto.activo})
