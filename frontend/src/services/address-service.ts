import { db } from '../config/firebase';
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy,
  serverTimestamp 
} from 'firebase/firestore';

export interface Address {
  id: string;
  calle: string;
  numero: string;
  comuna: string;
  ciudad: string;
  region: string;
  codigo_postal?: string;
  referencia?: string;
  telefono?: string;
  nombre_contacto?: string;
  es_principal: boolean;
  apodo?: string; // "Casa", "Trabajo", "Casa de mamá", etc.
  fecha_creacion: any;
  fecha_actualizacion?: any;
}

export interface AddressFormData {
  calle: string;
  numero: string;
  comuna: string;
  ciudad: string;
  region: string;
  codigo_postal?: string;
  referencia?: string;
  telefono?: string;
  nombre_contacto?: string;
  es_principal?: boolean;
  apodo?: string;
}

/**
 * Agrega una nueva dirección a la cuenta del usuario
 */
export const addAddress = async (
  userId: string,
  addressData: AddressFormData
): Promise<Address> => {
  try {
    const direccionesRef = collection(db, 'usuarios', userId, 'direcciones');
    
    // Si es principal, desmarcar otras
    if (addressData.es_principal) {
      const direccionesSnapshot = await getDocs(direccionesRef);
      
      const updatePromises = direccionesSnapshot.docs.map(async (docSnap) => {
        if (docSnap.data().es_principal) {
          const docRef = doc(db, 'usuarios', userId, 'direcciones', docSnap.id);
          await updateDoc(docRef, { es_principal: false });
        }
      });
      
      await Promise.all(updatePromises);
    }

    const direccionData = {
      ...addressData,
      es_principal: addressData.es_principal || false,
      fecha_creacion: serverTimestamp(),
    };

    const docRef = await addDoc(direccionesRef, direccionData);

    console.log('Dirección agregada:', docRef.id);
    
    return {
      id: docRef.id,
      ...direccionData,
      fecha_creacion: new Date(),
    } as Address;
  } catch (error) {
    console.error('Error agregando dirección:', error);
    throw error;
  }
};

/**
 * Obtiene todas las direcciones del usuario
 */
export const getAddresses = async (userId: string): Promise<Address[]> => {
  try {
    const direccionesRef = collection(db, 'usuarios', userId, 'direcciones');
    // Removemos orderBy para evitar necesidad de índice compuesto
    const snapshot = await getDocs(direccionesRef);

    // Ordenamos en memoria después de obtener los datos
    const direcciones = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Address));

    // Ordenar: primero las principales, luego por fecha de creación
    return direcciones.sort((a, b) => {
      if (a.es_principal && !b.es_principal) return -1;
      if (!a.es_principal && b.es_principal) return 1;
      
      const dateA = a.fecha_creacion?.toMillis?.() || 0;
      const dateB = b.fecha_creacion?.toMillis?.() || 0;
      return dateB - dateA;
    });
  } catch (error) {
    console.error('Error obteniendo direcciones:', error);
    throw error;
  }
};

/**
 * Actualiza una dirección existente
 */
export const updateAddress = async (
  userId: string,
  addressId: string,
  updates: Partial<AddressFormData>
): Promise<void> => {
  try {
    // Si se marca como principal, desmarcar otras
    if (updates.es_principal) {
      const direccionesRef = collection(db, 'usuarios', userId, 'direcciones');
      const direccionesSnapshot = await getDocs(direccionesRef);
      
      const updatePromises = direccionesSnapshot.docs.map(async (docSnap) => {
        if (docSnap.id !== addressId && docSnap.data().es_principal) {
          const docRef = doc(db, 'usuarios', userId, 'direcciones', docSnap.id);
          await updateDoc(docRef, { es_principal: false });
        }
      });
      
      await Promise.all(updatePromises);
    }

    const direccionRef = doc(db, 'usuarios', userId, 'direcciones', addressId);
    await updateDoc(direccionRef, {
      ...updates,
      fecha_actualizacion: serverTimestamp(),
    });

    console.log('Dirección actualizada:', addressId);
  } catch (error) {
    console.error('Error actualizando dirección:', error);
    throw error;
  }
};

/**
 * Elimina una dirección
 */
export const deleteAddress = async (
  userId: string,
  addressId: string
): Promise<void> => {
  try {
    const direccionRef = doc(db, 'usuarios', userId, 'direcciones', addressId);
    await deleteDoc(direccionRef);

    console.log('Dirección eliminada:', addressId);
  } catch (error) {
    console.error('Error eliminando dirección:', error);
    throw error;
  }
};

/**
 * Establece una dirección como principal
 */
export const setDefaultAddress = async (
  userId: string,
  addressId: string
): Promise<void> => {
  try {
    await updateAddress(userId, addressId, { es_principal: true });
  } catch (error) {
    console.error('Error estableciendo dirección principal:', error);
    throw error;
  }
};

/**
 * Formatea una dirección para mostrar
 */
export const formatAddress = (address: Address): string => {
  const parts = [
    `${address.calle} ${address.numero}`,
    address.comuna,
    address.ciudad,
    address.region,
  ];
  
  if (address.codigo_postal) {
    parts.push(address.codigo_postal);
  }
  
  return parts.filter(Boolean).join(', ');
};

/**
 * Valida que una dirección tenga todos los campos requeridos
 */
export const validateAddress = (addressData: AddressFormData): { valid: boolean; errors: Record<string, string> } => {
  const errors: Record<string, string> = {};

  if (!addressData.calle?.trim()) {
    errors.calle = 'Calle es requerida';
  }

  if (!addressData.numero?.trim()) {
    errors.numero = 'Número es requerido';
  }

  if (!addressData.comuna?.trim()) {
    errors.comuna = 'Comuna es requerida';
  }

  if (!addressData.ciudad?.trim()) {
    errors.ciudad = 'Ciudad es requerida';
  }

  if (!addressData.region?.trim()) {
    errors.region = 'Región es requerida';
  }

  if (addressData.telefono && !/^\+?[0-9\s-]{8,15}$/.test(addressData.telefono)) {
    errors.telefono = 'Teléfono inválido';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
};
