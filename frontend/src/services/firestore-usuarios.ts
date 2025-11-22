/**
 * Servicio de Usuarios para Firestore
 * Usa nombres exactos del esquema Oracle: id_usuario, nombre_completo, correo_electronico, etc.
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
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';

/**
 * Interfaces basadas en el esquema Oracle
 */

export interface Usuario {
  id_usuario?: string;
  nombre_completo: string;
  correo_electronico: string;
  telefono?: string;
  rut?: string; // RUT chileno
  uid_firebase?: string; // Para vincular con Firebase Auth
  id_rol: string; // Referencia a roles_usuario
  fecha_registro: Timestamp;
  esta_activo: boolean;
}

export interface RolUsuario {
  id_rol?: string;
  codigo: string; // 'cliente', 'admin', 'repartidor'
  nombre_rol: string;
  descripcion?: string;
}

export interface DireccionUsuario {
  id_direccion?: string;
  id_usuario: string;
  calle: string;
  numero?: string;
  comuna: string;
  ciudad: string;
  region: string;
  codigo_postal?: string;
  detalles_adicionales?: string;
  es_principal: boolean;
  esta_activa: boolean;
  fecha_creacion: Timestamp;
}

/**
 * ============================================
 * SERVICIO DE USUARIOS
 * ============================================
 */

export const usuariosFirestore = {
  // Crear usuario
  create: async (usuario: Omit<Usuario, 'id_usuario' | 'fecha_registro'>): Promise<string> => {
    try {
      const nuevoUsuario = {
        ...usuario,
        fecha_registro: Timestamp.now(),
        esta_activo: true,
      };
      
      const docRef = await addDoc(collection(db, 'usuarios'), nuevoUsuario);
      return docRef.id;
    } catch (error) {
      console.error('Error al crear usuario:', error);
      throw error;
    }
  },

  // Obtener usuario por ID
  getById: async (id_usuario: string): Promise<Usuario | null> => {
    try {
      const docRef = doc(db, 'usuarios', id_usuario);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id_usuario: docSnap.id,
          ...docSnap.data()
        } as Usuario;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener usuario:', error);
      throw error;
    }
  },

  // Obtener usuario por UID de Firebase
  getByUidFirebase: async (uid_firebase: string): Promise<Usuario | null> => {
    try {
      const q = query(
        collection(db, 'usuarios'),
        where('uid_firebase', '==', uid_firebase)
      );
      
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        return {
          id_usuario: doc.id,
          ...doc.data()
        } as Usuario;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener usuario por UID:', error);
      throw error;
    }
  },

  // Obtener usuario por correo
  getByCorreo: async (correo_electronico: string): Promise<Usuario | null> => {
    try {
      const q = query(
        collection(db, 'usuarios'),
        where('correo_electronico', '==', correo_electronico)
      );
      
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        return {
          id_usuario: doc.id,
          ...doc.data()
        } as Usuario;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener usuario por correo:', error);
      throw error;
    }
  },

  // Obtener todos los usuarios (admin)
  getAll: async (): Promise<Usuario[]> => {
    try {
      const q = query(
        collection(db, 'usuarios'),
        orderBy('fecha_registro', 'desc')
      );
      
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id_usuario: doc.id,
        ...doc.data()
      } as Usuario));
    } catch (error) {
      console.error('Error al obtener usuarios:', error);
      throw error;
    }
  },

  // Actualizar usuario
  update: async (id_usuario: string, datos: Partial<Usuario>): Promise<void> => {
    try {
      const docRef = doc(db, 'usuarios', id_usuario);
      await updateDoc(docRef, datos);
    } catch (error) {
      console.error('Error al actualizar usuario:', error);
      throw error;
    }
  },

  // Activar/Desactivar usuario
  toggleEstado: async (id_usuario: string): Promise<void> => {
    try {
      const usuario = await usuariosFirestore.getById(id_usuario);
      
      if (!usuario) {
        throw new Error('Usuario no encontrado');
      }
      
      const docRef = doc(db, 'usuarios', id_usuario);
      await updateDoc(docRef, {
        esta_activo: !usuario.esta_activo,
      });
    } catch (error) {
      console.error('Error al cambiar estado del usuario:', error);
      throw error;
    }
  },

  // Eliminar usuario
  delete: async (id_usuario: string): Promise<void> => {
    try {
      const docRef = doc(db, 'usuarios', id_usuario);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
      throw error;
    }
  },

  // Vincular con Firebase Auth
  vincularFirebaseAuth: async (id_usuario: string, uid_firebase: string): Promise<void> => {
    try {
      const docRef = doc(db, 'usuarios', id_usuario);
      await updateDoc(docRef, {
        uid_firebase: uid_firebase,
      });
    } catch (error) {
      console.error('Error al vincular con Firebase Auth:', error);
      throw error;
    }
  },
};

/**
 * ============================================
 * SERVICIO DE ROLES DE USUARIO
 * ============================================
 */

export const rolesUsuarioFirestore = {
  // Crear rol
  create: async (rol: Omit<RolUsuario, 'id_rol'>): Promise<string> => {
    try {
      const docRef = await addDoc(collection(db, 'roles_usuario'), rol);
      return docRef.id;
    } catch (error) {
      console.error('Error al crear rol:', error);
      throw error;
    }
  },

  // Obtener rol por ID
  getById: async (id_rol: string): Promise<RolUsuario | null> => {
    try {
      const docRef = doc(db, 'roles_usuario', id_rol);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id_rol: docSnap.id,
          ...docSnap.data()
        } as RolUsuario;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener rol:', error);
      throw error;
    }
  },

  // Obtener todos los roles
  getAll: async (): Promise<RolUsuario[]> => {
    try {
      const snapshot = await getDocs(collection(db, 'roles_usuario'));
      
      return snapshot.docs.map(doc => ({
        id_rol: doc.id,
        ...doc.data()
      } as RolUsuario));
    } catch (error) {
      console.error('Error al obtener roles:', error);
      throw error;
    }
  },

  // Obtener rol por nombre
  getByNombre: async (nombre_rol: string): Promise<RolUsuario | null> => {
    try {
      const q = query(
        collection(db, 'roles_usuario'),
        where('nombre_rol', '==', nombre_rol)
      );
      
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        return {
          id_rol: doc.id,
          ...doc.data()
        } as RolUsuario;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener rol por nombre:', error);
      throw error;
    }
  },

  // Obtener rol por código
  getByCode: async (codigo: string): Promise<RolUsuario | null> => {
    try {
      const q = query(
        collection(db, 'roles_usuario'),
        where('codigo', '==', codigo)
      );
      
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        return {
          id_rol: doc.id,
          ...doc.data()
        } as RolUsuario;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener rol por código:', error);
      throw error;
    }
  },
};

/**
 * ============================================
 * SERVICIO DE DIRECCIONES
 * ============================================
 */

export const direccionesFirestore = {
  // Crear dirección
  create: async (direccion: Omit<DireccionUsuario, 'id_direccion' | 'fecha_creacion'>): Promise<string> => {
    try {
      const batch = writeBatch(db);
      
      // Si es principal, desmarcar las demás direcciones del usuario
      if (direccion.es_principal) {
        const q = query(
          collection(db, 'direcciones_usuario'),
          where('id_usuario', '==', direccion.id_usuario),
          where('es_principal', '==', true)
        );
        
        const snapshot = await getDocs(q);
        snapshot.docs.forEach(doc => {
          batch.update(doc.ref, { es_principal: false });
        });
      }
      
      // Crear nueva dirección
      const nuevaDireccion = {
        ...direccion,
        fecha_creacion: Timestamp.now(),
        esta_activa: true,
      };
      
      const docRef = doc(collection(db, 'direcciones_usuario'));
      batch.set(docRef, nuevaDireccion);
      
      await batch.commit();
      return docRef.id;
    } catch (error) {
      console.error('Error al crear dirección:', error);
      throw error;
    }
  },

  // Obtener dirección por ID
  getById: async (id_direccion: string): Promise<DireccionUsuario | null> => {
    try {
      const docRef = doc(db, 'direcciones_usuario', id_direccion);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id_direccion: docSnap.id,
          ...docSnap.data()
        } as DireccionUsuario;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener dirección:', error);
      throw error;
    }
  },

  // Obtener direcciones de un usuario
  getByUsuario: async (id_usuario: string, solo_activas = true): Promise<DireccionUsuario[]> => {
    try {
      const constraints = [
        where('id_usuario', '==', id_usuario),
        orderBy('es_principal', 'desc'),
        orderBy('fecha_creacion', 'desc')
      ];
      
      if (solo_activas) {
        constraints.splice(1, 0, where('esta_activa', '==', true));
      }
      
      const q = query(collection(db, 'direcciones_usuario'), ...constraints);
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id_direccion: doc.id,
        ...doc.data()
      } as DireccionUsuario));
    } catch (error) {
      console.error('Error al obtener direcciones del usuario:', error);
      throw error;
    }
  },

  // Obtener dirección principal
  getPrincipal: async (id_usuario: string): Promise<DireccionUsuario | null> => {
    try {
      const q = query(
        collection(db, 'direcciones_usuario'),
        where('id_usuario', '==', id_usuario),
        where('es_principal', '==', true),
        where('esta_activa', '==', true)
      );
      
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        return {
          id_direccion: doc.id,
          ...doc.data()
        } as DireccionUsuario;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener dirección principal:', error);
      throw error;
    }
  },

  // Actualizar dirección
  update: async (id_direccion: string, datos: Partial<DireccionUsuario>): Promise<void> => {
    try {
      const batch = writeBatch(db);
      const docRef = doc(db, 'direcciones_usuario', id_direccion);
      
      // Si se marca como principal, desmarcar las demás
      if (datos.es_principal) {
        const direccion = await direccionesFirestore.getById(id_direccion);
        
        if (direccion) {
          const q = query(
            collection(db, 'direcciones_usuario'),
            where('id_usuario', '==', direccion.id_usuario),
            where('es_principal', '==', true)
          );
          
          const snapshot = await getDocs(q);
          snapshot.docs.forEach(doc => {
            if (doc.id !== id_direccion) {
              batch.update(doc.ref, { es_principal: false });
            }
          });
        }
      }
      
      batch.update(docRef, datos);
      await batch.commit();
    } catch (error) {
      console.error('Error al actualizar dirección:', error);
      throw error;
    }
  },

  // Activar/Desactivar dirección
  toggleEstado: async (id_direccion: string): Promise<void> => {
    try {
      const direccion = await direccionesFirestore.getById(id_direccion);
      
      if (!direccion) {
        throw new Error('Dirección no encontrada');
      }
      
      const docRef = doc(db, 'direcciones_usuario', id_direccion);
      await updateDoc(docRef, {
        esta_activa: !direccion.esta_activa,
      });
    } catch (error) {
      console.error('Error al cambiar estado de la dirección:', error);
      throw error;
    }
  },

  // Eliminar dirección
  delete: async (id_direccion: string): Promise<void> => {
    try {
      const docRef = doc(db, 'direcciones_usuario', id_direccion);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Error al eliminar dirección:', error);
      throw error;
    }
  },
};

/**
 * ============================================
 * SERVICIO DE ROLES DE USUARIO
 * ============================================
 */

export const rolesFirestore = {
  // Obtener todos los roles
  getAll: async (): Promise<RolUsuario[]> => {
    try {
      const snapshot = await getDocs(collection(db, 'roles_usuario'));
      return snapshot.docs.map(doc => ({
        id_rol: doc.id,
        ...doc.data()
      } as RolUsuario));
    } catch (error) {
      console.error('Error al obtener roles:', error);
      throw error;
    }
  },

  // Obtener rol por ID
  getById: async (id_rol: string): Promise<RolUsuario | null> => {
    try {
      const docRef = doc(db, 'roles_usuario', id_rol);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id_rol: docSnap.id,
          ...docSnap.data()
        } as RolUsuario;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener rol:', error);
      throw error;
    }
  },

  // Obtener rol por código
  getByCode: async (codigo: string): Promise<RolUsuario | null> => {
    try {
      const q = query(
        collection(db, 'roles_usuario'),
        where('codigo', '==', codigo)
      );
      
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        return {
          id_rol: doc.id,
          ...doc.data()
        } as RolUsuario;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener rol por código:', error);
      throw error;
    }
  },
};

export default {
  usuarios: usuariosFirestore,
  roles: rolesUsuarioFirestore,
  direcciones: direccionesFirestore,
};
