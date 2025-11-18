import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  CircularProgress,
  Alert,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import { updateMercadoPagoTransaction, getMercadoPagoPayment } from '../../services/mercadopago-service';
import { useCart } from '../../context/CartContext';

const MercadoPagoResult: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();
  
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<'success' | 'failure' | 'pending' | null>(null);
  const [paymentInfo, setPaymentInfo] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const processPayment = async () => {
      try {
        // Obtener parámetros de la URL
        const paymentId = searchParams.get('payment_id');
        const paymentStatus = searchParams.get('status');
        const externalReference = searchParams.get('external_reference');
        const merchantOrderId = searchParams.get('merchant_order_id');
        
        console.log('Parámetros de retorno MercadoPago:', {
          paymentId,
          paymentStatus,
          externalReference,
          merchantOrderId
        });

        if (!paymentId) {
          throw new Error('No se recibió el ID del pago');
        }

        // Obtener información del pago desde MercadoPago
        const payment = await getMercadoPagoPayment(paymentId);
        setPaymentInfo(payment);
        
        console.log('Información del pago:', payment);

        // Determinar estado
        let estado: 'approved' | 'rejected' | 'in_process' | 'cancelled' = 'in_process';
        let statusDisplay: 'success' | 'failure' | 'pending' = 'pending';

        if (payment.status === 'approved') {
          estado = 'approved';
          statusDisplay = 'success';
          // Limpiar carrito solo si el pago fue aprobado
          clearCart();
        } else if (payment.status === 'rejected' || payment.status === 'cancelled') {
          estado = payment.status;
          statusDisplay = 'failure';
        } else {
          estado = 'in_process';
          statusDisplay = 'pending';
        }

        setStatus(statusDisplay);

        // Actualizar transacción en Firestore si hay referencia externa
        if (externalReference) {
          await updateMercadoPagoTransaction(externalReference, {
            estado,
            mercadopago_payment_id: paymentId,
          });
        }

      } catch (err: any) {
        console.error('Error procesando resultado de pago:', err);
        setError(err.message || 'Error al procesar el resultado del pago');
        setStatus('failure');
      } finally {
        setLoading(false);
      }
    };

    processPayment();
  }, [searchParams, clearCart]);

  const handleBackToHome = () => {
    navigate('/');
  };

  const handleViewOrders = () => {
    navigate('/orders');
  };

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8, textAlign: 'center' }}>
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ mt: 3 }}>
          Procesando tu pago...
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ mt: 8, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4, textAlign: 'center' }}>
        {status === 'success' && (
          <>
            <CheckCircleIcon sx={{ fontSize: 80, color: 'success.main', mb: 2 }} />
            <Typography variant="h4" gutterBottom color="success.main" fontWeight="bold">
              ¡Pago Exitoso!
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              Tu pago ha sido procesado correctamente.
            </Typography>
            {paymentInfo && (
              <Box sx={{ mb: 3, p: 2, bgcolor: 'grey.100', borderRadius: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  <strong>ID de Pago:</strong> {paymentInfo.id}
                </Typography>
                {paymentInfo.payment_method_id && (
                  <Typography variant="body2" color="text.secondary">
                    <strong>Método de Pago:</strong> {paymentInfo.payment_method_id}
                  </Typography>
                )}
                {paymentInfo.transaction_amount && (
                  <Typography variant="body2" color="text.secondary">
                    <strong>Monto:</strong> ${paymentInfo.transaction_amount.toLocaleString('es-CL')}
                  </Typography>
                )}
              </Box>
            )}
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Button variant="contained" onClick={handleViewOrders}>
                Ver mis pedidos
              </Button>
              <Button variant="outlined" onClick={handleBackToHome}>
                Volver al inicio
              </Button>
            </Box>
          </>
        )}

        {status === 'pending' && (
          <>
            <HourglassEmptyIcon sx={{ fontSize: 80, color: 'warning.main', mb: 2 }} />
            <Typography variant="h4" gutterBottom color="warning.main" fontWeight="bold">
              Pago Pendiente
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              Tu pago está siendo procesado. Te notificaremos cuando se complete.
            </Typography>
            {paymentInfo && (
              <Box sx={{ mb: 3, p: 2, bgcolor: 'grey.100', borderRadius: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  <strong>ID de Pago:</strong> {paymentInfo.id}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Estado:</strong> {paymentInfo.status_detail || 'Pendiente'}
                </Typography>
              </Box>
            )}
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Button variant="contained" onClick={handleViewOrders}>
                Ver mis pedidos
              </Button>
              <Button variant="outlined" onClick={handleBackToHome}>
                Volver al inicio
              </Button>
            </Box>
          </>
        )}

        {status === 'failure' && (
          <>
            <ErrorIcon sx={{ fontSize: 80, color: 'error.main', mb: 2 }} />
            <Typography variant="h4" gutterBottom color="error.main" fontWeight="bold">
              Pago Rechazado
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              {error || 'Tu pago no pudo ser procesado. Por favor, intenta nuevamente.'}
            </Typography>
            {paymentInfo && paymentInfo.status_detail && (
              <Alert severity="error" sx={{ mb: 3 }}>
                <Typography variant="body2">
                  <strong>Detalle:</strong> {paymentInfo.status_detail}
                </Typography>
              </Alert>
            )}
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Button variant="contained" onClick={() => navigate('/checkout')}>
                Intentar nuevamente
              </Button>
              <Button variant="outlined" onClick={handleBackToHome}>
                Volver al inicio
              </Button>
            </Box>
          </>
        )}
      </Paper>
    </Container>
  );
};

export default MercadoPagoResult;
