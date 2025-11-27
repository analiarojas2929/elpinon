import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  CircularProgress,
  Alert,
  Button,
  Box,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

const MercadoPagoResult: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<'success' | 'error' | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Obtener parámetros de la URL
    const paymentStatus = searchParams.get('status');
    const paymentId = searchParams.get('payment_id');
    const externalReference = searchParams.get('external_reference');

    // TODO: Verificar el pago con el backend
    console.log('MercadoPago payment result:', { paymentStatus, paymentId, externalReference });

    // Simular verificación
    setTimeout(() => {
      if (paymentStatus === 'approved') {
        setStatus('success');
        setMessage('¡Pago procesado exitosamente!');
      } else {
        setStatus('error');
        setMessage('El pago no pudo ser procesado. Por favor, intenta nuevamente.');
      }
      setLoading(false);
    }, 1500);
  }, [searchParams]);

  const handleContinue = () => {
    if (status === 'success') {
      const externalReference = searchParams.get('external_reference');
      if (externalReference) {
        navigate(`/checkout/success/${externalReference}`);
      } else {
        navigate('/');
      }
    } else {
      navigate('/checkout');
    }
  };

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Verificando pago...
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ mt: 4 }}>
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        {status === 'success' ? (
          <>
            <CheckCircleOutlineIcon
              sx={{ fontSize: 80, color: 'success.main', mb: 2 }}
            />
            <Typography variant="h4" gutterBottom>
              ¡Pago Exitoso!
            </Typography>
          </>
        ) : (
          <>
            <ErrorOutlineIcon
              sx={{ fontSize: 80, color: 'error.main', mb: 2 }}
            />
            <Typography variant="h4" gutterBottom>
              Error en el Pago
            </Typography>
          </>
        )}

        <Alert severity={status === 'success' ? 'success' : 'error'} sx={{ mt: 2, mb: 3 }}>
          {message}
        </Alert>

        <Box sx={{ mt: 3 }}>
          <Button
            variant="contained"
            color="primary"
            onClick={handleContinue}
            fullWidth
          >
            {status === 'success' ? 'Ver Detalles del Pedido' : 'Volver al Checkout'}
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default MercadoPagoResult;
