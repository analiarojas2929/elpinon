/**
 * Configuración de Google Pay
 * 
 * Google Pay permite pagos rápidos y seguros usando tarjetas guardadas
 * en la cuenta de Google del usuario.
 */

export const GOOGLE_PAY_CONFIG = {
  // Ambiente: 'TEST' para pruebas, 'PRODUCTION' para producción
  environment: (process.env.REACT_APP_GPAY_ENV || 'TEST') as 'TEST' | 'PRODUCTION',
  
  // ID del comercio de Google Pay (obtener de Google Pay Console)
  merchantId: process.env.REACT_APP_GPAY_MERCHANT_ID || 'BCR2DN4T27C4VQ3P',
  
  // Nombre del comercio
  merchantName: process.env.REACT_APP_GPAY_MERCHANT_NAME || 'almacenlocal',
  
  // Gateway de pago (MercadoPago en este caso)
  gateway: 'mercadopago' as const,
  gatewayMerchantId: process.env.REACT_APP_MP_PUBLIC_KEY || 'APP_USR-cfbaafed-8414-4529-91d5-1965700f75ef',
  
  // Métodos de pago permitidos
  allowedCardNetworks: ['MASTERCARD', 'VISA', 'AMEX'],
  allowedCardAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
  
  // Configuración de país y moneda
  countryCode: 'CL',
  currencyCode: 'CLP',
  
  // Versión de la API de Google Pay
  apiVersion: 2,
  apiVersionMinor: 0,
};

/**
 * Configuración base de Google Pay
 */
export const getBaseCardPaymentMethod = () => ({
  type: 'CARD' as const,
  parameters: {
    allowedAuthMethods: GOOGLE_PAY_CONFIG.allowedCardAuthMethods,
    allowedCardNetworks: GOOGLE_PAY_CONFIG.allowedCardNetworks,
  },
});

/**
 * Configuración del tokenization de Google Pay
 */
export const getCardPaymentMethod = () => ({
  ...getBaseCardPaymentMethod(),
  tokenizationSpecification: {
    type: 'PAYMENT_GATEWAY' as const,
    parameters: {
      gateway: GOOGLE_PAY_CONFIG.gateway,
      gatewayMerchantId: GOOGLE_PAY_CONFIG.gatewayMerchantId,
    },
  },
});

/**
 * Configuración de la transacción
 */
export const getTransactionInfo = (totalPrice: string) => ({
  countryCode: GOOGLE_PAY_CONFIG.countryCode,
  currencyCode: GOOGLE_PAY_CONFIG.currencyCode,
  totalPriceStatus: 'FINAL' as const,
  totalPrice: totalPrice,
});

/**
 * Información del comercio
 */
export const getMerchantInfo = () => ({
  merchantId: GOOGLE_PAY_CONFIG.merchantId,
  merchantName: GOOGLE_PAY_CONFIG.merchantName,
});

/**
 * Verifica si Google Pay está disponible
 */
export const isGooglePayAvailable = async (): Promise<boolean> => {
  if (typeof window === 'undefined' || !window.google) {
    return false;
  }
  
  try {
    const paymentsClient = new window.google.payments.api.PaymentsClient({
      environment: GOOGLE_PAY_CONFIG.environment,
    });
    
    const isReadyToPayRequest = {
      apiVersion: GOOGLE_PAY_CONFIG.apiVersion,
      apiVersionMinor: GOOGLE_PAY_CONFIG.apiVersionMinor,
      allowedPaymentMethods: [getBaseCardPaymentMethod()],
    };
    
    const response = await paymentsClient.isReadyToPay(isReadyToPayRequest);
    return response.result;
  } catch (error) {
    console.error('Error checking Google Pay availability:', error);
    return false;
  }
};
