import axios from 'axios';
import { firebaseProductService } from './firebaseAdapter';

const API_URL = 'http://localhost:8001/api/productos/productos';

// API externa de respaldo para productos de supermercado
const EXTERNAL_API_URL = 'https://world.openfoodfacts.org/api/v0/product';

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
    'Carnes': 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=400&h=300&fit=crop&auto=format',
    'Frutas': 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=400&h=300&fit=crop&auto=format',
    'Verduras': 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&h=300&fit=crop&auto=format',
    'Congelados': 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop&auto=format',
    'Limpieza': 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=400&h=300&fit=crop&auto=format',
    'Snacks': 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400&h=300&fit=crop&auto=format',
    'Conservas': 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=400&h=300&fit=crop&auto=format',
    'Granos': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=300&fit=crop&auto=format',
    'Condimentos': 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=300&fit=crop&auto=format',
  };
  
  // Imágenes específicas por nombre de producto
  const imagesByName: { [key: string]: string } = {
    // Granos y cereales
    'arroz': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&h=300&fit=crop&auto=format',
    'quinua': 'https://images.unsplash.com/photo-1567197908348-1306301dcdb3?w=400&h=300&fit=crop&auto=format',
    'avena': 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&h=300&fit=crop&auto=format',
    'trigo': 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&h=300&fit=crop&auto=format',
    'maíz': 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=400&h=300&fit=crop&auto=format',

    // Legumbres
    'frijol': 'https://images.unsplash.com/photo-1583838792582-4e7b01c8c7be?w=400&h=300&fit=crop&auto=format',
    'garbanzo': 'https://images.unsplash.com/photo-1583838792582-4e7b01c8c7be?w=400&h=300&fit=crop&auto=format',
    'lenteja': 'https://images.unsplash.com/photo-1583838792582-4e7b01c8c7be?w=400&h=300&fit=crop&auto=format',
    'poroto': 'https://images.unsplash.com/photo-1583838792582-4e7b01c8c7be?w=400&h=300&fit=crop&auto=format',
    'arveja': 'https://images.unsplash.com/photo-1587735243615-c03f25aaff15?w=400&h=300&fit=crop&auto=format',

    // Aceites y condimentos
    'aceite': 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&h=300&fit=crop&auto=format',
    'vinagre': 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&h=300&fit=crop&auto=format',
    'sal': 'https://images.unsplash.com/photo-1518735012996-72209a9fb7dc?w=400&h=300&fit=crop&auto=format',
    'azúcar': 'https://images.unsplash.com/photo-1587735243615-c03f25aaff15?w=400&h=300&fit=crop&auto=format',
    'pimienta': 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=300&fit=crop&auto=format',
    'comino': 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=300&fit=crop&auto=format',
    'orégano': 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=300&fit=crop&auto=format',
    'canela': 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=300&fit=crop&auto=format',

    // Bebidas
    'coca': 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400&h=300&fit=crop&auto=format',
    'pepsi': 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400&h=300&fit=crop&auto=format',
    'sprite': 'https://images.unsplash.com/photo-1625772452859-1c03d5bf1137?w=400&h=300&fit=crop&auto=format',
    'fanta': 'https://images.unsplash.com/photo-1625772452859-1c03d5bf1137?w=400&h=300&fit=crop&auto=format',
    'jugo': 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=400&h=300&fit=crop&auto=format',
    'agua': 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=400&h=300&fit=crop&auto=format',
    'cerveza': 'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=400&h=300&fit=crop&auto=format',
    'vino': 'https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?w=400&h=300&fit=crop&auto=format',

    // Lácteos
    'leche': 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=300&fit=crop&auto=format',
    'queso': 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&h=300&fit=crop&auto=format',
    'yogurt': 'https://images.unsplash.com/photo-1571212515416-fca2d12e8b43?w=400&h=300&fit=crop&auto=format',
    'mantequilla': 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400&h=300&fit=crop&auto=format',
    'crema': 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=300&fit=crop&auto=format',

    // Panadería
    'pan': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=300&fit=crop&auto=format',
    'marraqueta': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=300&fit=crop&auto=format',
    'hallulla': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=300&fit=crop&auto=format',
    'dobladita': 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&h=300&fit=crop&auto=format',

    // Frutas
    'manzana': 'https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=400&h=300&fit=crop&auto=format',
    'plátano': 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400&h=300&fit=crop&auto=format',
    'naranja': 'https://images.unsplash.com/photo-1557800634-7bf3c7305596?w=400&h=300&fit=crop&auto=format',
    'limón': 'https://images.unsplash.com/photo-1568471173884-da8ace76893a?w=400&h=300&fit=crop&auto=format',
    'palta': 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=400&h=300&fit=crop&auto=format',
    'tomate': 'https://images.unsplash.com/photo-1546470427-e6e5c0b47de9?w=400&h=300&fit=crop&auto=format',
    'pera': 'https://images.unsplash.com/photo-1471193945509-9ad0617afabf?w=400&h=300&fit=crop&auto=format',
    'uva': 'https://images.unsplash.com/photo-1537640538966-79f369143f8f?w=400&h=300&fit=crop&auto=format',

    // Verduras
    'cebolla': 'https://images.unsplash.com/photo-1612636318555-0b05e0b19bd9?w=400&h=300&fit=crop&auto=format',
    'ajo': 'https://images.unsplash.com/photo-1553978297-833d24c4468a?w=400&h=300&fit=crop&auto=format',
    'papa': 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400&h=300&fit=crop&auto=format',
    'zanahoria': 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400&h=300&fit=crop&auto=format',
    'lechuga': 'https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=400&h=300&fit=crop&auto=format',
    'apio': 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=400&h=300&fit=crop&auto=format',
    'brócoli': 'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?w=400&h=300&fit=crop&auto=format',

    // Carnes
    'pollo': 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=400&h=300&fit=crop&auto=format',
    'carne': 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=400&h=300&fit=crop&auto=format',
    'pescado': 'https://images.unsplash.com/photo-1544943910-4c1dc44aab44?w=400&h=300&fit=crop&auto=format',
    'cerdo': 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=400&h=300&fit=crop&auto=format',
    'jamón': 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=400&h=300&fit=crop&auto=format',

    // Limpieza
    'detergente': 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=400&h=300&fit=crop&auto=format',
    'jabón': 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=400&h=300&fit=crop&auto=format',
    'cloro': 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=400&h=300&fit=crop&auto=format',
    'esponja': 'https://images.unsplash.com/photo-1585421514738-01798e348b17?w=400&h=300&fit=crop&auto=format',

    // Snacks
    'galleta': 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400&h=300&fit=crop&auto=format',
    'chocolate': 'https://images.unsplash.com/photo-1511381939415-e44015466834?w=400&h=300&fit=crop&auto=format',
    'caramelo': 'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?w=400&h=300&fit=crop&auto=format',
    'papas': 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400&h=300&fit=crop&auto=format',

    // Conservas
    'atún': 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=400&h=300&fit=crop&auto=format',
    'sardina': 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=400&h=300&fit=crop&auto=format',
    'mermelada': 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=400&h=300&fit=crop&auto=format',
    'conserva': 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=400&h=300&fit=crop&auto=format',

    // Productos específicos de El Piñón
    'piñón': 'https://images.unsplash.com/photo-1448043552756-e747b7a2b2b8?w=400&h=300&fit=crop&auto=format',
    'piñones': 'https://images.unsplash.com/photo-1448043552756-e747b7a2b2b8?w=400&h=300&fit=crop&auto=format',
    'miel': 'https://images.unsplash.com/photo-1471943311424-646960669fbc?w=400&h=300&fit=crop&auto=format',
    'nuez': 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400&h=300&fit=crop&auto=format',
    'almendra': 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400&h=300&fit=crop&auto=format',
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
  margen_ganancia?: number;
}

// Función para productos por defecto
const getDefaultProducts = (): Product[] => [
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
  }
];

// Productos de respaldo cuando la API local no está disponible
const getFallbackProducts = (): Product[] => {
  return [
    {
      id: 1,
      codigo: 'ARR001',
      nombre: 'Arroz Grano Largo Premium',
      descripcion: 'Arroz de grano largo, ideal para acompañamientos',
      precio_venta: 2990,
      precio_compra: 2200,
      categoria: 1,
      categoria_nombre: 'Abarrotes',
      stock_actual: 45,
      stock_minimo: 10,
      unidad_medida: 'kg',
      activo: true,
      fecha_creacion: new Date().toISOString(),
      fecha_actualizacion: new Date().toISOString(),
      necesita_reposicion: false,
      margen_ganancia: 35.9
    },
    {
      id: 2,
      codigo: 'ACE001',
      nombre: 'Aceite de Oliva Extra Virgen',
      descripcion: 'Aceite de oliva extra virgen 500ml',
      precio_venta: 4990,
      precio_compra: 3800,
      categoria: 1,
      categoria_nombre: 'Abarrotes',
      stock_actual: 23,
      stock_minimo: 5,
      unidad_medida: 'botella',
      activo: true,
      fecha_creacion: new Date().toISOString(),
      fecha_actualizacion: new Date().toISOString(),
      necesita_reposicion: false,
      margen_ganancia: 31.3
    },
    {
      id: 3,
      codigo: 'BEB001',
      nombre: 'Coca Cola 1.5L',
      descripcion: 'Bebida cola original 1.5 litros',
      precio_venta: 1890,
      precio_compra: 1350,
      categoria: 2,
      categoria_nombre: 'Bebidas',
      stock_actual: 67,
      stock_minimo: 20,
      unidad_medida: 'unidad',
      activo: true,
      fecha_creacion: new Date().toISOString(),
      fecha_actualizacion: new Date().toISOString(),
      necesita_reposicion: false,
      margen_ganancia: 40.0
    },
    {
      id: 4,
      codigo: 'LAC001',
      nombre: 'Leche Entera 1L',
      descripcion: 'Leche entera pasteurizada 1 litro',
      precio_venta: 1290,
      precio_compra: 980,
      categoria: 3,
      categoria_nombre: 'Lácteos',
      stock_actual: 34,
      stock_minimo: 15,
      unidad_medida: 'litro',
      activo: true,
      fecha_creacion: new Date().toISOString(),
      fecha_actualizacion: new Date().toISOString(),
      necesita_reposicion: false,
      margen_ganancia: 31.6
    },
    {
      id: 5,
      codigo: 'PAN001',
      nombre: 'Pan Marraqueta',
      descripcion: 'Pan marraqueta fresco del día',
      precio_venta: 450,
      precio_compra: 280,
      categoria: 4,
      categoria_nombre: 'Panadería',
      stock_actual: 89,
      stock_minimo: 30,
      unidad_medida: 'unidad',
      activo: true,
      fecha_creacion: new Date().toISOString(),
      fecha_actualizacion: new Date().toISOString(),
      necesita_reposicion: false,
      margen_ganancia: 60.7
    },
    {
      id: 6,
      codigo: 'FRU001',
      nombre: 'Manzanas Rojas',
      descripcion: 'Manzanas rojas frescas de temporada',
      precio_venta: 2490,
      precio_compra: 1800,
      categoria: 5,
      categoria_nombre: 'Frutas y Verduras',
      stock_actual: 28,
      stock_minimo: 10,
      unidad_medida: 'kg',
      activo: true,
      fecha_creacion: new Date().toISOString(),
      fecha_actualizacion: new Date().toISOString(),
      necesita_reposicion: false,
      margen_ganancia: 38.3
    },
    {
      id: 7,
      codigo: 'FRU002',
      nombre: 'Plátanos',
      descripcion: 'Plátanos amarillos maduros',
      precio_venta: 1890,
      precio_compra: 1200,
      categoria: 5,
      categoria_nombre: 'Frutas y Verduras',
      stock_actual: 42,
      stock_minimo: 15,
      unidad_medida: 'kg',
      activo: true,
      fecha_creacion: new Date().toISOString(),
      fecha_actualizacion: new Date().toISOString(),
      necesita_reposicion: false,
      margen_ganancia: 57.5
    },
    {
      id: 8,
      codigo: 'CAR001',
      nombre: 'Pollo Entero',
      descripcion: 'Pollo fresco de granja',
      precio_venta: 4990,
      precio_compra: 3500,
      categoria: 6,
      categoria_nombre: 'Carnes y Pescados',
      stock_actual: 15,
      stock_minimo: 5,
      unidad_medida: 'kg',
      activo: true,
      fecha_creacion: new Date().toISOString(),
      fecha_actualizacion: new Date().toISOString(),
      necesita_reposicion: false,
      margen_ganancia: 42.6
    },
    {
      id: 9,
      codigo: 'LIM001',
      nombre: 'Detergente Líquido',
      descripcion: 'Detergente líquido para ropa 1L',
      precio_venta: 3490,
      precio_compra: 2400,
      categoria: 7,
      categoria_nombre: 'Limpieza',
      stock_actual: 31,
      stock_minimo: 10,
      unidad_medida: 'unidad',
      activo: true,
      fecha_creacion: new Date().toISOString(),
      fecha_actualizacion: new Date().toISOString(),
      necesita_reposicion: false,
      margen_ganancia: 45.4
    },
    {
      id: 10,
      codigo: 'SNK001',
      nombre: 'Papas Fritas',
      descripcion: 'Papas fritas sabor natural 150g',
      precio_venta: 990,
      precio_compra: 650,
      categoria: 8,
      categoria_nombre: 'Snacks y Dulces',
      stock_actual: 78,
      stock_minimo: 25,
      unidad_medida: 'unidad',
      activo: true,
      fecha_creacion: new Date().toISOString(),
      fecha_actualizacion: new Date().toISOString(),
      necesita_reposicion: false,
      margen_ganancia: 52.3
    }
  ];
};

export const productService = {
  // Obtener todos los productos
  async getProducts(): Promise<Product[]> {
    try {
      console.log('🌐 Haciendo petición a:', `${API_URL}/`);
      const response = await axios.get(`${API_URL}/`, {
        timeout: 5000 // 5 segundos de timeout
      });
      console.log('✅ Respuesta recibida:', response.status, response.data);
      
      // Django REST Framework devuelve datos paginados por defecto
      const data = response.data;
      if (data.results && Array.isArray(data.results)) {
        console.log('📊 Productos encontrados:', data.results.length);
        return data.results;
      } else if (Array.isArray(data)) {
        console.log('📊 Productos encontrados (array directo):', data.length);
        return data;
      } else {
        console.error('❌ Estructura de datos inesperada:', data);
        throw new Error('Estructura de datos inesperada de la API');
      }
    } catch (error) {
      console.error('❌ Error al obtener productos desde API local:', error);
      console.log('� Usando productos de respaldo...');
      
      // Devolver productos de respaldo
      return getFallbackProducts();
    }
  },

  // Obtener producto por ID
  async getProduct(id: number): Promise<Product | null> {
    try {
      const response = await axios.get(`${API_URL}/${id}/`, { timeout: 5000 });
      return response.data;
    } catch (error) {
      console.error('Error al obtener producto desde API:', error);
      
      // Buscar en productos de respaldo
      const fallbackProducts = getFallbackProducts();
      const product = fallbackProducts.find(p => p.id === id);
      return product || null;
    }
  },

  // Buscar productos
  async searchProducts(query: string): Promise<Product[]> {
    try {
      const response = await axios.get(`${API_URL}/?search=${query}`, { timeout: 5000 });
      const data = response.data;
      return data.results && Array.isArray(data.results) ? data.results : (Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error al buscar productos en API:', error);
      
      // Buscar en productos de respaldo
      const fallbackProducts = getFallbackProducts();
      const queryLower = query.toLowerCase();
      return fallbackProducts.filter(product => 
        product.nombre.toLowerCase().includes(queryLower) ||
        product.descripcion.toLowerCase().includes(queryLower) ||
        product.categoria_nombre.toLowerCase().includes(queryLower)
      );
    }
  },

  // Filtrar productos por categoría
  async getProductsByCategory(category: string): Promise<Product[]> {
    try {
      const response = await axios.get(`${API_URL}/?categoria=${category}`, { timeout: 5000 });
      const data = response.data;
      return data.results && Array.isArray(data.results) ? data.results : (Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error al filtrar productos en API:', error);
      
      // Filtrar en productos de respaldo
      const fallbackProducts = getFallbackProducts();
      return fallbackProducts.filter(product => 
        product.categoria_nombre.toLowerCase() === category.toLowerCase()
      );
    }
  },

  // Obtener categorías disponibles
  async getCategories(): Promise<string[]> {
    try {
      const products = await this.getProducts();
      const categorySet = new Set(products.map(p => p.categoria_nombre));
      const categories = Array.from(categorySet);
      return categories.sort();
    } catch (error) {
      console.error('Error al obtener categorías:', error);
      return ['Abarrotes', 'Bebidas', 'Lácteos', 'Panadería', 'Frutas y Verduras', 'Carnes y Pescados', 'Limpieza', 'Snacks y Dulces'];
    }
  },

  // Obtener productos con stock disponible
  async getAvailableProducts(): Promise<Product[]> {
    try {
      console.log('🔥 Intentando obtener productos desde Firebase...');
      // Primero intentar Firebase
      const firebaseProducts = await firebaseProductService.getAvailableProducts();
      
      if (firebaseProducts && firebaseProducts.length > 0) {
        console.log(`✅ ${firebaseProducts.length} productos obtenidos desde Firebase`);
        return firebaseProducts;
      }

      // Fallback al API original
      console.log('⚠️ Firebase vacío, usando API original...');
      const products = await this.getProducts();
      return products.filter(product => product.stock_actual > 0);
    } catch (error) {
      console.error('❌ Error al obtener productos disponibles:', error);
      
      // Último fallback: productos por defecto
      console.log('🔄 Usando productos por defecto como último recurso...');
      return getDefaultProducts();
    }
  },

  // Validar stock disponible
  validateStock(product: Product, quantity: number): boolean {
    return quantity > 0 && quantity <= product.stock_actual;
  }
};