import React, { useState, useEffect } from 'react';
import { Button, CircularProgress, Alert, Box } from '@mui/material';
import GoogleIcon from '@mui/icons-material/Google';
import { 
  createGooglePayTransaction,
  processGooglePayPayment,
  createPaymentsClient,
  getPaymentDataRequest,
  checkGooglePayAvailability,
} from '../../services/googlepay-service';
import { CartItem } from '../../context/CartContext';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';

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
  const [isAvailable, setIsAvailable] = useState(false);
  const [checking, setChecking] = useState(true);
  const { user } = useFirebaseAuth();

  useEffect(() => {
    const checkAvailability = async () => {
      try {
        console.log('Verificando disponibilidad de Google Pay...');
        console.log('window.google disponible:', !!window.google);
        
        const available = await checkGooglePayAvailability();
        console.log('Google Pay disponible:', available);
        setIsAvailable(available);
      } catch (err) {
        console.error('Error checking Google Pay availability:', err);
        setIsAvailable(false);
      } finally {
        setChecking(false);
      }
    };

    checkAvailability();
  }, []);

  const handlePayment = async () => {
    if (!user) {
      setError('Debes iniciar sesión para realizar el pago');
      if (onError) onError('Debes iniciar sesión para realizar el pago');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      // Preparar datos de productos
      const productos = items.map(item => ({
        nombre: item.product.nombre_producto,
        cantidad: item.quantity,
        precio: item.product.precio,
        total: item.product.precio * item.quantity,
        imagen_url: item.product.url_imagen || ''
      }));
      
      // Crear transacción en Firestore
      const transaccionId = await createGooglePayTransaction({
        orden_id: orderId,
        monto: amount,
        productos: productos,
        usuario_id: user.uid,
        usuario_email: user.email || ''
      });
      
      console.log('Transacción creada en Firestore:', transaccionId);
      
      // Mostrar diálogo de Google Pay
      const paymentsClient = createPaymentsClient();
      const paymentDataRequest = getPaymentDataRequest(amount);
      
      console.log('Mostrando diálogo de Google Pay...');
      
      const paymentData = await paymentsClient.loadPaymentData(paymentDataRequest);
      
      console.log('Pago completado con Google Pay:', paymentData);
      
      // Procesar el token de pago
      const result = await processGooglePayPayment(paymentData, transaccionId);
      
      if (result.success) {
        console.log('Pago procesado exitosamente');
        
        if (onSuccess) {
          onSuccess();
        }
        
        // Redirigir a página de éxito
        window.location.href = '/checkout/success?payment_id=' + transaccionId + '&status=approved&method=google_pay';
      } else {
        throw new Error(result.error || 'Error al procesar el pago');
      }
      
    } catch (error: any) {
      console.error('Error processing Google Pay payment:', error);
      
      // Si el usuario cancela, no mostrar error
      if (error.statusCode === 'CANCELED') {
        console.log('Usuario canceló el pago de Google Pay');
        setLoading(false);
        return;
      }
      
      const errorMsg = error.message || 'Error al procesar el pago con Google Pay';
      setError(errorMsg);
      if (onError) {
        onError(errorMsg);
      }
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
        <CircularProgress size={24} />
        <span style={{ marginLeft: 8 }}>Verificando Google Pay...</span>
      </Box>
    );
  }

  if (!isAvailable) {
    console.log('Google Pay NO disponible - mostrando mensaje');
    return (
      <Alert severity="info" sx={{ my: 2 }}>
        Google Pay no está disponible en este navegador. Por favor usa MercadoPago.
      </Alert>
    );
  }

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
          background: 'linear-gradient(135deg, #4285F4 0%, #34A853 50%, #FBBC05 75%, #EA4335 100%)',
          color: 'white',
          py: 1.5,
          fontWeight: 700,
          fontSize: '1.1rem',
          textTransform: 'none',
          boxShadow: '0 4px 12px rgba(66, 133, 244, 0.3)',
          '&:hover': {
            background: 'linear-gradient(135deg, #3367D6 0%, #2D8E4B 50%, #E9AB05 75%, #D33B2C 100%)',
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
        <GoogleIcon sx={{ fontSize: 18 }} />
        <span>Pago rápido y seguro</span>
      </Box>
    </Box>
  );
};

export default GooglePayButton;
