import React, { useState, useEffect } from 'react';
import { Button, CircularProgress, Alert, Box, Typography } from '@mui/material';
import GoogleIcon from '@mui/icons-material/Google';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { CartItem } from '../../context/CartContext';
import { useAuth } from '../../hooks/useAuth';

// Importar tipos de Google Pay
import '../../types/google-pay.d';

interface GooglePayButtonProps {
  orderId: string;
  amount: number;
  items: CartItem[];
  disabled?: boolean;
  onError?: (error: string) => void;
  onSuccess?: (paymentData: any) => void;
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
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const { user } = useAuth();

  // Verificar disponibilidad de Google Pay al montar
  useEffect(() => {
    const checkAvailability = async () => {
      try {
        // Cargar el script de Google Pay si no está cargado
        if (!window.google?.payments?.api) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://pay.google.com/gp/p/js/pay.js';
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('No se pudo cargar Google Pay'));
            document.body.appendChild(script);
          });
          await new Promise(resolve => setTimeout(resolve, 500));
        }

        if (!window.google?.payments?.api) {
          setIsAvailable(false);
          return;
        }

        const paymentsClient = new window.google.payments.api.PaymentsClient({
          environment: 'TEST' // Cambiar a 'PRODUCTION' en producción
        });

        const isReadyToPayRequest = {
          apiVersion: 2,
          apiVersionMinor: 0,
          allowedPaymentMethods: [{
            type: 'CARD' as const,
            parameters: {
              allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'] as ('PAN_ONLY' | 'CRYPTOGRAM_3DS')[],
              allowedCardNetworks: ['VISA', 'MASTERCARD', 'AMEX'] as ('VISA' | 'MASTERCARD' | 'AMEX')[]
            }
          }]
        };

        const response = await paymentsClient.isReadyToPay(isReadyToPayRequest);
        setIsAvailable(response.result);
      } catch (err) {
        console.warn('Google Pay no disponible:', err);
        setIsAvailable(false);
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

    if (!isAvailable) {
      setError('Google Pay no está disponible en este dispositivo');
      if (onError) onError('Google Pay no está disponible en este dispositivo');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      console.log('📋 [GOOGLE PAY] Procesando pago para pedido:', orderId);
      console.log('💰 [GOOGLE PAY] Monto:', amount);
      
      const paymentsClient = new window.google.payments.api.PaymentsClient({
        environment: 'TEST' // Cambiar a 'PRODUCTION' en producción
      });

      const paymentDataRequest = {
        apiVersion: 2,
        apiVersionMinor: 0,
        allowedPaymentMethods: [{
          type: 'CARD' as const,
          parameters: {
            allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'] as ('PAN_ONLY' | 'CRYPTOGRAM_3DS')[],
            allowedCardNetworks: ['VISA', 'MASTERCARD', 'AMEX'] as ('VISA' | 'MASTERCARD' | 'AMEX')[]
          },
          tokenizationSpecification: {
            type: 'PAYMENT_GATEWAY' as const,
            parameters: {
              gateway: 'example', // En producción: tu gateway real
              gatewayMerchantId: 'exampleMerchantId'
            }
          }
        }],
        merchantInfo: {
          merchantId: 'BCR2DN4T5U7PBLZF', // ID de comerciante de Google
          merchantName: 'El Piñón - Abarrotes'
        },
        transactionInfo: {
          totalPriceStatus: 'FINAL' as const,
          totalPriceLabel: 'Total',
          totalPrice: amount.toString(),
          currencyCode: 'CLP',
          countryCode: 'CL'
        },
        emailRequired: true
      };

      const paymentData = await paymentsClient.loadPaymentData(paymentDataRequest);
      
      console.log('✅ [GOOGLE PAY] Pago autorizado:', paymentData);
      
      // Procesar el pago en el backend
      // TODO: Enviar paymentData.paymentMethodData.tokenizationData.token al backend
      
      if (onSuccess) {
        onSuccess(paymentData);
      }
      
    } catch (error: any) {
      console.error('❌ [GOOGLE PAY] Error:', error);
      
      if (error.statusCode === 'CANCELED') {
        setError('Pago cancelado');
      } else {
        const errorMsg = error.message || 'Error al procesar el pago con Google Pay';
        setError(errorMsg);
        if (onError) {
          onError(errorMsg);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  // Si Google Pay no está disponible, no mostrar el botón
  if (isAvailable === false) {
    return null;
  }

  // Mientras se verifica disponibilidad
  if (isAvailable === null) {
    return (
      <Box sx={{ textAlign: 'center', py: 1 }}>
        <CircularProgress size={20} />
        <Typography variant="caption" display="block" color="textSecondary">
          Verificando Google Pay...
        </Typography>
      </Box>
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
        <CheckCircleIcon sx={{ fontSize: 16, color: '#34A853' }} />
        <span>Pago rápido y seguro con Google</span>
      </Box>
    </Box>
  );
};

export default GooglePayButton;
