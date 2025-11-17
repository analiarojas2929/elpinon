/**
 * Componente de Prueba para Verificar el Sistema de Roles
 * Muestra información del usuario actual y sus permisos
 */

import React from 'react';
import { Box, Paper, Typography, Chip, Alert } from '@mui/material';
import { useUserRole } from '../hooks/useUserRole';
import { auth } from '../config/firebase';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import PersonIcon from '@mui/icons-material/Person';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';

export default function TestUserRole() {
  const firebaseUser = auth.currentUser;
  const { usuario, rol, isAdmin, isCliente, isRepartidor, loading } = useUserRole(firebaseUser);

  if (!firebaseUser) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="info">
          No has iniciado sesión. Por favor inicia sesión con Google para ver tu rol.
        </Alert>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography>Cargando información del usuario...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, maxWidth: 800, margin: '0 auto' }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          🔐 Información de Usuario y Permisos
        </Typography>

        <Box sx={{ mt: 3, mb: 2 }}>
          <Typography variant="h6" gutterBottom>
            Datos de Firebase Auth:
          </Typography>
          <Typography>📧 Email: {firebaseUser.email}</Typography>
          <Typography>👤 Nombre: {firebaseUser.displayName}</Typography>
          <Typography>🔑 UID: {firebaseUser.uid}</Typography>
        </Box>

        <Box sx={{ mt: 3, mb: 2 }}>
          <Typography variant="h6" gutterBottom>
            Datos en Firestore:
          </Typography>
          {usuario ? (
            <>
              <Typography>📝 ID Usuario: {usuario.id_usuario}</Typography>
              <Typography>👤 Nombre: {usuario.nombre_completo}</Typography>
              <Typography>📧 Email: {usuario.correo_electronico}</Typography>
              <Typography>📞 Teléfono: {usuario.telefono || 'No registrado'}</Typography>
              <Typography>🔐 ID Rol: {usuario.id_rol}</Typography>
              <Typography>✅ Activo: {usuario.esta_activo ? 'Sí' : 'No'}</Typography>
            </>
          ) : (
            <Typography color="error">No se encontró usuario en Firestore</Typography>
          )}
        </Box>

        <Box sx={{ mt: 3, mb: 2 }}>
          <Typography variant="h6" gutterBottom>
            Rol Actual:
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Chip
              label={rol.toUpperCase()}
              color={isAdmin ? 'error' : isRepartidor ? 'info' : 'default'}
              size="medium"
              icon={
                isAdmin ? <AdminPanelSettingsIcon /> :
                isRepartidor ? <LocalShippingIcon /> :
                <PersonIcon />
              }
            />
          </Box>
        </Box>

        <Box sx={{ mt: 3 }}>
          <Typography variant="h6" gutterBottom>
            Permisos:
          </Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Alert severity={isAdmin ? 'success' : 'error'}>
              {isAdmin ? '✅' : '❌'} Es Administrador: {isAdmin ? 'SÍ' : 'NO'}
            </Alert>
            <Alert severity={isCliente ? 'success' : 'error'}>
              {isCliente ? '✅' : '❌'} Es Cliente: {isCliente ? 'SÍ' : 'NO'}
            </Alert>
            <Alert severity={isRepartidor ? 'success' : 'error'}>
              {isRepartidor ? '✅' : '❌'} Es Repartidor: {isRepartidor ? 'SÍ' : 'NO'}
            </Alert>
          </Box>
        </Box>

        <Box sx={{ mt: 3 }}>
          <Alert severity="info">
            <Typography variant="subtitle2" gutterBottom>
              📋 Cómo funciona:
            </Typography>
            <Typography variant="body2">
              1. Al iniciar sesión por primera vez, se crea automáticamente como CLIENTE
              <br />
              2. Un administrador puede cambiar tu rol en /dashboard/usuarios
              <br />
              3. Los cambios de rol se aplican inmediatamente en Firestore
              <br />
              4. Cierra sesión y vuelve a iniciar para ver los cambios reflejados
            </Typography>
          </Alert>
        </Box>
      </Paper>
    </Box>
  );
}
