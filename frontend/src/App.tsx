import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { AuthProvider, CartProvider } from './context';
import { FirebaseAuthProvider } from './context/FirebaseAuthContext';

// Layouts
import MainLayout from './components/layout/MainLayout';

// Componentes públicos
import PublicHome from './components/public/PublicHome';
import ProductCatalogNew from './components/public/ProductCatalogNew';
import AboutPage from './components/pages/AboutPage';
import ContactPage from './components/pages/ContactPage';
import CartPage from './components/pages/CartPage';
import FirebaseLoginForm from './components/auth/FirebaseLoginForm';
import FirebaseRegisterForm from './components/auth/FirebaseRegisterForm';

// Componentes del cliente
import CustomerDashboard from './components/customer/CustomerDashboard';
import Checkout from './components/checkout/Checkout';

// Componentes privados (dashboard de administrador)
import Layout from './components/admin/dashboard/Layout';
import Dashboard from './components/admin/dashboard/DashboardSimple';
import DashboardPedidos from './components/admin/dashboard/DashboardPedidos';
import DashboardPedidosOnline from './components/admin/dashboard/DashboardPedidosOnline';
import DashboardPagos from './components/admin/dashboard/DashboardPagos';
import DashboardProductos from './components/admin/dashboard/DashboardProductosBasic';
import DashboardCategorias from './components/admin/dashboard/DashboardCategorias';
import DashboardProveedores from './components/admin/dashboard/DashboardProveedores';
import DashboardInventario from './components/admin/dashboard/DashboardInventario';
import DashboardVentas from './components/admin/dashboard/DashboardVentas';
import DashboardClientes from './components/admin/dashboard/DashboardClientes';
import DashboardReportes from './components/admin/dashboard/DashboardReportes';
import FirebaseProtectedRoute from './components/auth/FirebaseProtectedRoute';
import FirebaseInitializer from './components/admin/FirebaseInitializer';
import FirebaseInit from './components/admin/FirebaseInit';
import DatabaseManager from './components/admin/DatabaseManager';
import DatabaseMigrationPage from './components/admin/DatabaseMigrationPage';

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
            {/* Rutas públicas sin MainLayout - usan PublicNavigation */}
            <Route path="/" element={<PublicHome />} />
            <Route path="/productos" element={<ProductCatalogNew />} />
            
            {/* Rutas de autenticación con MainLayout */}
            <Route path="/login" element={
              <MainLayout>
                <FirebaseLoginForm />
              </MainLayout>
            } />
            <Route path="/register" element={
              <MainLayout>
                <FirebaseRegisterForm />
              </MainLayout>
            } />
            
            {/* Rutas del cliente con MainLayout */}
            <Route path="/mi-cuenta" element={
              <MainLayout>
                <FirebaseProtectedRoute>
                  <CustomerDashboard />
                </FirebaseProtectedRoute>
              </MainLayout>
            } />
            <Route path="/checkout" element={
              <MainLayout>
                <FirebaseProtectedRoute>
                  <Checkout />
                </FirebaseProtectedRoute>
              </MainLayout>
            } />
            
            {/* Rutas adicionales */}
            <Route path="/acerca" element={
              <MainLayout>
                <AboutPage />
              </MainLayout>
            } />
            <Route path="/contacto" element={
              <MainLayout>
                <ContactPage />
              </MainLayout>
            } />
            <Route path="/carrito" element={
              <MainLayout>
                <CartPage />
              </MainLayout>
            } />
            
            {/* Rutas de administración */}
            <Route path="/admin/firebase-init" element={
              <MainLayout>
                <FirebaseInitializer />
              </MainLayout>
            } />
            <Route path="/admin/init-db" element={
              <MainLayout>
                <FirebaseInit />
              </MainLayout>
            } />
            <Route path="/admin/database" element={
              <MainLayout>
                <DatabaseManager />
              </MainLayout>
            } />
            <Route path="/admin/database-migration" element={
              <MainLayout>
                <DatabaseMigrationPage />
              </MainLayout>
            } />
            
            {/* Rutas protegidas (Dashboard) - Mantienen su propio Layout */}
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
