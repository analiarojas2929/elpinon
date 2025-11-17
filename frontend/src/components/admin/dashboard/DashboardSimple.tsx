import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Paper,
  Alert,
  CircularProgress,
  Grid,
  Avatar,
  Chip,
  Button,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  TrendingUp,
  Inventory,
  ShoppingCart,
  People,
  Warning,
  Store,
  Timeline,
  Notifications,
  Sync as SyncIcon,
} from '@mui/icons-material';
import { productoService } from '../../../services/productos';
import { ventaService } from '../../../services/ventas';
import { clienteService } from '../../../services/ventas';
import { alertaService } from '../../../services/inventario';
import InitRolesButton from '../../InitRolesButton';
import { useNavigate } from 'react-router-dom';

// Styled Components con temática El Piñón
const DashboardContainer = styled(Box)({
  background: 'linear-gradient(135deg, #f8fdf8 0%, #e8f5e8 100%)',
  minHeight: 'calc(100vh - 64px)',
  padding: '24px',
});

const WelcomeCard = styled(Card)({
  background: 'linear-gradient(135deg, #2e5a33 0%, #3d7342 100%)',
  color: 'white',
  marginBottom: '32px',
  borderRadius: '20px',
  boxShadow: '0 8px 32px rgba(46, 90, 51, 0.3)',
  overflow: 'visible',
  position: 'relative',
});

const LogoAvatar = styled(Avatar)({
  width: '80px',
  height: '80px',
  border: '4px solid rgba(255, 255, 255, 0.2)',
  boxShadow: '0 4px 15px rgba(0, 0, 0, 0.2)',
});

const StatsCard = styled(Card)({
  borderRadius: '16px',
  transition: 'all 0.3s ease',
  background: 'rgba(255, 255, 255, 0.9)',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(46, 90, 51, 0.1)',
  '&:hover': {
    transform: 'translateY(-8px)',
    boxShadow: '0 12px 40px rgba(46, 90, 51, 0.15)',
  },
});

const StatsIconWrapper = styled(Box)(({ color }: { color: string }) => ({
  width: '56px',
  height: '56px',
  borderRadius: '16px',
  background: `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'white',
  boxShadow: `0 8px 24px ${color}40`,
}));

const SummaryCard = styled(Paper)({
  borderRadius: '16px',
  padding: '24px',
  background: 'rgba(255, 255, 255, 0.95)',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(46, 90, 51, 0.1)',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-4px)',
    boxShadow: '0 8px 32px rgba(46, 90, 51, 0.1)',
  },
});

interface DashboardStats {
  totalProductos: number;
  productosStockBajo: number;
  ventasHoy: number;
  totalClientes: number;
  alertasActivas: number;
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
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
        
        // Simular datos mientras las APIs no están disponibles
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setStats({
          totalProductos: 8,
          productosStockBajo: 2,
          ventasHoy: 5,
          totalClientes: 12,
          alertasActivas: 3,
        });
      } catch (err) {
        setError('Error al cargar los datos del dashboard');
        console.error('Error fetching dashboard data:', err);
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
    subtitle?: string;
  }> = ({ title, value, icon, color, subtitle }) => (
    <StatsCard>
      <CardContent sx={{ padding: '24px' }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
          <StatsIconWrapper color={color}>
            {icon}
          </StatsIconWrapper>
          <Box textAlign="right">
            <Typography 
              variant="h3" 
              component="h2"
              sx={{
                fontWeight: 700,
                background: `linear-gradient(135deg, ${color} 0%, ${color}aa 100%)`,
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {value.toLocaleString()}
            </Typography>
          </Box>
        </Box>
        <Typography 
          variant="h6" 
          component="h3"
          sx={{
            color: '#2e5a33',
            fontWeight: 600,
            marginBottom: subtitle ? '4px' : 0,
          }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </StatsCard>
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
    <DashboardContainer>
      {/* Welcome Header */}
      <WelcomeCard>
        <CardContent sx={{ padding: '32px' }}>
          <Box display="flex" alignItems="center" gap={3}>
            <LogoAvatar 
              src="/assets/logos/logo-el-pinon-nuevo.png"
              alt="El Piñón"
            />
            <Box flex={1}>
              <Typography 
                variant="h3" 
                component="h1"
                sx={{
                  fontWeight: 700,
                  marginBottom: '8px',
                  fontFamily: "'Playfair Display', serif",
                }}
              >
                Hacienda Las Araucarias
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.9, marginBottom: '16px' }}>
                Panel de Control - El Piñón
              </Typography>
              <Box display="flex" gap={1}>
                <Chip 
                  label="En línea" 
                  color="success" 
                  size="small"
                  sx={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.2)', 
                    color: 'white',
                    fontWeight: 600,
                  }}
                />
                <Chip 
                  label={`${new Date().toLocaleDateString('es-ES')}`}
                  size="small"
                  sx={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.2)', 
                    color: 'white',
                  }}
                />
              </Box>
            </Box>
          </Box>
        </CardContent>
      </WelcomeCard>
      
      {/* Botón para inicializar roles */}
      <Box sx={{ mb: 3 }}>
        <InitRolesButton />
      </Box>

      {/* Botón para sincronizar usuarios */}
      <Box sx={{ mb: 3 }}>
        <Button
          variant="contained"
          color="secondary"
          startIcon={<SyncIcon />}
          onClick={() => navigate('/dashboard/sync-users')}
          sx={{ mb: 2 }}
        >
          Sincronizar Usuarios de Firebase Auth
        </Button>
        <Alert severity="info">
          <Typography variant="body2">
            Si ya tienes usuarios registrados pero no aparecen en el Dashboard de Usuarios,
            usa este botón para sincronizarlos y asignarles el rol de "Cliente" automáticamente.
          </Typography>
        </Alert>
      </Box>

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
          mb: 4,
        }}
      >
        <StatCard
          title="Productos en Inventario"
          value={stats.totalProductos}
          icon={<Inventory />}
          color="#2e5a33"
          subtitle="Total de productos registrados"
        />
        <StatCard
          title="Stock Bajo"
          value={stats.productosStockBajo}
          icon={<Warning />}
          color="#d4a574"
          subtitle="Productos que necesitan reposición"
        />
        <StatCard
          title="Ventas de Hoy"
          value={stats.ventasHoy}
          icon={<ShoppingCart />}
          color="#3d7342"
          subtitle="Transacciones completadas"
        />
        <StatCard
          title="Clientes Activos"
          value={stats.totalClientes}
          icon={<People />}
          color="#8b4513"
          subtitle="Total de clientes registrados"
        />
      </Box>

      {/* Alerts Section */}
      {stats.alertasActivas > 0 && (
        <Box sx={{ mb: 4 }}>
          <Alert 
            severity="warning" 
            sx={{ 
              borderRadius: '16px',
              border: '1px solid #d4a574',
              backgroundColor: 'rgba(212, 165, 116, 0.1)',
              '& .MuiAlert-icon': {
                color: '#d4a574',
              },
            }}
          >
            <Typography variant="h6" component="div" gutterBottom>
              ¡Atención! Tienes {stats.alertasActivas} alertas activas
            </Typography>
            <Typography variant="body2">
              Hay productos que necesitan tu atención inmediata. Revisa el inventario y las ventas.
            </Typography>
          </Alert>
        </Box>
      )}

      {/* Summary Sections */}
      <Box 
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
          gap: 3,
        }}
      >
        <SummaryCard>
          <Box display="flex" alignItems="center" gap={2} mb={2}>
            <StatsIconWrapper color="#3d7342">
              <Timeline />
            </StatsIconWrapper>
            <Typography variant="h6" color="#2e5a33" fontWeight={600}>
              Resumen de Ventas
            </Typography>
          </Box>
          <Typography variant="body1" color="text.primary" mb={1}>
            Ventas completadas hoy: <strong>{stats.ventasHoy}</strong>
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Mantén el ritmo de ventas para alcanzar tus objetivos mensuales.
          </Typography>
          <Box mt={2} display="flex" gap={1}>
            <Chip 
              label="Tendencia positiva" 
              color="success" 
              size="small"
              icon={<TrendingUp />}
            />
          </Box>
        </SummaryCard>
        
        <SummaryCard>
          <Box display="flex" alignItems="center" gap={2} mb={2}>
            <StatsIconWrapper color="#2e5a33">
              <Store />
            </StatsIconWrapper>
            <Typography variant="h6" color="#2e5a33" fontWeight={600}>
              Estado del Inventario
            </Typography>
          </Box>
          <Typography variant="body1" color="text.primary" mb={1}>
            Productos con stock bajo: <strong>{stats.productosStockBajo}</strong>
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {stats.productosStockBajo > 0 
              ? 'Algunos productos necesitan reposición urgente.'
              : 'Todos los productos tienen stock adecuado.'
            }
          </Typography>
          <Box mt={2} display="flex" gap={1}>
            {stats.productosStockBajo > 0 ? (
              <Chip 
                label="Requiere atención" 
                color="warning" 
                size="small"
                icon={<Notifications />}
              />
            ) : (
              <Chip 
                label="Stock óptimo" 
                color="success" 
                size="small"
                icon={<Inventory />}
              />
            )}
          </Box>
        </SummaryCard>
      </Box>
    </DashboardContainer>
  );
};

export default Dashboard;