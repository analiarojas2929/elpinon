import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Paper,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  TrendingUp,
  Inventory,
  ShoppingCart,
  People,
  Warning,
} from '@mui/icons-material';
import { dashboardService } from '../../../services/dashboard';

interface DashboardStats {
  totalProductos: number;
  productosStockBajo: number;
  ventasHoy: number;
  totalClientes: number;
  alertasActivas: number;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalProductos: 0,
    productosStockBajo: 0,
    ventasHoy: 0,
    totalClientes: 0,
    alertasActivas: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        
        // Cargar estadísticas desde Django API usando dashboardService
        const data = await dashboardService.getStats();
        
        setStats({
          totalProductos: data.totalProductos,
          productosStockBajo: data.productosStockBajo,
          ventasHoy: data.ventasHoy,
          totalClientes: data.totalClientes,
          alertasActivas: data.alertasActivas,
        });
      } catch (err) {
        setError('Error al cargar los datos del dashboard');
        console.error('Error fetching dashboard data:', err);
        
        // Mostrar datos vacíos en caso de error
        setStats({
          totalProductos: 0,
          productosStockBajo: 0,
          ventasHoy: 0,
          totalClientes: 0,
          alertasActivas: 0,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const StatCard: React.FC<{
    title: string;
    value: number;
    icon: React.ReactNode;
    color: string;
  }> = ({ title, value, icon, color }) => (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography color="textSecondary" gutterBottom variant="body2">
              {title}
            </Typography>
            <Typography variant="h4" component="h2">
              {value.toLocaleString()}
            </Typography>
          </Box>
          <Box
            sx={{
              backgroundColor: color,
              borderRadius: '50%',
              width: 48,
              height: 48,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
            }}
          >
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {error}
      </Alert>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      
      {/* Stats Cards */}
      <Box 
        sx={{ 
          display: 'grid', 
          gridTemplateColumns: { 
            xs: '1fr', 
            sm: 'repeat(2, 1fr)', 
            md: 'repeat(4, 1fr)' 
          }, 
          gap: 3, 
          mb: 3 
        }}
      >
        <StatCard
          title="Total Productos"
          value={stats.totalProductos}
          icon={<Inventory />}
          color="#1976d2"
        />
        <StatCard
          title="Stock Bajo"
          value={stats.productosStockBajo}
          icon={<Warning />}
          color="#ed6c02"
        />
        <StatCard
          title="Ventas Hoy"
          value={stats.ventasHoy}
          icon={<ShoppingCart />}
          color="#2e7d32"
        />
        <StatCard
          title="Total Clientes"
          value={stats.totalClientes}
          icon={<People />}
          color="#9c27b0"
        />
      </Box>

      {/* Alert Card */}
      <Box sx={{ mb: 3, maxWidth: '50%' }}>
        <StatCard
          title="Alertas Activas"
          value={stats.alertasActivas}
          icon={<Warning />}
          color="#d32f2f"
        />
      </Box>

      {/* Summary Sections */}
      <Box 
        sx={{ 
          display: 'grid', 
          gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, 
          gap: 3 
        }}
      >
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Resumen de Ventas
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Ventas realizadas el día de hoy: {stats.ventasHoy}
          </Typography>
        </Paper>
        
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Estado del Inventario
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Productos con stock bajo: {stats.productosStockBajo}
          </Typography>
          {stats.productosStockBajo > 0 && (
            <Alert severity="warning" sx={{ mt: 1 }}>
              ¡Atención! Hay productos que necesitan reposición.
            </Alert>
          )}
        </Paper>
      </Box>
    </Box>
  );
};

export default Dashboard;