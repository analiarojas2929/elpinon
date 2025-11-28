from django.urls import path
from . import views

urlpatterns = [
    path('mercadopago/diagnostico/', views.diagnostico_mercadopago, name='diagnostico-mercadopago'),
    path('mercadopago/create_preference/', views.create_preference, name='mercadopago-create-preference'),
    path('mercadopago/payment/<str:payment_id>/', views.get_payment, name='mercadopago-get-payment'),
    path('mercadopago/webhook/', views.mercadopago_webhook, name='mercadopago-webhook'),
]
