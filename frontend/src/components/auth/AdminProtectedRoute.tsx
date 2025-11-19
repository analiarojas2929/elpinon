/**
 * Componente de protección de rutas para administradores
 * Redirige a "/" si el usuario no es administrador
 */

import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Box, CircularProgress, Alert } from '@mui/material';
import { useUserRole } from '../../hooks/useUserRole';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';
import { auth } from '../../config/firebase';

interface AdminProtectedRouteProps {
  children: React.ReactNode;
}

export default function AdminProtectedRoute({ children }: AdminProtectedRouteProps) {
  const { user: firebaseAuthUser } = useFirebaseAuth();
  const [authReady, setAuthReady] = useState(false);
  const [hasCheckedRole, setHasCheckedRole] = useState(false);
  const firebaseUser = auth.currentUser;
  const { isAdmin, loading } = useUserRole(firebaseUser);

  // Esperar a que la autenticación esté lista
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Marcar que ya se verificó el rol una vez que termine de cargar
  useEffect(() => {
    if (!loading && authReady) {
      setHasCheckedRole(true);
    }
  }, [loading, authReady]);

  // Debug
  console.log('🔍 AdminProtectedRoute Debug:');
  console.log('  - firebaseUser:', firebaseUser?.email);
  console.log('  - isAdmin:', isAdmin);
  console.log('  - loading:', loading);
  console.log('  - authReady:', authReady);
  console.log('  - hasCheckedRole:', hasCheckedRole);
  console.log('  - Decisión:', 
    loading || !authReady || !hasCheckedRole ? 'MOSTRAR LOADER' :
    !firebaseUser ? 'REDIRIGIR A LOGIN' :
    !isAdmin ? 'REDIRIGIR A INICIO (NO ES ADMIN)' :
    'MOSTRAR CONTENIDO'
  );

  // Mostrar loader mientras se verifica
  if (loading || !authReady || !hasCheckedRole) {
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
  if (!firebaseUser && hasCheckedRole) {
    return <Navigate to="/login" replace />;
  }

  // Si no es admin, mostrar mensaje y redirigir
  if (!isAdmin && hasCheckedRole) {
    return <Navigate to="/" replace />;
  }

  // Si es admin, mostrar el contenido
  return <>{children}</>;
}
