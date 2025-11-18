/**
 * Configuración de Mercado Pago
 */

export const MERCADOPAGO_CONFIG = {
  // Public Key para el frontend
  publicKey: process.env.REACT_APP_MP_PUBLIC_KEY || 'APP_USR-cfbaafed-8414-4529-91d5-1965700f75ef',
  
  // Access Token (idealmente debería estar en el backend, pero para desarrollo rápido)
  accessToken: process.env.REACT_APP_MP_ACCESS_TOKEN || 'APP_USR-2220421534558545-110416-2716e35f4a37ae254cd065faaec56479-238235729',
  
  // Client ID
  clientId: '2220421534558545',
  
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

/**
 * Obtiene el Access Token de Mercado Pago
 */
export const getMercadoPagoAccessToken = () => {
  return MERCADOPAGO_CONFIG.accessToken;
};
