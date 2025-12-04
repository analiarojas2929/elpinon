"""
Vistas para el dashboard de administración
Proporciona estadísticas y datos consolidados
"""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Sum, Count, Q, F
from django.utils import timezone
from datetime import timedelta
from productos.models import Producto, Categoria
from inventario.models import MovimientoInventario, AlertaStock
from ventas.models import Venta, DetalleVenta
from pedidos.models import PedidoOnline
from django.contrib.auth import get_user_model

User = get_user_model()


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_stats(request):
    """
    Obtener estadísticas generales del dashboard
    """
    try:
        # Verificar que el usuario sea admin
        if not hasattr(request.user, 'profile') or not request.user.profile.es_admin:
            return Response(
                {'error': 'No tienes permisos para acceder a esta información'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Fecha de hoy
        hoy = timezone.now().date()
        
        # Total de productos
        total_productos = Producto.objects.filter(activo=True).count()
        
        # Productos con stock bajo - se calcula después de obtener los productos
        # porque stock_actual es una property, no un campo de BD
        productos = Producto.objects.filter(activo=True)
        productos_stock_bajo = sum(1 for p in productos if p.stock_actual <= p.stock_minimo)
        
        # Ventas de hoy
        ventas_hoy = Venta.objects.filter(
            fecha_venta__date=hoy
        ).count()
        
        # Total de ventas hoy (en dinero)
        total_ventas_hoy = Venta.objects.filter(
            fecha_venta__date=hoy
        ).aggregate(total=Sum('total'))['total'] or 0
        
        # Total de clientes
        total_clientes = User.objects.filter(
            profile__rol='cliente',
            is_active=True
        ).count()
        
        # Alertas activas
        alertas_activas = AlertaStock.objects.filter(
            activa=True
        ).count()
        
        # Pedidos pendientes
        pedidos_pendientes = PedidoOnline.objects.filter(
            estado__in=['pendiente', 'confirmado']
        ).count()
        
        # Pedidos de hoy
        pedidos_hoy = PedidoOnline.objects.filter(
            fecha_pedido__date=hoy
        ).count()
        
        # Categorías
        total_categorias = Categoria.objects.filter(activo=True).count()
        
        # Productos más vendidos (últimos 30 días)
        fecha_inicio = hoy - timedelta(days=30)
        productos_mas_vendidos = DetalleVenta.objects.filter(
            venta__fecha_venta__date__gte=fecha_inicio
        ).values(
            'producto__nombre',
            'producto__id'
        ).annotate(
            total_vendido=Sum('cantidad')
        ).order_by('-total_vendido')[:5]
        
        # Ventas por día (últimos 7 días)
        ventas_semana = []
        for i in range(7):
            dia = hoy - timedelta(days=i)
            total_dia = Venta.objects.filter(
                fecha_venta__date=dia
            ).aggregate(total=Sum('total'))['total'] or 0
            ventas_semana.append({
                'fecha': dia.isoformat(),
                'total': float(total_dia)
            })
        ventas_semana.reverse()
        
        # Ingresos del mes actual
        primer_dia_mes = hoy.replace(day=1)
        ingresos_mes = Venta.objects.filter(
            fecha_venta__date__gte=primer_dia_mes
        ).aggregate(total=Sum('total'))['total'] or 0
        
        return Response({
            'totalProductos': total_productos,
            'productosStockBajo': productos_stock_bajo,
            'ventasHoy': ventas_hoy,
            'totalVentasHoy': float(total_ventas_hoy),
            'totalClientes': total_clientes,
            'alertasActivas': alertas_activas,
            'pedidosPendientes': pedidos_pendientes,
            'pedidosHoy': pedidos_hoy,
            'totalCategorias': total_categorias,
            'ingresosMes': float(ingresos_mes),
            'productosMasVendidos': list(productos_mas_vendidos),
            'ventasSemana': ventas_semana,
        }, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {'error': f'Error al obtener estadísticas: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_productos(request):
    """
    Obtener lista de productos para el dashboard con estadísticas
    """
    try:
        # Verificar que el usuario sea admin
        if not hasattr(request.user, 'profile') or not request.user.profile.es_admin:
            return Response(
                {'error': 'No tienes permisos para acceder a esta información'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Obtener todos los productos activos con su categoría
        productos = Producto.objects.filter(activo=True).select_related('categoria')
        
        productos_data = []
        for producto in productos:
            # Calcular total vendido (últimos 30 días)
            fecha_inicio = timezone.now().date() - timedelta(days=30)
            total_vendido = DetalleVenta.objects.filter(
                producto=producto,
                venta__fecha_venta__date__gte=fecha_inicio
            ).aggregate(total=Sum('cantidad'))['total'] or 0
            
            productos_data.append({
                'id': producto.id,
                'nombre': producto.nombre,
                'descripcion': producto.descripcion,
                'precio': float(producto.precio_venta),
                'precio_venta': float(producto.precio_venta),
                'precio_compra': float(producto.precio_compra) if producto.precio_compra else 0,
                'stock': producto.stock_actual,
                'stock_actual': producto.stock_actual,
                'categoria': {
                    'id': producto.categoria.id,
                    'nombre': producto.categoria.nombre
                } if producto.categoria else None,
                'imagen': producto.imagen.url if producto.imagen else None,
                'codigo': producto.codigo,
                'codigo_barras': producto.codigo,
                'activo': producto.activo,
                'stock_minimo': producto.stock_minimo,
                'stock_bajo': producto.stock_actual < producto.stock_minimo,
                'necesita_reposicion': producto.necesita_reposicion,
                'total_vendido_mes': int(total_vendido),
                'fecha_creacion': producto.fecha_creacion.isoformat() if producto.fecha_creacion else None,
                'fecha_actualizacion': producto.fecha_actualizacion.isoformat() if producto.fecha_actualizacion else None,
            })
        
        return Response(productos_data, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {'error': f'Error al obtener productos: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_categorias(request):
    """
    Obtener lista de categorías para el dashboard con estadísticas
    """
    try:
        # Verificar que el usuario sea admin
        if not hasattr(request.user, 'profile') or not request.user.profile.es_admin:
            return Response(
                {'error': 'No tienes permisos para acceder a esta información'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Obtener todas las categorías activas
        categorias = Categoria.objects.filter(activo=True)
        
        categorias_data = []
        for categoria in categorias:
            # Contar productos en esta categoría
            total_productos = Producto.objects.filter(
                categoria=categoria,
                activo=True
            ).count()
            
            # Productos con stock bajo en esta categoría
            # stock_actual es una property, no un campo de BD
            productos_categoria = Producto.objects.filter(
                categoria=categoria,
                activo=True
            )
            productos_stock_bajo = sum(1 for p in productos_categoria if p.stock_actual <= p.stock_minimo)
            
            categorias_data.append({
                'id': categoria.id,
                'nombre': categoria.nombre,
                'descripcion': categoria.descripcion,
                'activo': categoria.activo,
                'total_productos': total_productos,
                'productos_stock_bajo': productos_stock_bajo,
                'fecha_creacion': categoria.fecha_creacion.isoformat() if hasattr(categoria, 'fecha_creacion') else None,
            })
        
        return Response(categorias_data, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {'error': f'Error al obtener categorías: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_usuarios(request):
    """
    Obtener lista de usuarios para el dashboard
    """
    try:
        # Verificar que el usuario sea admin
        if not hasattr(request.user, 'profile') or not request.user.profile.es_admin:
            return Response(
                {'error': 'No tienes permisos para acceder a esta información'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Obtener todos los usuarios con su perfil
        usuarios = User.objects.filter(is_active=True).select_related('profile')
        
        usuarios_data = []
        for usuario in usuarios:
            # Contar pedidos del usuario (PedidoOnline usa Cliente, no User directamente)
            # Por ahora dejamos en 0 hasta tener la relación correcta
            total_pedidos = 0
            
            # Contar ventas del usuario (Venta usa Cliente, no User directamente)
            # Por ahora dejamos en 0 hasta tener la relación correcta
            total_ventas = 0
            
            # Total gastado
            total_gastado = 0
            
            usuarios_data.append({
                'id': usuario.id,
                'username': usuario.username,
                'email': usuario.email,
                'first_name': usuario.first_name,
                'last_name': usuario.last_name,
                'nombre_completo': f"{usuario.first_name} {usuario.last_name}".strip() or usuario.username,
                'rol': usuario.profile.rol if hasattr(usuario, 'profile') else 'cliente',
                'es_admin': usuario.profile.es_admin if hasattr(usuario, 'profile') else False,
                'es_cliente': usuario.profile.es_cliente if hasattr(usuario, 'profile') else True,
                'es_repartidor': usuario.profile.es_repartidor if hasattr(usuario, 'profile') else False,
                'telefono': usuario.profile.telefono if hasattr(usuario, 'profile') else '',
                'direccion': usuario.profile.direccion if hasattr(usuario, 'profile') else '',
                'activo': usuario.profile.activo if hasattr(usuario, 'profile') else True,
                'total_pedidos': total_pedidos,
                'total_ventas': total_ventas,
                'total_gastado': float(total_gastado),
                'fecha_registro': usuario.date_joined.isoformat(),
                'ultimo_login': usuario.last_login.isoformat() if usuario.last_login else None,
            })
        
        return Response(usuarios_data, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response(
            {'error': f'Error al obtener usuarios: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
