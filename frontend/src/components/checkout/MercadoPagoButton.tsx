import React, { useState } from 'react';
import { Button, CircularProgress, Alert, Box } from '@mui/material';
import PaymentIcon from '@mui/icons-material/Payment';
import { CartItem } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';

interface MercadoPagoButtonProps {
  amount: number;
  items: CartItem[];
  direccionId: number | null;
  disabled?: boolean;
  onError?: (error: string) => void;
  onSuccess?: (preferenceId: string) => void;
}

interface PreferenceResponse {
  preference_id: string;
  init_point: string;
  sandbox_init_point: string;
}

const MercadoPagoButton: React.FC<MercadoPagoButtonProps> = ({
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
      setError('Debes iniciar sesión para realizar el pago');
      if (onError) onError('Debes iniciar sesión para realizar el pago');
      return;
    }

    if (!direccionId) {
      setError('Debes seleccionar una dirección de envío');
      if (onError) onError('Debes seleccionar una dirección de envío');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      console.log('📋 Creando preferencia de pago MercadoPago');
      
      // Preparar items para MercadoPago
      const mpItems = items.map(item => ({
        title: item.product.nombre,
        quantity: item.quantity,
        unit_price: Math.round(item.product.precio_venta), // MercadoPago CLP usa enteros
      }));

      // Preparar datos del carrito para crear el pedido después
      const cartData = items.map(item => ({
        producto_id: item.product.id,
        cantidad: item.quantity,
        precio_unitario: item.product.precio_venta,
      }));

      // Guardar en localStorage para recuperar después del pago (necesario para localhost)
      localStorage.setItem('mercadopago_cart_data', JSON.stringify(cartData));
      localStorage.setItem('mercadopago_direccion_id', direccionId.toString());
      
      console.log('💾 Datos guardados en localStorage para recuperar después del pago');

      // Llamar al backend para crear la preferencia (NO crea pedido aún)
      const response = await api.post<PreferenceResponse>('/pagos/mercadopago/create_preference/', {
        items: mpItems,
        cart_data: cartData,
        direccion_id: direccionId,
        payer: {
          email: user.email,
          name: user.first_name || user.username,
        }
      });

      console.log('✅ Preferencia creada:', response.data);

      if (response.data.init_point) {
        // Redirigir al checkout de MercadoPago
        if (onSuccess) onSuccess(response.data.preference_id);
        window.location.href = response.data.init_point;
      } else {
        throw new Error('No se recibió URL de pago');
      }
      
    } catch (error: any) {
      console.error('Error processing MercadoPago payment:', error);
      const errorMsg = error.response?.data?.error || error.message || 'Error al procesar el pago con MercadoPago';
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
        {loading ? 'Procesando...' : 'Pagar con MercadoPago'}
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
