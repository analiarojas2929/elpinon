import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { Timestamp } from 'firebase/firestore';
import { usuariosFirestore, rolesUsuarioFirestore, Usuario } from '../services/firestore-usuarios';

export type RolType = 'cliente' | 'admin' | 'administrador' | 'repartidor' | 'accionista';

interface UserWithRole {
  user: User;
  usuario: Usuario | null;
  rol: RolType;
  isAdmin: boolean;
  isCliente: boolean;
  isRepartidor: boolean;
  loading: boolean;
}

export const useUserRole = (firebaseUser: User | null): UserWithRole => {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [rol, setRol] = useState<RolType>('cliente');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUserData = async () => {
      if (!firebaseUser) {
        setUsuario(null);
        setRol('cliente');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        // Buscar usuario en Firestore por uid_firebase
        const usuarioExistente = await usuariosFirestore.getByUidFirebase(firebaseUser.uid);

        if (usuarioExistente) {
          setUsuario(usuarioExistente);
          
          // Obtener el rol
          const rolDoc = await rolesUsuarioFirestore.getById(usuarioExistente.id_rol);
          if (rolDoc) {
            setRol(rolDoc.codigo as RolType);
          }
        } else {
          // Usuario no existe en Firestore, crear uno nuevo como cliente
          const rolCliente = await rolesUsuarioFirestore.getByCode('cliente');
          
          if (rolCliente) {
            const newUser: any = {
              nombre_completo: firebaseUser.displayName || firebaseUser.email || 'Usuario',
              correo_electronico: firebaseUser.email || '',
              uid_firebase: firebaseUser.uid,
              id_rol: rolCliente.id_rol!,
              esta_activo: true,
            };
            
            // Solo agregar teléfono si existe
            if (firebaseUser.phoneNumber) {
              newUser.telefono = firebaseUser.phoneNumber;
            }
            
            const nuevoUsuarioId = await usuariosFirestore.create(newUser);

            const nuevoUsuario = await usuariosFirestore.getById(nuevoUsuarioId);
            setUsuario(nuevoUsuario);
            setRol('cliente');
          }
        }
      } catch (error) {
        console.error('Error al cargar datos del usuario:', error);
        setRol('cliente');
      } finally {
        setLoading(false);
      }
    };

    loadUserData();
  }, [firebaseUser]);

  return {
    user: firebaseUser!,
    usuario,
    rol,
    isAdmin: rol === 'admin' || rol === 'administrador',
    isCliente: rol === 'cliente',
    isRepartidor: rol === 'repartidor',
    loading,
  };
};

/**
 * Hook para verificar si el usuario tiene permisos de admin
 */
export const useRequireAdmin = (firebaseUser: User | null) => {
  const { isAdmin, loading } = useUserRole(firebaseUser);
  
  useEffect(() => {
    if (!loading && !isAdmin && firebaseUser) {
      console.warn('⚠️ Acceso denegado: Se requieren permisos de administrador');
      // Aquí podrías redirigir o mostrar un mensaje
    }
  }, [isAdmin, loading, firebaseUser]);

  return { isAdmin, loading };
};
