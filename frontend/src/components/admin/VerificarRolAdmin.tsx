/**
 * Componente temporal para verificar y actualizar el rol de administrador
 * Usa esto en /admin/verificar-rol para diagnosticar y corregir el rol
 */

import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Alert,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  Divider,
} from '@mui/material';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';
import { db } from '../../config/firebase';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';

const VerificarRolAdmin: React.FC = () => {
  const { user } = useFirebaseAuth();
  const [loading, setLoading] = useState(false);
  const [autoCheck, setAutoCheck] = useState(true);
  const [resultado, setResultado] = useState<{
    tipo: 'success' | 'error' | 'warning' | 'info';
    mensaje: string;
    detalles?: string[];
  } | null>(null);

  const verificarYActualizar = async () => {
    setLoading(true);
    setResultado(null);

    try {
      if (!user) {
        setResultado({
          tipo: 'error',
          mensaje: 'No hay usuario autenticado',
          detalles: ['Por favor, inicia sesión primero'],
        });
        return;
      }

      const detalles: string[] = [];
      detalles.push(`📧 Email: ${user.email}`);
      detalles.push(`🔑 UID de Firebase: ${user.uid}`);

      // Buscar el usuario en Firestore
      const usuariosRef = collection(db, 'usuarios');
      const q = query(usuariosRef, where('uid_firebase', '==', user.uid));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        setResultado({
          tipo: 'error',
          mensaje: '❌ Usuario NO encontrado en Firestore',
          detalles: [
            ...detalles,
            '',
            '⚠️ Tu cuenta de Firebase NO está registrada en la base de datos.',
            '',
            '📝 Necesitas crear un documento manualmente en Firestore:',
            '   • Colección: usuarios',
            '   • Campo uid_firebase: ' + user.uid,
            '   • Campo correo_electronico: ' + user.email,
            '   • Campo id_rol: 1 (o el ID del rol administrador)',
            '   • Campo esta_activo: true',
          ],
        });
        return;
      }

      const userDoc = querySnapshot.docs[0];
      const userData = userDoc.data();
      detalles.push(`📄 Documento ID: ${userDoc.id}`);
      detalles.push(`🎭 id_rol actual: ${userData.id_rol}`);

      // Verificar el rol
      const rolesRef = collection(db, 'roles_usuario');
      const roleQuery = query(rolesRef, where('id_rol', '==', userData.id_rol));
      const roleSnapshot = await getDocs(roleQuery);

      if (roleSnapshot.empty) {
        setResultado({
          tipo: 'error',
          mensaje: '❌ Rol NO encontrado',
          detalles: [
            ...detalles,
            '',
            `⚠️ El id_rol ${userData.id_rol} no existe en roles_usuario`,
            '',
            'Verifica que exista un documento en la colección "roles_usuario"',
          ],
        });
        return;
      }

      const roleData = roleSnapshot.docs[0].data();
      detalles.push(`📌 Código del rol: "${roleData.codigo}"`);
      detalles.push(`📌 Nombre del rol: "${roleData.nombre_rol}"`);

      if (roleData.codigo === 'administrador' || roleData.codigo === 'admin') {
        setResultado({
          tipo: 'success',
          mensaje: '✅ ¡PERFECTO! Ya tienes rol de administrador',
          detalles: [
            ...detalles,
            '',
            '🎉 Tu cuenta está correctamente configurada como admin.',
            '',
            '📝 Si aún no ves el Dashboard:',
            '   1️⃣ Cierra sesión completamente (Cerrar Sesión)',
            '   2️⃣ Cierra todas las pestañas del navegador',
            '   3️⃣ Abre de nuevo y vuelve a iniciar sesión',
            '   4️⃣ Revisa la consola del navegador (F12) en busca de errores',
            '',
            '🔍 Busca en los logs de consola:',
            '   HamburgerMenu - isAdmin: true',
          ],
        });
        return;
      }

      // El usuario NO es admin, buscar el rol de admin
      detalles.push('', '⚠️ Tu usuario NO tiene rol de administrador');
      detalles.push('🔍 Buscando el rol de administrador...');

      const adminRoleQuery = query(rolesRef, where('codigo', '==', 'administrador'));
      const adminRoleSnapshot = await getDocs(adminRoleQuery);

      if (adminRoleSnapshot.empty) {
        // Buscar con código 'admin' alternativo
        const adminRoleQuery2 = query(rolesRef, where('codigo', '==', 'admin'));
        const adminRoleSnapshot2 = await getDocs(adminRoleQuery2);

        if (adminRoleSnapshot2.empty) {
          setResultado({
            tipo: 'error',
            mensaje: '❌ Rol de admin NO existe en la base de datos',
            detalles: [
              ...detalles,
              '',
              '⚠️ No se encontró ningún rol con código "administrador" o "admin"',
              '',
              '📝 Debes crear el rol manualmente en Firestore:',
              '   • Colección: roles_usuario',
              '   • Campo id_rol: 1',
              '   • Campo codigo: "administrador"',
              '   • Campo nombre_rol: "Administrador"',
              '   • Campo descripcion: "Administrador del sistema"',
            ],
          });
          return;
        }

        // Usar admin como alternativa
        const adminRole = adminRoleSnapshot2.docs[0].data();
        detalles.push(`✅ Rol admin encontrado (id_rol: ${adminRole.id_rol})`);
        detalles.push('🔄 Actualizando tu usuario...');

        await updateDoc(doc(db, 'usuarios', userDoc.id), {
          id_rol: adminRole.id_rol,
        });

        setResultado({
          tipo: 'success',
          mensaje: '✅ Rol actualizado a Administrador',
          detalles: [
            ...detalles,
            '',
            '🎉 Tu usuario ahora tiene rol de administrador',
            '',
            '⚡ IMPORTANTE - Para que los cambios surtan efecto:',
            '   1️⃣ Cierra sesión',
            '   2️⃣ Cierra todas las pestañas',
            '   3️⃣ Vuelve a iniciar sesión',
            '   4️⃣ Ahora deberías ver Dashboard en el menú',
          ],
        });
        return;
      }

      const adminRole = adminRoleSnapshot.docs[0].data();
      detalles.push(`✅ Rol administrador encontrado (id_rol: ${adminRole.id_rol})`);
      detalles.push('🔄 Actualizando tu usuario...');

      await updateDoc(doc(db, 'usuarios', userDoc.id), {
        id_rol: adminRole.id_rol,
      });

      setResultado({
        tipo: 'success',
        mensaje: '✅ ¡ÉXITO! Rol actualizado a Administrador',
        detalles: [
          ...detalles,
          '',
          '🎉 Tu usuario ahora tiene rol de administrador',
          '',
          '⚡ IMPORTANTE - Para que los cambios surtan efecto:',
          '   1️⃣ Cierra sesión (botón Cerrar Sesión)',
          '   2️⃣ Cierra todas las pestañas del navegador',
          '   3️⃣ Vuelve a abrir el navegador',
          '   4️⃣ Inicia sesión de nuevo',
          '   5️⃣ Ahora deberías ver "Dashboard" en el menú móvil y desktop',
        ],
      });

    } catch (error: any) {
      setResultado({
        tipo: 'error',
        mensaje: '❌ Error al verificar/actualizar rol',
        detalles: [
          error.message || 'Error desconocido',
          '',
          'Abre la consola del navegador (F12) para más detalles',
        ],
      });
      console.error('Error completo:', error);
    } finally {
      setLoading(false);
    }
  };

  // Auto-verificar al cargar el componente
  useEffect(() => {
    if (autoCheck && user) {
      verificarYActualizar();
      setAutoCheck(false);
    }
  }, [user, autoCheck]);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        py: 4,
        px: 2,
      }}
    >
      <Box sx={{ maxWidth: 800, mx: 'auto' }}>
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h5" gutterBottom sx={{ color: '#2e5a33', fontWeight: 'bold' }}>
              🔧 Verificador de Rol de Administrador
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              Esta herramienta diagnostica y corrige automáticamente los permisos de administrador
              en tu cuenta de Firestore.
            </Typography>
            <Divider sx={{ my: 2 }} />
            <Typography variant="body2" paragraph>
              <strong>Usuario actual:</strong> {user?.email || 'No autenticado'}
            </Typography>
            <Button
              variant="contained"
              onClick={verificarYActualizar}
              disabled={loading || !user}
              sx={{
                background: 'linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #1e4a23 0%, #3a6c49 100%)',
                },
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : '🔄 Verificar y Actualizar Rol'}
            </Button>
          </CardContent>
        </Card>

        {resultado && (
          <Card>
            <CardContent>
              <Alert severity={resultado.tipo} sx={{ mb: 2 }}>
                <Typography variant="h6" gutterBottom>
                  {resultado.mensaje}
                </Typography>
              </Alert>
              {resultado.detalles && resultado.detalles.length > 0 && (
                <List dense>
                  {resultado.detalles.map((detalle, index) => (
                    detalle === '' ? (
                      <Divider key={index} sx={{ my: 1 }} />
                    ) : (
                      <ListItem key={index} sx={{ py: 0.5 }}>
                        <ListItemText
                          primary={detalle}
                          primaryTypographyProps={{
                            variant: 'body2',
                            sx: {
                              fontFamily: detalle.match(/^[🎉✅⚡📝🔍]/i) ? 'monospace' : 'inherit',
                              fontWeight: detalle.match(/^[🎉✅⚡]/i) ? 'bold' : 'normal',
                              fontSize: detalle.startsWith('   ') ? '0.85rem' : '0.875rem',
                              color: detalle.startsWith('   ') ? 'text.secondary' : 'text.primary',
                            },
                          }}
                        />
                      </ListItem>
                    )
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        )}
      </Box>
    </Box>
  );
};

export default VerificarRolAdmin;
