/**
 * Script para inicializar los roles básicos en Firestore
 * Ejecutar una vez para crear los roles: cliente, admin, repartidor
 */

import { rolesUsuarioFirestore, RolUsuario } from '../services/firestore-usuarios';

const rolesIniciales: Omit<RolUsuario, 'id_rol'>[] = [
  {
    codigo: 'cliente',
    nombre_rol: 'Cliente',
    descripcion: 'Usuario cliente del sistema que puede realizar pedidos',
  },
  {
    codigo: 'admin',
    nombre_rol: 'Administrador',
    descripcion: 'Administrador del sistema con acceso completo',
  },
  {
    codigo: 'repartidor',
    nombre_rol: 'Repartidor',
    descripcion: 'Repartidor de pedidos',
  },
];

export async function initRoles(): Promise<void> {
  try {
    console.log('🔄 Inicializando roles en Firestore...');

    // Verificar si ya existen roles
    const rolesExistentes = await rolesUsuarioFirestore.getAll();
    
    if (rolesExistentes.length > 0) {
      console.log(`ℹ️ Ya existen ${rolesExistentes.length} roles en Firestore`);
      console.log('Roles existentes:', rolesExistentes.map(r => r.codigo).join(', '));
      
      // Verificar si faltan roles
      const codigosExistentes = rolesExistentes.map(r => r.codigo);
      const rolesFaltantes = rolesIniciales.filter(r => !codigosExistentes.includes(r.codigo));
      
      if (rolesFaltantes.length > 0) {
        console.log(`⚠️ Faltan ${rolesFaltantes.length} roles, creándolos...`);
        for (const rol of rolesFaltantes) {
          const id = await rolesUsuarioFirestore.create(rol);
          console.log(`✅ Rol creado: ${rol.nombre_rol} (${rol.codigo}) - ID: ${id}`);
        }
      } else {
        console.log('✅ Todos los roles básicos ya están creados');
        return;
      }
    } else {
      // Crear todos los roles
      console.log('📝 Creando roles básicos...');
      for (const rol of rolesIniciales) {
        const id = await rolesUsuarioFirestore.create(rol);
        console.log(`✅ Rol creado: ${rol.nombre_rol} (${rol.codigo}) - ID: ${id}`);
      }
    }

    console.log('✅ Inicialización de roles completada');
    
    // Mostrar roles finales
    const rolesFinal = await rolesUsuarioFirestore.getAll();
    console.log('\n📋 Roles en Firestore:');
    rolesFinal.forEach(rol => {
      console.log(`  - ${rol.nombre_rol} (${rol.codigo})`);
    });
    
  } catch (error) {
    console.error('❌ Error al inicializar roles:', error);
    throw error;
  }
}

// Si se ejecuta directamente
if (typeof window !== 'undefined') {
  console.log('Para inicializar roles, importa y ejecuta initRoles() desde tu aplicación');
}
