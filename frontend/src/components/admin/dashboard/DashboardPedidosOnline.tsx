import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Chip,
  Avatar,
  Alert,
  Divider,
  IconButton,
  Switch,
  FormControlLabel,
  TextField,
  Badge,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stepper,
  Step,
  StepLabel,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  ShoppingCart,
  LocalShipping,
  CheckCircle,
  Pending,
  Cancel,
  Add,
  Visibility,
  Edit,
  Delete,
  Phone,
  LocationOn,
  Schedule,
  TrendingUp,
  TrendingDown,
  Assignment,
  Inventory2,
  Person,
  AttachMoney,
  NotificationImportant,
  FilterList,
  Search,
  Refresh,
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
  padding: '24px',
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

const OrderCard = styled(Card)({
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  borderRadius: '16px',
  border: '1px solid #e8f5e8',
  marginBottom: '16px',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 6px 25px rgba(46, 90, 51, 0.15)',
    borderColor: '#2e5a33',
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

const FilterCard = styled(Card)({
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  borderRadius: '16px',
  border: '1px solid #e8f5e8',
  marginBottom: '24px',
});

// Interfaces
interface ProductoPedido {
  id: string;
  nombre: string;
  cantidad: number;
  precio: number;
  subtotal: number;
  imagen?: string;
}

interface PedidoOnline {
  id: string;
  numero: string;
  cliente: {
    nombre: string;
    email: string;
    telefono: string;
    direccion: string;
  };
  productos: ProductoPedido[];
  total: number;
  estado: 'pendiente' | 'confirmado' | 'preparando' | 'enviado' | 'entregado' | 'cancelado';
  fechaPedido: Date;
  fechaEntrega?: Date;
  metodoPago: 'efectivo' | 'tarjeta' | 'transferencia';
  tipoEntrega: 'retiro' | 'delivery';
  notas?: string;
}

const DashboardPedidosOnline: React.FC = () => {
  const [pedidos, setPedidos] = useState<PedidoOnline[]>([]);
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState<PedidoOnline | null>(null);
  const [dialogDetalles, setDialogDetalles] = useState(false);

  // Datos de ejemplo
  const pedidosEjemplo: PedidoOnline[] = [
    {
      id: '1',
      numero: 'PED-001',
      cliente: {
        nombre: 'María González',
        email: 'maria.gonzalez@email.com',
        telefono: '+56 9 8765 4321',
        direccion: 'Av. Las Araucarias 123, Santiago',
      },
      productos: [
        { id: '1', nombre: 'Piñones Premium', cantidad: 2, precio: 25000, subtotal: 50000 },
        { id: '2', nombre: 'Miel de Araucaria', cantidad: 1, precio: 12000, subtotal: 12000 },
      ],
      total: 62000,
      estado: 'pendiente',
      fechaPedido: new Date(),
      metodoPago: 'transferencia',
      tipoEntrega: 'delivery',
      notas: 'Entregar en horario de oficina',
    },
    {
      id: '2',
      numero: 'PED-002',
      cliente: {
        nombre: 'Carlos Ruiz',
        email: 'carlos.ruiz@email.com',
        telefono: '+56 9 1234 5678',
        direccion: 'Calle Principal 456, Valparaíso',
      },
      productos: [
        { id: '3', nombre: 'Frutos Secos Mix', cantidad: 3, precio: 8000, subtotal: 24000 },
        { id: '4', nombre: 'Semillas Orgánicas', cantidad: 1, precio: 15000, subtotal: 15000 },
      ],
      total: 39000,
      estado: 'confirmado',
      fechaPedido: new Date(Date.now() - 1000 * 60 * 30),
      metodoPago: 'tarjeta',
      tipoEntrega: 'retiro',
    },
    {
      id: '3',
      numero: 'PED-003',
      cliente: {
        nombre: 'Ana Morales',
        email: 'ana.morales@email.com',
        telefono: '+56 9 9876 5432',
        direccion: 'Pasaje Los Pinos 789, Concepción',
      },
      productos: [
        { id: '5', nombre: 'Aceite de Araucaria', cantidad: 1, precio: 28000, subtotal: 28000 },
      ],
      total: 28000,
      estado: 'preparando',
      fechaPedido: new Date(Date.now() - 1000 * 60 * 60),
      metodoPago: 'efectivo',
      tipoEntrega: 'delivery',
    },
    {
      id: '4',
      numero: 'PED-004',
      cliente: {
        nombre: 'Luis Herrera',
        email: 'luis.herrera@email.com',
        telefono: '+56 9 5555 4444',
        direccion: 'Avenida Central 321, La Serena',
      },
      productos: [
        { id: '6', nombre: 'Piñones Tostados', cantidad: 4, precio: 18000, subtotal: 72000 },
        { id: '7', nombre: 'Mermelada Natural', cantidad: 2, precio: 9000, subtotal: 18000 },
      ],
      total: 90000,
      estado: 'enviado',
      fechaPedido: new Date(Date.now() - 1000 * 60 * 60 * 2),
      fechaEntrega: new Date(Date.now() + 1000 * 60 * 60 * 3),
      metodoPago: 'transferencia',
      tipoEntrega: 'delivery',
    },
  ];

  useEffect(() => {
    setPedidos(pedidosEjemplo);
  }, []);

  const estadosData = [
    {
      title: 'Pedidos Hoy',
      value: pedidos.filter(p => 
        p.fechaPedido.toDateString() === new Date().toDateString()
      ).length.toString(),
      change: '+23%',
      trend: 'up',
      icon: <ShoppingCart />,
      color: '#2e5a33',
    },
    {
      title: 'En Preparación',
      value: pedidos.filter(p => p.estado === 'preparando' || p.estado === 'confirmado').length.toString(),
      change: '+12%',
      trend: 'up',
      icon: <Assignment />,
      color: '#ff8f00',
    },
    {
      title: 'En Delivery',
      value: pedidos.filter(p => p.estado === 'enviado').length.toString(),
      change: '+8%',
      trend: 'up',
      icon: <LocalShipping />,
      color: '#1976d2',
    },
    {
      title: 'Ventas del Día',
      value: `$${pedidos
        .filter(p => p.fechaPedido.toDateString() === new Date().toDateString())
        .reduce((sum, p) => sum + p.total, 0)
        .toLocaleString('es-CL')}`,
      change: '+35%',
      trend: 'up',
      icon: <AttachMoney />,
      color: '#2e7d32',
    },
  ];

  const getStatusColor = (estado: string) => {
    switch (estado) {
      case 'pendiente': return '#ff8f00';
      case 'confirmado': return '#1976d2';
      case 'preparando': return '#9c27b0';
      case 'enviado': return '#2196f3';
      case 'entregado': return '#4caf50';
      case 'cancelado': return '#f44336';
      default: return '#757575';
    }
  };

  const getStatusIcon = (estado: string) => {
    switch (estado) {
      case 'pendiente': return <Pending />;
      case 'confirmado': return <CheckCircle />;
      case 'preparando': return <Inventory2 />;
      case 'enviado': return <LocalShipping />;
      case 'entregado': return <CheckCircle />;
      case 'cancelado': return <Cancel />;
      default: return <Assignment />;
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

  const getStepperActiveStep = (estado: string) => {
    switch (estado) {
      case 'pendiente': return 0;
      case 'confirmado': return 1;
      case 'preparando': return 2;
      case 'enviado': return 3;
      case 'entregado': return 4;
      default: return 0;
    }
  };

  const pedidosFiltrados = pedidos.filter(pedido => {
    const matchEstado = filtroEstado === 'todos' || pedido.estado === filtroEstado;
    const matchBusqueda = busqueda === '' || 
      pedido.numero.toLowerCase().includes(busqueda.toLowerCase()) ||
      pedido.cliente.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      pedido.cliente.email.toLowerCase().includes(busqueda.toLowerCase());
    return matchEstado && matchBusqueda;
  });

  const steps = ['Pendiente', 'Confirmado', 'Preparando', 'Enviado', 'Entregado'];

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
              Pedidos Online - El Piñón
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Gestión completa de pedidos y entregas
            </Typography>
          </Box>
        </Box>
        <Box display="flex" gap={2} alignItems="center">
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
          <Badge badgeContent={pedidos.filter(p => p.estado === 'pendiente').length} color="error">
            <NotificationImportant sx={{ color: 'white' }} />
          </Badge>
          <ActionButton
            startIcon={<Add />}
            sx={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          >
            Nuevo Pedido
          </ActionButton>
        </Box>
      </HeaderSection>

      {/* Stats Cards */}
      <Box display="flex" gap={3} marginBottom={4} flexWrap="wrap">
        {estadosData.map((stat, index) => (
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

      {/* Filters */}
      <FilterCard>
        <CardContent sx={{ padding: '24px' }}>
          <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
            <TextField
              placeholder="Buscar pedidos..."
              variant="outlined"
              size="small"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              InputProps={{
                startAdornment: <Search sx={{ mr: 1, color: '#2e5a33' }} />
              }}
              sx={{
                minWidth: 300,
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                },
              }}
            />
            <Box display="flex" gap={1} flexWrap="wrap">
              {['todos', 'pendiente', 'confirmado', 'preparando', 'enviado', 'entregado'].map((estado) => (
                <Chip
                  key={estado}
                  label={estado === 'todos' ? 'Todos' : estado.charAt(0).toUpperCase() + estado.slice(1)}
                  onClick={() => setFiltroEstado(estado)}
                  variant={filtroEstado === estado ? 'filled' : 'outlined'}
                  sx={{
                    backgroundColor: filtroEstado === estado ? '#2e5a33' : 'transparent',
                    color: filtroEstado === estado ? 'white' : '#2e5a33',
                    borderColor: '#2e5a33',
                    '&:hover': {
                      backgroundColor: filtroEstado === estado ? '#3d7342' : 'rgba(46, 90, 51, 0.1)',
                    },
                  }}
                />
              ))}
            </Box>
            <IconButton
              onClick={() => window.location.reload()}
              sx={{ color: '#2e5a33' }}
            >
              <Refresh />
            </IconButton>
          </Box>
        </CardContent>
      </FilterCard>

      {/* Alert de pedidos urgentes */}
      {pedidos.filter(p => p.estado === 'pendiente').length > 0 && (
        <Alert
          severity="warning"
          sx={{
            marginBottom: 3,
            borderRadius: '12px',
            backgroundColor: '#fff3e0',
            border: '1px solid #ff8f00',
          }}
          icon={<NotificationImportant />}
        >
          <Typography variant="body2">
            Tienes {pedidos.filter(p => p.estado === 'pendiente').length} pedidos pendientes de confirmación.
          </Typography>
        </Alert>
      )}

      {/* Orders List */}
      <Box>
        <Box display="flex" justifyContent="space-between" alignItems="center" marginBottom={3}>
          <Typography variant="h6" fontWeight={600} color="#2e5a33">
            Pedidos Recientes ({pedidosFiltrados.length})
          </Typography>
        </Box>

        {pedidosFiltrados.map((pedido) => (
          <OrderCard key={pedido.id}>
            <CardContent sx={{ padding: '24px' }}>
              <Box display="flex" justifyContent="space-between" alignItems="start" marginBottom={2}>
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar
                    sx={{
                      backgroundColor: getStatusColor(pedido.estado) + '20',
                      color: getStatusColor(pedido.estado),
                      width: 48,
                      height: 48,
                    }}
                  >
                    {getStatusIcon(pedido.estado)}
                  </Avatar>
                  <Box>
                    <Typography variant="h6" fontWeight={600}>
                      {pedido.numero}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {pedido.cliente.nombre} • {formatTime(pedido.fechaPedido)}
                    </Typography>
                    <Box display="flex" gap={1} marginTop={1}>
                      <Chip
                        label={pedido.estado.charAt(0).toUpperCase() + pedido.estado.slice(1)}
                        size="small"
                        sx={{
                          backgroundColor: getStatusColor(pedido.estado) + '20',
                          color: getStatusColor(pedido.estado),
                          fontWeight: 600,
                        }}
                      />
                      <Chip
                        label={pedido.tipoEntrega === 'delivery' ? 'Delivery' : 'Retiro'}
                        size="small"
                        variant="outlined"
                        sx={{ borderColor: '#e8f5e8', color: '#666' }}
                      />
                    </Box>
                  </Box>
                </Box>

                <Box textAlign="right" display="flex" alignItems="center" gap={2}>
                  <Box>
                    <Typography variant="h6" fontWeight={700} color="#2e5a33">
                      {formatCurrency(pedido.total)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {pedido.productos.length} productos
                    </Typography>
                  </Box>
                  <Box display="flex" gap={1}>
                    <IconButton
                      onClick={() => {
                        setPedidoSeleccionado(pedido);
                        setDialogDetalles(true);
                      }}
                      sx={{
                        color: '#2e5a33',
                        '&:hover': { backgroundColor: 'rgba(46, 90, 51, 0.1)' },
                      }}
                    >
                      <Visibility />
                    </IconButton>
                    <IconButton
                      sx={{
                        color: '#1976d2',
                        '&:hover': { backgroundColor: 'rgba(25, 118, 210, 0.1)' },
                      }}
                    >
                      <Edit />
                    </IconButton>
                  </Box>
                </Box>
              </Box>

              {/* Customer Info */}
              <Box 
                sx={{
                  display: 'flex', 
                  gap: 3, 
                  marginBottom: 2, 
                  padding: 2, 
                  bgcolor: 'rgba(46, 90, 51, 0.05)', 
                  borderRadius: '12px'
                }}
              >
                <Box display="flex" alignItems="center" gap={1}>
                  <Person sx={{ color: '#666', fontSize: 18 }} />
                  <Typography variant="body2">{pedido.cliente.email}</Typography>
                </Box>
                <Box display="flex" alignItems="center" gap={1}>
                  <Phone sx={{ color: '#666', fontSize: 18 }} />
                  <Typography variant="body2">{pedido.cliente.telefono}</Typography>
                </Box>
                <Box display="flex" alignItems="center" gap={1}>
                  <LocationOn sx={{ color: '#666', fontSize: 18 }} />
                  <Typography variant="body2">{pedido.cliente.direccion}</Typography>
                </Box>
              </Box>

              {/* Products Summary */}
              <Box>
                <Typography variant="subtitle2" marginBottom={1} color="#2e5a33" fontWeight={600}>
                  Productos:
                </Typography>
                <Box display="flex" flexWrap="wrap" gap={1}>
                  {pedido.productos.map((producto) => (
                    <Chip
                      key={producto.id}
                      label={`${producto.nombre} (${producto.cantidad})`}
                      size="small"
                      sx={{
                        backgroundColor: '#f8fffe',
                        color: '#2e5a33',
                        border: '1px solid #e8f5e8',
                      }}
                    />
                  ))}
                </Box>
              </Box>
            </CardContent>
          </OrderCard>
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
              <ShoppingCart sx={{ fontSize: 40 }} />
            </Avatar>
            <Typography variant="h5" fontWeight={600} color="#2e5a33" marginBottom={2}>
              No se encontraron pedidos
            </Typography>
            <Typography variant="body1" color="text.secondary">
              {busqueda || filtroEstado !== 'todos' 
                ? 'Ajusta los filtros para ver más resultados' 
                : 'No hay pedidos registrados'
              }
            </Typography>
          </Box>
        )}
      </Box>

      {/* Floating Action Button */}
      <Fab
        color="primary"
        aria-label="new order"
        sx={{
          position: 'fixed',
          bottom: 32,
          right: 32,
          background: 'linear-gradient(135deg, #2e5a33 0%, #3d7342 100%)',
          '&:hover': {
            background: 'linear-gradient(135deg, #3d7342 0%, #2e5a33 100%)',
            transform: 'scale(1.1)',
          },
        }}
      >
        <Add />
      </Fab>

      {/* Order Details Dialog */}
      <Dialog
        open={dialogDetalles}
        onClose={() => setDialogDetalles(false)}
        maxWidth="md"
        fullWidth
      >
        {pedidoSeleccionado && (
          <>
            <DialogTitle>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h5" fontWeight={600}>
                  Detalles del Pedido {pedidoSeleccionado.numero}
                </Typography>
                <Chip
                  label={pedidoSeleccionado.estado}
                  sx={{
                    backgroundColor: getStatusColor(pedidoSeleccionado.estado) + '20',
                    color: getStatusColor(pedidoSeleccionado.estado),
                    fontWeight: 600,
                  }}
                />
              </Box>
            </DialogTitle>
            <DialogContent>
              {/* Order Progress */}
              <Box marginBottom={3}>
                <Typography variant="h6" marginBottom={2} color="#2e5a33">
                  Estado del Pedido
                </Typography>
                <Stepper activeStep={getStepperActiveStep(pedidoSeleccionado.estado)} alternativeLabel>
                  {steps.map((label) => (
                    <Step key={label}>
                      <StepLabel>{label}</StepLabel>
                    </Step>
                  ))}
                </Stepper>
              </Box>

              <Divider sx={{ marginBottom: 3 }} />

              {/* Customer Details */}
              <Box marginBottom={3}>
                <Typography variant="h6" marginBottom={2} color="#2e5a33">
                  Información del Cliente
                </Typography>
                <Box display="flex" flexDirection="column" gap={1}>
                  <Typography><strong>Nombre:</strong> {pedidoSeleccionado.cliente.nombre}</Typography>
                  <Typography><strong>Email:</strong> {pedidoSeleccionado.cliente.email}</Typography>
                  <Typography><strong>Teléfono:</strong> {pedidoSeleccionado.cliente.telefono}</Typography>
                  <Typography><strong>Dirección:</strong> {pedidoSeleccionado.cliente.direccion}</Typography>
                </Box>
              </Box>

              <Divider sx={{ marginBottom: 3 }} />

              {/* Products */}
              <Box marginBottom={3}>
                <Typography variant="h6" marginBottom={2} color="#2e5a33">
                  Productos Pedidos
                </Typography>
                <List>
                  {pedidoSeleccionado.productos.map((producto) => (
                    <ListItem key={producto.id}>
                      <ListItemAvatar>
                        <Avatar sx={{ backgroundColor: '#e8f5e8', color: '#2e5a33' }}>
                          <Inventory2 />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={producto.nombre}
                        secondary={`Cantidad: ${producto.cantidad} • Precio: ${formatCurrency(producto.precio)}`}
                      />
                      <Typography variant="h6" color="#2e5a33">
                        {formatCurrency(producto.subtotal)}
                      </Typography>
                    </ListItem>
                  ))}
                </List>
                <Divider />
                <Box display="flex" justifyContent="space-between" padding={2}>
                  <Typography variant="h6" fontWeight={600}>
                    Total:
                  </Typography>
                  <Typography variant="h6" fontWeight={700} color="#2e5a33">
                    {formatCurrency(pedidoSeleccionado.total)}
                  </Typography>
                </Box>
              </Box>

              {pedidoSeleccionado.notas && (
                <Box>
                  <Typography variant="h6" marginBottom={1} color="#2e5a33">
                    Notas Especiales
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {pedidoSeleccionado.notas}
                  </Typography>
                </Box>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialogDetalles(false)}>
                Cerrar
              </Button>
              <ActionButton>
                Actualizar Estado
              </ActionButton>
            </DialogActions>
          </>
        )}
      </Dialog>
    </DashboardContainer>
  );
};

export default DashboardPedidosOnline;