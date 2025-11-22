import React, { useState } from 'react';
import { Button, CircularProgress, Alert, Box } from '@mui/material';
import PaymentIcon from '@mui/icons-material/Payment';
import { createMercadoPagoTransaction, createMercadoPagoPreference } from '../../services/mercadopago-service';
import { CartItem } from '../../context/CartContext';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';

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
  const { user } = useFirebaseAuth();

  const handlePayment = async () => {
    if (!user) {
      setError('Debes iniciar sesión para realizar el pago');
      if (onError) onError('Debes iniciar sesión para realizar el pago');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      // Obtener datos del usuario desde Firebase
      const userDocRef = doc(db, 'usuarios', user.uid);
      const userDoc = await getDoc(userDocRef);
      const userData = userDoc.exists() ? userDoc.data() : null;

      console.log('📋 Datos del usuario desde Firebase:', userData);

      // Preparar datos de productos
      const productos = items.map(item => ({
        nombre: item.product.nombre_producto,
        cantidad: item.quantity,
        precio: item.product.precio,
        total: item.product.precio * item.quantity,
        imagen_url: item.product.url_imagen || ''
      }));
      
      // Crear transacción en Firestore
      const transaccionId = await createMercadoPagoTransaction({
        orden_id: orderId,
        monto: amount,
        productos: productos,
        usuario_id: user.uid,
        usuario_email: user.email || ''
      });
      
      console.log('Transacción creada en Firestore:', transaccionId);
      
      // Preparar items para MercadoPago
      const mpItems = items.map(item => ({
        title: item.product.nombre_producto,
        quantity: item.quantity,
        unit_price: item.product.precio,
        picture_url: item.product.url_imagen || undefined,
      }));

      // Extraer teléfono del usuario (formato: "+56 9 4927 5045")
      const telefono = userData?.telefono || '+56912345678';
      const telefonoLimpio = telefono.replace(/\s/g, '').replace('+56', ''); // Remover espacios y +56
      
      // Extraer RUT si está disponible
      const rut = userData?.rut || '11111111-1';
      
      // Crear preferencia en MercadoPago con datos completos del usuario
      const { initPoint } = await createMercadoPagoPreference(
        transaccionId,
        mpItems,
        {
          email: user.email || userData?.correo_electronico || '',
          name: userData?.nombre_completo || user.displayName || 'Cliente',
          phone: telefonoLimpio,
          address: userData?.direccion || 'Dirección de envío',
          identification: {
            type: 'RUT',
            number: rut
          }
        },
        {
          success: `${window.location.origin}/checkout/success?transaccion_id=${transaccionId}`,
          failure: `${window.location.origin}/checkout/failure?transaccion_id=${transaccionId}`,
          pending: `${window.location.origin}/checkout/pending?transaccion_id=${transaccionId}`,
        }
      );
      
      console.log('Redirigiendo a MercadoPago:', initPoint);
      
      // Redirigir a la página de pago de MercadoPago
      window.location.href = initPoint;
      
    } catch (error: any) {
      console.error('Error processing MercadoPago payment:', error);
      const errorMsg = error.message || 'Error al procesar el pago con MercadoPago';
      setError(errorMsg);
      if (onError) {
        onError(errorMsg);
      }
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
