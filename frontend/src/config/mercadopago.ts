/**
 * Configuración de Mercado Pago
 */

export const MERCADOPAGO_CONFIG = {
  // Public Key para el frontend - PRODUCCIÓN ⚠️
  publicKey: process.env.REACT_APP_MP_PUBLIC_KEY || 'APP_USR-7b42b948-ca55-4454-8dc9-6405ad25184a',
  
  // Access Token - PRODUCCIÓN ⚠️
  accessToken: process.env.REACT_APP_MP_ACCESS_TOKEN || 'APP_USR-8410397334151264-112013-b980b8c3491ae66128c1df0cc0f1f13d-238235729',
  
  // Client ID - PRODUCCIÓN ⚠️
  clientId: process.env.REACT_APP_MP_CLIENT_ID || '8410397334151264',
  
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
