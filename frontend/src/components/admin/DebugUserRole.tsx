/**
 * Componente temporal para debuggear el rol del usuario
 * Accede a /debug-role para ver la información
 */

import React, { useEffect, useState } from 'react';
import { Box, Card, CardContent, Typography, Button, Alert } from '@mui/material';
import { auth, db } from '../../config/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';
import { useUserRole } from '../../hooks/useUserRole';

const DebugUserRole: React.FC = () => {
  const { user } = useFirebaseAuth();
  const firebaseUser = auth.currentUser;
  const { isAdmin, rol, loading, usuario } = useUserRole(firebaseUser);
  const [firestoreData, setFirestoreData] = useState<any>(null);
  const [roleData, setRoleData] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!firebaseUser) return;

      try {
        // Buscar usuario en Firestore
        const usuariosRef = collection(db, 'usuarios');
        const q = query(usuariosRef, where('uid_firebase', '==', firebaseUser.uid));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const userDoc = querySnapshot.docs[0];
          const userData = { id: userDoc.id, ...userDoc.data() } as any;
          setFirestoreData(userData);

          // Buscar el rol
          if (userData.id_rol) {
            const rolesRef = collection(db, 'roles_usuario');
            const roleQuery = query(rolesRef, where('id_rol', '==', userData.id_rol));
            const roleSnapshot = await getDocs(roleQuery);

            if (!roleSnapshot.empty) {
              const roleDoc = roleSnapshot.docs[0];
              setRoleData({ id: roleDoc.id, ...roleDoc.data() });
            }
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();
  }, [firebaseUser]);

  return (
    <Box sx={{ p: 4, maxWidth: 1200, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>
        🔍 Debug: Información del Usuario y Rol
      </Typography>

      {/* Firebase Auth */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom color="primary">
            1. Firebase Authentication
          </Typography>
          <Box sx={{ pl: 2 }}>
            <Typography variant="body2">
              <strong>Email:</strong> {firebaseUser?.email || 'No autenticado'}
            </Typography>
            <Typography variant="body2">
              <strong>UID:</strong> {firebaseUser?.uid || 'N/A'}
            </Typography>
            <Typography variant="body2">
              <strong>Display Name:</strong> {firebaseUser?.displayName || 'N/A'}
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Hook useUserRole */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom color="primary">
            2. Hook useUserRole (Estado Actual)
          </Typography>
          <Box sx={{ pl: 2 }}>
            <Typography variant="body2">
              <strong>loading:</strong> {loading ? '✅ true' : '❌ false'}
            </Typography>
            <Typography variant="body2">
              <strong>rol:</strong> <code>{rol}</code>
            </Typography>
            <Typography variant="body2">
              <strong>isAdmin:</strong> {isAdmin ? '✅ true' : '❌ false'}
            </Typography>
            <Typography variant="body2">
              <strong>usuario (objeto):</strong> {usuario ? 'Cargado ✅' : 'null ❌'}
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Firestore Usuario */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom color="primary">
            3. Documento en Firestore (usuarios)
          </Typography>
          {firestoreData ? (
            <Box sx={{ pl: 2 }}>
              <Typography variant="body2">
                <strong>Document ID:</strong> {firestoreData.id}
              </Typography>
              <Typography variant="body2">
                <strong>uid_firebase:</strong> {firestoreData.uid_firebase}
              </Typography>
              <Typography variant="body2">
                <strong>correo_electronico:</strong> {firestoreData.correo_electronico}
              </Typography>
              <Typography variant="body2">
                <strong>nombre_completo:</strong> {firestoreData.nombre_completo}
              </Typography>
              <Typography variant="body2">
                <strong>id_rol:</strong> <code>{firestoreData.id_rol}</code>
              </Typography>
              <Typography variant="body2">
                <strong>esta_activo:</strong> {firestoreData.esta_activo ? '✅ true' : '❌ false'}
              </Typography>
            </Box>
          ) : (
            <Alert severity="warning">No se encontró el usuario en Firestore</Alert>
          )}
        </CardContent>
      </Card>

      {/* Firestore Rol */}
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom color="primary">
            4. Documento de Rol (roles_usuario)
          </Typography>
          {roleData ? (
            <Box sx={{ pl: 2 }}>
              <Typography variant="body2">
                <strong>Document ID:</strong> {roleData.id}
              </Typography>
              <Typography variant="body2">
                <strong>id_rol:</strong> <code>{roleData.id_rol}</code>
              </Typography>
              <Typography variant="body2">
                <strong>codigo:</strong> <code>{roleData.codigo}</code>
              </Typography>
              <Typography variant="body2">
                <strong>nombre_rol:</strong> {roleData.nombre_rol}
              </Typography>
              <Typography variant="body2">
                <strong>descripcion:</strong> {roleData.descripcion}
              </Typography>
              <br />
              {roleData.codigo === 'admin' || roleData.codigo === 'administrador' ? (
                <Alert severity="success">
                  ✅ Este rol DEBERÍA dar acceso de administrador
                </Alert>
              ) : (
                <Alert severity="error">
                  ❌ Este rol NO es de administrador (codigo: "{roleData.codigo}")
                </Alert>
              )}
            </Box>
          ) : (
            <Alert severity="warning">No se encontró el rol en Firestore</Alert>
          )}
        </CardContent>
      </Card>

      {/* Diagnóstico */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom color="primary">
            5. Diagnóstico
          </Typography>
          {!firebaseUser ? (
            <Alert severity="error">❌ No hay usuario autenticado</Alert>
          ) : !firestoreData ? (
            <Alert severity="error">
              ❌ Usuario de Firebase no está registrado en Firestore
              <br />
              <strong>Solución:</strong> Crear documento en colección "usuarios"
            </Alert>
          ) : !roleData ? (
            <Alert severity="error">
              ❌ El id_rol "{firestoreData.id_rol}" no existe en roles_usuario
              <br />
              <strong>Solución:</strong> Corregir id_rol o crear el rol
            </Alert>
          ) : roleData.codigo !== 'admin' && roleData.codigo !== 'administrador' ? (
            <Alert severity="error">
              ❌ El rol "{roleData.codigo}" no es de administrador
              <br />
              <strong>Solución:</strong> Cambiar id_rol a uno con codigo "admin" o "administrador"
            </Alert>
          ) : !isAdmin ? (
            <Alert severity="warning">
              ⚠️ Todo está correcto en Firestore, pero el hook dice isAdmin=false
              <br />
              <strong>Solución:</strong> Cierra sesión y vuelve a entrar
            </Alert>
          ) : (
            <Alert severity="success">
              ✅ TODO CORRECTO - Deberías tener acceso al Dashboard
            </Alert>
          )}
        </CardContent>
      </Card>

      <Box sx={{ mt: 3, textAlign: 'center' }}>
        <Button
          variant="contained"
          onClick={() => window.location.reload()}
          sx={{ mr: 2 }}
        >
          Recargar Página
        </Button>
        <Button
          variant="outlined"
          onClick={() => window.location.href = '/dashboard'}
        >
          Ir a Dashboard
        </Button>
      </Box>
    </Box>
  );
};

export default DebugUserRole;
