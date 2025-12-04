import React, { useState } from 'react';
import { Button, CircularProgress, Alert, Box, Typography } from '@mui/material';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import SecurityIcon from '@mui/icons-material/Security';
import { CartItem } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';

interface KhipuButtonProps {
  amount: number;
  items: CartItem[];
  disabled?: boolean;
  onBeforePayment?: () => Promise<string | number>;
  onError?: (error: string) => void;
  onSuccess?: () => void;
}

const KhipuButton: React.FC<KhipuButtonProps> = ({
  amount,
  items,
  disabled = false,
  onBeforePayment,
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

    setLoading(true);
    setError(null);
    
    try {
      // Crear el pedido antes de iniciar el pago
      let orderId: string | number | undefined;
      if (onBeforePayment) {
        orderId = await onBeforePayment();
        console.log('📝 Pedido creado para Khipu:', orderId);
      }

      // Preparar descripción del pedido
      const subject = `Pedido #${orderId} - El Piñón`;
      
      // Llamar al backend para crear el pago en Khipu
      const response = await api.post('/pagos/khipu/crear/', {
        amount: Math.round(amount),
        subject: subject,
        order_id: orderId,
        payer_email: user.email,
        return_url: `${window.location.origin}/checkout/khipu/resultado`,
        cancel_url: `${window.location.origin}/checkout`,
      });

      console.log('✅ Pago Khipu creado:', response.data);

      // Redirigir al formulario de pago de Khipu
      if (response.data.payment_url) {
        // Guardar datos en localStorage para recuperar después
        localStorage.setItem('khipu_payment_id', response.data.payment_id);
        localStorage.setItem('khipu_order_id', String(orderId));
        
        // Redirigir a Khipu
        window.location.href = response.data.payment_url;
      } else {
        throw new Error('No se recibió la URL de pago de Khipu');
      }
      
    } catch (error: any) {
      console.error('Error al procesar pago Khipu:', error);
      const errorMsg = error.response?.data?.error || error.message || 'Error al procesar el pago con Khipu';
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
        startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <AccountBalanceIcon />}
        sx={{
          background: 'linear-gradient(135deg, #8347AD 0%, #A855F7 100%)',
          color: 'white',
          py: 1.5,
          fontWeight: 700,
          fontSize: '1.1rem',
          textTransform: 'none',
          boxShadow: '0 4px 12px rgba(131, 71, 173, 0.3)',
          borderRadius: '12px',
          '&:hover': {
            background: 'linear-gradient(135deg, #6B2D99 0%, #8347AD 100%)',
            boxShadow: '0 6px 16px rgba(131, 71, 173, 0.4)',
            transform: 'translateY(-2px)',
          },
          '&:disabled': {
            background: '#cccccc',
            color: '#666666',
          },
          transition: 'all 0.3s ease'
        }}
      >
        {loading ? 'Procesando...' : 'Pagar con Khipu'}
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
          bgcolor: '#f3e8ff',
          borderRadius: '10px',
          border: '1px solid #e9d5ff'
        }}
      >
        <SecurityIcon sx={{ color: '#8347AD', fontSize: 20 }} />
        <Typography variant="caption" sx={{ color: '#666' }}>
          Transferencia bancaria segura - Todos los bancos chilenos
        </Typography>
      </Box>

      {/* Logos de bancos */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        gap: 1, 
        mt: 2,
        flexWrap: 'wrap'
      }}>
        {/* Banco Estado */}
        <Box sx={{
          px: 1.5,
          py: 0.5,
          borderRadius: '4px',
          bgcolor: '#1E3A8A',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '0.6rem'
        }}>
          BancoEstado
        </Box>
        {/* Banco de Chile */}
        <Box sx={{
          px: 1.5,
          py: 0.5,
          borderRadius: '4px',
          bgcolor: '#DC2626',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '0.6rem'
        }}>
          Bco Chile
        </Box>
        {/* Santander */}
        <Box sx={{
          px: 1.5,
          py: 0.5,
          borderRadius: '4px',
          bgcolor: '#EF4444',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '0.6rem'
        }}>
          Santander
        </Box>
        {/* BCI */}
        <Box sx={{
          px: 1.5,
          py: 0.5,
          borderRadius: '4px',
          bgcolor: '#1D4ED8',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '0.6rem'
        }}>
          BCI
        </Box>
        {/* Más bancos */}
        <Box sx={{
          px: 1.5,
          py: 0.5,
          borderRadius: '4px',
          bgcolor: '#6B7280',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '0.6rem'
        }}>
          + Bancos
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
        Sin necesidad de tarjeta • Pago directo desde tu cuenta bancaria
      </Typography>
    </Box>
  );
};

export default KhipuButton;
