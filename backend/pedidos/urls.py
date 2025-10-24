from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'direcciones-entrega', views.DireccionEntregaViewSet)
router.register(r'repartidores', views.RepartidorViewSet)
router.register(r'pedidos-online', views.PedidoOnlineViewSet)
router.register(r'detalles-pedido', views.DetallePedidoOnlineViewSet)
router.register(r'seguimiento', views.SeguimientoPedidoViewSet)
router.register(r'configuracion-delivery', views.ConfiguracionDeliveryViewSet)

urlpatterns = [
    path('', include(router.urls)),
]