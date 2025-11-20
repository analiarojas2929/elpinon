from django.urls import path
from . import views

urlpatterns = [
    path('mercadopago/diagnostico/', views.diagnostico_mercadopago, name='diagnostico-mercadopago'),
]
