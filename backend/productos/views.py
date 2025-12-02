from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.db.models import Q
import logging
from .models import Categoria, Proveedor, Producto
from .serializers import CategoriaSerializer, ProveedorSerializer, ProductoSerializer, ProductoCreateSerializer

logger = logging.getLogger(__name__)

# Permiso personalizado: solo admin puede crear/editar/eliminar
class IsAdminOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        # Permitir lectura a TODOS (incluyendo usuarios no autenticados)
        if request.method in permissions.SAFE_METHODS:
            return True
        # Solo admins pueden crear/editar/eliminar
        if not request.user or not request.user.is_authenticated:
            return False
        # Verificar si tiene perfil y es admin
        try:
            return hasattr(request.user, 'profile') and request.user.profile.es_admin
        except Exception:
            # Si no tiene perfil o hay error, denegar acceso
            return False

class CategoriaViewSet(viewsets.ModelViewSet):
    queryset = Categoria.objects.all()
    serializer_class = CategoriaSerializer
    permission_classes = [AllowAny]  # Temporalmente permitir acceso sin autenticación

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
    permission_classes = [IsAdminOrReadOnly]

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
    permission_classes = [IsAdminOrReadOnly]
    
    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return ProductoCreateSerializer
        return ProductoSerializer
    
    def create(self, request, *args, **kwargs):
        """Crear producto con mejor manejo de errores"""
        try:
            serializer = self.get_serializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            self.perform_create(serializer)
            
            # Usar ProductoSerializer para la respuesta
            instance = serializer.instance
            response_serializer = ProductoSerializer(instance, context={'request': request})
            headers = self.get_success_headers(response_serializer.data)
            return Response(response_serializer.data, status=status.HTTP_201_CREATED, headers=headers)
        except Exception as e:
            logger.error(f"Error al crear producto: {str(e)}", exc_info=True)
            return Response(
                {'error': f'Error al crear producto: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def update(self, request, *args, **kwargs):
        """Sobrescribir update para devolver ProductoSerializer en la respuesta"""
        try:
            partial = kwargs.pop('partial', False)
            instance = self.get_object()
            
            # Si no se envía imagen, mantener la actual
            data = request.data.copy() if hasattr(request.data, 'copy') else dict(request.data)
            if 'imagen' not in data or data.get('imagen') in [None, '', 'null', 'undefined']:
                data.pop('imagen', None)
            
            serializer = self.get_serializer(instance, data=data, partial=partial)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)
            
            # Usar ProductoSerializer para la respuesta
            response_serializer = ProductoSerializer(instance, context={'request': request})
            return Response(response_serializer.data)
        except Exception as e:
            logger.error(f"Error al actualizar producto: {str(e)}")
            return Response(
                {'error': f'Error al actualizar producto: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def partial_update(self, request, *args, **kwargs):
        """Sobrescribir partial_update para devolver ProductoSerializer en la respuesta"""
        kwargs['partial'] = True
        return self.update(request, *args, **kwargs)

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
