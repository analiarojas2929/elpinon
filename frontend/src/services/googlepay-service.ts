import { db } from '../config/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import {
  GOOGLE_PAY_CONFIG,
  getCardPaymentMethod,
  getTransactionInfo,
  getMerchantInfo,
} from '../config/googlepay';

export interface GooglePayTransaction {
  orden_id: string;
  monto: number;
  productos: any[];
  usuario_id: string;
  usuario_email: string;
}

export interface GooglePayTransactionData {
  orden_id: string;
  monto: number;
  productos: any[];
  usuario_id: string;
  usuario_email: string;
  estado: 'pending' | 'approved' | 'rejected' | 'cancelled';
  metodo_pago: 'google_pay';
  fecha_creacion: any;
  fecha_actualizacion?: any;
  fecha_aprobacion?: any;
  google_pay_token?: string;
}

/**
 * Crea una transacción de Google Pay en Firestore
 */
export const createGooglePayTransaction = async (
  transaction: GooglePayTransaction
): Promise<string> => {
  try {
    const transaccionData: GooglePayTransactionData = {
      ...transaction,
      estado: 'pending',
      metodo_pago: 'google_pay',
      fecha_creacion: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, 'transacciones'), transaccionData);
    
    console.log('Transacción Google Pay creada en Firestore:', docRef.id);
    
    return docRef.id;
  } catch (error) {
    console.error('Error creando transacción Google Pay:', error);
    throw error;
  }
};

/**
 * Crea el cliente de pagos de Google Pay
 */
export const createPaymentsClient = () => {
  if (!window.google) {
    throw new Error('Google Pay API not loaded');
  }
  
  return new window.google.payments.api.PaymentsClient({
    environment: GOOGLE_PAY_CONFIG.environment as 'TEST' | 'PRODUCTION',
  });
};

/**
 * Obtiene la configuración de la solicitud de pago de Google Pay
 */
export const getPaymentDataRequest = (totalPrice: number) => {
  const paymentDataRequest = {
    apiVersion: GOOGLE_PAY_CONFIG.apiVersion,
    apiVersionMinor: GOOGLE_PAY_CONFIG.apiVersionMinor,
    allowedPaymentMethods: [getCardPaymentMethod()],
    transactionInfo: getTransactionInfo(totalPrice.toString()),
    merchantInfo: getMerchantInfo(),
  };
  
  return paymentDataRequest;
};

/**
 * Procesa el pago con Google Pay
 */
export const processGooglePayPayment = async (
  paymentData: any, // Temporal: usar any en lugar de google.payments.api.PaymentData
  transaccionId: string
): Promise<{
  success: boolean;
  token?: string;
  error?: string;
}> => {
  try {
    // Extraer el token de pago
    const paymentToken = paymentData.paymentMethodData.tokenizationData.token;
    
    console.log('Token de Google Pay recibido');
    
    // Aquí normalmente enviarías el token a tu backend para procesarlo
    // Por ahora, lo guardamos en Firestore
    
    return {
      success: true,
      token: paymentToken,
    };
  } catch (error: any) {
    console.error('Error procesando pago de Google Pay:', error);
    return {
      success: false,
      error: error.message || 'Error al procesar el pago',
    };
  }
};

/**
 * Verifica si Google Pay está disponible
 */
export const checkGooglePayAvailability = async (): Promise<boolean> => {
  if (!window.google) {
    return false;
  }
  
  try {
    const paymentsClient = createPaymentsClient();
    
    const isReadyToPayRequest = {
      apiVersion: GOOGLE_PAY_CONFIG.apiVersion,
      apiVersionMinor: GOOGLE_PAY_CONFIG.apiVersionMinor,
      allowedPaymentMethods: [getCardPaymentMethod()],
    };
    
    const response = await paymentsClient.isReadyToPay(isReadyToPayRequest);
    return response.result === true;
  } catch (error) {
    console.error('Error verificando disponibilidad de Google Pay:', error);
    return false;
  }
};
