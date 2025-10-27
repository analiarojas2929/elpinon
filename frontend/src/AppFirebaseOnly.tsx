import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

// Solo Firebase Auth por ahora para evitar conflictos
import { FirebaseAuthProvider } from './context/FirebaseAuthContext';

// Componentes de Firebase
import FirebaseLoginForm from './components/auth/FirebaseLoginForm';
import FirebaseRegisterForm from './components/auth/FirebaseRegisterForm';

// Componente simple para dashboard
import { Box, Typography, Button } from '@mui/material';
import { useFirebaseAuth } from './context/FirebaseAuthContext';

const theme = createTheme({
  palette: {
    primary: {
      main: '#2E7D32',
    },
    secondary: {
      main: '#FFC107',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
        },
      },
    },
  },
});

// Componente Dashboard simplificado para pruebas
const SimpleDashboard: React.FC = () => {
  const { user, logout } = useFirebaseAuth();

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        ¡Bienvenido, {user?.displayName || user?.email}!
      </Typography>
      <Typography variant="body1" sx={{ mb: 2 }}>
        Has iniciado sesión correctamente con Firebase.
      </Typography>
      <Typography variant="body2" sx={{ mb: 3 }}>
        <strong>Email:</strong> {user?.email}<br />
        <strong>Nombre:</strong> {user?.firstName}<br />
        <strong>Apellido:</strong> {user?.lastName}<br />
        <strong>Teléfono:</strong> {user?.telefono}<br />
        <strong>Rol:</strong> {user?.rol}
      </Typography>
      <Button variant="contained" onClick={logout}>
        Cerrar Sesión
      </Button>
    </Box>
  );
};

// Ruta protegida simplificada
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useFirebaseAuth();

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <Typography>Cargando...</Typography>
      </Box>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <FirebaseAuthProvider>
        <Router>
          <Routes>
            {/* Rutas de autenticación */}
            <Route path="/login" element={<FirebaseLoginForm />} />
            <Route path="/register" element={<FirebaseRegisterForm />} />
            
            {/* Dashboard protegido */}
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <SimpleDashboard />
                </ProtectedRoute>
              } 
            />
            
            {/* Redirigir a login por defecto */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Router>
      </FirebaseAuthProvider>
    </ThemeProvider>
  );
}

export default App;