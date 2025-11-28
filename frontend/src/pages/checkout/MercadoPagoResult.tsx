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
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import api from '../../services/api';

interface PaymentInfo {
  id: string;
  status: string;
  status_detail: string;
  amount: number;
  external_reference: string;
}

const MercadoPagoResult: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<'success' | 'pending' | 'error' | null>(null);
  const [message, setMessage] = useState('');
  const [paymentInfo, setPaymentInfo] = useState<PaymentInfo | null>(null);

  useEffect(() => {
    const verifyPayment = async () => {
      // Obtener parámetros de la URL que MercadoPago envía
      const paymentStatus = searchParams.get('status') || searchParams.get('collection_status');
      const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id');
      const externalReference = searchParams.get('external_reference');

      console.log('MercadoPago payment result:', { paymentStatus, paymentId, externalReference });

      // Si tenemos payment_id, verificar con el backend
      if (paymentId) {
        try {
          const response = await api.get<PaymentInfo>(`/pagos/mercadopago/payment/${paymentId}/`);
          setPaymentInfo(response.data);
          
          if (response.data.status === 'approved') {
            setStatus('success');
            setMessage('¡Tu pago ha sido procesado exitosamente!');
          } else if (response.data.status === 'pending' || response.data.status === 'in_process') {
            setStatus('pending');
            setMessage('Tu pago está siendo procesado. Te notificaremos cuando se confirme.');
          } else {
            setStatus('error');
            setMessage(`El pago fue ${response.data.status_detail || 'rechazado'}. Por favor, intenta nuevamente.`);
          }
        } catch (error) {
          console.error('Error verificando pago:', error);
          // Fallback al status de la URL
          handleStatusFromUrl(paymentStatus);
        }
      } else {
        // Usar el status de la URL
        handleStatusFromUrl(paymentStatus);
      }
      
      setLoading(false);
    };

    const handleStatusFromUrl = (paymentStatus: string | null) => {
      if (paymentStatus === 'approved') {
        setStatus('success');
        setMessage('¡Tu pago ha sido procesado exitosamente!');
      } else if (paymentStatus === 'pending' || paymentStatus === 'in_process') {
        setStatus('pending');
        setMessage('Tu pago está siendo procesado. Te notificaremos cuando se confirme.');
      } else {
        setStatus('error');
        setMessage('El pago no pudo ser procesado. Por favor, intenta nuevamente.');
      }
    };

    verifyPayment();
  }, [searchParams]);

  const handleContinue = () => {
    if (status === 'success' || status === 'pending') {
      const externalReference = searchParams.get('external_reference') || paymentInfo?.external_reference;
      if (externalReference) {
        navigate(`/mis-pedidos`);
      } else {
        navigate('/');
      }
    } else {
      navigate('/carrito');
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

  const getIcon = () => {
    switch (status) {
      case 'success':
        return <CheckCircleOutlineIcon sx={{ fontSize: 80, color: 'success.main', mb: 2 }} />;
      case 'pending':
        return <HourglassEmptyIcon sx={{ fontSize: 80, color: 'warning.main', mb: 2 }} />;
      default:
        return <ErrorOutlineIcon sx={{ fontSize: 80, color: 'error.main', mb: 2 }} />;
    }
  };

  const getTitle = () => {
    switch (status) {
      case 'success':
        return '¡Pago Exitoso!';
      case 'pending':
        return 'Pago Pendiente';
      default:
        return 'Error en el Pago';
    }
  };

  const getSeverity = () => {
    switch (status) {
      case 'success':
        return 'success';
      case 'pending':
        return 'warning';
      default:
        return 'error';
    }
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 4 }}>
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        {getIcon()}
        <Typography variant="h4" gutterBottom>
          {getTitle()}
        </Typography>

        <Alert severity={getSeverity() as 'success' | 'warning' | 'error'} sx={{ mt: 2, mb: 3 }}>
          {message}
        </Alert>

        {paymentInfo && (
          <Box sx={{ mb: 3, textAlign: 'left', bgcolor: 'grey.100', p: 2, borderRadius: 1 }}>
            <Typography variant="body2"><strong>ID de Pago:</strong> {paymentInfo.id}</Typography>
            {paymentInfo.amount && (
              <Typography variant="body2"><strong>Monto:</strong> ${paymentInfo.amount.toLocaleString('es-CL')}</Typography>
            )}
          </Box>
        )}

        <Box sx={{ mt: 3 }}>
          <Button
            variant="contained"
            color="primary"
            onClick={handleContinue}
            fullWidth
          >
            {status === 'error' ? 'Volver al Carrito' : 'Ver Mis Pedidos'}
          </Button>
        </Box>
      </Paper>
    </Container>
  );
};

export default MercadoPagoResult;
