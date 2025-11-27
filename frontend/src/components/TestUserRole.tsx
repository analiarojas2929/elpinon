/**
 * Componente de Prueba para Verificar el Sistema de Roles
 * Muestra información del usuario actual y sus permisos
 */

import React from 'react';
import { Box, Paper, Typography, Chip, Alert } from '@mui/material';
import { useUserRole } from '../hooks/useUserRole';
import { useAuth } from '../context/AuthContext';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import PersonIcon from '@mui/icons-material/Person';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';

export default function TestUserRole() {
  const { user } = useAuth();
  const { usuario, rol, isAdmin, isCliente, isRepartidor, loading } = useUserRole(user);

  if (!user) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="info">
          No has iniciado sesión. Por favor inicia sesión para ver tu rol.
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
            Datos del Usuario Django:
          </Typography>
          <Typography>📧 Email: {user.email}</Typography>
          <Typography>👤 Username: {user.username}</Typography>
          <Typography>🔑 ID: {user.id}</Typography>
        </Box>

        <Box sx={{ mt: 3, mb: 2 }}>
          <Typography variant="h6" gutterBottom>
            Datos del Perfil:
          </Typography>
          {usuario ? (
            <>
              <Typography>📝 ID Usuario: {usuario.id}</Typography>
              <Typography>👤 Username: {usuario.username}</Typography>
              <Typography>� Email: {usuario.email}</Typography>
              <Typography>� Rol: {usuario.rol || usuario.profile?.rol || 'No definido'}</Typography>
              <Typography>✅ Es Admin: {usuario.es_admin || usuario.profile?.es_admin ? 'Sí' : 'No'}</Typography>
              <Typography>✅ Es Cliente: {usuario.es_cliente || usuario.profile?.es_cliente ? 'Sí' : 'No'}</Typography>
              <Typography>✅ Es Repartidor: {usuario.es_repartidor || usuario.profile?.es_repartidor ? 'Sí' : 'No'}</Typography>
            </>
          ) : (
            <Typography color="error">No se encontró información del usuario</Typography>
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
              1. Al iniciar sesión, el sistema Django asigna automáticamente el rol CLIENTE
              <br />
              2. Un administrador puede cambiar tu rol en la base de datos
              <br />
              3. Los cambios de rol se aplican inmediatamente
              <br />
              4. Cierra sesión y vuelve a iniciar para ver los cambios reflejados
            </Typography>
          </Alert>
        </Box>
      </Paper>
    </Box>
  );
}
