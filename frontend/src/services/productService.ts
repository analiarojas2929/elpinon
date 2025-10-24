import axios from 'axios';

const API_URL = 'http://localhost:8001/api/productos/productos';

// Helper function para formatear precios en peso chileno
export const formatPrice = (price: string | number): string => {
  const numPrice = typeof price === 'string' ? parseFloat(price) : price;
  if (isNaN(numPrice)) return '$0';
  
  // Formatear con separadores de miles para peso chileno
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(numPrice);
};

// Helper function para obtener imagen del producto
export const getProductImage = (product: Product): string => {
  // Si tiene imagen en la API, usarla
  if (product.imagen) {
    return `http://localhost:8001${product.imagen}`;
  }
  
  // Imágenes por categoría usando Unsplash
  const imagesByCategory: { [key: string]: string } = {
    'Abarrotes': 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop&auto=format',
    'Bebidas': 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&h=300&fit=crop&auto=format',
    'Lácteos': 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=300&fit=crop&auto=format',
    'Panadería': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=300&fit=crop&auto=format',
  };
  
  // Imágenes específicas por nombre de producto
  const imagesByName: { [key: string]: string } = {
    'arroz': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=300&fit=crop&auto=format',
    'aceite': 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&h=300&fit=crop&auto=format',
    'coca': 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400&h=300&fit=crop&auto=format',
    'leche': 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=300&fit=crop&auto=format',
    'pan': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=300&fit=crop&auto=format',
    'frijol': 'https://images.unsplash.com/photo-1583838792582-4e7b01c8c7be?w=400&h=300&fit=crop&auto=format',
    'garbanzo': 'https://images.unsplash.com/photo-1583838792582-4e7b01c8c7be?w=400&h=300&fit=crop&auto=format',
    'lenteja': 'https://images.unsplash.com/photo-1583838792582-4e7b01c8c7be?w=400&h=300&fit=crop&auto=format',
    'quinua': 'https://images.unsplash.com/photo-1567197908348-1306301dcdb3?w=400&h=300&fit=crop&auto=format',
    'sal': 'https://images.unsplash.com/photo-1518735012996-72209a9fb7dc?w=400&h=300&fit=crop&auto=format',
    'azúcar': 'https://images.unsplash.com/photo-1587735243615-c03f25aaff15?w=400&h=300&fit=crop&auto=format'
  };
  
  // Buscar por nombre del producto
  const productNameLower = product.nombre.toLowerCase();
  for (const [keyword, imageUrl] of Object.entries(imagesByName)) {
    if (productNameLower.includes(keyword)) {
      return imageUrl;
    }
  }
  
  // Buscar por categoría
  if (imagesByCategory[product.categoria_nombre]) {
    return imagesByCategory[product.categoria_nombre];
  }
  
  // Imagen por defecto
  return 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop&auto=format';
};

export interface Product {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  precio_venta: string | number; // Puede llegar como string desde la API
  precio_compra: string | number;
  categoria: number;
  categoria_nombre: string;
  stock_actual: number;
  stock_minimo: number;
  unidad_medida: string;
  imagen?: string;
  activo: boolean;
  fecha_creacion: string;
  fecha_actualizacion: string;
  necesita_reposicion: boolean;
  margen_ganancia: number;
}

export const productService = {
  // Obtener todos los productos
  async getProducts(): Promise<Product[]> {
    try {
      console.log('🌐 Haciendo petición a:', `${API_URL}/`);
      const response = await axios.get(`${API_URL}/`);
      console.log('✅ Respuesta recibida:', response.status, response.data);
      
      // Django REST Framework devuelve datos paginados por defecto
      // La estructura es: { count: number, next: string|null, previous: string|null, results: Product[] }
      const data = response.data;
      if (data.results && Array.isArray(data.results)) {
        console.log('📊 Productos encontrados:', data.results.length);
        return data.results;
      } else if (Array.isArray(data)) {
        // En caso de que la API devuelva directamente un array
        console.log('📊 Productos encontrados (array directo):', data.length);
        return data;
      } else {
        console.error('❌ Estructura de datos inesperada:', data);
        throw new Error('Estructura de datos inesperada de la API');
      }
    } catch (error) {
      console.error('❌ Error al obtener productos:', error);
      if (axios.isAxiosError(error)) {
        console.error('📡 Error de red:', error.response?.status, error.response?.data);
        console.error('🔗 URL intentada:', error.config?.url);
      }
      throw error;
    }
  },

  // Obtener producto por ID
  async getProduct(id: number): Promise<Product> {
    try {
      const response = await axios.get(`${API_URL}/${id}/`);
      return response.data;
    } catch (error) {
      console.error('Error al obtener producto:', error);
      throw error;
    }
  },

  // Buscar productos
  async searchProducts(query: string): Promise<Product[]> {
    try {
      const response = await axios.get(`${API_URL}/?search=${query}`);
      const data = response.data;
      return data.results && Array.isArray(data.results) ? data.results : (Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error al buscar productos:', error);
      throw error;
    }
  },

  // Filtrar productos por categoría
  async getProductsByCategory(category: string): Promise<Product[]> {
    try {
      const response = await axios.get(`${API_URL}/?categoria=${category}`);
      const data = response.data;
      return data.results && Array.isArray(data.results) ? data.results : (Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error al filtrar productos:', error);
      throw error;
    }
  }
};