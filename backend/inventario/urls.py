from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'movimientos', views.MovimientoInventarioViewSet)
router.register(r'alertas', views.AlertaStockViewSet)

urlpatterns = [
    path('', include(router.urls)),
]