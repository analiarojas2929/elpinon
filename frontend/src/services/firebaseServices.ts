// services/firebaseServices.ts
import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Tipos de datos
export interface FirebaseProduct {
  id?: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  precio_venta: number;
  precio_compra: number;
  categoria: string;
  categoria_nombre: string;
  stock_actual: number;
  stock_minimo: number;
  unidad_medida: string;
  imagen?: string;
  activo: boolean;
  fecha_creacion: Timestamp;
  fecha_actualizacion: Timestamp;
  necesita_reposicion: boolean;
  margen_ganancia?: number;
}

export interface FirebaseCategoria {
  id?: string;
  nombre: string;
  descripcion?: string;
  activo: boolean;
  fecha_creacion: Timestamp;
}

export interface FirebaseVenta {
  id?: string;
  productos: {
    producto_id: string;
    nombre: string;
    cantidad: number;
    precio_unitario: number;
    subtotal: number;
  }[];
  total: number;
  metodo_pago: string;
  cliente_id?: string;
  cliente_nombre?: string;
  cliente_email?: string;
  fecha: Timestamp;
  estado: 'completada' | 'pendiente' | 'cancelada';
}

export interface FirebaseCliente {
  id?: string;
  nombre: string;
  email: string;
  telefono?: string;
  direccion?: string;
  fecha_registro: Timestamp;
  activo: boolean;
}

// ============ SERVICIOS DE PRODUCTOS ============
export const productosFirebaseService = {
  // Obtener todos los productos
  async getAll(): Promise<FirebaseProduct[]> {
    try {
      const productosCollection = collection(db, 'productos');
      const productosSnapshot = await getDocs(productosCollection);
      return productosSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as FirebaseProduct));
    } catch (error) {
      console.error('Error al obtener productos:', error);
      throw error;
    }
  },

  // Obtener productos disponibles (con stock)
  async getAvailable(): Promise<FirebaseProduct[]> {
    try {
      const productosCollection = collection(db, 'productos');
      const q = query(
        productosCollection,
        where('activo', '==', true),
        where('stock_actual', '>', 0),
        orderBy('nombre')
      );
      const productosSnapshot = await getDocs(q);
      return productosSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as FirebaseProduct));
    } catch (error) {
      console.error('Error al obtener productos disponibles:', error);
      throw error;
    }
  },

  // Obtener producto por ID
  async getById(id: string): Promise<FirebaseProduct | null> {
    try {
      const docRef = doc(db, 'productos', id);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id: docSnap.id,
          ...docSnap.data()
        } as FirebaseProduct;
      } else {
        return null;
      }
    } catch (error) {
      console.error('Error al obtener producto:', error);
      throw error;
    }
  },

  // Crear nuevo producto
  async create(producto: Omit<FirebaseProduct, 'id' | 'fecha_creacion' | 'fecha_actualizacion'>): Promise<string> {
    try {
      const productosCollection = collection(db, 'productos');
      const nuevoProducto = {
        ...producto,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now()
      };
      
      const docRef = await addDoc(productosCollection, nuevoProducto);
      return docRef.id;
    } catch (error) {
      console.error('Error al crear producto:', error);
      throw error;
    }
  },

  // Actualizar producto
  async update(id: string, producto: Partial<FirebaseProduct>): Promise<void> {
    try {
      const docRef = doc(db, 'productos', id);
      await updateDoc(docRef, {
        ...producto,
        fecha_actualizacion: Timestamp.now()
      });
    } catch (error) {
      console.error('Error al actualizar producto:', error);
      throw error;
    }
  },

  // Eliminar producto
  async delete(id: string): Promise<void> {
    try {
      const docRef = doc(db, 'productos', id);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Error al eliminar producto:', error);
      throw error;
    }
  },

  // Buscar productos
  async search(termino: string): Promise<FirebaseProduct[]> {
    try {
      const productosCollection = collection(db, 'productos');
      const productosSnapshot = await getDocs(productosCollection);
      
      const productos = productosSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as FirebaseProduct));

      // Filtrar en el cliente (Firebase no soporta búsqueda de texto completo nativa)
      return productos.filter(producto =>
        producto.nombre.toLowerCase().includes(termino.toLowerCase()) ||
        producto.descripcion?.toLowerCase().includes(termino.toLowerCase()) ||
        producto.categoria_nombre.toLowerCase().includes(termino.toLowerCase())
      );
    } catch (error) {
      console.error('Error al buscar productos:', error);
      throw error;
    }
  },

  // Actualizar stock
  async updateStock(id: string, nuevoStock: number): Promise<void> {
    try {
      const docRef = doc(db, 'productos', id);
      await updateDoc(docRef, {
        stock_actual: nuevoStock,
        fecha_actualizacion: Timestamp.now()
      });
    } catch (error) {
      console.error('Error al actualizar stock:', error);
      throw error;
    }
  }
};

// ============ SERVICIOS DE CATEGORÍAS ============
export const categoriasFirebaseService = {
  async getAll(): Promise<FirebaseCategoria[]> {
    try {
      const categoriasCollection = collection(db, 'categorias');
      const categoriasSnapshot = await getDocs(categoriasCollection);
      return categoriasSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as FirebaseCategoria));
    } catch (error) {
      console.error('Error al obtener categorías:', error);
      throw error;
    }
  },

  async create(categoria: Omit<FirebaseCategoria, 'id' | 'fecha_creacion'>): Promise<string> {
    try {
      const categoriasCollection = collection(db, 'categorias');
      const nuevaCategoria = {
        ...categoria,
        fecha_creacion: Timestamp.now()
      };
      
      const docRef = await addDoc(categoriasCollection, nuevaCategoria);
      return docRef.id;
    } catch (error) {
      console.error('Error al crear categoría:', error);
      throw error;
    }
  }
};

// ============ SERVICIOS DE VENTAS ============
export const ventasFirebaseService = {
  async create(venta: Omit<FirebaseVenta, 'id' | 'fecha'>): Promise<string> {
    try {
      const ventasCollection = collection(db, 'ventas');
      const nuevaVenta = {
        ...venta,
        fecha: Timestamp.now()
      };
      
      const docRef = await addDoc(ventasCollection, nuevaVenta);
      
      // Actualizar stock de productos vendidos
      const batch = writeBatch(db);
      for (const item of venta.productos) {
        const productoRef = doc(db, 'productos', item.producto_id);
        const productoDoc = await getDoc(productoRef);
        
        if (productoDoc.exists()) {
          const productoData = productoDoc.data() as FirebaseProduct;
          const nuevoStock = productoData.stock_actual - item.cantidad;
          batch.update(productoRef, { 
            stock_actual: nuevoStock,
            fecha_actualizacion: Timestamp.now()
          });
        }
      }
      await batch.commit();
      
      return docRef.id;
    } catch (error) {
      console.error('Error al crear venta:', error);
      throw error;
    }
  },

  async getAll(): Promise<FirebaseVenta[]> {
    try {
      const ventasCollection = collection(db, 'ventas');
      const q = query(ventasCollection, orderBy('fecha', 'desc'));
      const ventasSnapshot = await getDocs(q);
      return ventasSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as FirebaseVenta));
    } catch (error) {
      console.error('Error al obtener ventas:', error);
      throw error;
    }
  }
};

// ============ SERVICIOS DE CLIENTES ============
export const clientesFirebaseService = {
  async create(cliente: Omit<FirebaseCliente, 'id' | 'fecha_registro'>): Promise<string> {
    try {
      const clientesCollection = collection(db, 'clientes');
      const nuevoCliente = {
        ...cliente,
        fecha_registro: Timestamp.now()
      };
      
      const docRef = await addDoc(clientesCollection, nuevoCliente);
      return docRef.id;
    } catch (error) {
      console.error('Error al crear cliente:', error);
      throw error;
    }
  },

  async getByEmail(email: string): Promise<FirebaseCliente | null> {
    try {
      const clientesCollection = collection(db, 'clientes');
      const q = query(clientesCollection, where('email', '==', email));
      const clientesSnapshot = await getDocs(q);
      
      if (!clientesSnapshot.empty) {
        const doc = clientesSnapshot.docs[0];
        return {
          id: doc.id,
          ...doc.data()
        } as FirebaseCliente;
      }
      
      return null;
    } catch (error) {
      console.error('Error al buscar cliente por email:', error);
      throw error;
    }
  }
};

// ============ INICIALIZACIÓN DE DATOS ============
export const initializeFirebaseData = async () => {
  try {
    // Verificar si ya existen datos
    const productosSnapshot = await getDocs(collection(db, 'productos'));
    if (!productosSnapshot.empty) {
      console.log('Los datos ya están inicializados');
      return;
    }

    console.log('Inicializando datos en Firebase...');

    // Crear categorías
    const categorias = [
      { nombre: 'Frutos Secos', descripcion: 'Piñones y otros frutos secos', activo: true },
      { nombre: 'Mieles', descripcion: 'Mieles artesanales y naturales', activo: true },
      { nombre: 'Granos', descripcion: 'Arroz, lentejas y otros granos', activo: true },
      { nombre: 'Aceites', descripcion: 'Aceites de cocina', activo: true },
      { nombre: 'Condimentos', descripcion: 'Azúcar, sal y condimentos', activo: true },
      { nombre: 'Lácteos', descripcion: 'Leche, quesos y productos lácteos', activo: true },
      { nombre: 'Panadería', descripcion: 'Pan fresco', activo: true },
      { nombre: 'Bebidas', descripcion: 'Bebidas gaseosas y agua', activo: true },
      { nombre: 'Frutas', descripcion: 'Frutas frescas', activo: true },
      { nombre: 'Verduras', descripcion: 'Verduras frescas', activo: true },
      { nombre: 'Conservas', descripcion: 'Productos enlatados', activo: true },
      { nombre: 'Snacks', descripcion: 'Galletas y snacks', activo: true }
    ];

    const categoriasIds: { [key: string]: string } = {};
    for (let i = 0; i < categorias.length; i++) {
      const id = await categoriasFirebaseService.create(categorias[i]);
      categoriasIds[categorias[i].nombre] = id;
    }

    console.log('Categorías creadas exitosamente');
    console.log('Datos inicializados en Firebase');

  } catch (error) {
    console.error('Error al inicializar datos:', error);
    throw error;
  }
};