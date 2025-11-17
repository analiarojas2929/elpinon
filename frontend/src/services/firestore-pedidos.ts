/**
 * Servicio de Pedidos para Firestore
 * Usa nombres exactos del esquema Oracle: id_pedido, id_usuario, monto_total, etc.
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  DocumentData,
  QueryConstraint,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';

/**
 * Interfaces basadas en el esquema Oracle
 */

export interface DetallePedido {
  id_detalle?: string;
  id_pedido: string;
  id_producto: string;
  cantidad: number;
  precio_unitario: number;
  nombre_producto: string;
  subtotal: number;
}

export interface Pedido {
  id_pedido?: string;
  id_usuario: string;
  id_direccion?: string;
  id_repartidor?: string;
  fecha_pedido: Timestamp;
  monto_total: number;
  estado: 'recibido' | 'en_preparacion' | 'listo_para_entrega' | 'en_transito' | 'entregado' | 'cancelado';
  metodo_entrega: 'despacho' | 'retiro_tienda';
  notas_pedido?: string;
  fecha_creacion: Timestamp;
}

export interface Boleta {
  id_boleta?: string;
  folio_boleta: string;
  id_usuario?: string;
  id_pedido?: string;
  fecha_emision: Timestamp;
  subtotal: number;
  impuestos: number;
  descuento: number;
  total: number;
  metodo_pago: 'efectivo' | 'tarjeta' | 'transferencia' | 'otro';
  estado: 'pendiente' | 'emitida' | 'anulada';
  notas_boleta?: string;
  fecha_creacion: Timestamp;
}

export interface DetalleBoleta {
  id_detalle_boleta?: string;
  id_boleta: string;
  id_producto?: string;
  nombre_producto: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

export interface Pago {
  id_pago?: string;
  id_usuario?: string;
  id_pedido?: string;
  id_boleta?: string;
  proveedor_pago?: string;
  referencia_externa?: string;
  monto: number;
  metodo_pago: 'efectivo' | 'tarjeta' | 'transferencia' | 'otro';
  estado: 'pendiente' | 'confirmado' | 'fallido' | 'revertido';
  fecha_pago: Timestamp;
  fecha_actualizacion: Timestamp;
}

/**
 * ============================================
 * SERVICIO DE PEDIDOS
 * ============================================
 */

export const pedidosFirestore = {
  // Crear pedido completo con detalles
  create: async (
    pedido: Omit<Pedido, 'id_pedido' | 'fecha_pedido' | 'fecha_creacion'>,
    detalles: Omit<DetallePedido, 'id_detalle' | 'id_pedido'>[]
  ): Promise<string> => {
    try {
      const batch = writeBatch(db);
      
      // Crear pedido
      const pedidoRef = doc(collection(db, 'pedidos'));
      const nuevoPedido = {
        ...pedido,
        fecha_pedido: Timestamp.now(),
        fecha_creacion: Timestamp.now(),
      };
      batch.set(pedidoRef, nuevoPedido);
      
      // Crear detalles como subcolección
      detalles.forEach(detalle => {
        const detalleRef = doc(collection(db, `pedidos/${pedidoRef.id}/detalle_pedido`));
        batch.set(detalleRef, {
          ...detalle,
          id_pedido: pedidoRef.id,
        });
      });
      
      await batch.commit();
      return pedidoRef.id;
    } catch (error) {
      console.error('Error al crear pedido:', error);
      throw error;
    }
  },

  // Obtener pedido por ID
  getById: async (id_pedido: string): Promise<Pedido | null> => {
    try {
      const docRef = doc(db, 'pedidos', id_pedido);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id_pedido: docSnap.id,
          ...docSnap.data()
        } as Pedido;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener pedido:', error);
      throw error;
    }
  },

  // Obtener pedidos por usuario
  getByUsuario: async (id_usuario: string, limite = 50): Promise<Pedido[]> => {
    try {
      const q = query(
        collection(db, 'pedidos'),
        where('id_usuario', '==', id_usuario),
        orderBy('fecha_pedido', 'desc'),
        limit(limite)
      );
      
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id_pedido: doc.id,
        ...doc.data()
      } as Pedido));
    } catch (error) {
      console.error('Error al obtener pedidos del usuario:', error);
      throw error;
    }
  },

  // Obtener todos los pedidos (admin)
  getAll: async (filtros?: {
    estado?: string;
    metodo_entrega?: string;
    fecha_desde?: Date;
    fecha_hasta?: Date;
  }): Promise<Pedido[]> => {
    try {
      const constraints: QueryConstraint[] = [];
      
      if (filtros?.estado) {
        constraints.push(where('estado', '==', filtros.estado));
      }
      
      if (filtros?.metodo_entrega) {
        constraints.push(where('metodo_entrega', '==', filtros.metodo_entrega));
      }
      
      constraints.push(orderBy('fecha_pedido', 'desc'));
      
      const q = query(collection(db, 'pedidos'), ...constraints);
      const snapshot = await getDocs(q);
      
      let pedidos = snapshot.docs.map(doc => ({
        id_pedido: doc.id,
        ...doc.data()
      } as Pedido));
      
      // Filtros de fecha (cliente-side)
      if (filtros?.fecha_desde) {
        pedidos = pedidos.filter(p => 
          p.fecha_pedido.toDate() >= filtros.fecha_desde!
        );
      }
      
      if (filtros?.fecha_hasta) {
        pedidos = pedidos.filter(p => 
          p.fecha_pedido.toDate() <= filtros.fecha_hasta!
        );
      }
      
      return pedidos;
    } catch (error) {
      console.error('Error al obtener pedidos:', error);
      throw error;
    }
  },

  // Actualizar estado del pedido
  updateEstado: async (id_pedido: string, nuevoEstado: Pedido['estado']): Promise<void> => {
    try {
      const docRef = doc(db, 'pedidos', id_pedido);
      await updateDoc(docRef, {
        estado: nuevoEstado,
      });
    } catch (error) {
      console.error('Error al actualizar estado del pedido:', error);
      throw error;
    }
  },

  // Asignar repartidor
  asignarRepartidor: async (id_pedido: string, id_repartidor: string): Promise<void> => {
    try {
      const docRef = doc(db, 'pedidos', id_pedido);
      await updateDoc(docRef, {
        id_repartidor: id_repartidor,
      });
    } catch (error) {
      console.error('Error al asignar repartidor:', error);
      throw error;
    }
  },

  // Cancelar pedido
  cancelar: async (id_pedido: string): Promise<void> => {
    try {
      await pedidosFirestore.updateEstado(id_pedido, 'cancelado');
    } catch (error) {
      console.error('Error al cancelar pedido:', error);
      throw error;
    }
  },

  // Obtener detalles del pedido
  getDetalles: async (id_pedido: string): Promise<DetallePedido[]> => {
    try {
      const q = query(collection(db, `pedidos/${id_pedido}/detalle_pedido`));
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id_detalle: doc.id,
        ...doc.data()
      } as DetallePedido));
    } catch (error) {
      console.error('Error al obtener detalles del pedido:', error);
      throw error;
    }
  },
};

/**
 * ============================================
 * SERVICIO DE BOLETAS
 * ============================================
 */

export const boletasFirestore = {
  // Crear boleta
  create: async (
    boleta: Omit<Boleta, 'id_boleta' | 'fecha_emision' | 'fecha_creacion'>,
    detalles: Omit<DetalleBoleta, 'id_detalle_boleta' | 'id_boleta'>[]
  ): Promise<string> => {
    try {
      const batch = writeBatch(db);
      
      // Crear boleta
      const boletaRef = doc(collection(db, 'boletas'));
      const nuevaBoleta = {
        ...boleta,
        fecha_emision: Timestamp.now(),
        fecha_creacion: Timestamp.now(),
      };
      batch.set(boletaRef, nuevaBoleta);
      
      // Crear detalles como subcolección
      detalles.forEach(detalle => {
        const detalleRef = doc(collection(db, `boletas/${boletaRef.id}/detalle_boleta`));
        batch.set(detalleRef, {
          ...detalle,
          id_boleta: boletaRef.id,
        });
      });
      
      await batch.commit();
      return boletaRef.id;
    } catch (error) {
      console.error('Error al crear boleta:', error);
      throw error;
    }
  },

  // Obtener boleta por ID
  getById: async (id_boleta: string): Promise<Boleta | null> => {
    try {
      const docRef = doc(db, 'boletas', id_boleta);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id_boleta: docSnap.id,
          ...docSnap.data()
        } as Boleta;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener boleta:', error);
      throw error;
    }
  },

  // Obtener boletas por usuario
  getByUsuario: async (id_usuario: string): Promise<Boleta[]> => {
    try {
      const q = query(
        collection(db, 'boletas'),
        where('id_usuario', '==', id_usuario),
        orderBy('fecha_emision', 'desc')
      );
      
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id_boleta: doc.id,
        ...doc.data()
      } as Boleta));
    } catch (error) {
      console.error('Error al obtener boletas del usuario:', error);
      throw error;
    }
  },

  // Anular boleta
  anular: async (id_boleta: string): Promise<void> => {
    try {
      const docRef = doc(db, 'boletas', id_boleta);
      await updateDoc(docRef, {
        estado: 'anulada',
      });
    } catch (error) {
      console.error('Error al anular boleta:', error);
      throw error;
    }
  },

  // Obtener detalles de la boleta
  getDetalles: async (id_boleta: string): Promise<DetalleBoleta[]> => {
    try {
      const q = query(collection(db, `boletas/${id_boleta}/detalle_boleta`));
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id_detalle_boleta: doc.id,
        ...doc.data()
      } as DetalleBoleta));
    } catch (error) {
      console.error('Error al obtener detalles de la boleta:', error);
      throw error;
    }
  },

  // Generar folio único
  generarFolio: async (): Promise<string> => {
    const year = new Date().getFullYear();
    const q = query(
      collection(db, 'boletas'),
      where('folio_boleta', '>=', `B-${year}-`),
      orderBy('folio_boleta', 'desc'),
      limit(1)
    );
    
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
      return `B-${year}-000001`;
    }
    
    const ultimoFolio = snapshot.docs[0].data().folio_boleta;
    const numero = parseInt(ultimoFolio.split('-')[2]) + 1;
    return `B-${year}-${numero.toString().padStart(6, '0')}`;
  },
};

/**
 * ============================================
 * SERVICIO DE PAGOS
 * ============================================
 */

export const pagosFirestore = {
  // Registrar pago
  create: async (pago: Omit<Pago, 'id_pago' | 'fecha_pago' | 'fecha_actualizacion'>): Promise<string> => {
    try {
      const nuevoPago = {
        ...pago,
        fecha_pago: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      };
      
      const docRef = await addDoc(collection(db, 'pagos'), nuevoPago);
      return docRef.id;
    } catch (error) {
      console.error('Error al registrar pago:', error);
      throw error;
    }
  },

  // Obtener pago por ID
  getById: async (id_pago: string): Promise<Pago | null> => {
    try {
      const docRef = doc(db, 'pagos', id_pago);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id_pago: docSnap.id,
          ...docSnap.data()
        } as Pago;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener pago:', error);
      throw error;
    }
  },

  // Obtener pagos por pedido
  getByPedido: async (id_pedido: string): Promise<Pago[]> => {
    try {
      const q = query(
        collection(db, 'pagos'),
        where('id_pedido', '==', id_pedido),
        orderBy('fecha_pago', 'desc')
      );
      
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id_pago: doc.id,
        ...doc.data()
      } as Pago));
    } catch (error) {
      console.error('Error al obtener pagos del pedido:', error);
      throw error;
    }
  },

  // Actualizar estado del pago
  updateEstado: async (id_pago: string, nuevoEstado: Pago['estado']): Promise<void> => {
    try {
      const docRef = doc(db, 'pagos', id_pago);
      await updateDoc(docRef, {
        estado: nuevoEstado,
        fecha_actualizacion: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error al actualizar estado del pago:', error);
      throw error;
    }
  },

  // Confirmar pago
  confirmar: async (id_pago: string, referencia_externa?: string): Promise<void> => {
    try {
      const docRef = doc(db, 'pagos', id_pago);
      await updateDoc(docRef, {
        estado: 'confirmado',
        referencia_externa: referencia_externa || undefined,
        fecha_actualizacion: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error al confirmar pago:', error);
      throw error;
    }
  },
};

export default {
  pedidos: pedidosFirestore,
  boletas: boletasFirestore,
  pagos: pagosFirestore,
};
