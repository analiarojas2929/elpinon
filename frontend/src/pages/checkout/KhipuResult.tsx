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
  Card,
  CardContent,
  Chip,
  Divider,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import ReceiptIcon from '@mui/icons-material/Receipt';
import HomeIcon from '@mui/icons-material/Home';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';

interface KhipuResult {
  status: string;
  status_detail: string;
  amount: number;
  payment_id: string;
  transaction_id?: string;
  payer_email?: string;
  bank?: string;
  error?: string;
}

const formatPrice = (price: number | string): string => {
  const numPrice = typeof price === 'string' ? parseFloat(price) : price;
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(numPrice);
};

const KhipuResult: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<'success' | 'pending' | 'error' | null>(null);
  const [message, setMessage] = useState('');
  const [paymentInfo, setPaymentInfo] = useState<KhipuResult | null>(null);

  useEffect(() => {
    const verifyPayment = async () => {
      // Obtener payment_id de la URL o localStorage
      const paymentId = searchParams.get('payment_id') || localStorage.getItem('khipu_payment_id');
      const orderId = localStorage.getItem('khipu_order_id');

      if (!paymentId) {
        setStatus('error');
        setMessage('No se encontró información del pago.');
        setLoading(false);
        return;
      }

      try {
        // Verificar estado del pago con el backend
        const response = await api.get<KhipuResult>(`/pagos/khipu/verificar/${paymentId}/`);
        
        console.log('Khipu verify response:', response.data);
        setPaymentInfo(response.data);

        if (response.data.status === 'done' || response.data.status === 'completed') {
          setStatus('success');
          setMessage('¡Tu pago ha sido procesado exitosamente!');
          clearCart();
          // Limpiar localStorage
          localStorage.removeItem('khipu_payment_id');
          localStorage.removeItem('khipu_order_id');
        } else if (response.data.status === 'pending') {
          setStatus('pending');
          setMessage('Tu pago está siendo procesado. Te notificaremos cuando se confirme.');
        } else {
          setStatus('error');
          setMessage(response.data.status_detail || 'El pago no fue completado.');
        }
      } catch (error: any) {
        console.error('Error verificando pago Khipu:', error);
        setStatus('error');
        setMessage(error.response?.data?.error || 'Error al verificar el estado del pago.');
      } finally {
        setLoading(false);
      }
    };

    verifyPayment();
  }, [searchParams, clearCart]);

  const handleGoHome = () => {
    navigate('/');
  };

  const handleViewOrders = () => {
    navigate('/mi-cuenta/pedidos');
  };

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ py: 8, textAlign: 'center' }}>
        <CircularProgress size={60} sx={{ color: '#8347AD' }} />
        <Typography variant="h6" sx={{ mt: 3, color: '#666' }}>
          Verificando tu pago con Khipu...
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Por favor, espera un momento mientras confirmamos tu transferencia
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Paper 
        elevation={3} 
        sx={{ 
          p: 4, 
          textAlign: 'center',
          borderRadius: '16px',
          overflow: 'hidden'
        }}
      >
        {/* Header */}
        <Box sx={{ 
          mb: 3, 
          pb: 2, 
          borderBottom: '1px solid #eee',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1
        }}>
          <AccountBalanceIcon sx={{ color: '#8347AD', fontSize: 28 }} />
          <Typography variant="h6" sx={{ fontWeight: 600, color: '#333' }}>
            Khipu
          </Typography>
        </Box>

        {/* Ícono de estado */}
        <Box sx={{ mb: 3 }}>
          {status === 'success' && (
            <CheckCircleOutlineIcon sx={{ fontSize: 80, color: '#4caf50' }} />
          )}
          {status === 'pending' && (
            <HourglassEmptyIcon sx={{ fontSize: 80, color: '#ff9800' }} />
          )}
          {status === 'error' && (
            <ErrorOutlineIcon sx={{ fontSize: 80, color: '#f44336' }} />
          )}
        </Box>

        {/* Mensaje principal */}
        <Typography 
          variant="h5" 
          sx={{ 
            fontWeight: 700, 
            mb: 2,
            color: status === 'success' ? '#2e7d32' : status === 'error' ? '#c62828' : '#f57c00'
          }}
        >
          {status === 'success' && '¡Pago Exitoso!'}
          {status === 'pending' && 'Pago en Proceso'}
          {status === 'error' && 'Pago No Completado'}
        </Typography>

        <Alert 
          severity={status === 'success' ? 'success' : status === 'pending' ? 'warning' : 'error'}
          sx={{ mb: 3, borderRadius: '12px' }}
        >
          {message}
        </Alert>

        {/* Detalles del pago */}
        {paymentInfo && status === 'success' && (
          <Card sx={{ mb: 3, bgcolor: '#f8f9fa', borderRadius: '12px' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mb: 2 }}>
                <ReceiptIcon sx={{ mr: 1, color: '#666' }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Detalles de la Transferencia
                </Typography>
              </Box>
              
              <Divider sx={{ mb: 2 }} />
              
              <Box sx={{ textAlign: 'left' }}>
                {paymentInfo.payment_id && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                    <Typography variant="body2" color="text.secondary">ID Pago:</Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {paymentInfo.payment_id.substring(0, 12)}...
                    </Typography>
                  </Box>
                )}
                
                {paymentInfo.amount && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                    <Typography variant="body2" color="text.secondary">Monto:</Typography>
                    <Typography variant="body1" fontWeight={700} color="primary">
                      {formatPrice(paymentInfo.amount)}
                    </Typography>
                  </Box>
                )}
                
                {paymentInfo.bank && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                    <Typography variant="body2" color="text.secondary">Banco:</Typography>
                    <Chip 
                      label={paymentInfo.bank} 
                      size="small" 
                      sx={{ bgcolor: '#8347AD', color: 'white' }}
                    />
                  </Box>
                )}

                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">Método:</Typography>
                  <Typography variant="body2" fontWeight={600}>
                    Transferencia Bancaria
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Mensaje informativo */}
        {status === 'success' && (
          <Alert severity="info" sx={{ mb: 3, textAlign: 'left', borderRadius: '12px' }}>
            <Typography variant="body2">
              Recibirás un correo electrónico con los detalles de tu compra y el seguimiento de tu pedido.
            </Typography>
          </Alert>
        )}

        {status === 'pending' && (
          <Alert severity="warning" sx={{ mb: 3, textAlign: 'left', borderRadius: '12px' }}>
            <Typography variant="body2">
              Las transferencias pueden demorar unos minutos en confirmarse. Te enviaremos un correo cuando se acredite el pago.
            </Typography>
          </Alert>
        )}

        {/* Botones de acción */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {status === 'success' || status === 'pending' ? (
            <>
              <Button
                variant="contained"
                size="large"
                startIcon={<ShoppingBagIcon />}
                onClick={handleViewOrders}
                sx={{
                  py: 1.5,
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #8347AD 0%, #A855F7 100%)',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: '1rem',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #6B2D99 0%, #8347AD 100%)',
                  }
                }}
              >
                Ver Mis Pedidos
              </Button>
              <Button
                variant="outlined"
                size="large"
                startIcon={<HomeIcon />}
                onClick={handleGoHome}
                sx={{
                  py: 1.5,
                  borderRadius: '12px',
                  borderColor: '#8347AD',
                  color: '#8347AD',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: '1rem',
                  '&:hover': {
                    borderColor: '#6B2D99',
                    bgcolor: 'rgba(131, 71, 173, 0.05)',
                  }
                }}
              >
                Volver al Inicio
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="contained"
                size="large"
                onClick={() => navigate('/checkout')}
                sx={{
                  py: 1.5,
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #8347AD 0%, #A855F7 100%)',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: '1rem',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #6B2D99 0%, #8347AD 100%)',
                  }
                }}
              >
                Intentar Nuevamente
              </Button>
              <Button
                variant="outlined"
                size="large"
                startIcon={<HomeIcon />}
                onClick={handleGoHome}
                sx={{
                  py: 1.5,
                  borderRadius: '12px',
                  borderColor: '#666',
                  color: '#666',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: '1rem',
                }}
              >
                Volver al Inicio
              </Button>
            </>
          )}
        </Box>

        {/* Footer */}
        <Box sx={{ 
          mt: 4, 
          pt: 3, 
          borderTop: '1px solid #eee',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1,
          color: '#666'
        }}>
          <Typography variant="caption">
            Pago procesado de forma segura por
          </Typography>
          <Box sx={{
            bgcolor: '#8347AD',
            color: 'white',
            px: 1.5,
            py: 0.5,
            borderRadius: '4px',
            fontWeight: 'bold',
            fontSize: '0.75rem'
          }}>
            Khipu
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

export default KhipuResult;
