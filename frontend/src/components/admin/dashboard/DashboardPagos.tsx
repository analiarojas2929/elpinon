import React, { useState } from 'react';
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
} from '@mui/icons-material';

// Styled Components con diseño El Piñón
const DashboardContainer = styled(Box)({
  background: 'linear-gradient(135deg, #f8fffe 0%, #e8f5e8 100%)',
  minHeight: '100vh',
  padding: '24px',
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

// Interfaces
interface PaymentTransaction {
  id: string;
  cliente: string;
  monto: number;
  metodo: 'tarjeta' | 'transferencia' | 'qr' | 'efectivo';
  estado: 'completado' | 'pendiente' | 'cancelado';
  fecha: Date;
  concepto: string;
}

const DashboardPagos: React.FC = () => {
  const [activePaymentMethod, setActivePaymentMethod] = useState<string>('todas');
  const [showNewPaymentForm, setShowNewPaymentForm] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Datos de ejemplo
  const statsData = [
    {
      title: 'Ventas Hoy',
      value: '$2,580',
      change: '+12.5%',
      trend: 'up',
      icon: <TrendingUp />,
      color: '#2e5a33',
    },
    {
      title: 'Transacciones',
      value: '47',
      change: '+8.2%',
      trend: 'up',
      icon: <Payment />,
      color: '#3d7342',
    },
    {
      title: 'Pagos Pendientes',
      value: '$340',
      change: '-3.1%',
      trend: 'down',
      icon: <Pending />,
      color: '#ff8f00',
    },
    {
      title: 'Comisiones',
      value: '$89',
      change: '+15.3%',
      trend: 'up',
      icon: <AccountBalanceWallet />,
      color: '#2e7d32',
    },
  ];

  const transacciones: PaymentTransaction[] = [
    {
      id: '001',
      cliente: 'María González',
      monto: 45000,
      metodo: 'tarjeta',
      estado: 'completado',
      fecha: new Date(),
      concepto: 'Compra de productos agrícolas',
    },
    {
      id: '002',
      cliente: 'Carlos Ruiz',
      monto: 28500,
      metodo: 'qr',
      estado: 'completado',
      fecha: new Date(Date.now() - 1000 * 60 * 30),
      concepto: 'Araucarias y semillas',
    },
    {
      id: '003',
      cliente: 'Ana Morales',
      monto: 67200,
      metodo: 'transferencia',
      estado: 'pendiente',
      fecha: new Date(Date.now() - 1000 * 60 * 60),
      concepto: 'Pedido mayorista piñones',
    },
    {
      id: '004',
      cliente: 'Luis Herrera',
      monto: 15800,
      metodo: 'efectivo',
      estado: 'completado',
      fecha: new Date(Date.now() - 1000 * 60 * 60 * 2),
      concepto: 'Productos orgánicos variados',
    },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completado': return '#2e7d32';
      case 'pendiente': return '#ff8f00';
      case 'cancelado': return '#d32f2f';
      default: return '#757575';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completado': return <CheckCircle />;
      case 'pendiente': return <Pending />;
      case 'cancelado': return <Cancel />;
      default: return <Payment />;
    }
  };

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'tarjeta': return <CreditCard />;
      case 'qr': return <QrCode2 />;
      case 'transferencia': return <AccountBalanceWallet />;
      case 'efectivo': return <Payment />;
      default: return <Payment />;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP'
    }).format(amount);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('es-CL', {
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
          {['todas', 'tarjeta', 'qr', 'transferencia', 'efectivo'].map((method) => (
            <Chip
              key={method}
              label={method.charAt(0).toUpperCase() + method.slice(1)}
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

      {/* Transactions List */}
      <Box>
        <Box display="flex" justifyContent="space-between" alignItems="center" marginBottom={3}>
          <Typography variant="h6" fontWeight={600} color="#2e5a33">
            Transacciones Recientes
          </Typography>
          <Button
            startIcon={<Receipt />}
            sx={{ color: '#2e5a33' }}
          >
            Exportar Reporte
          </Button>
        </Box>

        {transacciones
          .filter(t => activePaymentMethod === 'todas' || t.metodo === activePaymentMethod)
          .map((transaccion) => (
            <PaymentCard key={transaccion.id}>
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
                      {getMethodIcon(transaccion.metodo)}
                    </Avatar>
                    <Box>
                      <Typography variant="h6" fontWeight={600}>
                        {transaccion.cliente}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {transaccion.concepto}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatTime(transaccion.fecha)} • ID: {transaccion.id}
                      </Typography>
                    </Box>
                  </Box>

                  <Box textAlign="right" display="flex" alignItems="center" gap={2}>
                    <Box>
                      <Typography variant="h6" fontWeight={700} color="#2e5a33">
                        {formatCurrency(transaccion.monto)}
                      </Typography>
                      <Chip
                        label={transaccion.estado}
                        size="small"
                        sx={{
                          backgroundColor: `${getStatusColor(transaccion.estado)}15`,
                          color: getStatusColor(transaccion.estado),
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
                      <MoreVert />
                    </IconButton>
                  </Box>
                </Box>
              </CardContent>
            </PaymentCard>
          ))}
      </Box>

      {/* New Payment Form Modal placeholder */}
      {showNewPaymentForm && (
        <Box
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={(e) => e.target === e.currentTarget && setShowNewPaymentForm(false)}
        >
          <Card sx={{ maxWidth: 500, width: '90%', borderRadius: '16px' }}>
            <CardContent sx={{ padding: '32px' }}>
              <Typography variant="h6" fontWeight={600} marginBottom={3} color="#2e5a33">
                Nueva Transacción de Pago
              </Typography>
              <Alert severity="info" sx={{ marginBottom: 2 }}>
                Funcionalidad en desarrollo - Próximamente disponible
              </Alert>
              <Box display="flex" gap={2} justifyContent="flex-end">
                <Button onClick={() => setShowNewPaymentForm(false)}>
                  Cancelar
                </Button>
                <ActionButton>
                  Crear Transacción
                </ActionButton>
              </Box>
            </CardContent>
          </Card>
        </Box>
      )}
    </DashboardContainer>
  );
};

export default DashboardPagos;