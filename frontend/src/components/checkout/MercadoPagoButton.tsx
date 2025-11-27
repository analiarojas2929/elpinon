import React, { useState } from 'react';
import { Button, CircularProgress, Alert, Box } from '@mui/material';
import PaymentIcon from '@mui/icons-material/Payment';
import { CartItem } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';

interface MercadoPagoButtonProps {
  orderId: string;
  amount: number;
  items: CartItem[];
  disabled?: boolean;
  onError?: (error: string) => void;
}

const MercadoPagoButton: React.FC<MercadoPagoButtonProps> = ({
  orderId,
  amount,
  items,
  disabled = false,
  onError
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const handlePayment = async () => {
    if (!user) {
      setError('Debes iniciar sesión para realizar el pago');
      if (onError) onError('Debes iniciar sesión para realizar el pago');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      // TODO: Implementar integración con MercadoPago usando Django backend
      console.log('📋 Procesando pago con MercadoPago para pedido:', orderId);
      console.log('💰 Monto:', amount);
      console.log('🛒 Items:', items);
      
      setError('La integración con MercadoPago está en desarrollo');
      if (onError) onError('La integración con MercadoPago está en desarrollo');
      
    } catch (error: any) {
      console.error('Error processing MercadoPago payment:', error);
      const errorMsg = error.message || 'Error al procesar el pago con MercadoPago';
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
        startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <PaymentIcon />}
        sx={{
          background: 'linear-gradient(135deg, #009EE3 0%, #0073BB 100%)',
          color: 'white',
          py: 1.5,
          fontWeight: 700,
          fontSize: '1.1rem',
          textTransform: 'none',
          boxShadow: '0 4px 12px rgba(0, 158, 227, 0.3)',
          '&:hover': {
            background: 'linear-gradient(135deg, #0073BB 0%, #005A8E 100%)',
            boxShadow: '0 6px 16px rgba(0, 158, 227, 0.4)',
            transform: 'translateY(-2px)',
          },
          '&:disabled': {
            background: '#cccccc',
            color: '#666666',
          },
          transition: 'all 0.3s ease'
        }}
      >
        {loading ? 'Procesando pago...' : 'Pagar con MercadoPago'}
      </Button>
      
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      
      <Box 
        sx={{ 
          mt: 1.5, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          gap: 1,
          opacity: 0.7,
          fontSize: '0.85rem'
        }}
      >
        <img 
          src="https://http2.mlstatic.com/storage/logos-api-admin/51b446b0-571c-11e8-9a2d-4b2bd7b1bf77-s.svg" 
          alt="MercadoPago" 
          style={{ height: '20px' }}
        />
        <span>Pago 100% seguro</span>
      </Box>
    </Box>
  );
};

export default MercadoPagoButton;
