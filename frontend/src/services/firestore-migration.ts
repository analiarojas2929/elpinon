/**
 * Script de Migración de Oracle SQL a Firestore
 * El Piñón - Hacienda Las Araucarias
 * 
 * Este archivo contiene funciones para inicializar la estructura de Firestore
 * basada en el esquema SQL de Oracle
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
 * ============================================
 */

// Roles de usuario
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
  console.log('✅ Roles de usuario inicializados');
};

// Estados de pedido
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
  console.log('✅ Estados de pedido inicializados');
};

// Métodos de entrega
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
  console.log('✅ Métodos de entrega inicializados');
};

// Estados de boleta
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
  console.log('✅ Estados de boleta inicializados');
};

// Métodos de pago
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
  console.log('✅ Métodos de pago inicializados');
};

// Estados de pago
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
  console.log('✅ Estados de pago inicializados');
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
 * ============================================
 */

export const initCategorias = async () => {
  const categorias = [
    {
      nombreCategoria: 'Menestras',
      slug: 'menestras',
      descripcion: 'Legumbres y granos seleccionados de nuestra hacienda',
      estaActiva: true,
      productoCount: 0,
      createdAt: Timestamp.now()
    },
    {
      nombreCategoria: 'Cereales',
      slug: 'cereales',
      descripcion: 'Cereales orgánicos cultivados en nuestros campos',
      estaActiva: true,
      productoCount: 0,
      createdAt: Timestamp.now()
    },
    {
      nombreCategoria: 'Productos Artesanales',
      slug: 'productos-artesanales',
      descripcion: 'Mermeladas, conservas y productos hechos a mano',
      estaActiva: true,
      productoCount: 0,
      createdAt: Timestamp.now()
    },
    {
      nombreCategoria: 'Aceites y Vinagres',
      slug: 'aceites-vinagres',
      descripcion: 'Aceites prensados en frío y vinagres artesanales',
      estaActiva: true,
      productoCount: 0,
      createdAt: Timestamp.now()
    }
  ];

  const batch = writeBatch(db);
  
  categorias.forEach(categoria => {
    const docRef = doc(collection(db, 'categorias'));
    batch.set(docRef, categoria);
  });

  await batch.commit();
  console.log('✅ Categorías inicializadas');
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
  initCategorias
};
