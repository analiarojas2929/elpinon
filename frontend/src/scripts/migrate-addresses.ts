/**
 * Script de migración para actualizar direcciones del formato antiguo al nuevo
 * 
 * Cambios:
 * - alias → apodo
 * - instrucciones_entrega → referencia
 * - tipo → (eliminado)
 * - Agregar campos: ciudad, codigo_postal, nombre_contacto
 */

import { db } from '../config/firebase';
import { collection, getDocs, doc, updateDoc, deleteField } from 'firebase/firestore';

interface OldAddress {
  alias?: string;
  tipo?: string;
  instrucciones_entrega?: string;
  calle?: string;
  numero?: string;
  comuna?: string;
  region?: string;
  telefono?: string;
  es_principal?: boolean;
}

export async function migrateUserAddresses(userId: string) {
  try {
    console.log(`🔄 Iniciando migración de direcciones para usuario: ${userId}`);
    
    const direccionesRef = collection(db, 'usuarios', userId, 'direcciones');
    const snapshot = await getDocs(direccionesRef);
    
    let migrated = 0;
    let errors = 0;

    for (const docSnap of snapshot.docs) {
      try {
        const data = docSnap.data() as OldAddress;
        
        // Verificar si necesita migración (tiene campos antiguos)
        const needsMigration = 
          data.alias !== undefined || 
          data.tipo !== undefined || 
          data.instrucciones_entrega !== undefined;

        if (needsMigration) {
          console.log(`📝 Migrando dirección: ${docSnap.id}`);
          
          const updates: any = {};
          
          // Mapear campos antiguos a nuevos
          if (data.alias !== undefined) {
            updates.apodo = data.alias;
            updates.alias = deleteField(); // Eliminar campo antiguo
          }
          
          if (data.instrucciones_entrega !== undefined) {
            updates.referencia = data.instrucciones_entrega;
            updates.instrucciones_entrega = deleteField(); // Eliminar campo antiguo
          }
          
          if (data.tipo !== undefined) {
            updates.tipo = deleteField(); // Eliminar campo antiguo
          }

          // Agregar campos nuevos si no existen
          if (!data.hasOwnProperty('ciudad')) {
            // Intentar inferir ciudad desde comuna o usar la región
            updates.ciudad = data.comuna || data.region || 'Sin especificar';
          }
          
          if (!data.hasOwnProperty('codigo_postal')) {
            updates.codigo_postal = '';
          }
          
          if (!data.hasOwnProperty('nombre_contacto')) {
            updates.nombre_contacto = '';
          }

          // Actualizar documento
          const addressRef = doc(db, 'usuarios', userId, 'direcciones', docSnap.id);
          await updateDoc(addressRef, updates);
          
          migrated++;
          console.log(`✅ Dirección ${docSnap.id} migrada exitosamente`);
        } else {
          console.log(`⏭️  Dirección ${docSnap.id} ya está en formato nuevo`);
        }
      } catch (error) {
        console.error(`❌ Error migrando dirección ${docSnap.id}:`, error);
        errors++;
      }
    }

    console.log(`\n📊 Resumen de migración:`);
    console.log(`   Total de direcciones: ${snapshot.docs.length}`);
    console.log(`   Migradas: ${migrated}`);
    console.log(`   Errores: ${errors}`);
    console.log(`   Sin cambios: ${snapshot.docs.length - migrated - errors}`);

    return { total: snapshot.docs.length, migrated, errors };
  } catch (error) {
    console.error('❌ Error en la migración:', error);
    throw error;
  }
}

// Para ejecutar desde la consola del navegador:
// import { migrateUserAddresses } from './scripts/migrate-addresses';
// migrateUserAddresses('eW55HBUE2FZcKoMzI8ru0CmwAHQ2');
