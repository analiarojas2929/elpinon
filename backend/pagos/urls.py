from django.urls import path
from . import views

urlpatterns = [
    # MercadoPago
    path('mercadopago/diagnostico/', views.diagnostico_mercadopago, name='diagnostico-mercadopago'),
    path('mercadopago/create_preference/', views.create_preference, name='mercadopago-create-preference'),
    path('mercadopago/payment/<str:payment_id>/', views.get_payment, name='mercadopago-get-payment'),
    path('mercadopago/webhook/', views.mercadopago_webhook, name='mercadopago-webhook'),
    
    # Khipu (Transferencia bancaria)
    path('khipu/crear/', views.khipu_create_payment, name='khipu-create'),
    path('khipu/verificar/<str:payment_id>/', views.khipu_verify_payment, name='khipu-verify'),
    path('khipu/webhook/', views.khipu_webhook, name='khipu-webhook'),
    path('khipu/estado/', views.khipu_status, name='khipu-status'),
]
