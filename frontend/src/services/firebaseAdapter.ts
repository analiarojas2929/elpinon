// services/firebaseAdapter.ts
import { 
  productosFirebaseService, 
  FirebaseProduct,
  initializeFirebaseData 
} from './firebaseServices';
import { Product } from './productService';
import { Timestamp } from 'firebase/firestore';

// Convertir FirebaseProduct a Product (formato actual)
const convertFirebaseToProduct = (firebaseProduct: FirebaseProduct): Product => {
  return {
    id: parseInt(firebaseProduct.id || '0'),
    codigo: firebaseProduct.codigo,
    nombre: firebaseProduct.nombre,
    descripcion: firebaseProduct.descripcion || 'Sin descripción disponible',
    precio_venta: firebaseProduct.precio_venta,
    precio_compra: firebaseProduct.precio_compra,
    categoria: parseInt(firebaseProduct.categoria) || 1,
    categoria_nombre: firebaseProduct.categoria_nombre,
    stock_actual: firebaseProduct.stock_actual,
    stock_minimo: firebaseProduct.stock_minimo,
    unidad_medida: firebaseProduct.unidad_medida,
    imagen: firebaseProduct.imagen,
    activo: firebaseProduct.activo,
    fecha_creacion: firebaseProduct.fecha_creacion.toDate().toISOString().split('T')[0],
    fecha_actualizacion: firebaseProduct.fecha_actualizacion.toDate().toISOString().split('T')[0],
    necesita_reposicion: firebaseProduct.necesita_reposicion,
    margen_ganancia: firebaseProduct.margen_ganancia || 0
  };
};

// Convertir Product a FirebaseProduct
const convertProductToFirebase = (product: Partial<Product>): Partial<FirebaseProduct> => {
  const firebaseProduct: Partial<FirebaseProduct> = {
    codigo: product.codigo,
    nombre: product.nombre,
    descripcion: product.descripcion,
    precio_venta: typeof product.precio_venta === 'string' 
      ? parseFloat(product.precio_venta) 
      : product.precio_venta || 0,
    precio_compra: typeof product.precio_compra === 'string' 
      ? parseFloat(product.precio_compra) 
      : product.precio_compra || 0,
    categoria: product.categoria?.toString() || '1',
    categoria_nombre: product.categoria_nombre || '',
    stock_actual: product.stock_actual || 0,
    stock_minimo: product.stock_minimo || 0,
    unidad_medida: product.unidad_medida || 'unidad',
    imagen: product.imagen,
    activo: product.activo !== undefined ? product.activo : true,
    necesita_reposicion: product.necesita_reposicion || false,
    margen_ganancia: product.margen_ganancia || 0
  };

  return firebaseProduct;
};

// Adaptador del servicio de productos para Firebase
export const firebaseProductService = {
  // Obtener productos disponibles
  async getAvailableProducts(): Promise<Product[]> {
    try {
      console.log('🔥 Obteniendo productos desde Firebase...');
      
      // Inicializar datos si es necesario
      await initializeFirebaseData();
      
      const firebaseProducts = await productosFirebaseService.getAvailable();
      console.log(`🔥 ${firebaseProducts.length} productos obtenidos desde Firebase`);
      
      return firebaseProducts.map(convertFirebaseToProduct);
    } catch (error) {
      console.error('❌ Error al obtener productos desde Firebase:', error);
      // Retornar productos por defecto si Firebase falla
      return getDefaultProducts();
    }
  },

  // Obtener todos los productos
  async getAllProducts(): Promise<Product[]> {
    try {
      const firebaseProducts = await productosFirebaseService.getAll();
      return firebaseProducts.map(convertFirebaseToProduct);
    } catch (error) {
      console.error('❌ Error al obtener todos los productos:', error);
      return getDefaultProducts();
    }
  },

  // Buscar productos
  async searchProducts(searchTerm: string): Promise<Product[]> {
    try {
      const firebaseProducts = await productosFirebaseService.search(searchTerm);
      return firebaseProducts.map(convertFirebaseToProduct);
    } catch (error) {
      console.error('❌ Error al buscar productos:', error);
      return [];
    }
  },

  // Crear producto
  async createProduct(product: Omit<Product, 'id'>): Promise<Product> {
    try {
      const firebaseProduct = convertProductToFirebase(product);
      const id = await productosFirebaseService.create(firebaseProduct as Omit<FirebaseProduct, 'id' | 'fecha_creacion' | 'fecha_actualizacion'>);
      
      // Retornar el producto creado
      const createdProduct = await productosFirebaseService.getById(id);
      if (createdProduct) {
        return convertFirebaseToProduct(createdProduct);
      }
      throw new Error('No se pudo obtener el producto creado');
    } catch (error) {
      console.error('❌ Error al crear producto:', error);
      throw error;
    }
  },

  // Actualizar producto
  async updateProduct(id: number, product: Partial<Product>): Promise<Product> {
    try {
      const firebaseProduct = convertProductToFirebase(product);
      await productosFirebaseService.update(id.toString(), firebaseProduct);
      
      const updatedProduct = await productosFirebaseService.getById(id.toString());
      if (updatedProduct) {
        return convertFirebaseToProduct(updatedProduct);
      }
      throw new Error('No se pudo obtener el producto actualizado');
    } catch (error) {
      console.error('❌ Error al actualizar producto:', error);
      throw error;
    }
  },

  // Eliminar producto
  async deleteProduct(id: number): Promise<void> {
    try {
      await productosFirebaseService.delete(id.toString());
    } catch (error) {
      console.error('❌ Error al eliminar producto:', error);
      throw error;
    }
  }
};

// Productos por defecto como fallback
function getDefaultProducts(): Product[] {
  return [
    {
      id: 1,
      codigo: 'PIN001',
      nombre: 'Piñones Premium 500g',
      descripcion: 'Piñones de araucaria de la mejor calidad, tostados artesanalmente',
      precio_venta: 25000,
      precio_compra: 20000,
      categoria: 1,
      categoria_nombre: 'Frutos Secos',
      stock_actual: 15,
      stock_minimo: 5,
      unidad_medida: 'kg',
      imagen: 'https://images.unsplash.com/photo-1448043552756-e747b7a2b2b8?w=600&h=400&fit=crop',
      activo: true,
      fecha_creacion: '2024-01-15',
      fecha_actualizacion: '2024-01-15',
      necesita_reposicion: false,
      margen_ganancia: 25,
    },
    {
      id: 2,
      codigo: 'MIE001',
      nombre: 'Miel de Araucaria 250ml',
      descripcion: 'Miel pura de flores de araucaria, cosechada artesanalmente',
      precio_venta: 12000,
      precio_compra: 9000,
      categoria: 2,
      categoria_nombre: 'Mieles',
      stock_actual: 8,
      stock_minimo: 3,
      unidad_medida: 'ml',
      imagen: 'https://images.unsplash.com/photo-1471943311424-646960669fbc?w=600&h=400&fit=crop',
      activo: true,
      fecha_creacion: '2024-01-15',
      fecha_actualizacion: '2024-01-15',
      necesita_reposicion: false,
      margen_ganancia: 33,
    },
    {
      id: 3,
      codigo: 'ARR001',
      nombre: 'Arroz Grado 2 - 1kg',
      descripcion: 'Arroz nacional de excelente calidad para el día a día',
      precio_venta: 1800,
      precio_compra: 1400,
      categoria: 3,
      categoria_nombre: 'Granos',
      stock_actual: 45,
      stock_minimo: 10,
      unidad_medida: 'kg',
      imagen: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&h=400&fit=crop',
      activo: true,
      fecha_creacion: '2024-01-15',
      fecha_actualizacion: '2024-01-15',
      necesita_reposicion: false,
      margen_ganancia: 20,
    }
  ];
}