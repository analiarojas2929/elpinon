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
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { updateMercadoPagoTransaction } from '../services/mercadopago-service';

const CheckoutFailure: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [transaccion, setTransaccion] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const transaccionId = searchParams.get('transaccion_id');
  const paymentId = searchParams.get('payment_id');

  useEffect(() => {
    const processFailure = async () => {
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
            estado: 'rejected',
            mercadopago_payment_id: paymentId
          });
        } else {
          await updateMercadoPagoTransaction(transaccionId, {
            estado: 'cancelled'
          });
        }

        setLoading(false);
      } catch (err: any) {
        console.error('Error procesando pago fallido:', err);
        setError(err.message || 'Error al procesar la información');
        setLoading(false);
      }
    };

    processFailure();
  }, [transaccionId, paymentId]);

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ mt: 8, textAlign: 'center' }}>
        <CircularProgress size={60} sx={{ color: '#d32f2f' }} />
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
              background: 'linear-gradient(135deg, #f44336 0%, #d32f2f 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px'
            }}
          >
            <ErrorOutlineIcon sx={{ fontSize: 50, color: 'white' }} />
          </Box>

          <Typography variant="h4" gutterBottom sx={{ fontWeight: 700, color: '#d32f2f' }}>
            Pago No Completado
          </Typography>

          <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
            {error || 'El pago no pudo ser procesado. Por favor, intenta nuevamente.'}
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
            </Box>
          )}

          <Alert severity="info" sx={{ mb: 3, textAlign: 'left' }}>
            <strong>Posibles razones:</strong>
            <ul style={{ marginBottom: 0, paddingLeft: 20 }}>
              <li>Fondos insuficientes</li>
              <li>Datos de la tarjeta incorrectos</li>
              <li>Pago cancelado por el usuario</li>
              <li>Problema de conexión</li>
            </ul>
          </Alert>

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            <Button
              variant="outlined"
              onClick={() => navigate('/checkout')}
              sx={{
                borderColor: '#d32f2f',
                color: '#d32f2f',
                '&:hover': {
                  borderColor: '#b71c1c',
                  bgcolor: 'rgba(211, 47, 47, 0.05)'
                }
              }}
            >
              Intentar nuevamente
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

export default CheckoutFailure;
