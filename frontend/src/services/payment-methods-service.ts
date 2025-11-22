import { db } from '../config/firebase';
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where,
  serverTimestamp,
  orderBy 
} from 'firebase/firestore';

export interface PaymentMethod {
  id: string;
  tipo: 'tarjeta_credito' | 'tarjeta_debito' | 'mercado_pago' | 'google_pay';
  apodo?: string;
  banco?: string;
  ultimos_digitos?: string; // Para tarjetas
  titular?: string; // Para tarjetas
  fecha_expiracion?: string; // MM/YY - Para tarjetas
  // Campos para wallets digitales
  email_wallet?: string; // Email de MercadoPago o Google Pay
  verificado?: boolean; // Si la cuenta wallet está verificada
  es_principal: boolean;
  fecha_creacion: any;
  fecha_actualizacion?: any;
}

export interface PaymentMethodFormData {
  tipo: 'tarjeta_credito' | 'tarjeta_debito' | 'mercado_pago' | 'google_pay';
  apodo?: string;
  banco?: string;
  numero_tarjeta?: string; // Se guardará solo últimos 4 dígitos - Para tarjetas
  titular?: string; // Para tarjetas
  fecha_expiracion?: string; // MM/YY - Para tarjetas
  cvv?: string; // No se guarda, solo se usa para validación - Para tarjetas
  email_wallet?: string; // Email para MercadoPago o Google Pay
  es_principal?: boolean;
}

/**
 * Valida un número de tarjeta usando el algoritmo de Luhn
 */
export const validateCardNumber = (cardNumber: string): boolean => {
  const cleaned = cardNumber.replace(/\s/g, '');
  
  if (!/^\d{13,19}$/.test(cleaned)) {
    return false;
  }

  let sum = 0;
  let isEven = false;

  for (let i = cleaned.length - 1; i >= 0; i--) {
    let digit = parseInt(cleaned[i], 10);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
};

/**
 * Detecta el tipo de tarjeta basado en el número
 */
export const detectCardType = (cardNumber: string): string => {
  const cleaned = cardNumber.replace(/\s/g, '');
  
  if (/^4/.test(cleaned)) return 'Visa';
  if (/^5[1-5]/.test(cleaned)) return 'Mastercard';
  if (/^3[47]/.test(cleaned)) return 'American Express';
  if (/^6(?:011|5)/.test(cleaned)) return 'Discover';
  
  return 'Desconocida';
};

/**
 * Agrega un nuevo método de pago a la cuenta del usuario
 */
export const addPaymentMethod = async (
  userId: string,
  paymentData: PaymentMethodFormData
): Promise<PaymentMethod> => {
  try {
    const isWallet = paymentData.tipo === 'mercado_pago' || paymentData.tipo === 'google_pay';
    
    // Si es principal, desmarcar otros
    if (paymentData.es_principal) {
      const metodosRef = collection(db, 'usuarios', userId, 'metodos_pago');
      const metodosSnapshot = await getDocs(metodosRef);
      
      const updatePromises = metodosSnapshot.docs.map(async (docSnap) => {
        if (docSnap.data().es_principal) {
          const docRef = doc(db, 'usuarios', userId, 'metodos_pago', docSnap.id);
          await updateDoc(docRef, { es_principal: false });
        }
      });
      
      await Promise.all(updatePromises);
    }

    let metodoData: any;

    if (isWallet) {
      // Para wallets digitales (MercadoPago, Google Pay)
      metodoData = {
        tipo: paymentData.tipo,
        apodo: paymentData.apodo || (paymentData.tipo === 'mercado_pago' ? 'Mercado Pago' : 'Google Pay'),
        email_wallet: paymentData.email_wallet,
        verificado: true, // Por defecto verificado al vincular
        es_principal: paymentData.es_principal || false,
        fecha_creacion: serverTimestamp(),
      };
    } else {
      // Para tarjetas de crédito/débito
      if (!paymentData.numero_tarjeta || !paymentData.titular || !paymentData.fecha_expiracion) {
        throw new Error('Datos de tarjeta incompletos');
      }

      const cleaned = paymentData.numero_tarjeta.replace(/\s/g, '');
      const ultimos4 = cleaned.slice(-4);

      metodoData = {
        tipo: paymentData.tipo,
        apodo: paymentData.apodo || `${paymentData.tipo === 'tarjeta_credito' ? 'Crédito' : 'Débito'} •••• ${ultimos4}`,
        banco: paymentData.banco || detectCardType(paymentData.numero_tarjeta),
        ultimos_digitos: ultimos4,
        titular: paymentData.titular,
        fecha_expiracion: paymentData.fecha_expiracion,
        es_principal: paymentData.es_principal || false,
        fecha_creacion: serverTimestamp(),
      };
    }

    const metodosRef = collection(db, 'usuarios', userId, 'metodos_pago');
    const docRef = await addDoc(metodosRef, metodoData);

    console.log('Método de pago agregado:', docRef.id);
    
    // Retornar el objeto completo creado
    return {
      id: docRef.id,
      ...metodoData,
      fecha_creacion: new Date(), // Convertir serverTimestamp a Date para el retorno
    } as PaymentMethod;
  } catch (error) {
    console.error('Error agregando método de pago:', error);
    throw error;
  }
};

/**
 * Obtiene todos los métodos de pago del usuario
 */
export const getPaymentMethods = async (userId: string): Promise<PaymentMethod[]> => {
  try {
    const metodosRef = collection(db, 'usuarios', userId, 'metodos_pago');
    // Removemos orderBy para evitar necesidad de índice compuesto
    const snapshot = await getDocs(metodosRef);

    // Ordenamos en memoria después de obtener los datos
    const metodos = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as PaymentMethod));

    // Ordenar: primero los principales, luego por fecha de creación
    return metodos.sort((a, b) => {
      if (a.es_principal && !b.es_principal) return -1;
      if (!a.es_principal && b.es_principal) return 1;
      
      const dateA = a.fecha_creacion?.toMillis?.() || 0;
      const dateB = b.fecha_creacion?.toMillis?.() || 0;
      return dateB - dateA;
    });
  } catch (error) {
    console.error('Error obteniendo métodos de pago:', error);
    throw error;
  }
};

/**
 * Actualiza un método de pago
 */
export const updatePaymentMethod = async (
  userId: string,
  metodoPagoId: string,
  updates: Partial<PaymentMethod>
): Promise<void> => {
  try {
    // Si se marca como principal, desmarcar otros
    if (updates.es_principal) {
      const metodosRef = collection(db, 'usuarios', userId, 'metodos_pago');
      const metodosSnapshot = await getDocs(metodosRef);
      
      const updatePromises = metodosSnapshot.docs.map(async (docSnap) => {
        if (docSnap.id !== metodoPagoId && docSnap.data().es_principal) {
          const docRef = doc(db, 'usuarios', userId, 'metodos_pago', docSnap.id);
          await updateDoc(docRef, { es_principal: false });
        }
      });
      
      await Promise.all(updatePromises);
    }

    const metodoRef = doc(db, 'usuarios', userId, 'metodos_pago', metodoPagoId);
    await updateDoc(metodoRef, {
      ...updates,
      fecha_actualizacion: serverTimestamp(),
    });

    console.log('Método de pago actualizado:', metodoPagoId);
  } catch (error) {
    console.error('Error actualizando método de pago:', error);
    throw error;
  }
};

/**
 * Elimina un método de pago
 */
export const deletePaymentMethod = async (
  userId: string,
  metodoPagoId: string
): Promise<void> => {
  try {
    const metodoRef = doc(db, 'usuarios', userId, 'metodos_pago', metodoPagoId);
    await deleteDoc(metodoRef);

    console.log('Método de pago eliminado:', metodoPagoId);
  } catch (error) {
    console.error('Error eliminando método de pago:', error);
    throw error;
  }
};

/**
 * Valida fecha de expiración (formato MM/YY)
 */
export const validateExpirationDate = (expDate: string): boolean => {
  const match = expDate.match(/^(\d{2})\/(\d{2})$/);
  
  if (!match) {
    return false;
  }

  const month = parseInt(match[1], 10);
  const year = parseInt(`20${match[2]}`, 10);

  if (month < 1 || month > 12) {
    return false;
  }

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return false;
  }

  return true;
};

/**
 * Valida CVV
 */
export const validateCVV = (cvv: string, cardType?: string): boolean => {
  if (cardType === 'American Express') {
    return /^\d{4}$/.test(cvv);
  }
  return /^\d{3}$/.test(cvv);
};

/**
 * Vincula una cuenta de wallet (MercadoPago o Google Pay)
 */
export const linkWalletAccount = async (
  userId: string,
  tipo: 'mercado_pago' | 'google_pay',
  email: string,
  apodo?: string
): Promise<PaymentMethod> => {
  try {
    const walletData: PaymentMethodFormData = {
      tipo,
      email_wallet: email,
      apodo: apodo || (tipo === 'mercado_pago' ? 'Mercado Pago' : 'Google Pay'),
      es_principal: false,
    };

    return await addPaymentMethod(userId, walletData);
  } catch (error) {
    console.error('Error vinculando cuenta wallet:', error);
    throw error;
  }
};

/**
 * Obtiene el label de un tipo de método de pago
 */
export const getPaymentMethodLabel = (tipo: PaymentMethod['tipo']): string => {
  const labels: Record<PaymentMethod['tipo'], string> = {
    tarjeta_credito: 'Tarjeta de Crédito',
    tarjeta_debito: 'Tarjeta de Débito',
    mercado_pago: 'Mercado Pago',
    google_pay: 'Google Pay',
  };
  
  return labels[tipo] || tipo;
};
