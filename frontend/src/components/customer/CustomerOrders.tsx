import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Divider,
  Alert,
  Container,
  Grid,
} from '@mui/material';
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
} from '@mui/lab';
import { styled } from '@mui/material/styles';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PaymentIcon from '@mui/icons-material/Payment';
import InventoryIcon from '@mui/icons-material/Inventory';
import { formatPrice } from '../../services';

const OrderCard = styled(Card)({
  borderRadius: '15px',
  boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
  border: '1px solid rgba(46, 90, 51, 0.1)',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(0,0,0,0.12)',
  },
});

interface OrderItem {
  id: number;
  nombre: string;
  cantidad: number;
  precio: number;
  imagen: string;
}

interface Order {
  id: string;
  fecha: string;
  estado: 'pendiente' | 'procesando' | 'enviado' | 'entregado' | 'cancelado';
  total: number;
  productos: OrderItem[];
  direccion: string;
  metodoPago: string;
  numeroSeguimiento?: string;
  fechaEntregaEstimada?: string;
  timeline: Array<{
    fecha: string;
    estado: string;
    descripcion: string;
    completado: boolean;
  }>;
}

// Datos de ejemplo de pedidos
const mockOrders: Order[] = [
  {
    id: 'ORD-2024-001',
    fecha: '2024-11-01T10:30:00',
    estado: 'enviado',
    total: 15750,
    productos: [
      { id: 1, nombre: 'Leche Entera 1L', cantidad: 2, precio: 1200, imagen: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=100&h=100&fit=crop' },
      { id: 2, nombre: 'Pan Hallulla x6', cantidad: 1, precio: 1500, imagen: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=100&h=100&fit=crop' },
      { id: 3, nombre: 'Huevos Rojos x12', cantidad: 1, precio: 2800, imagen: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=100&h=100&fit=crop' },
    ],
    direccion: 'Av. Las Condes 1234, Las Condes, Santiago',
    metodoPago: 'MercadoPago - Tarjeta de Crédito',
    numeroSeguimiento: 'SP123456789CL',
    fechaEntregaEstimada: '2024-11-05',
    timeline: [
      { fecha: '2024-11-01T10:30:00', estado: 'Pedido Realizado', descripcion: 'Tu pedido ha sido confirmado', completado: true },
      { fecha: '2024-11-01T14:20:00', estado: 'Pago Confirmado', descripcion: 'Pago procesado exitosamente', completado: true },
      { fecha: '2024-11-02T09:15:00', estado: 'Preparando Pedido', descripcion: 'Estamos preparando tus productos', completado: true },
      { fecha: '2024-11-03T16:45:00', estado: 'En Camino', descripcion: 'Tu pedido está en camino', completado: true },
      { fecha: '', estado: 'Entregado', descripcion: 'Pedido entregado al destinatario', completado: false },
    ]
  },
  {
    id: 'ORD-2024-002',
    fecha: '2024-10-28T15:45:00',
    estado: 'entregado',
    total: 8900,
    productos: [
      { id: 4, nombre: 'Arroz Grano Largo 1kg', cantidad: 1, precio: 1800, imagen: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=100&h=100&fit=crop' },
      { id: 5, nombre: 'Aceite Vegetal 900ml', cantidad: 1, precio: 2200, imagen: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=100&h=100&fit=crop' },
    ],
    direccion: 'Pasaje Los Álamos 567, Ñuñoa, Santiago',
    metodoPago: 'MercadoPago - Débito',
    timeline: [
      { fecha: '2024-10-28T15:45:00', estado: 'Pedido Realizado', descripcion: 'Tu pedido ha sido confirmado', completado: true },
      { fecha: '2024-10-28T16:30:00', estado: 'Pago Confirmado', descripcion: 'Pago procesado exitosamente', completado: true },
      { fecha: '2024-10-29T10:20:00', estado: 'Preparando Pedido', descripcion: 'Estamos preparando tus productos', completado: true },
      { fecha: '2024-10-30T14:15:00', estado: 'En Camino', descripcion: 'Tu pedido está en camino', completado: true },
      { fecha: '2024-10-30T17:30:00', estado: 'Entregado', descripcion: 'Pedido entregado exitosamente', completado: true },
    ]
  },
];

const getStatusColor = (estado: Order['estado']) => {
  switch (estado) {
    case 'pendiente': return '#ff9800';
    case 'procesando': return '#2196f3';
    case 'enviado': return '#9c27b0';
    case 'entregado': return '#4caf50';
    case 'cancelado': return '#f44336';
    default: return '#757575';
  }
};

const getStatusIcon = (estado: Order['estado']) => {
  switch (estado) {
    case 'pendiente': return <AccessTimeIcon />;
    case 'procesando': return <InventoryIcon />;
    case 'enviado': return <LocalShippingIcon />;
    case 'entregado': return <CheckCircleIcon />;
    default: return <ShoppingBagIcon />;
  }
};

const CustomerOrders: React.FC = () => {
  const [orders] = useState<Order[]>(mockOrders);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleViewDetails = (order: Order) => {
    setSelectedOrder(order);
    setDialogOpen(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CL', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 3, color: '#2e5a33' }}>
        Mis Pedidos
      </Typography>

      {orders.length === 0 ? (
        <Alert severity="info" sx={{ borderRadius: '15px' }}>
          No tienes pedidos realizados aún. ¡Explora nuestros productos y haz tu primer pedido!
        </Alert>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {orders.map((order) => (
            <OrderCard key={order.id}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                      Pedido #{order.id}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {formatDate(order.fecha)}
                    </Typography>
                  </Box>
                  <Chip
                    icon={getStatusIcon(order.estado)}
                    label={order.estado.charAt(0).toUpperCase() + order.estado.slice(1)}
                    sx={{
                      backgroundColor: getStatusColor(order.estado),
                      color: 'white',
                      fontWeight: 'bold',
                    }}
                  />
                </Box>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 2 }}>
                  <Box sx={{ flex: '1 1 300px' }}>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Productos ({order.productos.length})
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {order.productos.slice(0, 3).map((producto) => (
                        <Avatar
                          key={producto.id}
                          src={producto.imagen}
                          alt={producto.nombre}
                          sx={{ width: 40, height: 40 }}
                        />
                      ))}
                      {order.productos.length > 3 && (
                        <Avatar sx={{ width: 40, height: 40, bgcolor: '#e0e0e0', color: '#666' }}>
                          +{order.productos.length - 3}
                        </Avatar>
                      )}
                    </Box>
                  </Box>
                  <Box sx={{ flex: '0 1 150px' }}>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Total
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#2e5a33' }}>
                      {formatPrice(order.total)}
                    </Typography>
                  </Box>
                  <Box sx={{ flex: '0 1 200px' }}>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Método de Pago
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <PaymentIcon fontSize="small" color="action" />
                      <Typography variant="body2">
                        {order.metodoPago.split(' - ')[1] || 'MercadoPago'}
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                  {order.numeroSeguimiento && (
                    <Box sx={{ mb: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: '10px' }}>
                      <Typography variant="body2" color="textSecondary" gutterBottom>
                        Número de Seguimiento
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 'bold', fontFamily: 'monospace' }}>
                        {order.numeroSeguimiento}
                      </Typography>
                    </Box>
                  )}

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" color="textSecondary">
                      {order.direccion.length > 50 ? `${order.direccion.substring(0, 50)}...` : order.direccion}
                    </Typography>
                    <Button
                      variant="outlined"
                      startIcon={<VisibilityIcon />}
                      onClick={() => handleViewDetails(order)}
                      sx={{
                        borderColor: '#2e5a33',
                        color: '#2e5a33',
                        '&:hover': {
                          borderColor: '#1a3d1e',
                          backgroundColor: 'rgba(46, 90, 51, 0.04)',
                        },
                      }}
                    >
                      Ver Detalles
                    </Button>
                  </Box>
                </CardContent>
              </OrderCard>
          ))}
        </Box>
      )}

      {/* Dialog de detalles del pedido */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        {selectedOrder && (
          <>
            <DialogTitle>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                Detalles del Pedido #{selectedOrder.id}
              </Typography>
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3 }}>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>
                    Productos Pedidos
                  </Typography>
                  <List>
                    {selectedOrder.productos.map((producto, index) => (
                      <React.Fragment key={producto.id}>
                        <ListItem>
                          <ListItemAvatar>
                            <Avatar src={producto.imagen} alt={producto.nombre} />
                          </ListItemAvatar>
                          <ListItemText
                            primary={producto.nombre}
                            secondary={`Cantidad: ${producto.cantidad} - ${formatPrice(producto.precio)} c/u`}
                          />
                          <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                            {formatPrice(producto.precio * producto.cantidad)}
                          </Typography>
                        </ListItem>
                        {index < selectedOrder.productos.length - 1 && <Divider />}
                      </React.Fragment>
                    ))}
                  </List>
                  <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: '10px' }}>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', textAlign: 'right' }}>
                      Total: {formatPrice(selectedOrder.total)}
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>
                    Seguimiento del Pedido
                  </Typography>
                  <Timeline>
                    {selectedOrder.timeline.map((step, index) => (
                      <TimelineItem key={index}>
                        <TimelineSeparator>
                          <TimelineDot
                            sx={{
                              bgcolor: step.completado ? '#4caf50' : '#e0e0e0',
                              color: 'white',
                            }}
                          >
                            {step.completado ? <CheckCircleIcon fontSize="small" /> : <AccessTimeIcon fontSize="small" />}
                          </TimelineDot>
                          {index < selectedOrder.timeline.length - 1 && <TimelineConnector />}
                        </TimelineSeparator>
                        <TimelineContent>
                          <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                            {step.estado}
                          </Typography>
                          <Typography variant="body2" color="textSecondary">
                            {step.descripcion}
                          </Typography>
                          {step.fecha && (
                            <Typography variant="caption" color="textSecondary">
                              {formatDate(step.fecha)}
                            </Typography>
                          )}
                        </TimelineContent>
                      </TimelineItem>
                    ))}
                  </Timeline>
                </Box>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialogOpen(false)}>
                Cerrar
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default CustomerOrders;
