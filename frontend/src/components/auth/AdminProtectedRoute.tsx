/**
 * Componente de protección de rutas para administradores
 * Redirige a "/" si el usuario no es administrador
 */

import React from 'react';
import { Navigate } from 'react-router-dom';
import { Box, CircularProgress, Alert } from '@mui/material';
import { useUserRole } from '../../hooks/useUserRole';
import { auth } from '../../config/firebase';

interface AdminProtectedRouteProps {
  children: React.ReactNode;
}

export default function AdminProtectedRoute({ children }: AdminProtectedRouteProps) {
  const firebaseUser = auth.currentUser;
  const { isAdmin, loading } = useUserRole(firebaseUser);

  // Mostrar loader mientras se verifica
  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          gap: 2,
        }}
      >
        <CircularProgress size={60} />
        <Box sx={{ textAlign: 'center' }}>
          Verificando permisos...
        </Box>
      </Box>
    );
  }

  // Si no está autenticado, redirigir a login
  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }

  // Si no es admin, mostrar mensaje y redirigir
  if (!isAdmin) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          p: 3,
        }}
      >
        <Alert severity="error" sx={{ maxWidth: 600 }}>
          <strong>Acceso denegado</strong>
          <br />
          No tienes permisos de administrador para acceder a esta sección.
          <br />
          Redirigiendo a la página principal...
        </Alert>
        <Navigate to="/" replace />
      </Box>
    );
  }

  // Si es admin, mostrar el contenido
  return <>{children}</>;
}
