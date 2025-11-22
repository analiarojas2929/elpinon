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
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { updateMercadoPagoTransaction } from '../services/mercadopago-service';

const CheckoutPending: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [transaccion, setTransaccion] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const transaccionId = searchParams.get('transaccion_id');
  const paymentId = searchParams.get('payment_id');

  useEffect(() => {
    const processPending = async () => {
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

        // Actualizar estado
        if (paymentId) {
          await updateMercadoPagoTransaction(transaccionId, {
            estado: 'in_process',
            mercadopago_payment_id: paymentId
          });
        }

        setLoading(false);
      } catch (err: any) {
        console.error('Error procesando pago pendiente:', err);
        setError(err.message || 'Error al procesar la información');
        setLoading(false);
      }
    };

    processPending();
  }, [transaccionId, paymentId]);

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8, textAlign: 'center' }}>
        <CircularProgress size={60} sx={{ color: '#ff9800' }} />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Procesando información...
        </Typography>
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
              background: 'linear-gradient(135deg, #ff9800 0%, #f57c00 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px'
            }}
          >
            <HourglassEmptyIcon sx={{ fontSize: 50, color: 'white' }} />
          </Box>

          <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, color: '#ff9800' }}>
            Pago Pendiente
          </Typography>

          <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
            {error || 'Tu pago está siendo procesado. Te notificaremos cuando esté confirmado.'}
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
                  <strong>ID de Pago:</strong> {paymentId}
                </Typography>
              )}
              <Typography variant="body2">
                <strong>Estado:</strong> En Proceso
              </Typography>
            </Box>
          )}

          <Alert severity="warning" sx={{ mb: 3, textAlign: 'left' }}>
            <strong>¿Por qué está pendiente?</strong>
            <ul style={{ marginBottom: 0, paddingLeft: 20 }}>
              <li>Pago con transferencia bancaria (puede tardar hasta 48hs)</li>
              <li>Pago en efectivo (pendiente de confirmación)</li>
              <li>Validación de seguridad en proceso</li>
            </ul>
          </Alert>

          <Alert severity="info" sx={{ mb: 3 }}>
            Te enviaremos un correo electrónico cuando el pago sea confirmado
          </Alert>

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button
              variant="outlined"
              onClick={() => navigate('/customer/orders')}
              sx={{
                borderColor: '#ff9800',
                color: '#ff9800',
                '&:hover': {
                  borderColor: '#f57c00',
                  bgcolor: 'rgba(255, 152, 0, 0.05)'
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

export default CheckoutPending;
