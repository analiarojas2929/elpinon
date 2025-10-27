import React from 'react';
import { Navigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';

interface FirebaseProtectedRouteProps {
  children: React.ReactNode;
}

const FirebaseProtectedRoute: React.FC<FirebaseProtectedRouteProps> = ({ children }) => {
  const { user, loading } = useFirebaseAuth();

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default FirebaseProtectedRoute;