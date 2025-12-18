from django.urls import path
from . import views

urlpatterns = [
    # MercadoPago
    path('mercadopago/diagnostico/', views.diagnostico_mercadopago, name='diagnostico-mercadopago'),
    path('mercadopago/create_preference/', views.create_preference, name='mercadopago-create-preference'),
    path('mercadopago/payment/<str:payment_id>/', views.get_payment, name='mercadopago-get-payment'),
    path('mercadopago/webhook/', views.mercadopago_webhook, name='mercadopago-webhook'),
    path('mercadopago/verificar-pedido/<int:pedido_id>/', views.verificar_estado_pago_pedido, name='mercadopago-verificar-pedido'),
    
    # Flow.cl (Pasarela de pago chilena)
    path('flow/crear/', views.flow_create_payment, name='flow-create'),
    path('flow/confirmar/', views.flow_confirm_payment, name='flow-confirm'),
    path('flow/webhook/', views.flow_webhook, name='flow-webhook'),
    path('flow/estado/', views.flow_status, name='flow-status'),
    path('flow/verificar-pedido/<int:pedido_id>/', views.verificar_estado_pago_flow, name='flow-verificar-pedido'),
    
    # Fix manual (emergencia)
    path('fix-pedido/', views.fix_pedido_manual, name='fix-pedido-manual'),
]
