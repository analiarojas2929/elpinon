from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'clientes', views.ClienteViewSet)
router.register(r'ventas', views.VentaViewSet)
router.register(r'detalles', views.DetalleVentaViewSet)

urlpatterns = [
    path('', include(router.urls)),
]