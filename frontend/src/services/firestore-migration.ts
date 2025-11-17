/**
 * Script de Migración de Oracle SQL a Firestore
 * El Piñón - Hacienda Las Araucarias
 * 
 * Este archivo inicializa Firestore con los mismos nombres de tablas y campos de Oracle
 */

import { 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  Timestamp,
  writeBatch,
  getDocs,
  query,
  where
} from 'firebase/firestore';
import { db } from '../config/firebase';

/**
 * ============================================
 * PASO 1: INICIALIZAR TABLAS DE REFERENCIA
 * (Catálogos - mismo contenido que en Oracle)
 * ============================================
 */

// roles_usuario
export const initRolesUsuario = async () => {
  const roles = [
    { codigo: 'cliente', descripcion: 'Cliente' },
    { codigo: 'admin', descripcion: 'Administrador' },
    { codigo: 'repartidor', descripcion: 'Repartidor' }
  ];

  const batch = writeBatch(db);
  
  roles.forEach(rol => {
    const docRef = doc(db, 'roles_usuario', rol.codigo);
    batch.set(docRef, rol);
  });

  await batch.commit();
  console.log('✅ roles_usuario inicializados');
};

// estados_pedido
export const initEstadosPedido = async () => {
  const estados = [
    { codigo: 'recibido', descripcion: 'Recibido' },
    { codigo: 'en_preparacion', descripcion: 'En preparación' },
    { codigo: 'listo_para_entrega', descripcion: 'Listo para entrega' },
    { codigo: 'en_transito', descripcion: 'En tránsito' },
    { codigo: 'entregado', descripcion: 'Entregado' },
    { codigo: 'cancelado', descripcion: 'Cancelado' }
  ];

  const batch = writeBatch(db);
  
  estados.forEach(estado => {
    const docRef = doc(db, 'estados_pedido', estado.codigo);
    batch.set(docRef, estado);
  });

  await batch.commit();
  console.log('✅ estados_pedido inicializados');
};

// metodos_entrega
export const initMetodosEntrega = async () => {
  const metodos = [
    { codigo: 'despacho', descripcion: 'Despacho a domicilio' },
    { codigo: 'retiro_tienda', descripcion: 'Retiro en tienda' }
  ];

  const batch = writeBatch(db);
  
  metodos.forEach(metodo => {
    const docRef = doc(db, 'metodos_entrega', metodo.codigo);
    batch.set(docRef, metodo);
  });

  await batch.commit();
  console.log('✅ metodos_entrega inicializados');
};

// estados_boleta
export const initEstadosBoleta = async () => {
  const estados = [
    { codigo: 'pendiente', descripcion: 'Pendiente' },
    { codigo: 'emitida', descripcion: 'Emitida' },
    { codigo: 'anulada', descripcion: 'Anulada' }
  ];

  const batch = writeBatch(db);
  
  estados.forEach(estado => {
    const docRef = doc(db, 'estados_boleta', estado.codigo);
    batch.set(docRef, estado);
  });

  await batch.commit();
  console.log('✅ estados_boleta inicializados');
};

// metodos_pago
export const initMetodosPago = async () => {
  const metodos = [
    { codigo: 'efectivo', descripcion: 'Efectivo' },
    { codigo: 'tarjeta', descripcion: 'Tarjeta de crédito/débito' },
    { codigo: 'transferencia', descripcion: 'Transferencia bancaria' },
    { codigo: 'otro', descripcion: 'Otro método' }
  ];

  const batch = writeBatch(db);
  
  metodos.forEach(metodo => {
    const docRef = doc(db, 'metodos_pago', metodo.codigo);
    batch.set(docRef, metodo);
  });

  await batch.commit();
  console.log('✅ metodos_pago inicializados');
};

// estados_pago
export const initEstadosPago = async () => {
  const estados = [
    { codigo: 'pendiente', descripcion: 'Pendiente' },
    { codigo: 'confirmado', descripcion: 'Confirmado' },
    { codigo: 'fallido', descripcion: 'Fallido' },
    { codigo: 'revertido', descripcion: 'Revertido' }
  ];

  const batch = writeBatch(db);
  
  estados.forEach(estado => {
    const docRef = doc(db, 'estados_pago', estado.codigo);
    batch.set(docRef, estado);
  });

  await batch.commit();
  console.log('✅ estados_pago inicializados');
};

/**
 * ============================================
 * PASO 2: CONFIGURACIÓN INICIAL DEL SISTEMA
 * ============================================
 */

export const initConfiguracionGeneral = async () => {
  const configGeneral = {
    nombreTienda: 'El Piñón - Hacienda Las Araucarias',
    email: 'contacto@elpinon.com',
    telefono: '+56912345678',
    direccion: 'Camino Las Araucarias km 15',
    horarioAtencion: {
      lunes: '09:00-18:00',
      martes: '09:00-18:00',
      miercoles: '09:00-18:00',
      jueves: '09:00-18:00',
      viernes: '09:00-18:00',
      sabado: '10:00-14:00',
      domingo: 'Cerrado'
    },
    redesSociales: {
      facebook: 'https://facebook.com/elpinon',
      instagram: 'https://instagram.com/elpinon'
    },
    updatedAt: Timestamp.now()
  };

  await setDoc(doc(db, 'configuracion', 'general'), configGeneral);
  console.log('✅ Configuración general inicializada');
};

export const initConfiguracionEnvios = async () => {
  const configEnvios = {
    costoEnvioBase: 2000,
    envioGratisDesde: 30000,
    zonasEntrega: [
      {
        nombre: 'Santiago Centro',
        comunas: ['Santiago', 'Providencia', 'Ñuñoa'],
        costoAdicional: 0
      },
      {
        nombre: 'Santiago Oriente',
        comunas: ['Las Condes', 'Vitacura', 'Lo Barnechea'],
        costoAdicional: 1000
      },
      {
        nombre: 'Santiago Sur',
        comunas: ['La Florida', 'Puente Alto', 'San Bernardo'],
        costoAdicional: 1500
      }
    ],
    updatedAt: Timestamp.now()
  };

  await setDoc(doc(db, 'configuracion', 'envios'), configEnvios);
  console.log('✅ Configuración de envíos inicializada');
};

/**
 * ============================================
 * PASO 3: CATEGORÍAS DE EJEMPLO
 * (Usando nombres exactos de Oracle: nombre_categoria, slug, etc.)
 * ============================================
 */

export const initCategorias = async () => {
  const categorias = [
    {
      nombre_categoria: 'Menestras',
      slug: 'menestras',
      descripcion: 'Legumbres y granos seleccionados de nuestra hacienda',
      esta_activa: true,
      fecha_creacion: Timestamp.now()
    },
    {
      nombre_categoria: 'Cereales',
      slug: 'cereales',
      descripcion: 'Cereales orgánicos cultivados en nuestros campos',
      esta_activa: true,
      fecha_creacion: Timestamp.now()
    },
    {
      nombre_categoria: 'Productos Artesanales',
      slug: 'productos-artesanales',
      descripcion: 'Mermeladas, conservas y productos hechos a mano',
      esta_activa: true,
      fecha_creacion: Timestamp.now()
    },
    {
      nombre_categoria: 'Aceites y Vinagres',
      slug: 'aceites-vinagres',
      descripcion: 'Aceites prensados en frío y vinagres artesanales',
      esta_activa: true,
      fecha_creacion: Timestamp.now()
    }
  ];

  const batch = writeBatch(db);
  
  categorias.forEach(categoria => {
    const docRef = doc(collection(db, 'categorias'));
    batch.set(docRef, categoria);
  });

  await batch.commit();
  console.log('✅ categorias inicializadas');
};

/**
 * ============================================
 * FUNCIÓN PRINCIPAL DE MIGRACIÓN
 * ============================================
 */

export const runFullMigration = async () => {
  try {
    console.log('🚀 Iniciando migración de base de datos a Firestore...\n');

    // Paso 1: Tablas de referencia
    console.log('📋 PASO 1: Inicializando tablas de referencia...');
    await initRolesUsuario();
    await initEstadosPedido();
    await initMetodosEntrega();
    await initEstadosBoleta();
    await initMetodosPago();
    await initEstadosPago();
    console.log('✅ Tablas de referencia completadas\n');

    // Paso 2: Configuración del sistema
    console.log('⚙️ PASO 2: Configurando sistema...');
    await initConfiguracionGeneral();
    await initConfiguracionEnvios();
    console.log('✅ Configuración completada\n');

    // Paso 3: Categorías
    console.log('📦 PASO 3: Creando categorías...');
    await initCategorias();
    console.log('✅ Categorías completadas\n');

    console.log('🎉 ¡Migración completada exitosamente!');
    console.log('\n📝 Próximos pasos:');
    console.log('1. Crear productos usando el panel de administración');
    console.log('2. Los usuarios se crearán automáticamente con Firebase Auth');
    console.log('3. Los pedidos se generarán cuando los clientes compren');
    
    return { success: true };
  } catch (error) {
    console.error('❌ Error durante la migración:', error);
    return { success: false, error };
  }
};

/**
 * ============================================
 * UTILIDADES DE VERIFICACIÓN
 * ============================================
 */

export const verificarMigracion = async () => {
  try {
    console.log('🔍 Verificando migración...\n');

    // Verificar roles
    const rolesSnap = await getDocs(collection(db, 'roles_usuario'));
    console.log(`✓ Roles de usuario: ${rolesSnap.size} documentos`);

    // Verificar estados de pedido
    const estadosPedidoSnap = await getDocs(collection(db, 'estados_pedido'));
    console.log(`✓ Estados de pedido: ${estadosPedidoSnap.size} documentos`);

    // Verificar métodos de entrega
    const metodosEntregaSnap = await getDocs(collection(db, 'metodos_entrega'));
    console.log(`✓ Métodos de entrega: ${metodosEntregaSnap.size} documentos`);

    // Verificar categorías
    const categoriasSnap = await getDocs(collection(db, 'categorias'));
    console.log(`✓ Categorías: ${categoriasSnap.size} documentos`);

    // Verificar configuración
    const configGeneralDoc = await getDocs(collection(db, 'configuracion'));
    console.log(`✓ Configuración: ${configGeneralDoc.size} documentos`);

    console.log('\n✅ Verificación completada');
    return true;
  } catch (error) {
    console.error('❌ Error en verificación:', error);
    return false;
  }
};

/**
 * ============================================
 * FUNCIÓN PARA LIMPIAR LA BASE DE DATOS
 * (Solo usar en desarrollo)
 * ============================================
 */

export const limpiarBaseDatos = async () => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('❌ No se puede limpiar la base de datos en producción');
  }

  const colecciones = [
    'roles_usuario',
    'estados_pedido',
    'metodos_entrega',
    'estados_boleta',
    'metodos_pago',
    'estados_pago',
    'categorias',
    'configuracion',
    'productos',
    'pedidos',
    'boletas',
    'pagos'
  ];

  for (const coleccion of colecciones) {
    const snapshot = await getDocs(collection(db, coleccion));
    const batch = writeBatch(db);
    
    snapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
    console.log(`🗑️ Limpiada colección: ${coleccion}`);
  }

  console.log('✅ Base de datos limpiada');
};

/**
 * ============================================
 * INICIALIZAR PRODUCTOS DE DEMOSTRACIÓN
 * ============================================
 */

export const initProductosDemo = async () => {
  try {
    // Primero obtener la categoría "Menestras"
    const categoriasSnapshot = await getDocs(
      query(collection(db, 'categorias'), where('nombre_categoria', '==', 'Menestras'))
    );

    if (categoriasSnapshot.empty) {
      console.warn('⚠️ No se encontró la categoría "Menestras". Crea las categorías primero.');
      throw new Error('Categoría "Menestras" no encontrada. Ejecuta primero el paso de categorías.');
    }

    const categoriaId = categoriasSnapshot.docs[0].id;
    console.log(`✅ Categoría "Menestras" encontrada: ${categoriaId}`);

    const productos = [
      {
        nombre_producto: 'Lentejas Premium 500g',
        descripcion: 'Lentejas de primera calidad, ideales para guisos y sopas nutritivas',
        id_categoria: categoriaId,
        precio: 1500,
        stock_disponible: 50,
        codigo_sku: 'LEN-500',
        url_imagen: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=400',
        esta_activo: true,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      },
      {
        nombre_producto: 'Porotos Negros 1kg',
        descripcion: 'Porotos negros seleccionados, ricos en proteínas y fibra',
        id_categoria: categoriaId,
        precio: 2200,
        stock_disponible: 40,
        codigo_sku: 'POR-NEG-1K',
        url_imagen: 'https://images.unsplash.com/photo-1584270354949-c26b0d5b4a0c?w=400',
        esta_activo: true,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      },
      {
        nombre_producto: 'Garbanzos 500g',
        descripcion: 'Garbanzos grandes y tiernos para sus mejores recetas',
        id_categoria: categoriaId,
        precio: 1800,
        stock_disponible: 35,
        codigo_sku: 'GAR-500',
        url_imagen: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400',
        esta_activo: true,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      },
      {
        nombre_producto: 'Arroz Grado 2 - 1kg',
        descripcion: 'Arroz grado 2 de excelente calidad para el consumo diario',
        id_categoria: categoriaId,
        precio: 1200,
        stock_disponible: 100,
        codigo_sku: 'ARR-G2-1K',
        url_imagen: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400',
        esta_activo: true,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      },
      {
        nombre_producto: 'Arvejas Partidas 500g',
        descripcion: 'Arvejas partidas ideales para sopas y purés cremosos',
        id_categoria: categoriaId,
        precio: 1400,
        stock_disponible: 45,
        codigo_sku: 'ARV-500',
        url_imagen: 'https://images.unsplash.com/photo-1590165482129-1b8b27698780?w=400',
        esta_activo: true,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      },
    ];

    const batch = writeBatch(db);
    let count = 0;

    for (const producto of productos) {
      const docRef = doc(collection(db, 'productos'));
      batch.set(docRef, producto);
      count++;
    }

    await batch.commit();
    console.log(`✅ ${count} productos de demostración creados exitosamente`);
  } catch (error) {
    console.error('❌ Error al crear productos:', error);
    throw error;
  }
};

export default {
  runFullMigration,
  verificarMigracion,
  limpiarBaseDatos,
  initRolesUsuario,
  initEstadosPedido,
  initMetodosEntrega,
  initEstadosBoleta,
  initMetodosPago,
  initEstadosPago,
  initConfiguracionGeneral,
  initConfiguracionEnvios,
  initCategorias,
  initProductosDemo,
};
