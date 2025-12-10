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

  useEffect(() => {
    const verifyPayment = async () => {
      // Flow envía el token en la URL
      const token = searchParams.get('token') || localStorage.getItem('flow_token');

      if (!token) {
        setStatus('error');
        setMessage('No se encontró información del pago.');
        setLoading(false);
        return;
      }

      try {
        // Verificar estado del pago con el backend
        const response = await api.post<FlowResult>('/pagos/flow/confirmar/', {
          token: token
        });
        
        console.log('Flow verify response:', response.data);
        setPaymentInfo(response.data);

        // Flow status: 1=pendiente, 2=pagado, 3=rechazado, 4=anulado
        if (response.data.status === 2) {
          setStatus('success');
          setMessage('¡Tu pago ha sido procesado exitosamente!');
          clearCart();
          localStorage.removeItem('flow_token');
          localStorage.removeItem('flow_order_id');
        } else if (response.data.status === 1) {
          setStatus('pending');
          setMessage('Tu pago está siendo procesado. Te notificaremos cuando se confirme.');
        } else {
          setStatus('error');
          setMessage(response.data.status_text || 'El pago no fue completado.');
        }
      } catch (error: any) {
        console.error('Error verificando pago Flow:', error);
        console.error('Error response:', error.response?.data);
        console.error('Error status:', error.response?.status);
        
        // Si el error es "No services available" (código 105), significa que el token ya fue usado
        // Esto pasa cuando el pago ya fue procesado por el webhook
        const errorData = error.response?.data || {};
        const errorMessage = errorData.error || errorData.message || '';
        const flowOrderId = localStorage.getItem('flow_order_id');
        
        console.log('Error message:', errorMessage);
        console.log('Flow Order ID:', flowOrderId);
        
        // "No services available" significa que el token ya fue usado
        // Esto es NORMAL - el webhook ya procesó el pago (o el token se consultó antes)
        if (errorMessage.includes('No services available') || errorMessage.includes('105')) {
          // Intentar obtener el estado del pedido directamente desde el backend
          if (flowOrderId) {
            try {
              const pedidoResponse = await api.get(`/pedidos/pedidos-online/${flowOrderId}/`);
              const pedido = pedidoResponse.data;
              
              console.log('📦 Pedido obtenido:', pedido);
              console.log('📦 Estado pago:', pedido.estado_pago);
              
              // Si el pedido está pendiente, intentar verificar manualmente con Flow
              if (pedido.estado_pago === 'pendiente') {
                console.log('⚠️ Pedido pendiente, intentando verificar manualmente con Flow...');
                
                const flowToken = localStorage.getItem('flow_token');
                if (flowToken) {
                  try {
                    // Llamar al endpoint de verificación manual que usa el token almacenado
                    const verifyResponse = await api.get(`/pagos/flow/verificar-pedido/${flowOrderId}/`, {
                      params: { token: flowToken }
                    });
                    
                    console.log('✅ Verificación manual exitosa:', verifyResponse.data);
                    
                    // Recargar el pedido actualizado
                    const updatedPedidoResponse = await api.get(`/pedidos/pedidos-online/${flowOrderId}/`);
                    const updatedPedido = updatedPedidoResponse.data;
                    
                    if (updatedPedido.estado_pago === 'aprobado' || updatedPedido.pagado) {
                      setStatus('success');
                      setMessage('¡Tu pago ha sido procesado exitosamente!');
                      clearCart();
                      localStorage.removeItem('flow_token');
                      localStorage.removeItem('flow_order_id');
                      return;
                    }
                  } catch (verifyError: any) {
                    console.error('Error en verificación manual:', verifyError);
                    // Continuar con la lógica normal
                  }
                }
                
                // Si aún está pendiente después de verificar
                setStatus('pending');
                setMessage('Tu pago está siendo procesado. Te notificaremos cuando se confirme.');
              } else if (pedido.estado_pago === 'aprobado' || pedido.pagado) {
                setStatus('success');
                setMessage('¡Tu pago ha sido procesado exitosamente!');
                clearCart();
                localStorage.removeItem('flow_token');
                localStorage.removeItem('flow_order_id');
              } else {
                setStatus('error');
                setMessage('El pago no pudo ser completado. Por favor contacta con soporte.');
              }
            } catch (pedidoError: any) {
              console.error('Error obteniendo pedido:', pedidoError);
              // Si no podemos obtener el pedido, asumir que está pendiente
              setStatus('pending');
              setMessage('Tu pago está siendo verificado. Revisa tu correo para más detalles.');
            }
          } else {
            // No tenemos el ID del pedido, mostrar como pendiente
            setStatus('pending');
            setMessage('Tu pago está siendo verificado. Revisa tu correo para confirmación.');
          }
          clearCart();
          localStorage.removeItem('flow_token');
          localStorage.removeItem('flow_order_id');
        } else if (error.response?.status === 400) {
          // Error 400 - mostrar mensaje específico
          setStatus('error');
          setMessage(`Error al verificar pago: ${errorMessage || 'Solicitud inválida'}`);
        } else {
          setStatus('error');
          setMessage(errorMessage || 'Error al verificar el estado del pago. Revisa tu correo para confirmar el estado.');
        }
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
          <Alert severity="warning" sx={{ mb: 3, textAlign: 'left', borderRadius: '12px' }}>
            <Typography variant="body2">
              El pago está siendo procesado. Te enviaremos un correo cuando se confirme.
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
