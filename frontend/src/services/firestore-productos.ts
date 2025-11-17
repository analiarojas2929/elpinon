/**
 * Servicio de Productos para Firestore
 * Usa nombres exactos del esquema Oracle: id_producto, nombre_producto, etc.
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
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { 
  ref, 
  uploadBytes, 
  getDownloadURL, 
  deleteObject 
} from 'firebase/storage';
import { storage } from '../config/firebase';

/**
 * Interfaces basadas en el esquema Oracle
 */

export interface Categoria {
  id_categoria?: string;
  nombre_categoria: string;
  slug: string;
  descripcion?: string;
  esta_activa: boolean;
  fecha_creacion: Timestamp;
}

export interface Producto {
  id_producto?: string;
  id_categoria: string;
  nombre_producto: string;
  descripcion?: string;
  precio: number;
  stock_disponible: number;
  url_imagen?: string;
  codigo_sku?: string;
  esta_activo: boolean;
  fecha_creacion: Timestamp;
  fecha_actualizacion: Timestamp;
}

export interface MovimientoStock {
  id_movimiento?: string;
  id_producto: string;
  tipo_movimiento: 'ingreso' | 'venta' | 'ajuste' | 'devolucion';
  cantidad: number;
  origen?: string;
  notas?: string;
  fecha_movimiento: Timestamp;
}

export interface ResenaProducto {
  id_resena?: string;
  id_producto: string;
  id_usuario: string;
  calificacion: number;
  comentario?: string;
  fecha_creacion: Timestamp;
}

/**
 * ============================================
 * SERVICIO DE CATEGORÍAS
 * ============================================
 */

export const categoriasFirestore = {
  // Obtener todas las categorías
  getAll: async (soloActivas = true): Promise<Categoria[]> => {
    try {
      const constraints: QueryConstraint[] = [];
      
      if (soloActivas) {
        constraints.push(where('esta_activa', '==', true));
      }
      
      constraints.push(orderBy('nombre_categoria', 'asc'));
      
      const q = query(collection(db, 'categorias'), ...constraints);
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id_categoria: doc.id,
        ...doc.data()
      } as Categoria));
    } catch (error) {
      console.error('Error al obtener categorías:', error);
      throw error;
    }
  },

  // Obtener categoría por ID
  getById: async (id_categoria: string): Promise<Categoria | null> => {
    try {
      const docRef = doc(db, 'categorias', id_categoria);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id_categoria: docSnap.id,
          ...docSnap.data()
        } as Categoria;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener categoría:', error);
      throw error;
    }
  },

  // Crear categoría
  create: async (data: Omit<Categoria, 'id_categoria' | 'fecha_creacion'>): Promise<string> => {
    try {
      const nuevaCategoria = {
        ...data,
        fecha_creacion: Timestamp.now(),
      };
      
      const docRef = await addDoc(collection(db, 'categorias'), nuevaCategoria);
      return docRef.id;
    } catch (error) {
      console.error('Error al crear categoría:', error);
      throw error;
    }
  },

  // Actualizar categoría
  update: async (id_categoria: string, data: Partial<Categoria>): Promise<void> => {
    try {
      const docRef = doc(db, 'categorias', id_categoria);
      await updateDoc(docRef, data as DocumentData);
    } catch (error) {
      console.error('Error al actualizar categoría:', error);
      throw error;
    }
  },

  // Eliminar categoría
  delete: async (id_categoria: string): Promise<void> => {
    try {
      const docRef = doc(db, 'categorias', id_categoria);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Error al eliminar categoría:', error);
      throw error;
    }
  },

  // Alternar estado activo/inactivo
  toggleStatus: async (id_categoria: string): Promise<void> => {
    try {
      const categoria = await categoriasFirestore.getById(id_categoria);
      if (categoria) {
        await categoriasFirestore.update(id_categoria, {
          esta_activa: !categoria.esta_activa
        });
      }
    } catch (error) {
      console.error('Error al cambiar estado de categoría:', error);
      throw error;
    }
  },
};

/**
 * ============================================
 * SERVICIO DE PRODUCTOS
 * ============================================
 */

export const productosFirestore = {
  // Obtener todos los productos
  getAll: async (filtros?: {
    soloActivos?: boolean;
    id_categoria?: string;
    busqueda?: string;
  }): Promise<Producto[]> => {
    try {
      const constraints: QueryConstraint[] = [];
      
      if (filtros?.soloActivos) {
        constraints.push(where('esta_activo', '==', true));
      }
      
      if (filtros?.id_categoria) {
        constraints.push(where('id_categoria', '==', filtros.id_categoria));
      }
      
      constraints.push(orderBy('nombre_producto', 'asc'));
      
      const q = query(collection(db, 'productos'), ...constraints);
      const snapshot = await getDocs(q);
      
      let productos = snapshot.docs.map(doc => ({
        id_producto: doc.id,
        ...doc.data()
      } as Producto));
      
      // Filtro de búsqueda por texto (cliente-side porque Firestore no tiene LIKE)
      if (filtros?.busqueda) {
        const busqueda = filtros.busqueda.toLowerCase();
        productos = productos.filter(p => 
          p.nombre_producto.toLowerCase().includes(busqueda) ||
          p.descripcion?.toLowerCase().includes(busqueda) ||
          p.codigo_sku?.toLowerCase().includes(busqueda)
        );
      }
      
      return productos;
    } catch (error) {
      console.error('Error al obtener productos:', error);
      throw error;
    }
  },

  // Obtener producto por ID
  getById: async (id_producto: string): Promise<Producto | null> => {
    try {
      const docRef = doc(db, 'productos', id_producto);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return {
          id_producto: docSnap.id,
          ...docSnap.data()
        } as Producto;
      }
      
      return null;
    } catch (error) {
      console.error('Error al obtener producto:', error);
      throw error;
    }
  },

  // Crear producto
  create: async (data: Omit<Producto, 'id_producto' | 'fecha_creacion' | 'fecha_actualizacion'>, imagen?: File): Promise<string> => {
    try {
      let url_imagen: string | undefined;
      
      // Subir imagen si existe
      if (imagen) {
        url_imagen = await productosFirestore.uploadImage(imagen);
      } else if (data.url_imagen) {
        url_imagen = data.url_imagen;
      }
      
      // Construir el objeto del producto sin campos undefined
      const nuevoProducto: any = {
        nombre_producto: data.nombre_producto,
        id_categoria: data.id_categoria,
        precio: data.precio,
        stock_disponible: data.stock_disponible,
        esta_activo: data.esta_activo,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      };
      
      // Solo agregar campos opcionales si tienen valor
      if (data.descripcion) nuevoProducto.descripcion = data.descripcion;
      if (data.codigo_sku) nuevoProducto.codigo_sku = data.codigo_sku;
      if (url_imagen) nuevoProducto.url_imagen = url_imagen;
      
      const docRef = await addDoc(collection(db, 'productos'), nuevoProducto);
      return docRef.id;
    } catch (error) {
      console.error('Error al crear producto:', error);
      throw error;
    }
  },

  // Actualizar producto
  update: async (id_producto: string, data: Partial<Producto>, imagen?: File): Promise<void> => {
    try {
      let url_imagen = data.url_imagen;
      
      // Subir nueva imagen si existe
      if (imagen) {
        // Eliminar imagen anterior si existe
        const productoActual = await productosFirestore.getById(id_producto);
        if (productoActual?.url_imagen) {
          await productosFirestore.deleteImage(productoActual.url_imagen);
        }
        
        url_imagen = await productosFirestore.uploadImage(imagen);
      }
      
      // Construir objeto de actualización sin campos undefined
      const updateData: any = {
        fecha_actualizacion: Timestamp.now(),
      };
      
      // Solo agregar campos que tienen valor
      if (data.nombre_producto !== undefined) updateData.nombre_producto = data.nombre_producto;
      if (data.descripcion !== undefined) updateData.descripcion = data.descripcion;
      if (data.id_categoria !== undefined) updateData.id_categoria = data.id_categoria;
      if (data.precio !== undefined) updateData.precio = data.precio;
      if (data.stock_disponible !== undefined) updateData.stock_disponible = data.stock_disponible;
      if (data.codigo_sku !== undefined) updateData.codigo_sku = data.codigo_sku;
      if (data.esta_activo !== undefined) updateData.esta_activo = data.esta_activo;
      if (url_imagen !== undefined) updateData.url_imagen = url_imagen;
      
      const docRef = doc(db, 'productos', id_producto);
      await updateDoc(docRef, updateData);
    } catch (error) {
      console.error('Error al actualizar producto:', error);
      throw error;
    }
  },

  // Eliminar producto
  delete: async (id_producto: string): Promise<void> => {
    try {
      // Eliminar imagen si existe
      const producto = await productosFirestore.getById(id_producto);
      if (producto?.url_imagen) {
        await productosFirestore.deleteImage(producto.url_imagen);
      }
      
      const docRef = doc(db, 'productos', id_producto);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Error al eliminar producto:', error);
      throw error;
    }
  },

  // Alternar estado activo/inactivo
  toggleStatus: async (id_producto: string): Promise<void> => {
    try {
      const producto = await productosFirestore.getById(id_producto);
      if (producto) {
        await productosFirestore.update(id_producto, {
          esta_activo: !producto.esta_activo
        });
      }
    } catch (error) {
      console.error('Error al cambiar estado de producto:', error);
      throw error;
    }
  },

  // Actualizar stock
  updateStock: async (id_producto: string, nuevoStock: number): Promise<void> => {
    try {
      const docRef = doc(db, 'productos', id_producto);
      await updateDoc(docRef, {
        stock_disponible: nuevoStock,
        fecha_actualizacion: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error al actualizar stock:', error);
      throw error;
    }
  },

  // Obtener productos con stock bajo (menos del mínimo)
  getStockBajo: async (stockMinimo = 10): Promise<Producto[]> => {
    try {
      const q = query(
        collection(db, 'productos'),
        where('esta_activo', '==', true),
        orderBy('stock_disponible', 'asc')
      );
      
      const snapshot = await getDocs(q);
      const productos = snapshot.docs.map(doc => ({
        id_producto: doc.id,
        ...doc.data()
      } as Producto));
      
      return productos.filter(p => p.stock_disponible < stockMinimo);
    } catch (error) {
      console.error('Error al obtener productos con stock bajo:', error);
      throw error;
    }
  },

  // Subir imagen a Firebase Storage
  uploadImage: async (file: File): Promise<string> => {
    try {
      const timestamp = Date.now();
      const fileName = `productos/${timestamp}_${file.name}`;
      const storageRef = ref(storage, fileName);
      
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      
      return url;
    } catch (error) {
      console.error('Error al subir imagen:', error);
      throw error;
    }
  },

  // Eliminar imagen de Firebase Storage
  deleteImage: async (url: string): Promise<void> => {
    try {
      const storageRef = ref(storage, url);
      await deleteObject(storageRef);
    } catch (error) {
      console.error('Error al eliminar imagen:', error);
      // No lanzar error si la imagen no existe
    }
  },
};

/**
 * ============================================
 * SERVICIO DE MOVIMIENTOS DE STOCK
 * ============================================
 */

export const movimientosStockFirestore = {
  // Registrar movimiento de stock
  registrar: async (movimiento: Omit<MovimientoStock, 'id_movimiento' | 'fecha_movimiento'>): Promise<string> => {
    try {
      const nuevoMovimiento = {
        ...movimiento,
        fecha_movimiento: Timestamp.now(),
      };
      
      // Guardar en subcolección del producto
      const docRef = await addDoc(
        collection(db, `productos/${movimiento.id_producto}/movimientos_stock`),
        nuevoMovimiento
      );
      
      return docRef.id;
    } catch (error) {
      console.error('Error al registrar movimiento de stock:', error);
      throw error;
    }
  },

  // Obtener movimientos de un producto
  getByProducto: async (id_producto: string, limite = 50): Promise<MovimientoStock[]> => {
    try {
      const q = query(
        collection(db, `productos/${id_producto}/movimientos_stock`),
        orderBy('fecha_movimiento', 'desc'),
        limit(limite)
      );
      
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id_movimiento: doc.id,
        ...doc.data()
      } as MovimientoStock));
    } catch (error) {
      console.error('Error al obtener movimientos de stock:', error);
      throw error;
    }
  },
};

/**
 * ============================================
 * SERVICIO DE RESEÑAS DE PRODUCTOS
 * ============================================
 */

export const resenasFirestore = {
  // Crear reseña
  create: async (resena: Omit<ResenaProducto, 'id_resena' | 'fecha_creacion'>): Promise<string> => {
    try {
      const nuevaResena = {
        ...resena,
        fecha_creacion: Timestamp.now(),
      };
      
      // Guardar en subcolección del producto
      const docRef = await addDoc(
        collection(db, `productos/${resena.id_producto}/resenas_producto`),
        nuevaResena
      );
      
      return docRef.id;
    } catch (error) {
      console.error('Error al crear reseña:', error);
      throw error;
    }
  },

  // Obtener reseñas de un producto
  getByProducto: async (id_producto: string): Promise<ResenaProducto[]> => {
    try {
      const q = query(
        collection(db, `productos/${id_producto}/resenas_producto`),
        orderBy('fecha_creacion', 'desc')
      );
      
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => ({
        id_resena: doc.id,
        ...doc.data()
      } as ResenaProducto));
    } catch (error) {
      console.error('Error al obtener reseñas:', error);
      throw error;
    }
  },

  // Obtener promedio de calificaciones
  getPromedioCalificacion: async (id_producto: string): Promise<number> => {
    try {
      const resenas = await resenasFirestore.getByProducto(id_producto);
      
      if (resenas.length === 0) return 0;
      
      const suma = resenas.reduce((acc, r) => acc + r.calificacion, 0);
      return suma / resenas.length;
    } catch (error) {
      console.error('Error al calcular promedio de calificaciones:', error);
      return 0;
    }
  },

  // Eliminar reseña
  delete: async (id_producto: string, id_resena: string): Promise<void> => {
    try {
      const docRef = doc(db, `productos/${id_producto}/resenas_producto`, id_resena);
      await deleteDoc(docRef);
    } catch (error) {
      console.error('Error al eliminar reseña:', error);
      throw error;
    }
  },
};

export default {
  categorias: categoriasFirestore,
  productos: productosFirestore,
  movimientosStock: movimientosStockFirestore,
  resenas: resenasFirestore,
};
