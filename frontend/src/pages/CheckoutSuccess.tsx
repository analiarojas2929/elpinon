import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Container,
  Card,
  CardContent,
  Typography,
  Button,
  CircularProgress,
  Box,
  Alert
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { updateMercadoPagoTransaction } from '../services/mercadopago-service';

const CheckoutSuccess: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [transaccion, setTransaccion] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const transaccionId = searchParams.get('transaccion_id');
  const paymentId = searchParams.get('payment_id');
  const status = searchParams.get('status');

  useEffect(() => {
    const processPayment = async () => {
      if (!transaccionId) {
        setError('No se encontró la referencia de la transacción');
        setLoading(false);
        return;
      }

      try {
        // Obtener datos de la transacción
        const transaccionRef = doc(db, 'transacciones', transaccionId);
        const transaccionSnap = await getDoc(transaccionRef);

        if (!transaccionSnap.exists()) {
          setError('No se encontró la transacción');
          setLoading(false);
          return;
        }

        const transaccionData = { id: transaccionSnap.id, ...transaccionSnap.data() };
        setTransaccion(transaccionData);

        // Actualizar estado si viene payment_id
        if (paymentId && status === 'approved') {
          await updateMercadoPagoTransaction(transaccionId, {
            estado: 'approved',
            mercadopago_payment_id: paymentId
          });
        }

        setLoading(false);
      } catch (err: any) {
        console.error('Error procesando pago exitoso:', err);
        setError(err.message || 'Error al procesar el pago');
        setLoading(false);
      }
    };

    processPayment();
  }, [transaccionId, paymentId, status]);

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8, textAlign: 'center' }}>
        <CircularProgress size={60} sx={{ color: '#2e5a33' }} />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Procesando tu pago...
        </Typography>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button
          variant="contained"
          onClick={() => navigate('/')}
          sx={{
            background: 'linear-gradient(135deg, #2e5a33 0%, #1a3d1f 100%)',
            color: 'white'
          }}
        >
          Volver al inicio
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ mt: 8, mb: 8 }}>
      <Card
        sx={{
          borderRadius: '20px',
          boxShadow: '0 8px 30px rgba(0,0,0,0.1)',
          textAlign: 'center',
          p: 4
        }}
      >
        <CardContent>
          <Box
            sx={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #4caf50 0%, #2e7d32 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px'
            }}
          >
            <CheckCircleOutlineIcon sx={{ fontSize: 50, color: 'white' }} />
          </Box>

          <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, color: '#2e5a33' }}>
            ¡Pago Exitoso!
          </Typography>

          <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
            Tu pago ha sido procesado correctamente
          </Typography>

          {transaccion && (
            <Box sx={{ textAlign: 'left', mb: 3, p: 2, bgcolor: '#f5f5f5', borderRadius: 2 }}>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>ID de Transacción:</strong> {transaccion.id}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Monto:</strong> ${transaccion.monto?.toLocaleString('es-CL')}
              </Typography>
              {paymentId && (
                <Typography variant="body2" sx={{ mb: 1 }}>
                  <strong>ID de Pago MercadoPago:</strong> {paymentId}
                </Typography>
              )}
              <Typography variant="body2">
                <strong>Estado:</strong> {transaccion.estado === 'approved' ? 'Aprobado' : 'Pendiente'}
              </Typography>
            </Box>
          )}

          <Alert severity="success" sx={{ mb: 3, textAlign: 'left' }}>
            Recibirás un correo electrónico con los detalles de tu pedido
          </Alert>

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button
              variant="outlined"
              onClick={() => navigate('/customer/orders')}
              sx={{
                borderColor: '#2e5a33',
                color: '#2e5a33',
                '&:hover': {
                  borderColor: '#1a3d1f',
                  bgcolor: 'rgba(46, 90, 51, 0.05)'
                }
              }}
            >
              Ver mis pedidos
            </Button>
            <Button
              variant="contained"
              onClick={() => navigate('/')}
              sx={{
                background: 'linear-gradient(135deg, #2e5a33 0%, #1a3d1f 100%)',
                color: 'white'
              }}
            >
              Volver al inicio
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default CheckoutSuccess;
