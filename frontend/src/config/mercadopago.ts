/**
 * Configuración de Mercado Pago
 */

export const MERCADOPAGO_CONFIG = {
  // Public Key para el frontend - PRODUCCIÓN ⚠️
  publicKey: process.env.REACT_APP_MP_PUBLIC_KEY || 'APP_USR-9b2df0cb-6ee2-498e-80b4-a27db98a9526',
  
  // Client ID - PRODUCCIÓN ⚠️
  clientId: process.env.REACT_APP_MP_CLIENT_ID || '3344321254971100',
  
  // Nota: El Access Token NO debe exponerse en el frontend. Las operaciones que requieren el token
  // (crear preferencias, obtener pagos, etc.) deben realizarse desde el backend seguro.
  
  // Configuración de preferencias
  preferences: {
    // URL de retorno después del pago
    backUrls: {
      success: `${window.location.origin}/checkout/success`,
      failure: `${window.location.origin}/checkout/failure`,
      pending: `${window.location.origin}/checkout/pending`,
    },
    // Auto retorno automático
    autoReturn: 'approved' as const,
  },
};

/**
 * Obtiene la Public Key de Mercado Pago
 */
export const getMercadoPagoPublicKey = () => {
  return MERCADOPAGO_CONFIG.publicKey;
};


// El Access Token ha sido eliminado y no debe exponerse en el frontend.
