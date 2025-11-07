// scripts/populateFirebase.ts
import { 
  productosFirebaseService, 
  categoriasFirebaseService,
  initializeFirebaseData 
} from '../services/firebaseServices';
import { Timestamp } from 'firebase/firestore';

// Productos iniciales para El Piñón
const productosIniciales = [
  // Productos estrella
  {
    codigo: 'PIN001',
    nombre: 'Piñones Premium 500g',
    descripcion: 'Piñones de araucaria de la mejor calidad, tostados artesanalmente',
    precio_venta: 25000,
    precio_compra: 20000,
    categoria: 'frutos-secos',
    categoria_nombre: 'Frutos Secos',
    stock_actual: 15,
    stock_minimo: 5,
    unidad_medida: 'kg',
    imagen: 'https://images.unsplash.com/photo-1448043552756-e747b7a2b2b8?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: false,
    margen_ganancia: 25,
  },
  {
    codigo: 'MIE001',
    nombre: 'Miel de Araucaria 250ml',
    descripcion: 'Miel pura de flores de araucaria, cosechada artesanalmente',
    precio_venta: 12000,
    precio_compra: 9000,
    categoria: 'mieles',
    categoria_nombre: 'Mieles',
    stock_actual: 8,
    stock_minimo: 3,
    unidad_medida: 'ml',
    imagen: 'https://images.unsplash.com/photo-1471943311424-646960669fbc?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: false,
    margen_ganancia: 33,
  },
  
  // Abarrotes básicos
  {
    codigo: 'ARR001',
    nombre: 'Arroz Grado 2 - 1kg',
    descripcion: 'Arroz nacional de excelente calidad para el día a día',
    precio_venta: 1800,
    precio_compra: 1400,
    categoria: 'granos',
    categoria_nombre: 'Granos',
    stock_actual: 45,
    stock_minimo: 10,
    unidad_medida: 'kg',
    imagen: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: false,
    margen_ganancia: 20,
  },
  {
    codigo: 'ACE001',
    nombre: 'Aceite Maravilla 1L',
    descripcion: 'Aceite de maravilla ideal para cocinar',
    precio_venta: 2500,
    precio_compra: 2000,
    categoria: 'aceites',
    categoria_nombre: 'Aceites',
    stock_actual: 22,
    stock_minimo: 8,
    unidad_medida: 'L',
    imagen: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: false,
    margen_ganancia: 25,
  },
  {
    codigo: 'AZU001',
    nombre: 'Azúcar Granulada 1kg',
    descripcion: 'Azúcar blanca granulada de primera calidad',
    precio_venta: 1200,
    precio_compra: 900,
    categoria: 'condimentos',
    categoria_nombre: 'Condimentos',
    stock_actual: 30,
    stock_minimo: 10,
    unidad_medida: 'kg',
    imagen: 'https://images.unsplash.com/photo-1587735243615-c03f25aaff15?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: false,
    margen_ganancia: 30,
  },

  // Lácteos
  {
    codigo: 'LEC001',
    nombre: 'Leche Entera 1L',
    descripcion: 'Leche fresca entera, pasteurizada',
    precio_venta: 1100,
    precio_compra: 850,
    categoria: 'lacteos',
    categoria_nombre: 'Lácteos',
    stock_actual: 18,
    stock_minimo: 12,
    unidad_medida: 'L',
    imagen: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: true,
  },
  {
    codigo: 'QUE001',
    nombre: 'Queso Gauda 200g',
    descripcion: 'Queso gauda madurado, ideal para sandwiches',
    precio_venta: 3500,
    precio_compra: 2800,
    categoria: 'lacteos',
    categoria_nombre: 'Lácteos',
    stock_actual: 12,
    stock_minimo: 6,
    unidad_medida: 'g',
    imagen: 'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: false,
  },

  // Panadería
  {
    codigo: 'PAN001',
    nombre: 'Marraqueta',
    descripcion: 'Pan marraqueta fresco del día',
    precio_venta: 150,
    precio_compra: 100,
    categoria: 'panaderia',
    categoria_nombre: 'Panadería',
    stock_actual: 24,
    stock_minimo: 20,
    unidad_medida: 'unidad',
    imagen: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: false,
  },

  // Bebidas
  {
    codigo: 'COC001',
    nombre: 'Coca Cola 350ml',
    descripcion: 'Bebida gaseosa Coca Cola lata 350ml',
    precio_venta: 800,
    precio_compra: 600,
    categoria: 'bebidas',
    categoria_nombre: 'Bebidas',
    stock_actual: 36,
    stock_minimo: 24,
    unidad_medida: 'ml',
    imagen: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: false,
  },
  {
    codigo: 'AGU001',
    nombre: 'Agua Mineral 500ml',
    descripcion: 'Agua mineral natural sin gas',
    precio_venta: 600,
    precio_compra: 400,
    categoria: 'bebidas',
    categoria_nombre: 'Bebidas',
    stock_actual: 28,
    stock_minimo: 15,
    unidad_medida: 'ml',
    imagen: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: false,
  },

  // Frutas y Verduras
  {
    codigo: 'PAL001',
    nombre: 'Palta Hass',
    descripcion: 'Paltas Hass de primera calidad, perfecta maduración',
    precio_venta: 400,
    precio_compra: 300,
    categoria: 'frutas',
    categoria_nombre: 'Frutas',
    stock_actual: 0,
    stock_minimo: 15,
    unidad_medida: 'unidad',
    imagen: 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: true,
  },
  {
    codigo: 'TOM001',
    nombre: 'Tomate 1kg',
    descripcion: 'Tomates frescos de temporada',
    precio_venta: 2200,
    precio_compra: 1800,
    categoria: 'verduras',
    categoria_nombre: 'Verduras',
    stock_actual: 8,
    stock_minimo: 10,
    unidad_medida: 'kg',
    imagen: 'https://images.unsplash.com/photo-1546470427-e6e5c0b47de9?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: true,
  },

  // Legumbres
  {
    codigo: 'LEN001',
    nombre: 'Lentejas 500g',
    descripcion: 'Lentejas secas de excelente calidad',
    precio_venta: 1800,
    precio_compra: 1400,
    categoria: 'granos',
    categoria_nombre: 'Granos',
    stock_actual: 20,
    stock_minimo: 8,
    unidad_medida: 'g',
    imagen: 'https://images.unsplash.com/photo-1583838792582-4e7b01c8c7be?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: false,
  },

  // Conservas
  {
    codigo: 'ATU001',
    nombre: 'Atún en Agua 185g',
    descripcion: 'Atún en agua, bajo en sodio',
    precio_venta: 1500,
    precio_compra: 1200,
    categoria: 'conservas',
    categoria_nombre: 'Conservas',
    stock_actual: 15,
    stock_minimo: 8,
    unidad_medida: 'g',
    imagen: 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: false,
  },

  // Snacks
  {
    codigo: 'GAL001',
    nombre: 'Galletas Soda 150g',
    descripcion: 'Galletas saladas crujientes',
    precio_venta: 900,
    precio_compra: 700,
    categoria: 'snacks',
    categoria_nombre: 'Snacks',
    stock_actual: 25,
    stock_minimo: 12,
    unidad_medida: 'g',
    imagen: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=600&h=400&fit=crop',
    activo: true,
    necesita_reposicion: false,
  },
];

export const populateFirebaseWithInitialData = async () => {
  try {
    console.log('🔥 Iniciando población de Firebase...');
    
    // Inicializar estructura básica
    await initializeFirebaseData();
    
    console.log('📦 Agregando productos iniciales...');
    
    // Agregar productos uno por uno
    for (const producto of productosIniciales) {
      try {
        const productoData = {
          ...producto,
          fecha_creacion: Timestamp.now(),
          fecha_actualizacion: Timestamp.now()
        };
        
        const id = await productosFirebaseService.create(productoData);
        console.log(`✅ Producto creado: ${producto.nombre} (ID: ${id})`);
        
        // Pequeña pausa para no sobrecargar Firebase
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`❌ Error creando producto ${producto.nombre}:`, error);
      }
    }
    
    console.log('🎉 ¡Población de Firebase completada!');
    
  } catch (error) {
    console.error('💥 Error durante la población de Firebase:', error);
    throw error;
  }
};

// Función para ejecutar directamente si se llama como script
if (typeof window === 'undefined') {
  // Ejecutar solo en Node.js (no en el navegador)
  populateFirebaseWithInitialData()
    .then(() => {
      console.log('✅ Proceso completado exitosamente');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Proceso falló:', error);
      process.exit(1);
    });
}

export default populateFirebaseWithInitialData;