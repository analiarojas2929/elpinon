/**
 * Configuración de Google Pay
 * 
 * Google Pay permite pagos rápidos y seguros usando tarjetas guardadas
 * en la cuenta de Google del usuario.
 */

// Claves de encriptación de Google Pay para verificar tokens
export const GOOGLE_PAY_ENCRYPTION_KEYS = {
  "keys": [
    {
      "keyValue": "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEIsFro6K+IUxRr4yFTOTO+kFCCEvHo7B9IOMLxah6c977oFzX/beObH4a9OfosMHmft3JJZ6B3xpjIb8kduK4/A==",
      "protocolVersion": "ECv1"
    },
    {
      "keyValue": "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEGnJ7Yo1sX9b4kr4Aa5uq58JRQfzD8bIJXw7WXaap/hVE+PnFxvjx4nVxt79SdRuUVeu++HZD0cGAv4IOznc96w==",
      "protocolVersion": "ECv2",
      "keyExpiration": "2154841200000"
    },
    {
      "keyValue": "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEGnJ7Yo1sX9b4kr4Aa5uq58JRQfzD8bIJXw7WXaap/hVE+PnFxvjx4nVxt79SdRuUVeu++HZD0cGAv4IOznc96w==",
      "protocolVersion": "ECv2SigningOnly",
      "keyExpiration": "2154841200000"
    }
  ]
};

export const GOOGLE_PAY_CONFIG = {
  // Ambiente: 'TEST' para pruebas, 'PRODUCTION' para producción
  environment: (process.env.REACT_APP_GPAY_ENV === 'PRODUCTION' ? 'PRODUCTION' : 'TEST') as 'TEST' | 'PRODUCTION',
  
  // ID del comercio de Google Pay
  merchantId: process.env.REACT_APP_GPAY_MERCHANT_ID || '',
  
  // Nombre del comercio
  merchantName: process.env.REACT_APP_GPAY_MERCHANT_NAME || 'El Piñón Minimarket',
  
  // Gateway de pago (MercadoPago en este caso)
  gateway: process.env.REACT_APP_GPAY_ENV === 'PRODUCTION' ? 'mercadopago' : 'example',
  gatewayMerchantId: process.env.REACT_APP_GPAY_ENV === 'PRODUCTION' 
    ? (process.env.REACT_APP_MP_CLIENT_ID || 'exampleGatewayMerchantId')
    : 'exampleGatewayMerchantId',
  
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
    allowedAuthMethods: GOOGLE_PAY_CONFIG.allowedCardAuthMethods as ('PAN_ONLY' | 'CRYPTOGRAM_3DS')[],
    allowedCardNetworks: GOOGLE_PAY_CONFIG.allowedCardNetworks as ('VISA' | 'MASTERCARD' | 'AMEX')[],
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
  // En modo TEST, merchantId puede estar vacío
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
