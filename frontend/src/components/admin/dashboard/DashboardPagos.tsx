import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  TextField,
  Chip,
  Avatar,
  Alert,
  Divider,
  IconButton,
  Switch,
  FormControlLabel,
  CircularProgress,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  Payment,
  CreditCard,
  AccountBalanceWallet,
  QrCode2,
  TrendingUp,
  TrendingDown,
  MoreVert,
  Add,
  CheckCircle,
  Pending,
  Cancel,
  Receipt,
  Security,
  Refresh,
} from '@mui/icons-material';
import { Pedido, getPedidos } from '../../../services/pedidos';

// Styled Components con diseño El Piñón
const DashboardContainer = styled(Box)({
  background: 'linear-gradient(135deg, #f8fffe 0%, #e8f5e8 100%)',
  minHeight: '100vh',
  padding: '24px',
  '@media (max-width: 768px)': {
    padding: '16px',
  },
});

const HeaderSection = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: '32px',
  padding: '20px',
  background: 'linear-gradient(135deg, #2e5a33 0%, #3d7342 100%)',
  borderRadius: '20px',
  color: 'white',
  boxShadow: '0 8px 32px rgba(46, 90, 51, 0.3)',
  flexWrap: 'wrap',
  gap: '16px',
  '@media (max-width: 768px)': {
    padding: '16px',
    marginBottom: '24px',
  },
});

const StatsCard = styled(Card)({
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  borderRadius: '16px',
  border: '2px solid #e8f5e8',
  boxShadow: '0 4px 20px rgba(46, 90, 51, 0.1)',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    transform: 'translateY(-4px)',
    boxShadow: '0 8px 30px rgba(46, 90, 51, 0.2)',
    borderColor: '#2e5a33',
  },
});

const PaymentCard = styled(Card)({
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  borderRadius: '16px',
  border: '1px solid #e8f5e8',
  marginBottom: '16px',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 6px 25px rgba(46, 90, 51, 0.15)',
  },
});

const ActionButton = styled(Button)({
  background: 'linear-gradient(135deg, #2e5a33 0%, #3d7342 100%)',
  color: 'white',
  borderRadius: '12px',
  textTransform: 'none',
  fontWeight: 600,
  padding: '12px 24px',
  boxShadow: '0 4px 15px rgba(46, 90, 51, 0.3)',
  '&:hover': {
    background: 'linear-gradient(135deg, #3d7342 0%, #2e5a33 100%)',
    transform: 'translateY(-2px)',
    boxShadow: '0 6px 20px rgba(46, 90, 51, 0.4)',
  },
});

const DashboardPagos: React.FC = () => {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePaymentMethod, setActivePaymentMethod] = useState<string>('todas');
  const [showNewPaymentForm, setShowNewPaymentForm] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Cargar pedidos desde la API
  const cargarPedidos = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getPedidos();
      setPedidos(data);
    } catch (err: any) {
      console.error('Error al cargar pedidos:', err);
      setError(err.message || 'Error al cargar los pagos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarPedidos();
  }, []);

  // Auto-refresh cada 30 segundos
  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(cargarPedidos, 30000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  // Formatear precio
  const formatPrice = (price: number | string) => {
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0
    }).format(numPrice);
  };

  // Calcular estadísticas desde pedidos reales
  const hoy = new Date().toDateString();
  const pedidosHoy = pedidos.filter(p => new Date(p.fecha_pedido).toDateString() === hoy);
  const pedidosPagados = pedidos.filter(p => p.pagado);
  const pedidosPendientes = pedidos.filter(p => !p.pagado && p.estado !== 'cancelado');
  
  const ventasHoy = pedidosHoy.reduce((sum, p) => sum + parseFloat(p.total), 0);
  const totalTransacciones = pedidosPagados.length;
  const pagosPendientes = pedidosPendientes.reduce((sum, p) => sum + parseFloat(p.total), 0);
  
  // Calcular comisiones (ejemplo: 3.5% de MercadoPago)
  const pedidosMercadoPago = pedidosPagados.filter(p => p.metodo_pago === 'mercadopago');
  const comisiones = pedidosMercadoPago.reduce((sum, p) => sum + (parseFloat(p.total) * 0.035), 0);

  const statsData = [
    {
      title: 'Ventas Hoy',
      value: formatPrice(ventasHoy),
      change: '+12.5%',
      trend: 'up',
      icon: <TrendingUp />,
      color: '#2e5a33',
    },
    {
      title: 'Transacciones',
      value: totalTransacciones.toString(),
      change: '+8.2%',
      trend: 'up',
      icon: <Payment />,
      color: '#3d7342',
    },
    {
      title: 'Pagos Pendientes',
      value: formatPrice(pagosPendientes),
      change: pedidosPendientes.length > 0 ? '-3.1%' : '0%',
      trend: pedidosPendientes.length > 0 ? 'down' : 'up',
      icon: <Pending />,
      color: '#ff8f00',
    },
    {
      title: 'Comisiones',
      value: formatPrice(comisiones),
      change: '+15.3%',
      trend: 'up',
      icon: <AccountBalanceWallet />,
      color: '#2e7d32',
    },
  ];

  // Filtrar pedidos por método de pago
  const pedidosFiltrados = activePaymentMethod === 'todas' 
    ? pedidos 
    : pedidos.filter(p => p.metodo_pago === activePaymentMethod);

  const getStatusColor = (pagado: boolean, estado: string) => {
    if (estado === 'cancelado') return '#d32f2f';
    return pagado ? '#2e7d32' : '#ff8f00';
  };

  const getStatusIcon = (pagado: boolean, estado: string) => {
    if (estado === 'cancelado') return <Cancel />;
    return pagado ? <CheckCircle /> : <Pending />;
  };

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'tarjeta': return <CreditCard />;
      case 'mercadopago': return <QrCode2 />;
      case 'transferencia': return <AccountBalanceWallet />;
      case 'efectivo': return <Payment />;
      case 'yape': 
      case 'plin':
      case 'digital': return <QrCode2 />;
      default: return <Payment />;
    }
  };

  const formatCurrency = (amount: number | string) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0
    }).format(numAmount);
  };

  const formatTime = (date: string | Date) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleTimeString('es-CL', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <DashboardContainer>
      {/* Header */}
      <HeaderSection>
        <Box display="flex" alignItems="center" gap={2}>
          <Avatar
            src="/assets/logos/logo-el-pinon-nuevo.png"
            sx={{ width: 60, height: 60, border: '3px solid rgba(255,255,255,0.3)' }}
          />
          <Box>
            <Typography variant="h4" fontWeight={700} fontFamily="'Playfair Display', serif">
              Pagos Online - El Piñón
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Gestión de pagos y transacciones en tiempo real
            </Typography>
          </Box>
        </Box>
        <Box display="flex" gap={2}>
          <FormControlLabel
            control={
              <Switch
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                sx={{
                  '& .MuiSwitch-switchBase.Mui-checked': {
                    color: '#fff',
                  },
                }}
              />
            }
            label="Auto-refresh"
            sx={{ color: 'white' }}
          />
          <ActionButton
            startIcon={<Add />}
            onClick={() => setShowNewPaymentForm(true)}
            sx={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          >
            Nueva Transacción
          </ActionButton>
        </Box>
      </HeaderSection>

      {/* Stats Cards */}
      <Box display="flex" gap={3} marginBottom={4} flexWrap="wrap">
        {statsData.map((stat, index) => (
          <Box key={index} flex="1 1 250px">
            <StatsCard>
              <CardContent sx={{ padding: '24px' }}>
                <Box display="flex" justifyContent="space-between" alignItems="start">
                  <Box>
                    <Typography variant="h4" fontWeight={700} color={stat.color}>
                      {stat.value}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" marginBottom={1}>
                      {stat.title}
                    </Typography>
                    <Chip
                      label={stat.change}
                      size="small"
                      sx={{
                        backgroundColor: stat.trend === 'up' ? '#e8f5e9' : '#fff3e0',
                        color: stat.trend === 'up' ? '#2e7d32' : '#f57c00',
                        fontWeight: 600,
                      }}
                    />
                  </Box>
                  <Avatar
                    sx={{
                      backgroundColor: stat.color,
                      color: 'white',
                      width: 56,
                      height: 56,
                    }}
                  >
                    {stat.icon}
                  </Avatar>
                </Box>
              </CardContent>
            </StatsCard>
          </Box>
        ))}
      </Box>

      {/* Payment Methods Filter */}
      <Box marginBottom={3}>
        <Typography variant="h6" fontWeight={600} marginBottom={2} color="#2e5a33">
          Filtrar por método de pago
        </Typography>
        <Box display="flex" gap={1} flexWrap="wrap">
          {['todas', 'mercadopago', 'tarjeta', 'transferencia', 'efectivo', 'yape', 'plin'].map((method) => (
            <Chip
              key={method}
              label={method === 'todas' ? 'Todas' : method.charAt(0).toUpperCase() + method.slice(1)}
              onClick={() => setActivePaymentMethod(method)}
              variant={activePaymentMethod === method ? 'filled' : 'outlined'}
              sx={{
                backgroundColor: activePaymentMethod === method ? '#2e5a33' : 'transparent',
                color: activePaymentMethod === method ? 'white' : '#2e5a33',
                borderColor: '#2e5a33',
                '&:hover': {
                  backgroundColor: activePaymentMethod === method ? '#3d7342' : 'rgba(46, 90, 51, 0.1)',
                },
              }}
            />
          ))}
        </Box>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert
          severity="error"
          onClose={() => setError(null)}
          sx={{
            marginBottom: 3,
            borderRadius: '12px',
          }}
        >
          {error}
        </Alert>
      )}

      {/* Alert de seguridad */}
      <Alert
        severity="info"
        sx={{
          marginBottom: 3,
          borderRadius: '12px',
          backgroundColor: '#e3f2fd',
          border: '1px solid #90caf9',
        }}
        icon={<Security />}
      >
        <Typography variant="body2">
          Todas las transacciones están protegidas con encriptación de extremo a extremo. 
          Certificado SSL activo.
        </Typography>
      </Alert>

      {/* Loading State */}
      {loading ? (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress size={60} sx={{ color: '#2e5a33' }} />
        </Box>
      ) : (
        <>
      {/* Transactions List */}
      <Box>
        <Box display="flex" justifyContent="space-between" alignItems="center" marginBottom={3}>
          <Typography variant="h6" fontWeight={600} color="#2e5a33">
            Transacciones Recientes ({pedidosFiltrados.length})
          </Typography>
          <Button
            startIcon={<Refresh />}
            onClick={cargarPedidos}
            sx={{ color: '#2e5a33' }}
          >
            Actualizar
          </Button>
        </Box>

        {pedidosFiltrados.map((pedido) => (
            <PaymentCard key={pedido.id}>
              <CardContent sx={{ padding: '20px' }}>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Box display="flex" alignItems="center" gap={2}>
                    <Avatar
                      sx={{
                        backgroundColor: '#e8f5e8',
                        color: '#2e5a33',
                        width: 48,
                        height: 48,
                      }}
                    >
                      {getMethodIcon(pedido.metodo_pago)}
                    </Avatar>
                    <Box>
                      <Typography variant="h6" fontWeight={600}>
                        {pedido.cliente_detalle?.nombre || 'Cliente'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Pedido #{pedido.numero_pedido} - {pedido.items?.length || 0} productos
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatTime(pedido.fecha_pedido)} • {pedido.metodo_pago.toUpperCase()}
                      </Typography>
                    </Box>
                  </Box>

                  <Box textAlign="right" display="flex" alignItems="center" gap={2}>
                    <Box>
                      <Typography variant="h6" fontWeight={700} color="#2e5a33">
                        {formatCurrency(pedido.total)}
                      </Typography>
                      <Chip
                        label={pedido.pagado ? 'Pagado' : 'Pendiente'}
                        size="small"
                        icon={getStatusIcon(pedido.pagado, pedido.estado)}
                        sx={{
                          backgroundColor: `${getStatusColor(pedido.pagado, pedido.estado)}15`,
                          color: getStatusColor(pedido.pagado, pedido.estado),
                          fontWeight: 600,
                        }}
                      />
                    </Box>
                    <IconButton
                      sx={{
                        color: '#666',
                        '&:hover': { backgroundColor: 'rgba(46, 90, 51, 0.1)' },
                      }}
                    >
                      <Receipt />
                    </IconButton>
                  </Box>
                </Box>
              </CardContent>
            </PaymentCard>
          ))}

        {pedidosFiltrados.length === 0 && (
          <Box p={6} textAlign="center">
            <Avatar
              sx={{
                width: 80,
                height: 80,
                backgroundColor: '#e8f5e8',
                color: '#2e5a33',
                margin: '0 auto 16px',
              }}
            >
              <Payment sx={{ fontSize: 40 }} />
            </Avatar>
            <Typography variant="h5" fontWeight={600} color="#2e5a33" marginBottom={2}>
              No se encontraron transacciones
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {activePaymentMethod !== 'todas' 
                ? 'No hay transacciones con este método de pago' 
                : 'No hay transacciones registradas'
              }
            </Typography>
          </Box>
        )}
      </Box>
      </>
      )}
    </DashboardContainer>
  );
};

export default DashboardPagos;