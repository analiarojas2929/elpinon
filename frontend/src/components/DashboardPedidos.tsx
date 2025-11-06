import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Paper,
  Alert,
  CircularProgress,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Avatar,
  Badge,
  Fab,
  Autocomplete,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
  Grid,
  Stepper,
  Step,
  StepLabel,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  Add,
  Remove,
  ShoppingCart,
  Receipt,
  TrendingUp,
  Assignment,
  Person,
  Store,
  Inventory2,
  AttachMoney,
  Search,
  Clear,
  CheckCircle,
  Print,
  Save,
  Calculate,
  Edit,
  Payment,
  ShoppingBag,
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

const POSCard = styled(Card)({
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  borderRadius: '16px',
  border: '1px solid #e8f5e8',
  boxShadow: '0 4px 20px rgba(46, 90, 51, 0.1)',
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

// Interfaces para pedidos presenciales
interface ProductoPedido {
  id: string;
  codigo: string;
  nombre: string;
  precio: number;
  cantidad: number;
  subtotal: number;
  disponible: number;
}

interface Cliente {
  id?: string;
  nombre: string;
  email?: string;
  telefono?: string;
  rut?: string;
}

interface PedidoPresencial {
  id: string;
  numero: string;
  cliente: Cliente;
  productos: ProductoPedido[];
  subtotal: number;
  descuento: number;
  total: number;
  metodoPago: 'efectivo' | 'tarjeta' | 'transferencia';
  estado: 'borrador' | 'finalizado' | 'anulado';
  fechaCreacion: Date;
  vendedor: string;
}

// Componente StatCard actualizado
const StatCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
}> = ({ title, value, icon, color, subtitle }) => (
  <StatsCard>
    <CardContent sx={{ padding: '24px' }}>
      <Box display="flex" justifyContent="space-between" alignItems="start">
        <Box>
          <Typography variant="h4" fontWeight={700} color={color}>
            {value}
          </Typography>
          <Typography variant="body2" color="text.secondary" marginBottom={1}>
            {title}
          </Typography>
          {subtitle && (
            <Chip
              label={subtitle}
              size="small"
              sx={{
                backgroundColor: `${color}15`,
                color: color,
                fontWeight: 600,
              }}
            />
          )}
        </Box>
        <Avatar
          sx={{
            backgroundColor: color,
            color: 'white',
            width: 56,
            height: 56,
          }}
        >
          {icon}
        </Avatar>
      </Box>
    </CardContent>
  </StatsCard>
);

const DashboardPedidos: React.FC = () => {
  // Estados para el POS
  const [pedidoActual, setPedidoActual] = useState<PedidoPresencial | null>(null);
  const [productos, setProductos] = useState<ProductoPedido[]>([]);
  const [busquedaProducto, setBusquedaProducto] = useState('');
  const [cliente, setCliente] = useState<Cliente>({ nombre: 'Cliente General' });
  const [metodoPago, setMetodoPago] = useState<'efectivo' | 'tarjeta' | 'transferencia'>('efectivo');

  // Interfaces
  interface ProductoCatalogo {
    id: string;
    codigo: string;
    nombre: string;
    precio: number;
    stock: number;
  }

  interface ProductoPedido {
    id: string;
    codigo: string;
    nombre: string;
    precio: number;
    cantidad: number;
    subtotal: number;
    disponible: number;
  }

  interface Cliente {
    nombre: string;
    telefono?: string;
    email?: string;
    rut?: string;
  }

  interface PedidoPresencial {
    id: string;
    numero: string;
    cliente: Cliente;
    productos: ProductoPedido[];
    subtotal: number;
    descuento: number;
    total: number;
    metodoPago: 'efectivo' | 'tarjeta' | 'transferencia';
    estado: string;
    fechaCreacion: Date;
    vendedor: string;
  }

  // Mock data and functions

  // Mock products data
  const [descuento, setDescuento] = useState(0);
  const [dialogCliente, setDialogCliente] = useState(false);
  const [dialogFinalizar, setDialogFinalizar] = useState(false);

  // Datos de ejemplo para productos
  const productosDisponibles = [
    { id: '1', codigo: 'PIN001', nombre: 'Piñones Premium', precio: 25000, stock: 50 },
    { id: '2', codigo: 'MIE002', nombre: 'Miel de Araucaria', precio: 12000, stock: 30 },
    { id: '3', codigo: 'FRU003', nombre: 'Frutos Secos Mix', precio: 8000, stock: 45 },
    { id: '4', codigo: 'SEM004', nombre: 'Semillas Orgánicas', precio: 15000, stock: 25 },
    { id: '5', codigo: 'ACE005', nombre: 'Aceite de Araucaria', precio: 28000, stock: 20 },
  ];

  // Funciones del POS
  const agregarProducto = (producto: any) => {
    const productoExistente = productos.find(p => p.id === producto.id);
    
    if (productoExistente) {
      if (productoExistente.cantidad < producto.stock) {
        setProductos(productos.map(p => 
          p.id === producto.id 
            ? { ...p, cantidad: p.cantidad + 1, subtotal: (p.cantidad + 1) * p.precio }
            : p
        ));
      }
    } else {
      const nuevoProducto: ProductoPedido = {
        id: producto.id,
        codigo: producto.codigo,
        nombre: producto.nombre,
        precio: producto.precio,
        cantidad: 1,
        subtotal: producto.precio,
        disponible: producto.stock,
      };
      setProductos([...productos, nuevoProducto]);
    }
  };

  const actualizarCantidad = (id: string, cantidad: number) => {
    if (cantidad <= 0) {
      setProductos(productos.filter(p => p.id !== id));
    } else {
      setProductos(productos.map(p => 
        p.id === id 
          ? { ...p, cantidad, subtotal: cantidad * p.precio }
          : p
      ));
    }
  };

  const calcularSubtotal = () => {
    return productos.reduce((sum, p) => sum + p.subtotal, 0);
  };

  const calcularTotal = () => {
    const subtotal = calcularSubtotal();
    return subtotal - descuento;
  };

  const finalizarPedido = () => {
    if (productos.length === 0) {
      window.alert('Agregue productos al pedido');
      return;
    }
    setDialogFinalizar(true);
  };

  const confirmarPedido = () => {
    const nuevoPedido: PedidoPresencial = {
      id: Date.now().toString(),
      numero: `PRES-${Date.now().toString().slice(-6)}`,
      cliente,
      productos,
      subtotal: calcularSubtotal(),
      descuento,
      total: calcularTotal(),
      metodoPago,
      estado: 'finalizado',
      fechaCreacion: new Date(),
      vendedor: 'Usuario Actual',
    };

    // Aquí guardarías el pedido
    console.log('Pedido creado:', nuevoPedido);
    
    // Limpiar formulario
    setProductos([]);
    setCliente({ nombre: 'Cliente General' });
    setDescuento(0);
    setDialogFinalizar(false);
    
    window.alert('Pedido creado exitosamente!');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP'
    }).format(amount);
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
              POS - El Piñón
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Sistema de punto de venta para tienda física
            </Typography>
          </Box>
        </Box>
        <Box display="flex" gap={2}>
          <Badge badgeContent={productos.length} color="error">
            <ShoppingCart sx={{ color: 'white', fontSize: 32 }} />
          </Badge>
          <ActionButton
            onClick={finalizarPedido}
            disabled={productos.length === 0}
            sx={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
          >
            Finalizar Pedido
          </ActionButton>
        </Box>
      </HeaderSection>

      {/* Stats Cards */}
      <Box display="flex" gap={3} marginBottom={4} flexWrap="wrap">
        <Box flex="1 1 250px">
          <StatCard
            title="Pedidos Hoy"
            value="24"
            icon={<Receipt />}
            color="#2e5a33"
            subtitle="Ventas presenciales"
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Ventas del Día"
            value={formatCurrency(1250000)}
            icon={<AttachMoney />}
            color="#3d7342"
            subtitle="Ingresos en tienda"
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Productos Vendidos"
            value="156"
            icon={<Inventory2 />}
            color="#2e7d32"
            subtitle="Unidades"
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Clientes Atendidos"
            value="32"
            icon={<Person />}
            color="#1976d2"
            subtitle="Personas"
          />
        </Box>
      </Box>

      {/* Main POS Interface */}
      <Box display="flex" gap={3} flexWrap="wrap">
        {/* Products Section */}
        <Box flex="2 1 600px">
          <POSCard>
            <CardContent sx={{ padding: '24px' }}>
              <Typography variant="h6" fontWeight={600} color="#2e5a33" marginBottom={3}>
                Catálogo de Productos
              </Typography>
              
              {/* Search Products */}
              <TextField
                fullWidth
                placeholder="Buscar productos por código o nombre..."
                value={busquedaProducto}
                onChange={(e) => setBusquedaProducto(e.target.value)}
                InputProps={{
                  startAdornment: <Search sx={{ mr: 1, color: '#2e5a33' }} />,
                }}
                sx={{
                  marginBottom: 3,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                  },
                }}
              />

              {/* Products Grid */}
              <Box display="grid" gridTemplateColumns="repeat(auto-fill, minmax(200px, 1fr))" gap={2}>
                {productosDisponibles
                  .filter(p => 
                    p.nombre.toLowerCase().includes(busquedaProducto.toLowerCase()) ||
                    p.codigo.toLowerCase().includes(busquedaProducto.toLowerCase())
                  )
                  .map((producto) => (
                      <Card 
                        sx={{ 
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            transform: 'translateY(-2px)',
                            boxShadow: '0 4px 15px rgba(46, 90, 51, 0.2)',
                          }
                        }}
                        onClick={() => agregarProducto(producto)}
                      >
                        <CardContent sx={{ padding: '16px', textAlign: 'center' }}>
                          <Avatar
                            sx={{
                              backgroundColor: '#e8f5e8',
                              color: '#2e5a33',
                              width: 48,
                              height: 48,
                              margin: '0 auto 12px',
                            }}
                          >
                            <Inventory2 />
                          </Avatar>
                          <Typography variant="subtitle2" fontWeight={600} marginBottom={1}>
                            {producto.nombre}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {producto.codigo}
                          </Typography>
                          <Typography variant="h6" color="#2e5a33" fontWeight={700}>
                            {formatCurrency(producto.precio)}
                          </Typography>
                          <Chip
                            label={`Stock: ${producto.stock}`}
                            size="small"
                            sx={{
                              backgroundColor: producto.stock > 10 ? '#e8f5e9' : '#fff3e0',
                              color: producto.stock > 10 ? '#2e7d32' : '#f57c00',
                              marginTop: 1,
                            }}
                          />
                        </CardContent>
                      </Card>
                  ))}
              </Box>
            </CardContent>
          </POSCard>
        </Box>

        {/* Shopping Cart Section */}
        <Box flex="1 1 400px">
          <POSCard>
            <CardContent sx={{ padding: '24px' }}>
              {/* Customer Info */}
              <Box display="flex" justifyContent="space-between" alignItems="center" marginBottom={3}>
                <Typography variant="h6" fontWeight={600} color="#2e5a33">
                  Cliente
                </Typography>
                <Button
                  size="small"
                  onClick={() => setDialogCliente(true)}
                  sx={{ color: '#2e5a33' }}
                >
                  <Edit sx={{ fontSize: 16, mr: 0.5 }} />
                  Editar
                </Button>
              </Box>
              
              <Box 
                sx={{
                  padding: 2,
                  backgroundColor: '#f8fffe',
                  borderRadius: '12px',
                  border: '1px solid #e8f5e8',
                  marginBottom: 3,
                }}
              >
                <Box display="flex" alignItems="center" gap={1}>
                  <Person sx={{ color: '#2e5a33' }} />
                  <Typography variant="subtitle2" fontWeight={600}>
                    {cliente.nombre}
                  </Typography>
                </Box>
                {cliente.telefono && (
                  <Typography variant="caption" color="text.secondary">
                    Tel: {cliente.telefono}
                  </Typography>
                )}
              </Box>

              {/* Cart Items */}
              <Typography variant="h6" fontWeight={600} color="#2e5a33" marginBottom={2}>
                Carrito ({productos.length} productos)
              </Typography>

              <Box sx={{ maxHeight: 300, overflow: 'auto', marginBottom: 3 }}>
                {productos.length === 0 ? (
                  <Box textAlign="center" padding={3}>
                    <Avatar
                      sx={{
                        width: 60,
                        height: 60,
                        backgroundColor: '#e8f5e8',
                        color: '#2e5a33',
                        margin: '0 auto 16px',
                      }}
                    >
                      <ShoppingCart />
                    </Avatar>
                    <Typography variant="body2" color="text.secondary">
                      El carrito está vacío
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Selecciona productos del catálogo
                    </Typography>
                  </Box>
                ) : (
                  productos.map((producto) => (
                    <Box
                      key={producto.id}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: 2,
                        marginBottom: 1,
                        backgroundColor: '#fafafa',
                        borderRadius: '8px',
                        border: '1px solid #e0e0e0',
                      }}
                    >
                      <Box flex={1}>
                        <Typography variant="subtitle2" fontWeight={600}>
                          {producto.nombre}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatCurrency(producto.precio)} c/u
                        </Typography>
                      </Box>
                      <Box display="flex" alignItems="center" gap={1}>
                        <IconButton
                          size="small"
                          onClick={() => actualizarCantidad(producto.id, producto.cantidad - 1)}
                          sx={{ color: '#d32f2f' }}
                        >
                          <Remove />
                        </IconButton>
                        <Typography variant="body2" fontWeight={600} minWidth="20px" textAlign="center">
                          {producto.cantidad}
                        </Typography>
                        <IconButton
                          size="small"
                          onClick={() => actualizarCantidad(producto.id, producto.cantidad + 1)}
                          disabled={producto.cantidad >= producto.disponible}
                          sx={{ color: '#2e5a33' }}
                        >
                          <Add />
                        </IconButton>
                      </Box>
                      <Typography variant="body2" fontWeight={600} color="#2e5a33" minWidth="80px" textAlign="right">
                        {formatCurrency(producto.subtotal)}
                      </Typography>
                    </Box>
                  ))
                )}
              </Box>

              {/* Totals */}
              {productos.length > 0 && (
                <Box>
                  <Divider sx={{ marginY: 2 }} />
                  
                  <Box display="flex" justifyContent="space-between" marginBottom={1}>
                    <Typography variant="body2">
                      Subtotal:
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {formatCurrency(calcularSubtotal())}
                    </Typography>
                  </Box>
                  
                  <Box display="flex" justifyContent="space-between" alignItems="center" marginBottom={1}>
                    <Typography variant="body2">
                      Descuento:
                    </Typography>
                    <TextField
                      type="number"
                      size="small"
                      value={descuento}
                      onChange={(e) => setDescuento(Number(e.target.value) || 0)}
                      sx={{ width: 100 }}
                      inputProps={{ min: 0, max: calcularSubtotal() }}
                    />
                  </Box>
                  
                  <Divider sx={{ marginY: 1 }} />
                  
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="h6" fontWeight={700} color="#2e5a33">
                      Total:
                    </Typography>
                    <Typography variant="h6" fontWeight={700} color="#2e5a33">
                      {formatCurrency(calcularTotal())}
                    </Typography>
                  </Box>
                </Box>
              )}
            </CardContent>
          </POSCard>
        </Box>
      </Box>

      {/* Client Dialog */}
      <Dialog open={dialogCliente} onClose={() => setDialogCliente(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Información del Cliente</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, paddingTop: 2 }}>
            <TextField
              label="Nombre completo"
              fullWidth
              value={cliente.nombre}
              onChange={(e) => setCliente({ ...cliente, nombre: e.target.value })}
            />
            <TextField
              label="Teléfono (opcional)"
              fullWidth
              value={cliente.telefono || ''}
              onChange={(e) => setCliente({ ...cliente, telefono: e.target.value })}
            />
            <TextField
              label="Email (opcional)"
              fullWidth
              value={cliente.email || ''}
              onChange={(e) => setCliente({ ...cliente, email: e.target.value })}
            />
            <TextField
              label="RUT (opcional)"
              fullWidth
              value={cliente.rut || ''}
              onChange={(e) => setCliente({ ...cliente, rut: e.target.value })}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogCliente(false)}>Cancelar</Button>
          <ActionButton onClick={() => setDialogCliente(false)}>Guardar</ActionButton>
        </DialogActions>
      </Dialog>

      {/* Finalize Order Dialog */}
      <Dialog open={dialogFinalizar} onClose={() => setDialogFinalizar(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={2}>
            <Avatar sx={{ backgroundColor: '#2e5a33', color: 'white' }}>
              <Receipt />
            </Avatar>
            <Typography variant="h5" fontWeight={600}>
              Finalizar Pedido
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ paddingTop: 2 }}>
            {/* Order Summary */}
            <Typography variant="h6" marginBottom={2} color="#2e5a33">
              Resumen del Pedido
            </Typography>
            
            <List>
              {productos.map((producto) => (
                <ListItem key={producto.id}>
                  <ListItemAvatar>
                    <Avatar sx={{ backgroundColor: '#e8f5e8', color: '#2e5a33' }}>
                      <Inventory2 />
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={producto.nombre}
                    secondary={`${producto.cantidad} x ${formatCurrency(producto.precio)}`}
                  />
                  <Typography variant="h6" color="#2e5a33">
                    {formatCurrency(producto.subtotal)}
                  </Typography>
                </ListItem>
              ))}
            </List>
            
            <Divider sx={{ marginY: 2 }} />
            
            {/* Payment Method */}
            <Typography variant="h6" marginBottom={2} color="#2e5a33">
              Método de Pago
            </Typography>
            
            <Box display="flex" gap={2} marginBottom={3}>
              {[
                { value: 'efectivo', label: 'Efectivo', icon: <AttachMoney /> },
                { value: 'tarjeta', label: 'Tarjeta', icon: <Payment /> },
                { value: 'transferencia', label: 'Transferencia', icon: <Receipt /> },
              ].map((metodo) => (
                <Button
                  key={metodo.value}
                  variant={metodoPago === metodo.value ? 'contained' : 'outlined'}
                  startIcon={metodo.icon}
                  onClick={() => setMetodoPago(metodo.value as any)}
                  sx={{
                    backgroundColor: metodoPago === metodo.value ? '#2e5a33' : 'transparent',
                    borderColor: '#2e5a33',
                    color: metodoPago === metodo.value ? 'white' : '#2e5a33',
                    '&:hover': {
                      backgroundColor: metodoPago === metodo.value ? '#3d7342' : 'rgba(46, 90, 51, 0.1)',
                    },
                  }}
                >
                  {metodo.label}
                </Button>
              ))}
            </Box>
            
            {/* Total */}
            <Box 
              sx={{
                padding: 3,
                backgroundColor: '#f8fffe',
                borderRadius: '12px',
                border: '2px solid #2e5a33',
              }}
            >
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Typography variant="h5" fontWeight={700} color="#2e5a33">
                  Total a Pagar:
                </Typography>
                <Typography variant="h4" fontWeight={700} color="#2e5a33">
                  {formatCurrency(calcularTotal())}
                </Typography>
              </Box>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ padding: 3 }}>
          <Button onClick={() => setDialogFinalizar(false)} size="large">
            Cancelar
          </Button>
          <ActionButton 
            onClick={confirmarPedido} 
            startIcon={<CheckCircle />}
            size="large"
          >
            Confirmar Pedido
          </ActionButton>
        </DialogActions>
      </Dialog>

      {/* Floating Actions */}
      <Fab
        color="primary"
        aria-label="clear cart"
        sx={{
          position: 'fixed',
          bottom: 32,
          right: 100,
          backgroundColor: '#d32f2f',
          '&:hover': {
            backgroundColor: '#b71c1c',
          },
        }}
        onClick={() => {
          if (productos.length > 0) {
            if (window.confirm('¿Deseas limpiar el carrito?')) {
              setProductos([]);
            }
          }
        }}
      >
        <Clear />
      </Fab>
      
      <Fab
        color="primary"
        aria-label="finalize order"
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
        onClick={finalizarPedido}
      >
        <Receipt />
      </Fab>
    </DashboardContainer>
  );
};

// Utility functions
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2,
  }).format(amount);
};

export default DashboardPedidos;