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
import { db } from '../../config/firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';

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
  nombre: string;
  cantidad: number;
  precio: number;
  total: number;
  imagen_url?: string;
}

interface FirebaseOrder {
  id: string;
  orden_id: string;
  fecha_creacion: any;
  estado: 'pending' | 'approved' | 'rejected' | 'cancelled';
  monto: number;
  productos: OrderItem[];
  usuario_email: string;
  metodo_pago: 'mercadopago' | 'google_pay';
  fecha_aprobacion?: any;
  fecha_actualizacion?: any;
}

const formatPrice = (price: number) => {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0
  }).format(price);
};

const getStatusColor = (estado: FirebaseOrder['estado']) => {
  switch (estado) {
    case 'pending': return '#ff9800';
    case 'approved': return '#4caf50';
    case 'rejected': return '#f44336';
    case 'cancelled': return '#757575';
    default: return '#757575';
  }
};

const getStatusIcon = (estado: FirebaseOrder['estado']) => {
  switch (estado) {
    case 'pending': return <AccessTimeIcon />;
    case 'approved': return <CheckCircleIcon />;
    case 'rejected': return <CancelIcon />;
    case 'cancelled': return <CancelIcon />;
    default: return <AccessTimeIcon />;
  }
};

const getStatusLabel = (estado: FirebaseOrder['estado']) => {
  switch (estado) {
    case 'pending': return 'Pendiente';
    case 'approved': return 'Aprobado';
    case 'rejected': return 'Rechazado';
    case 'cancelled': return 'Cancelado';
    default: return 'Desconocido';
  }
};

const getPaymentMethodLabel = (metodo: string) => {
  switch (metodo) {
    case 'mercadopago': return 'MercadoPago';
    case 'google_pay': return 'Google Pay';
    default: return metodo;
  }
};

const CustomerOrders: React.FC = () => {
  const [orders, setOrders] = useState<FirebaseOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<FirebaseOrder | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { user } = useFirebaseAuth();

  useEffect(() => {
    const fetchOrders = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const ordersQuery = query(
          collection(db, 'transacciones'),
          where('usuario_id', '==', user.uid),
          orderBy('fecha_creacion', 'desc')
        );
        
        const querySnapshot = await getDocs(ordersQuery);
        const fetchedOrders: FirebaseOrder[] = [];

        querySnapshot.forEach((doc) => {
          fetchedOrders.push({
            id: doc.id,
            ...doc.data()
          } as FirebaseOrder);
        });

        setOrders(fetchedOrders);
      } catch (error) {
        console.error('Error fetching orders:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [user]);

  const handleViewDetails = (order: FirebaseOrder) => {
    setSelectedOrder(order);
    setDialogOpen(true);
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Fecha no disponible';
    
    let date: Date;
    if (timestamp.toDate) {
      date = timestamp.toDate();
    } else if (timestamp instanceof Date) {
      date = timestamp;
    } else {
      date = new Date(timestamp);
    }
    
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
                      Pedido #{order.id}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {formatDate(order.fecha_creacion)}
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
                      {order.productos.slice(0, 3).map((producto, idx) => (
                        <Avatar
                          key={idx}
                          src={producto.imagen_url || '/placeholder.png'}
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
                      {formatPrice(order.monto)}
                    </Typography>
                  </Box>
                  <Box sx={{ flex: '0 1 200px' }}>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Método de Pago
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <PaymentIcon fontSize="small" color="action" />
                      <Typography variant="body2">
                        {getPaymentMethodLabel(order.metodo_pago)}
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
                      <React.Fragment key={index}>
                        <ListItem>
                          <ListItemAvatar>
                            <Avatar src={producto.imagen_url || '/placeholder.png'} alt={producto.nombre} />
                          </ListItemAvatar>
                          <ListItemText
                            primary={producto.nombre}
                            secondary={`Cantidad: ${producto.cantidad} - ${formatPrice(producto.precio)} c/u`}
                          />
                          <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                            {formatPrice(producto.total)}
                          </Typography>
                        </ListItem>
                        {index < selectedOrder.productos.length - 1 && <Divider />}
                      </React.Fragment>
                    ))}
                  </List>
                  <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: '10px' }}>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', textAlign: 'right' }}>
                      Total: {formatPrice(selectedOrder.monto)}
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
                        {getStatusLabel(selectedOrder.estado)}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Fecha de creación: {formatDate(selectedOrder.fecha_creacion)}
                    </Typography>
                    {selectedOrder.fecha_aprobacion && (
                      <Typography variant="body2" color="textSecondary">
                        Fecha de aprobación: {formatDate(selectedOrder.fecha_aprobacion)}
                      </Typography>
                    )}
                    {selectedOrder.estado === 'approved' && (
                      <Alert severity="success" sx={{ mt: 2 }}>
                        ¡Tu pago fue procesado exitosamente!
                      </Alert>
                    )}
                    {selectedOrder.estado === 'rejected' && (
                      <Alert severity="error" sx={{ mt: 2 }}>
                        El pago fue rechazado. Por favor intenta nuevamente.
                      </Alert>
                    )}
                  </Box>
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
