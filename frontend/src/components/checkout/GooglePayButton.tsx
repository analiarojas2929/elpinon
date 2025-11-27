import React, { useState } from 'react';
import { Button, CircularProgress, Alert, Box } from '@mui/material';
import GoogleIcon from '@mui/icons-material/Google';
import { CartItem } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';

interface GooglePayButtonProps {
  orderId: string;
  amount: number;
  items: CartItem[];
  disabled?: boolean;
  onError?: (error: string) => void;
  onSuccess?: () => void;
}

const GooglePayButton: React.FC<GooglePayButtonProps> = ({
  orderId,
  amount,
  items,
  disabled = false,
  onError,
  onSuccess,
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
      // TODO: Implementar integración con Google Pay usando Django backend
      console.log('📋 Procesando pago con Google Pay para pedido:', orderId);
      console.log('💰 Monto:', amount);
      console.log('🛒 Items:', items);
      
      setError('La integración con Google Pay está en desarrollo');
      if (onError) onError('La integración con Google Pay está en desarrollo');
      
    } catch (error: any) {
      console.error('Error processing Google Pay payment:', error);
      const errorMsg = error.message || 'Error al procesar el pago con Google Pay';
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
        startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <GoogleIcon />}
        sx={{
          background: 'linear-gradient(135deg, #4285F4 0%, #34A853 100%)',
          color: 'white',
          py: 1.5,
          fontWeight: 700,
          fontSize: '1.1rem',
          textTransform: 'none',
          boxShadow: '0 4px 12px rgba(66, 133, 244, 0.3)',
          '&:hover': {
            background: 'linear-gradient(135deg, #3367D6 0%, #2D8E47 100%)',
            boxShadow: '0 6px 16px rgba(66, 133, 244, 0.4)',
            transform: 'translateY(-2px)',
          },
          '&:disabled': {
            background: '#cccccc',
            color: '#666666',
          },
          transition: 'all 0.3s ease'
        }}
      >
        {loading ? 'Procesando pago...' : 'Pagar con Google Pay'}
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
        <span>Pago rápido y seguro con Google</span>
      </Box>
    </Box>
  );
};

export default GooglePayButton;
