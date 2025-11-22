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
    phone?: string;
    address?: string;
    identification?: {
      type: string;
      number: string;
    };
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
        ...(payer.phone && {
          phone: payer.phone,
        }),
        ...(payer.address && {
          address: payer.address,
        }),
        ...(payer.identification && {
          identification: payer.identification,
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

    console.log('Solicitando creación de preferencia al backend:', JSON.stringify(preference, null, 2));

    // Llamar al endpoint del backend que usa el Access Token seguro en el servidor
    const backendUrl = `${process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001'}/api/pagos/mercadopago/create_preference/`;

    const response = await fetch(backendUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        transaccion_id: transaccionId,
        items: preference.items,
        payer: preference.payer,
        return_urls: preference.back_urls,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Error desde backend al crear preferencia:', response.status, errText);
      let parsed;
      try { parsed = JSON.parse(errText); } catch { parsed = { message: errText }; }
      throw new Error(parsed.message || parsed.detail || 'Error al crear preferencia en backend');
    }

    const data = await response.json();
    
    // Actualizar transacción en Firestore con los datos de MercadoPago
    // Actualizar transacción en Firestore con los datos devueltos por el backend
    const transaccionRef = doc(db, 'transacciones', transaccionId);
    await updateDoc(transaccionRef, {
      mercadopago_preference_id: data.preference_id || data.preferenceId || null,
      mercadopago_init_point: data.init_point || data.initPoint || null,
      fecha_actualizacion: serverTimestamp(),
    });

    console.log('Preferencia creada por backend:', data.preference_id || data.preferenceId);

    return {
      preferenceId: data.preference_id || data.preferenceId,
      initPoint: data.init_point || data.initPoint,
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
    // Llamar al backend para obtener la información del pago de forma segura
    const backendUrl = `${process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001'}/api/pagos/mercadopago/payment/${paymentId}/`;

    const response = await fetch(backendUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const txt = await response.text();
      console.error('Error backend obteniendo pago:', response.status, txt);
      throw new Error('Error al obtener información del pago desde backend');
    }

    return await response.json();
  } catch (error) {
    console.error('Error obteniendo pago MercadoPago:', error);
    throw error;
  }
};
