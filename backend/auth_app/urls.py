from django.urls import path, include
from rest_framework_simplejwt.views import TokenRefreshView
from rest_framework.routers import DefaultRouter
from .views import (
    LoginView, RegisterView, UserProfileView,
    ChangePasswordView, LogoutView, check_auth, check_username, check_email,
    send_verification_code, verify_code,
    send_reset_code, verify_reset_code, reset_password,
    repartidores_disponibles, todos_repartidores, 
    actualizar_ubicacion_repartidor, usuarios_list, usuario_update,
    DireccionViewSet, MetodoPagoViewSet, RegionViewSet, ComunaViewSet
)
from .google_auth import GoogleLoginView, GoogleRoleUpdateView

# Router para ViewSets
router = DefaultRouter()
router.register(r'direcciones', DireccionViewSet, basename='direccion')
router.register(r'metodos-pago', MetodoPagoViewSet, basename='metodo-pago')
router.register(r'regiones', RegionViewSet, basename='region')
router.register(r'comunas', ComunaViewSet, basename='comuna')

urlpatterns = [
    # Autenticación JWT tradicional
    path('login/', LoginView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('register/', RegisterView.as_view(), name='register'),
    path('logout/', LogoutView.as_view(), name='logout'),
    
    # Autenticación con Google OAuth
    path('google/login/', GoogleLoginView.as_view(), name='google-login'),
    path('google/update-role/', GoogleRoleUpdateView.as_view(), name='google-update-role'),
    
    # Perfil de usuario
    path('profile/', UserProfileView.as_view(), name='user-profile'),
    path('change-password/', ChangePasswordView.as_view(), name='change-password'),
    
    # Verificaciones
    path('check-auth/', check_auth, name='check-auth'),
    path('check-username/', check_username, name='check-username'),
    path('check-email/', check_email, name='check-email'),
    path('send-verification-code/', send_verification_code, name='send-verification-code'),
    path('verify-code/', verify_code, name='verify-code'),
    
    # Recuperación de contraseña
    path('send-reset-code/', send_reset_code, name='send-reset-code'),
    path('verify-reset-code/', verify_reset_code, name='verify-reset-code'),
    path('reset-password/', reset_password, name='reset-password'),
    
    # Gestión de repartidores
    path('repartidores/disponibles/', repartidores_disponibles, name='repartidores-disponibles'),
    path('repartidores/todos/', todos_repartidores, name='todos-repartidores'),
    path('repartidores/ubicacion/', actualizar_ubicacion_repartidor, name='actualizar-ubicacion'),
    
    # Gestión de usuarios (solo admins)
    path('usuarios/', usuarios_list, name='usuarios-list'),
    path('usuarios/<int:user_id>/', usuario_update, name='usuario-update'),
    
    # Rutas de direcciones y métodos de pago
    path('', include(router.urls)),
]