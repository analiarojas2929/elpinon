import React, { useState } from 'react';
import { Button, CircularProgress, Alert, Box, Typography } from '@mui/material';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import SecurityIcon from '@mui/icons-material/Security';
import { CartItem } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';

interface FlowButtonProps {
  amount: number;
  items: CartItem[];
  direccionId: number | null;
  disabled?: boolean;
  onError?: (error: string) => void;
  onSuccess?: () => void;
}

const FlowButton: React.FC<FlowButtonProps> = ({
  amount,
  items,
  direccionId,
  disabled = false,
  onError,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const handlePayment = async () => {
    if (!user) {
      const errorMsg = 'Debes iniciar sesión para realizar el pago';
      setError(errorMsg);
      if (onError) onError(errorMsg);
      return;
    }

    if (!direccionId) {
      const errorMsg = 'Debes seleccionar una dirección de envío';
      setError(errorMsg);
      if (onError) onError(errorMsg);
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      // IMPORTANTE: Limpiar localStorage de pagos anteriores
      localStorage.removeItem('flow_token');
      localStorage.removeItem('flow_order_id');
      
      console.log('📋 Creando pago Flow');

      // Preparar datos del carrito para crear el pedido después
      const cartData = items.map(item => ({
        producto_id: item.product.id,
        cantidad: item.quantity,
        precio_unitario: item.product.precio_venta,
      }));

      // Preparar descripción del pedido
      const subject = `Pedido El Piñón - ${items.length} productos`;
      
      // Llamar al backend para crear el pago en Flow (NO crea pedido aún)
      const response = await api.post('/pagos/flow/crear/', {
        amount: Math.round(amount),
        subject: subject,
        cart_data: cartData,
        direccion_id: direccionId,
        payer_email: user.email,
        return_url: `${window.location.origin}/checkout/flow/resultado`,
      });

      console.log('✅ Pago Flow creado:', response.data);

      // Redirigir al formulario de pago de Flow
      if (response.data.url && response.data.token) {
        // Guardar token en localStorage para recuperar después
        localStorage.setItem('flow_token', response.data.token);
        
        // Redirigir a Flow (GET con token)
        window.location.href = `${response.data.url}?token=${response.data.token}`;
      } else {
        throw new Error('No se recibió la URL de pago de Flow');
      }
      
    } catch (error: any) {
      console.error('Error al procesar pago Flow:', error);
      const errorMsg = error.response?.data?.error || error.message || 'Error al procesar el pago con Flow';
      setError(errorMsg);
      if (onError) {
        onError(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Button
        variant="contained"
        fullWidth
        size="large"
        onClick={handlePayment}
        disabled={loading || disabled}
        startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <CreditCardIcon />}
        sx={{
          background: 'linear-gradient(135deg, #00D1B2 0%, #00B89C 100%)',
          color: 'white',
          py: 1.5,
          fontWeight: 700,
          fontSize: '1.1rem',
          textTransform: 'none',
          boxShadow: '0 4px 12px rgba(0, 209, 178, 0.3)',
          borderRadius: '12px',
          '&:hover': {
            background: 'linear-gradient(135deg, #00B89C 0%, #009B84 100%)',
            boxShadow: '0 6px 16px rgba(0, 209, 178, 0.4)',
            transform: 'translateY(-2px)',
          },
          '&:disabled': {
            background: '#cccccc',
            color: '#666666',
          },
          transition: 'all 0.3s ease'
        }}
      >
        {loading ? 'Procesando...' : 'Pagar con Flow'}
      </Button>
      
      {error && (
        <Alert severity="error" sx={{ mt: 2, borderRadius: '10px' }}>
          {error}
        </Alert>
      )}
      
      <Box 
        sx={{ 
          mt: 2, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          gap: 1,
          p: 1.5,
          bgcolor: '#e6faf7',
          borderRadius: '10px',
          border: '1px solid #b3f0e8'
        }}
      >
        <SecurityIcon sx={{ color: '#00D1B2', fontSize: 20 }} />
        <Typography variant="caption" sx={{ color: '#666' }}>
          Pago seguro con Flow.cl - Todas las tarjetas
        </Typography>
      </Box>

      {/* Logos de métodos de pago */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        gap: 1, 
        mt: 2,
        flexWrap: 'wrap'
      }}>
        {/* Visa */}
        <Box sx={{
          width: 45,
          height: 28,
          borderRadius: '4px',
          bgcolor: '#1A1F71',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '0.6rem'
        }}>
          VISA
        </Box>
        {/* Mastercard */}
        <Box sx={{
          width: 45,
          height: 28,
          borderRadius: '4px',
          background: 'linear-gradient(135deg, #EB001B 0%, #F79E1B 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#EB001B', mr: '-3px' }} />
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#F79E1B' }} />
          </Box>
        </Box>
        {/* Redcompra */}
        <Box sx={{
          width: 45,
          height: 28,
          borderRadius: '4px',
          bgcolor: '#E31837',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '0.5rem'
        }}>
          Débito
        </Box>
        {/* Amex */}
        <Box sx={{
          width: 45,
          height: 28,
          borderRadius: '4px',
          bgcolor: '#006FCF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '0.55rem'
        }}>
          AMEX
        </Box>
        {/* Mach */}
        <Box sx={{
          width: 45,
          height: 28,
          borderRadius: '4px',
          bgcolor: '#FF6B00',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '0.55rem'
        }}>
          MACH
        </Box>
      </Box>

      {/* Información adicional */}
      <Typography 
        variant="caption" 
        sx={{ 
          display: 'block', 
          textAlign: 'center', 
          mt: 2, 
          color: '#888',
          fontSize: '0.7rem'
        }}
      >
        Tarjetas de crédito, débito, Mach, Fpay, Chek y más
      </Typography>
    </Box>
  );
};

export default FlowButton;
