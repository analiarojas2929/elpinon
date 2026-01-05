import os
import logging
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

logger = logging.getLogger(__name__)

# ============================================================
# PAGOS CON TARJETA DESHABILITADO
# ============================================================
# Todo el código de MercadoPago/Flow ha sido eliminado
# Ahora solo se procesan pedidos por WhatsApp con pago presencial o transferencia
# Los pedidos se registran en el dashboard para confirmación manual del pago

# Si necesitas reactivar pagos con tarjeta, recupera el código desde el commit:
# git show ede79d3:backend/pagos/views.py > backend/pagos/views.py
