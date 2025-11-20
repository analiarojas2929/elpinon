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
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';

const CheckoutSuccess: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [transaccion, setTransaccion] = useState<any>(null);

  const transaccionId = searchParams.get('transaccion_id');
  const paymentId = searchParams.get('payment_id');
  const status = searchParams.get('status');

  useEffect(() => {
    const loadTransaccion = async () => {
      if (!transaccionId) {
        setLoading(false);
        return;
      }

      try {
        const transaccionRef = doc(db, 'transacciones', transaccionId);
        const transaccionSnap = await getDoc(transaccionRef);

        if (transaccionSnap.exists()) {
          setTransaccion({
            id: transaccionSnap.id,
            ...transaccionSnap.data()
          });
        }
      } catch (error) {
        console.error('Error al cargar transacción:', error);
      } finally {
        setLoading(false);
      }
    };

    loadTransaccion();
  }, [transaccionId]);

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
