import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { AuthProvider, CartProvider } from './context';
import { FirebaseAuthProvider } from './context/FirebaseAuthContext';

// Componentes públicos
import PublicHome from './components/public/PublicHome';
import ProductCatalogNew from './components/public/ProductCatalogNew';
import FirebaseLoginForm from './components/auth/FirebaseLoginForm';
import FirebaseRegisterForm from './components/auth/FirebaseRegisterForm';

// Componentes del cliente
import CustomerDashboard from './components/customer/CustomerDashboard';
import Checkout from './components/checkout/Checkout';

// Componentes privados (dashboard)
import Layout from './components/Layout';
import Dashboard from './components/DashboardSimple';
import DashboardPedidos from './components/DashboardPedidos';
import DashboardPedidosOnline from './components/dashboard/DashboardPedidosOnline';
import DashboardPagos from './components/dashboard/DashboardPagos';
import DashboardProductos from './components/dashboard/DashboardProductosBasic';
import DashboardCategorias from './components/dashboard/DashboardCategorias';
import DashboardProveedores from './components/dashboard/DashboardProveedores';
import DashboardInventario from './components/dashboard/DashboardInventario';
import DashboardVentas from './components/dashboard/DashboardVentas';
import DashboardClientes from './components/dashboard/DashboardClientes';
import DashboardReportes from './components/dashboard/DashboardReportes';
import FirebaseProtectedRoute from './components/auth/FirebaseProtectedRoute';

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
            <Route path="/" element={<PublicHome />} />
            <Route path="/productos" element={<ProductCatalogNew />} />
            
            {/* Rutas de autenticación */}
            <Route path="/login" element={<FirebaseLoginForm />} />
            <Route path="/register" element={<FirebaseRegisterForm />} />
            
            {/* Rutas del cliente */}
            <Route path="/mi-cuenta" element={
              <FirebaseProtectedRoute>
                <CustomerDashboard />
              </FirebaseProtectedRoute>
            } />
            <Route path="/checkout" element={
              <FirebaseProtectedRoute>
                <Checkout />
              </FirebaseProtectedRoute>
            } />
            
            {/* Rutas protegidas (Dashboard) */}
            <Route path="/dashboard/*" element={
              <FirebaseProtectedRoute>
                <Layout>
                  <Routes>
                    <Route index element={<Dashboard />} />
                    <Route path="pedidos" element={<DashboardPedidos />} />
                    <Route path="pedidos-online" element={<DashboardPedidosOnline />} />
                    <Route path="pagos" element={<DashboardPagos />} />
                    <Route path="productos" element={<DashboardProductos />} />
                    <Route path="categorias" element={<DashboardCategorias />} />
                    <Route path="proveedores" element={<DashboardProveedores />} />
                    <Route path="inventario" element={<DashboardInventario />} />
                    <Route path="ventas" element={<DashboardVentas />} />
                    <Route path="clientes" element={<DashboardClientes />} />
                    <Route path="reportes" element={<DashboardReportes />} />
                  </Routes>
                </Layout>
              </FirebaseProtectedRoute>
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
