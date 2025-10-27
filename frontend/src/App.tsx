import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { AuthProvider, CartProvider } from './context';
import { FirebaseAuthProvider } from './context/FirebaseAuthContext';

// Componentes públicos
import PublicLayout from './components/public/PublicLayout';
import PublicHomePage from './components/public/PublicHomePage';
import ProductCatalog from './components/public/ProductCatalog';
import FirebaseLoginForm from './components/auth/FirebaseLoginForm';
import FirebaseRegisterForm from './components/auth/FirebaseRegisterForm';

// Componentes privados (dashboard anterior)
import Layout from './components/Layout';
import Dashboard from './components/DashboardSimple';
import DashboardPedidos from './components/DashboardPedidos';
import ProtectedRoute from './components/auth/ProtectedRoute';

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

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <FirebaseAuthProvider>
        <AuthProvider>
          <CartProvider>
            <Router>
            <Routes>
            {/* Rutas públicas */}
            <Route path="/" element={<PublicLayout />}>
              <Route index element={<PublicHomePage />} />
              <Route path="productos" element={<ProductCatalog />} />
            </Route>
            
            {/* Rutas de autenticación */}
            <Route path="/login" element={<FirebaseLoginForm />} />
            <Route path="/register" element={<FirebaseRegisterForm />} />
            
            {/* Rutas protegidas (Dashboard) */}
            <Route path="/dashboard/*" element={
              <ProtectedRoute>
                <Layout>
                  <Routes>
                    <Route index element={<Dashboard />} />
                    <Route path="pedidos" element={<DashboardPedidos />} />
                    <Route path="productos" element={<div>Productos - En desarrollo</div>} />
                    <Route path="categorias" element={<div>Categorías - En desarrollo</div>} />
                    <Route path="proveedores" element={<div>Proveedores - En desarrollo</div>} />
                    <Route path="inventario" element={<div>Inventario - En desarrollo</div>} />
                    <Route path="ventas" element={<div>Ventas - En desarrollo</div>} />
                    <Route path="clientes" element={<div>Clientes - En desarrollo</div>} />
                    <Route path="reportes" element={<div>Reportes - En desarrollo</div>} />
                  </Routes>
                </Layout>
              </ProtectedRoute>
            } />
            
            {/* Redirigir rutas no encontradas */}
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
          </CartProvider>
        </AuthProvider>
      </FirebaseAuthProvider>
    </ThemeProvider>
  );
}

export default App;
