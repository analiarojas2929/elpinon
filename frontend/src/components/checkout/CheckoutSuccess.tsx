import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  CircularProgress,
  Alert,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import {
  getMercadoPagoPayment,
  updateMercadoPagoTransaction,
} from '../../services/mercadopago-service';

const CheckoutSuccess: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [transaccion, setTransaccion] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [paymentVerified, setPaymentVerified] = useState(false);

  // Leer parámetros que MercadoPago envía
  const transaccionId = searchParams.get('transaccion_id') || searchParams.get('external_reference');
  const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id');
  const status = searchParams.get('status') || searchParams.get('collection_status');

  useEffect(() => {
    const verificarYCargarTransaccion = async () => {
      if (!transaccionId) {
        setError('No se recibió ID de transacción');
        setLoading(false);
        return;
      }

      try {
        // Si tenemos payment_id, verificar el pago primero
        if (paymentId && !paymentVerified) {
          console.log('🔍 Verificando pago con ID:', paymentId);
          
          try {
            const pago = await getMercadoPagoPayment(paymentId);
            console.log('✅ Pago verificado:', pago);

            // Mapear estado de MercadoPago a nuestro estado
            let estadoInterno: 'approved' | 'in_process' | 'rejected' | 'cancelled' = 'in_process';
            
            if (pago.status === 'approved') {
              estadoInterno = 'approved';
            } else if (pago.status === 'in_process' || pago.status === 'pending') {
              estadoInterno = 'in_process';
            } else if (pago.status === 'cancelled' || pago.status === 'refunded') {
              estadoInterno = 'cancelled';
            } else {
              estadoInterno = 'rejected';
            }

            // Actualizar transacción en Firestore
            await updateMercadoPagoTransaction(transaccionId, {
              estado: estadoInterno,
              mercadopago_payment_id: paymentId,
            });

            setPaymentVerified(true);
          } catch (err: any) {
            console.error('⚠️ Error verificando pago:', err);
            // Continuar cargando la transacción aunque falle la verificación
          }
        }

        // Cargar transacción desde Firestore
        const transaccionRef = doc(db, 'transacciones', transaccionId);
        const transaccionSnap = await getDoc(transaccionRef);

        if (transaccionSnap.exists()) {
          setTransaccion({
            id: transaccionSnap.id,
            ...transaccionSnap.data()
          });
        } else {
          setError('No se encontró la transacción');
        }
      } catch (error: any) {
        console.error('Error al procesar:', error);
        setError(error.message || 'Error al procesar la transacción');
      } finally {
        setLoading(false);
      }
    };

    verificarYCargarTransaccion();
  }, [transaccionId, paymentId, paymentVerified]);

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress sx={{ color: '#2e5a33' }} />
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ minHeight: '100vh', py: 8 }}>
      <Card sx={{ borderRadius: '20px', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }}>
        <CardContent sx={{ textAlign: 'center', p: 6 }}>
          <CheckCircleIcon sx={{ fontSize: 100, color: '#4caf50', mb: 3 }} />
          
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#2e5a33', mb: 2 }}>
            ¡Pago Exitoso!
          </Typography>
          
          <Typography variant="body1" color="textSecondary" sx={{ mb: 4 }}>
            Tu pago ha sido procesado correctamente. Recibirás un correo de confirmación pronto.
          </Typography>

          {transaccionId && (
            <Box sx={{ mb: 4, p: 3, bgcolor: '#f5f5f5', borderRadius: '15px' }}>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                ID de Transacción
              </Typography>
              <Typography variant="h6" sx={{ fontFamily: 'monospace', color: '#2e5a33' }}>
                {transaccionId}
              </Typography>
            </Box>
          )}

          {paymentId && (
            <Box sx={{ mb: 4, p: 3, bgcolor: '#f5f5f5', borderRadius: '15px' }}>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                ID de Pago MercadoPago
              </Typography>
              <Typography variant="h6" sx={{ fontFamily: 'monospace', color: '#2e5a33' }}>
                {paymentId}
              </Typography>
            </Box>
          )}

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 4 }}>
            <Button
              variant="contained"
              onClick={() => navigate('/mi-cuenta')}
              sx={{
                background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
                '&:hover': {
                  background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
                },
              }}
            >
              Ver Mis Pedidos
            </Button>
            <Button
              variant="outlined"
              onClick={() => navigate('/')}
              sx={{
                borderColor: '#2e5a33',
                color: '#2e5a33',
                '&:hover': {
                  borderColor: '#1a3d1e',
                  bgcolor: 'rgba(46, 90, 51, 0.04)',
                },
              }}
            >
              Volver al Inicio
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default CheckoutSuccess;
