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
  CircularProgress,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PaymentIcon from '@mui/icons-material/Payment';
import CancelIcon from '@mui/icons-material/Cancel';
import { useAuth } from '../../context/AuthContext';
import { getPedidos, Pedido, getEstadoLabel, getEstadoColor } from '../../services/pedidos';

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

const formatPrice = (price: number | string | null | undefined) => {
  // Manejar valores nulos o indefinidos
  if (price === null || price === undefined || price === '') {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0
    }).format(0);
  }
  
  const numPrice = typeof price === 'string' ? parseFloat(price) : price;
  
  // Verificar si es un número válido
  if (isNaN(numPrice)) {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0
    }).format(0);
  }
  
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0
  }).format(numPrice);
};

const getStatusIcon = (estado: string) => {
  switch (estado) {
    case 'pendiente':
    case 'confirmado':
      return <AccessTimeIcon />;
    case 'entregado':
      return <CheckCircleIcon />;
    case 'cancelado':
      return <CancelIcon />;
    default:
      return <AccessTimeIcon />;
  }
};

const getStatusColorBg = (estado: string) => {
  switch (estado) {
    case 'pendiente': return '#ff9800';
    case 'confirmado': return '#2196f3';
    case 'preparando': return '#9c27b0';
    case 'enviado': return '#00bcd4';
    case 'entregado': return '#4caf50';
    case 'cancelado': return '#757575';
    default: return '#757575';
  }
};

const CustomerOrders: React.FC = () => {
  const [orders, setOrders] = useState<Pedido[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Pedido | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const fetchedOrders = await getPedidos();
        const ordersArray = Array.isArray(fetchedOrders) ? fetchedOrders : [];
        setOrders(ordersArray);
      } catch (error) {
        console.error('Error fetching orders:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [user]);

  const handleViewDetails = (order: Pedido) => {
    setSelectedOrder(order);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedOrder(null);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Fecha no disponible';
    
    const date = new Date(dateString);
    return date.toLocaleDateString('es-CL', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress sx={{ color: '#2e5a33' }} />
      </Box>
    );
  }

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
                      Pedido #{order.numero_pedido}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {formatDate(order.fecha_pedido)}
                    </Typography>
                  </Box>
                  <Chip
                    icon={getStatusIcon(order.estado)}
                    label={getEstadoLabel(order.estado)}
                    sx={{
                      backgroundColor: getStatusColorBg(order.estado),
                      color: 'white',
                      fontWeight: 'bold',
                    }}
                  />
                </Box>

                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 2 }}>
                  <Box sx={{ flex: '1 1 300px' }}>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Productos ({order.items?.length || 0})
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                      {order.items?.slice(0, 3).map((item, idx) => (
                        <Avatar
                          key={idx}
                          src={item.producto_detalle?.imagen || '/placeholder.png'}
                          alt={item.producto_nombre}
                          sx={{ width: 40, height: 40 }}
                        />
                      ))}
                      {(order.items?.length || 0) > 3 && (
                        <Avatar sx={{ width: 40, height: 40, bgcolor: '#e0e0e0', color: '#666' }}>
                          +{(order.items?.length || 0) - 3}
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
                      Estado de Pago
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <PaymentIcon fontSize="small" color="action" />
                      <Typography variant="body2">
                        {order.pagado ? 'Pagado' : 'Pendiente'}
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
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
                Detalles del Pedido #{selectedOrder.numero_pedido}
              </Typography>
            </DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3 }}>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>
                    Productos Pedidos
                  </Typography>
                  <List>
                    {selectedOrder.items?.map((item, index) => (
                      <React.Fragment key={index}>
                        <ListItem>
                          <ListItemAvatar>
                            <Avatar src={item.producto_detalle?.imagen || '/placeholder.png'} alt={item.producto_nombre || item.producto_detalle?.nombre || 'Producto'} />
                          </ListItemAvatar>
                          <ListItemText
                            primary={item.producto_nombre || item.producto_detalle?.nombre || `Producto #${item.producto}`}
                            secondary={`Cantidad: ${item.cantidad} - ${formatPrice(item.precio_unitario)} c/u`}
                          />
                          <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                            {formatPrice(item.precio_total)}
                          </Typography>
                        </ListItem>
                        {index < (selectedOrder.items?.length || 0) - 1 && <Divider />}
                      </React.Fragment>
                    ))}
                  </List>
                  <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: '10px' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Subtotal:</Typography>
                      <Typography>{formatPrice(selectedOrder.subtotal)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Envío:</Typography>
                      <Typography>{formatPrice(selectedOrder.costo_delivery)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography>Descuento:</Typography>
                      <Typography>-{formatPrice(selectedOrder.descuento)}</Typography>
                    </Box>
                    <Divider sx={{ my: 1 }} />
                    <Typography variant="h6" sx={{ fontWeight: 'bold', textAlign: 'right' }}>
                      Total: {formatPrice(selectedOrder.total)}
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>
                    Estado del Pedido
                  </Typography>
                  <Box sx={{ p: 3, bgcolor: '#f5f5f5', borderRadius: '10px' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                      {getStatusIcon(selectedOrder.estado)}
                      <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                        {getEstadoLabel(selectedOrder.estado)}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Fecha de pedido: {formatDate(selectedOrder.fecha_pedido)}
                    </Typography>
                    {selectedOrder.fecha_entrega_estimada && (
                      <Typography variant="body2" color="textSecondary" gutterBottom>
                        Entrega estimada: {formatDate(selectedOrder.fecha_entrega_estimada)}
                      </Typography>
                    )}
                    {selectedOrder.fecha_entrega_real && (
                      <Typography variant="body2" color="textSecondary" gutterBottom>
                        Entregado: {formatDate(selectedOrder.fecha_entrega_real)}
                      </Typography>
                    )}
                    {selectedOrder.estado === 'entregado' && (
                      <Alert severity="success" sx={{ mt: 2 }}>
                        ¡Tu pedido fue entregado exitosamente!
                      </Alert>
                    )}
                    {selectedOrder.estado === 'cancelado' && (
                      <Alert severity="error" sx={{ mt: 2 }}>
                        El pedido fue cancelado.
                      </Alert>
                    )}
                    {selectedOrder.notas_cliente && (
                      <>
                        <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mt: 2, mb: 1 }}>
                          Notas:
                        </Typography>
                        <Typography variant="body2">{selectedOrder.notas_cliente}</Typography>
                      </>
                    )}
                  </Box>
                </Box>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseDialog}>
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
