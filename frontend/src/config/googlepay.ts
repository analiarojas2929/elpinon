/**
 * Configuración de Google Pay
 * 
 * ============================================
 * PASOS PARA HABILITAR GOOGLE PAY EN PRODUCCIÓN
 * ============================================
 * 
 * 1. REGISTRARSE EN GOOGLE PAY BUSINESS CONSOLE:
 *    - Ve a: https://pay.google.com/business/console
 *    - Inicia sesión con la cuenta de Google del negocio
 *    - Crea un nuevo perfil de comerciante
 * 
 * 2. COMPLETAR LA INFORMACIÓN DEL NEGOCIO:
 *    - Nombre legal de la empresa
 *    - Dirección física
 *    - URL del sitio web
 *    - Descripción del negocio
 * 
 * 3. CREAR UNA INTEGRACIÓN WEB:
 *    - En el panel, ve a "Integrate" > "Web"
 *    - Selecciona "Payment Gateway" como método
 *    - Elige "MercadoPago" como gateway
 * 
 * 4. ENVIAR PARA REVISIÓN:
 *    - Google revisará tu integración
 *    - Normalmente toma 1-3 días hábiles
 *    - Te darán un Merchant ID (BCR2DN4XXXXXX)
 * 
 * 5. CONFIGURAR VARIABLES DE ENTORNO:
 *    En el archivo .env del frontend, agregar:
 *    
 *    REACT_APP_GPAY_ENV=PRODUCTION
 *    REACT_APP_GPAY_MERCHANT_ID=BCR2DN4XXXXXX
 *    REACT_APP_GPAY_MERCHANT_NAME=El Piñón Minimarket
 * 
 * 6. GATEWAY MERCADOPAGO:
 *    - Ya tienes MercadoPago configurado
 *    - El gatewayMerchantId es tu Client ID de MercadoPago
 *    - Asegúrate de tener REACT_APP_MP_CLIENT_ID configurado
 * 
 * DOCUMENTACIÓN OFICIAL:
 * - https://developers.google.com/pay/api/web/overview
 * - https://developers.google.com/pay/api/web/guides/test-and-deploy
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

// ============================================
// CONFIGURACIÓN PRINCIPAL
// ============================================

const isProduction = process.env.REACT_APP_GPAY_ENV === 'PRODUCTION';

export const GOOGLE_PAY_CONFIG = {
  // Ambiente: 'TEST' para pruebas, 'PRODUCTION' para producción
  environment: (isProduction ? 'PRODUCTION' : 'TEST') as 'TEST' | 'PRODUCTION',
  
  // ID del comercio de Google Pay (obligatorio en PRODUCTION)
  // Obtenido del Google Pay Business Console
  merchantId: process.env.REACT_APP_GPAY_MERCHANT_ID || '',
  
  // Nombre del comercio que verán los clientes
  merchantName: process.env.REACT_APP_GPAY_MERCHANT_NAME || 'El Piñón Minimarket',
  
  // Gateway de pago
  // En TEST: 'example' (para pruebas)
  // En PRODUCTION: 'mercadopago' (o tu gateway real)
  gateway: isProduction ? 'mercadopago' : 'example',
  
  // ID de comerciante en el gateway
  // En TEST: 'exampleGatewayMerchantId'
  // En PRODUCTION: Tu Client ID de MercadoPago
  gatewayMerchantId: isProduction 
    ? (process.env.REACT_APP_MP_CLIENT_ID || '')
    : 'exampleGatewayMerchantId',
  
  // Redes de tarjetas aceptadas
  allowedCardNetworks: ['MASTERCARD', 'VISA', 'AMEX'],
  
  // Métodos de autenticación
  // PAN_ONLY: Número de tarjeta manual
  // CRYPTOGRAM_3DS: Tarjetas guardadas con 3D Secure
  allowedCardAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
  
  // Configuración regional (Chile)
  countryCode: 'CL',
  currencyCode: 'CLP',
  
  // Versión de la API
  apiVersion: 2,
  apiVersionMinor: 0,
};

// Log de configuración en desarrollo
if (process.env.NODE_ENV === 'development') {
  console.log('🔧 [GOOGLE PAY] Configuración:', {
    environment: GOOGLE_PAY_CONFIG.environment,
    merchantId: GOOGLE_PAY_CONFIG.merchantId ? '✅ Configurado' : '❌ No configurado',
    gateway: GOOGLE_PAY_CONFIG.gateway,
    gatewayMerchantId: GOOGLE_PAY_CONFIG.gatewayMerchantId ? '✅ Configurado' : '❌ No configurado',
  });
  
  if (isProduction && !GOOGLE_PAY_CONFIG.merchantId) {
    console.warn('⚠️ [GOOGLE PAY] ADVERTENCIA: Estás en modo PRODUCTION pero falta REACT_APP_GPAY_MERCHANT_ID');
  }
}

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
  // merchantId es requerido en PRODUCTION, opcional en TEST
  ...(GOOGLE_PAY_CONFIG.merchantId && { merchantId: GOOGLE_PAY_CONFIG.merchantId }),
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
