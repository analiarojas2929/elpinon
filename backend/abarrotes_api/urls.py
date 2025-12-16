"""
URL configuration for abarrotes_api project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/4.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import DefaultRouter
from .dashboard_stats import (
    dashboard_stats,
    dashboard_productos,
    dashboard_categorias,
    dashboard_usuarios
)
from .views import api_root, health_check
from .admin_tasks import cancelar_pedidos_abandonados_endpoint, verificar_pagos_pendientes_endpoint

urlpatterns = [
    path('', api_root, name='api-root'),
    path('api/health/', health_check, name='health-check'),
    
    # Endpoints para tareas automáticas (cron jobs)
    path('api/admin/cancelar-abandonados/', cancelar_pedidos_abandonados_endpoint, name='cancelar-abandonados'),
    path('api/admin/verificar-pagos/', verificar_pagos_pendientes_endpoint, name='verificar-pagos'),
    
    path('admin/', admin.site.urls),
    path('api/dashboard/stats/', dashboard_stats, name='dashboard-stats'),
    path('api/dashboard/productos/', dashboard_productos, name='dashboard-productos'),
    path('api/dashboard/categorias/', dashboard_categorias, name='dashboard-categorias'),
    path('api/dashboard/usuarios/', dashboard_usuarios, name='dashboard-usuarios'),
    path('api/productos/', include('productos.urls')),
    path('api/inventario/', include('inventario.urls')),
    path('api/ventas/', include('ventas.urls')),
    path('api/pedidos/', include('pedidos.urls')),
    path('api/pagos/', include('pagos.urls')),
    path('api/auth/', include('auth_app.urls')),
    path('api-auth/', include('rest_framework.urls')),
]

# Servir archivos media y static en desarrollo Y producción
# En producción, whitenoise servirá los static files automáticamente
# pero necesitamos servir media files explícitamente
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
