import { db } from '../config/firebase';
import { collection, addDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { MERCADOPAGO_CONFIG } from '../config/mercadopago';

export interface MercadoPagoItem {
  title: string;
  quantity: number;
  unit_price: number;
  currency_id?: string;
  picture_url?: string;
}

export interface MercadoPagoPreference {
  items: MercadoPagoItem[];
  payer?: {
    name?: string;
    surname?: string;
    email?: string;
  };
  back_urls?: {
    success: string;
    failure: string;
    pending: string;
  };
  auto_return?: string;
  external_reference?: string;
  notification_url?: string;
}

export interface MercadoPagoTransaction {
  orden_id: string;
  monto: number;
  productos: any[];
  usuario_id: string;
  usuario_email: string;
}

export interface MercadoPagoTransactionData {
  orden_id: string;
  monto: number;
  productos: any[];
  usuario_id: string;
  usuario_email: string;
  estado: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'in_process';
  metodo_pago: 'mercadopago';
  fecha_creacion: any;
  fecha_actualizacion?: any;
  fecha_aprobacion?: any;
  mercadopago_preference_id?: string;
  mercadopago_payment_id?: string;
  mercadopago_init_point?: string;
}

/**
 * Crea una transacción en Firestore
 */
export const createMercadoPagoTransaction = async (
  transaction: MercadoPagoTransaction
): Promise<string> => {
  try {
    const transaccionData: MercadoPagoTransactionData = {
      ...transaction,
      estado: 'pending',
      metodo_pago: 'mercadopago',
      fecha_creacion: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, 'transacciones'), transaccionData);
    
    console.log('Transacción MercadoPago creada en Firestore:', docRef.id);
    
    return docRef.id;
  } catch (error) {
    console.error('Error creando transacción MercadoPago:', error);
    throw error;
  }
};

/**
 * Crea una preferencia de pago en Mercado Pago
 */
export const createMercadoPagoPreference = async (
  transaccionId: string,
  items: MercadoPagoItem[],
  payer: {
    email: string;
    name?: string;
  },
  returnUrls?: {
    success: string;
    failure: string;
    pending: string;
  }
): Promise<{
  preferenceId: string;
  initPoint: string;
}> => {
  try {
    // Usar las URLs proporcionadas o construir URLs por defecto
    const baseUrl = window.location.origin;
    
    // Construir URLs absolutas
    const successUrl = returnUrls?.success || `${baseUrl}/checkout/success?transaccion_id=${transaccionId}`;
    const failureUrl = returnUrls?.failure || `${baseUrl}/checkout/failure?transaccion_id=${transaccionId}`;
    const pendingUrl = returnUrls?.pending || `${baseUrl}/checkout/pending?transaccion_id=${transaccionId}`;

    const preference: any = {
      items: items.map(item => ({
        title: item.title,
        quantity: item.quantity,
        unit_price: Number(item.unit_price),
        currency_id: 'CLP',
        ...(item.picture_url && { picture_url: item.picture_url }),
      })),
      payer: {
        email: payer.email,
        ...(payer.name && { 
          name: payer.name,
          surname: '',
        }),
      },
      back_urls: {
        success: successUrl,
        failure: failureUrl,
        pending: pendingUrl,
      },
      // NO incluir auto_return en producción - MercadoPago lo maneja automáticamente
      external_reference: transaccionId,
      statement_descriptor: 'El Piñón',
      payment_methods: {
        excluded_payment_types: [],
        installments: 12,
      },
      // notification_url: `${process.env.REACT_APP_BACKEND_URL}/api/pagos/mercadopago/webhook/`,
    };

    console.log('Creando preferencia MercadoPago:', JSON.stringify(preference, null, 2));

    const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MERCADOPAGO_CONFIG.accessToken}`,
      },
      body: JSON.stringify(preference),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Error de MercadoPago:', errorData);
      throw new Error(errorData.message || 'Error al crear preferencia en MercadoPago');
    }

    const data = await response.json();
    
    // Actualizar transacción en Firestore con los datos de MercadoPago
    const transaccionRef = doc(db, 'transacciones', transaccionId);
    await updateDoc(transaccionRef, {
      mercadopago_preference_id: data.id,
      mercadopago_init_point: data.init_point,
      fecha_actualizacion: serverTimestamp(),
    });

    console.log('Preferencia MercadoPago creada:', data.id);

    return {
      preferenceId: data.id,
      initPoint: data.init_point,
    };
  } catch (error) {
    console.error('Error creando preferencia MercadoPago:', error);
    throw error;
  }
};

/**
 * Actualiza el estado de una transacción
 */
export const updateMercadoPagoTransaction = async (
  transaccionId: string,
  datos: {
    estado: 'approved' | 'rejected' | 'in_process' | 'cancelled';
    mercadopago_payment_id?: string;
  }
): Promise<void> => {
  try {
    const transaccionRef = doc(db, 'transacciones', transaccionId);
    await updateDoc(transaccionRef, {
      ...datos,
      fecha_actualizacion: serverTimestamp(),
      fecha_aprobacion: datos.estado === 'approved' ? serverTimestamp() : null,
    });
    
    console.log('Transacción MercadoPago actualizada:', transaccionId);
  } catch (error) {
    console.error('Error actualizando transacción MercadoPago:', error);
    throw error;
  }
};

/**
 * Obtiene información de un pago de MercadoPago
 */
export const getMercadoPagoPayment = async (paymentId: string): Promise<any> => {
  try {
    const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${MERCADOPAGO_CONFIG.accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error('Error al obtener información del pago');
    }

    return await response.json();
  } catch (error) {
    console.error('Error obteniendo pago MercadoPago:', error);
    throw error;
  }
};
