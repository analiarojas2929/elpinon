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
import CreditCardIcon from '@mui/icons-material/CreditCard';
import ReceiptIcon from '@mui/icons-material/Receipt';
import HomeIcon from '@mui/icons-material/Home';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';

interface FlowResult {
  status: number;
  status_text: string;
  amount: number;
  flowOrder: string;
  commerceOrder: string;
  paymentMethod: string;
  payer: string;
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

const getPaymentMethodName = (method: string): string => {
  const methods: { [key: string]: string } = {
    '1': 'Webpay',
    '2': 'Servipag',
    '3': 'Multicaja',
    '4': 'Onepay',
    '5': 'Cryptocompra',
    '8': 'Mach',
    '9': 'Khipu',
    '10': 'Fpay',
    '11': 'Chek',
    '15': 'Flow',
  };
  return methods[method] || `Método ${method}`;
};

const getStatusInfo = (status: number): { text: string; color: 'success' | 'warning' | 'error' } => {
  switch (status) {
    case 1:
      return { text: 'Pendiente', color: 'warning' };
    case 2:
      return { text: 'Pagado', color: 'success' };
    case 3:
      return { text: 'Rechazado', color: 'error' };
    case 4:
      return { text: 'Anulado', color: 'error' };
    default:
      return { text: 'Desconocido', color: 'warning' };
  }
};

const FlowResult: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<'success' | 'pending' | 'error' | null>(null);
  const [message, setMessage] = useState('');
  const [paymentInfo, setPaymentInfo] = useState<FlowResult | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    const verifyPayment = async () => {
      // Obtener el order_id guardado
      const orderId = localStorage.getItem('flow_order_id');
      
      // Si no hay orderId, mostrar mensaje de espera
      if (!orderId) {
        setStatus('pending');
        setMessage('Tu pago está siendo procesado. Revisa tu correo o la sección "Mis Pedidos" en unos minutos.');
        setLoading(false);
        
        // Limpiar carrito de todas formas
        clearCart();
        localStorage.removeItem('flow_token');
        
        // Iniciar countdown y redirigir a "Mis Pedidos" después de 5 segundos
        setCountdown(5);
        setTimeout(() => {
          navigate('/mi-cuenta/pedidos');
        }, 5000);
        
        return;
      }

      console.log('✅ Flow procesando pago para pedido:', orderId);

      try {
        // Esperar 3 segundos para dar tiempo al webhook
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        // Verificar el estado del pedido
        try {
          const pedidoResponse = await api.get(`/pedidos/pedidos-online/${orderId}/`);
          console.log('📦 Estado del pedido:', pedidoResponse.data);
          
          if (pedidoResponse.data.pagado) {
            setStatus('success');
            setMessage('¡Pago confirmado! Tu pedido está siendo preparado.');
            setPaymentInfo({
              status: 2,
              status_text: 'Pago aprobado',
              amount: pedidoResponse.data.total,
              flowOrder: pedidoResponse.data.referencia_pago || '0',
              commerceOrder: String(orderId),
              paymentMethod: '1',
              payer: '',
            });
            
            // Iniciar countdown y redirigir automáticamente después de 5 segundos
            setCountdown(5);
            setTimeout(() => {
              navigate('/mi-cuenta/pedidos');
            }, 5000);
            
          } else if (pedidoResponse.data.estado_pago === 'procesando') {
            setStatus('pending');
            setMessage('Tu pago está siendo procesado. Te enviaremos un correo cuando se confirme.');
            setPaymentInfo({
              status: 1,
              status_text: 'Procesando',
              amount: pedidoResponse.data.total,
              flowOrder: '0',
              commerceOrder: String(orderId),
              paymentMethod: '1',
              payer: '',
            });
            
            // Iniciar countdown y redirigir a "Mis Pedidos" después de 8 segundos
            setCountdown(8);
            setTimeout(() => {
              navigate('/mi-cuenta/pedidos');
            }, 8000);
            
          } else {
            setStatus('success');
            setMessage('Tu pedido ha sido registrado. Revisa tu correo para más detalles.');
            setPaymentInfo({
              status: 2,
              status_text: 'Registrado',
              amount: pedidoResponse.data.total,
              flowOrder: '0',
              commerceOrder: String(orderId),
              paymentMethod: '1',
              payer: '',
            });
            
            // Iniciar countdown y redirigir automáticamente después de 5 segundos
            setCountdown(5);
            setTimeout(() => {
              navigate('/mi-cuenta/pedidos');
            }, 5000);
          }
        } catch (err) {
          console.log('⚠️ No se pudo verificar estado del pedido:', err);
          // Asumir que el pago se procesó correctamente
          setStatus('pending');
          setMessage('Tu pago está siendo procesado. Te notificaremos por correo cuando se confirme.');
          setPaymentInfo({
            status: 1,
            status_text: 'Procesando',
            amount: 0,
            flowOrder: '0',
            commerceOrder: String(orderId),
            paymentMethod: '1',
            payer: '',
          });
        }
        
        // Limpiar carrito y localStorage
        clearCart();
        localStorage.removeItem('flow_token');
        localStorage.removeItem('flow_order_id');
        
      } catch (error: any) {
        console.error('❌ Error inesperado en verificación:', error);
        console.error('Detalle del error:', {
          name: error.name,
          message: error.message,
          response: error.response?.data,
          status: error.response?.status
        });
        
        // Mostrar mensaje más específico según el tipo de error
        if (error.response?.status === 404) {
          setStatus('error');
          setMessage('No se encontró información del pedido. Por favor contacta a soporte.');
        } else if (error.response?.status === 403) {
          setStatus('error');
          setMessage('No tienes permiso para verificar este pedido.');
        } else if (error.response?.status >= 500) {
          setStatus('error');
          setMessage('Error del servidor al verificar el pago. Por favor intenta nuevamente en unos minutos.');
        } else {
          setStatus('pending');
          setMessage('Tu pago está siendo verificado. Revisa tu correo para más detalles.');
        }
      } finally {
        setLoading(false);
      }
    };

    verifyPayment();
  }, [searchParams, clearCart, navigate]);

  // Countdown effect
  useEffect(() => {
    if (countdown !== null && countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleGoHome = () => {
    navigate('/');
  };

  const handleViewOrders = () => {
    navigate('/mi-cuenta/pedidos');
  };

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ py: 8, textAlign: 'center' }}>
        <CircularProgress size={60} sx={{ color: '#00D1B2' }} />
        <Typography variant="h6" sx={{ mt: 3, color: '#666' }}>
          Verificando tu pago con Flow...
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Por favor, espera un momento mientras confirmamos tu transacción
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
          <CreditCardIcon sx={{ color: '#00D1B2', fontSize: 28 }} />
          <Typography variant="h6" sx={{ fontWeight: 600, color: '#333' }}>
            Flow.cl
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
                  Detalles del Pago
                </Typography>
              </Box>
              
              <Divider sx={{ mb: 2 }} />
              
              <Box sx={{ textAlign: 'left' }}>
                {paymentInfo.commerceOrder && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                    <Typography variant="body2" color="text.secondary">Pedido:</Typography>
                    <Typography variant="body2" fontWeight={600}>
                      #{paymentInfo.commerceOrder}
                    </Typography>
                  </Box>
                )}

                {paymentInfo.flowOrder && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                    <Typography variant="body2" color="text.secondary">Orden Flow:</Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {paymentInfo.flowOrder}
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
                
                {paymentInfo.paymentMethod && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                    <Typography variant="body2" color="text.secondary">Método:</Typography>
                    <Chip 
                      label={getPaymentMethodName(paymentInfo.paymentMethod)} 
                      size="small" 
                      sx={{ bgcolor: '#00D1B2', color: 'white' }}
                    />
                  </Box>
                )}

                {paymentInfo.status && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">Estado:</Typography>
                    <Chip 
                      label={getStatusInfo(paymentInfo.status).text}
                      size="small"
                      color={getStatusInfo(paymentInfo.status).color}
                    />
                  </Box>
                )}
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
          <>
            <Alert severity="warning" sx={{ mb: 2, textAlign: 'left', borderRadius: '12px' }}>
              <Typography variant="body2">
                El pago está siendo procesado. Te enviaremos un correo cuando se confirme.
              </Typography>
            </Alert>
            <Button
              variant="outlined"
              size="small"
              color="warning"
              onClick={async () => {
                const flowOrderId = localStorage.getItem('flow_order_id');
                const flowToken = localStorage.getItem('flow_token');
                
                if (!flowOrderId) {
                  alert('No se encontró información del pedido');
                  return;
                }

                try {
                  setLoading(true);
                  console.log('🔄 Verificando manualmente el pedido...');
                  
                  // Llamar al endpoint de verificación manual
                  const response = await api.get(`/pagos/flow/verificar-pedido/${flowOrderId}/`, {
                    params: flowToken ? { token: flowToken } : {}
                  });
                  
                  console.log('✅ Resultado de verificación:', response.data);
                  
                  // Actualizar el estado según la respuesta
                  const estado = response.data.estado_pago_actual;
                  
                  if (estado === 'aprobado' || response.data.flow_status === 2) {
                    setStatus('success');
                    setMessage('¡Tu pago ha sido procesado exitosamente!');
                    clearCart();
                    localStorage.removeItem('flow_token');
                    localStorage.removeItem('flow_order_id');
                  } else if (estado === 'rechazado' || response.data.flow_status === 3) {
                    setStatus('error');
                    setMessage('El pago fue rechazado. Por favor intenta nuevamente.');
                  } else if (estado === 'cancelado' || response.data.flow_status === 4) {
                    setStatus('error');
                    setMessage('El pago fue cancelado.');
                  } else {
                    alert('El pago aún está pendiente. Por favor espera unos minutos.');
                  }
                } catch (error: any) {
                  console.error('❌ Error verificando pago:', error);
                  alert('Error al verificar el pago. Por favor intenta nuevamente.');
                } finally {
                  setLoading(false);
                }
              }}
              sx={{ mb: 2, borderRadius: '8px' }}
            >
              🔄 Verificar Estado del Pago Ahora
            </Button>
          </>
        )}

        {/* Botones de acción */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {/* Mensaje de redirección automática */}
          {countdown !== null && countdown > 0 && (
            <Alert severity="info" sx={{ borderRadius: '12px' }}>
              <Typography variant="body2">
                Serás redirigido a "Mis Pedidos" en <strong>{countdown}</strong> segundo{countdown !== 1 ? 's' : ''}...
              </Typography>
            </Alert>
          )}
          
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
                  background: 'linear-gradient(135deg, #00D1B2 0%, #00B89C 100%)',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: '1rem',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #00B89C 0%, #009B84 100%)',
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
                  borderColor: '#00D1B2',
                  color: '#00D1B2',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: '1rem',
                  '&:hover': {
                    borderColor: '#00B89C',
                    bgcolor: 'rgba(0, 209, 178, 0.05)',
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
                  background: 'linear-gradient(135deg, #00D1B2 0%, #00B89C 100%)',
                  fontWeight: 600,
                  textTransform: 'none',
                  fontSize: '1rem',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #00B89C 0%, #009B84 100%)',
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
            bgcolor: '#00D1B2',
            color: 'white',
            px: 1.5,
            py: 0.5,
            borderRadius: '4px',
            fontWeight: 'bold',
            fontSize: '0.75rem'
          }}>
            Flow.cl
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

export default FlowResult;
