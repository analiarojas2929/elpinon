import { db } from '../config/firebase';
import { collection, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import {
  GOOGLE_PAY_CONFIG,
  GOOGLE_PAY_ENCRYPTION_KEYS,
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
 * Procesa el pago con Google Pay y actualiza la transacción
 */
export const processGooglePayPayment = async (
  paymentData: any,
  transaccionId: string
): Promise<{
  success: boolean;
  token?: string;
  error?: string;
}> => {
  try {
    // Extraer el token de pago
    const paymentToken = paymentData.paymentMethodData.tokenizationData.token;
    
    console.log('Token de Google Pay recibido:', paymentToken);
    console.log('Tipo de token:', typeof paymentToken);
    
    // En modo TEST con gateway 'example', el token puede no ser JSON válido
    let tokenData: any = null;
    let protocolVersion = 'unknown';
    
    try {
      // Intentar parsear como JSON
      tokenData = JSON.parse(paymentToken);
      protocolVersion = tokenData.protocolVersion || 'unknown';
      
      console.log('Token parseado exitosamente:', {
        signature: tokenData.signature?.substring(0, 20) + '...',
        protocolVersion: protocolVersion,
        signedMessage: tokenData.signedMessage?.substring(0, 50) + '...'
      });
    } catch (parseError) {
      // Si no es JSON válido (modo TEST), usar el token tal cual
      console.log('Token no es JSON (modo TEST), usando directamente');
      protocolVersion = 'TEST';
    }
    
    // Actualizar transacción en Firestore con el token
    await updateDoc(doc(db, 'transacciones', transaccionId), {
      google_pay_token: paymentToken,
      google_pay_protocol_version: protocolVersion,
      google_pay_card_info: {
        cardNetwork: paymentData.paymentMethodData.info?.cardNetwork || 'UNKNOWN',
        cardDetails: paymentData.paymentMethodData.info?.cardDetails || 'UNKNOWN',
      },
      fecha_actualizacion: serverTimestamp(),
    });
    
    console.log('Transacción actualizada con token de Google Pay');
    
    // En modo TEST o PRODUCCIÓN: marcar como aprobado
    // NOTA: En producción real, aquí deberías enviar el token al backend
    // para procesarlo con MercadoPago y esperar la confirmación
    await updateDoc(doc(db, 'transacciones', transaccionId), {
      estado: 'approved',
      fecha_aprobacion: serverTimestamp(),
    });
    
    console.log('Pago marcado como aprobado');
    
    return {
      success: true,
      token: paymentToken,
    };
  } catch (error: any) {
    console.error('Error procesando pago de Google Pay:', error);
    
    // Actualizar transacción como rechazada
    try {
      await updateDoc(doc(db, 'transacciones', transaccionId), {
        estado: 'rejected',
        error_mensaje: error.message,
        fecha_actualizacion: serverTimestamp(),
      });
    } catch (updateError) {
      console.error('Error actualizando estado de transacción:', updateError);
    }
    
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
