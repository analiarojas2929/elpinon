import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Stepper,
  Step,
  StepLabel,
  Button,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Divider,
  Alert,
  Snackbar,
  Chip,
  RadioGroup,
  FormControlLabel,
  Radio,
  FormControl,
  FormLabel,
  Grid,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import PaymentIcon from '@mui/icons-material/Payment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import SecurityIcon from '@mui/icons-material/Security';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { Producto } from '../../services/firestore-productos';

// Helper functions locales
const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
};

const getProductImage = (producto: Producto): string => {
  return producto.url_imagen || '/assets/producto-placeholder.png';
};

const CheckoutContainer = styled(Container)({
  background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
  minHeight: '100vh',
  paddingTop: '40px',
  paddingBottom: '40px',
});

const StepCard = styled(Card)({
  borderRadius: '20px',
  boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
  border: '1px solid rgba(46, 90, 51, 0.1)',
  marginBottom: '30px',
});

const SummaryCard = styled(Card)({
  borderRadius: '20px',
  background: 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
  boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
  border: '1px solid rgba(46, 90, 51, 0.1)',
  position: 'sticky',
  top: '20px',
});

const MercadoPagoOption = styled(Box)({
  border: '2px solid #00a8ff',
  borderRadius: '15px',
  padding: '20px',
  background: 'linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%)',
  cursor: 'pointer',
  transition: 'all 0.3s ease',
  '&:hover': {
    boxShadow: '0 8px 25px rgba(0, 168, 255, 0.2)',
    transform: 'translateY(-2px)',
  },
});

const steps = [
  'Revisar Pedido',
  'Dirección de Envío', 
  'Método de Pago',
  'Confirmar Compra'
];

const mockAddresses = [
  {
    id: '1',
    nombre: 'Mi Casa',
    direccion: 'Av. Las Condes 1234, Depto 501',
    comuna: 'Las Condes',
    telefono: '+56 9 8765 4321',
    predeterminada: true,
  },
  {
    id: '2',
    nombre: 'Oficina',
    direccion: 'Paseo Huérfanos 670, Piso 12',
    comuna: 'Santiago Centro',
    telefono: '+56 2 2234 5678',
    predeterminada: false,
  },
];

const Checkout: React.FC = () => {
  const navigate = useNavigate();
  const { items, getTotalItems, getTotalPrice, clearCart } = useCart();
  const [activeStep, setActiveStep] = useState(0);
  const [selectedAddress, setSelectedAddress] = useState('1');
  const [selectedPayment, setSelectedPayment] = useState('mercadopago');
  const [processing, setProcessing] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info'
  });

  // Redirigir si no hay productos en el carrito
  if (items.length === 0) {
    return (
      <CheckoutContainer maxWidth="md">
        <Card sx={{ textAlign: 'center', p: 4, borderRadius: '20px' }}>
          <ShoppingCartIcon sx={{ fontSize: 80, color: '#e0e0e0', mb: 2 }} />
          <Typography variant="h5" gutterBottom>
            Tu carrito está vacío
          </Typography>
          <Typography variant="body1" color="textSecondary" sx={{ mb: 3 }}>
            Agrega algunos productos antes de proceder al checkout
          </Typography>
          <Button
            variant="contained"
            onClick={() => navigate('/productos')}
            sx={{
              background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
              '&:hover': {
                background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
              },
            }}
          >
            Ir a Productos
          </Button>
        </Card>
      </CheckoutContainer>
    );
  }

  const handleNext = () => {
    if (activeStep === steps.length - 1) {
      handleCompletePurchase();
    } else {
      setActiveStep((prevStep) => prevStep + 1);
    }
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };

  const handleCompletePurchase = async () => {
    setProcessing(true);
    
    // Simular proceso de pago
    try {
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Crear el pedido
      const order = {
        id: `ORD-${Date.now()}`,
        productos: items,
        total: getTotalPrice(),
        direccion: mockAddresses.find(addr => addr.id === selectedAddress),
        metodoPago: selectedPayment,
        fecha: new Date().toISOString(),
      };

      // Limpiar carrito
      clearCart();
      
      setSnackbar({
        open: true,
        message: `¡Compra realizada exitosamente! Pedido #${order.id}`,
        severity: 'success'
      });

      // Redirigir a página de éxito o mi cuenta
      setTimeout(() => {
        navigate('/mi-cuenta?tab=1'); // Tab de pedidos
      }, 2000);

    } catch (error) {
      setSnackbar({
        open: true,
        message: 'Error al procesar la compra. Intenta nuevamente.',
        severity: 'error'
      });
    } finally {
      setProcessing(false);
    }
  };

  const renderStepContent = (step: number) => {
    switch (step) {
      case 0:
        return (
          <Box>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
              Revisar Productos ({getTotalItems()} artículo{getTotalItems() !== 1 ? 's' : ''})
            </Typography>
            <List>
              {items.map((item, index) => (
                <React.Fragment key={item.product.id_producto}>
                  <ListItem>
                    <ListItemAvatar>
                      <Avatar
                        src={getProductImage(item.product)}
                        alt={item.product.nombre_producto}
                        sx={{ width: 60, height: 60, borderRadius: '12px' }}
                      />
                    </ListItemAvatar>
                    <ListItemText
                      primary={item.product.nombre_producto}
                      secondary={`Cantidad: ${item.quantity} - ${formatPrice(item.product.precio)} c/u`}
                      sx={{ ml: 2 }}
                    />
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold', color: '#2e5a33' }}>
                      {formatPrice(Number(item.product.precio) * item.quantity)}
                    </Typography>
                  </ListItem>
                  {index < items.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </Box>
        );

      case 1:
        return (
          <Box>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
              Seleccionar Dirección de Envío
            </Typography>
            <FormControl component="fieldset">
              <RadioGroup
                value={selectedAddress}
                onChange={(e) => setSelectedAddress(e.target.value)}
              >
                {mockAddresses.map((address) => (
                  <Card 
                    key={address.id} 
                    sx={{ 
                      mb: 2, 
                      border: selectedAddress === address.id ? '2px solid #2e5a33' : '1px solid #e0e0e0',
                      borderRadius: '15px',
                    }}
                  >
                    <CardContent>
                      <FormControlLabel
                        value={address.id}
                        control={<Radio sx={{ color: '#2e5a33' }} />}
                        label={
                          <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                              <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                                {address.nombre}
                              </Typography>
                              {address.predeterminada && (
                                <Chip 
                                  label="Predeterminada" 
                                  size="small" 
                                  sx={{ bgcolor: '#2e5a33', color: 'white' }} 
                                />
                              )}
                            </Box>
                            <Typography variant="body2" color="textSecondary" gutterBottom>
                              {address.direccion}
                            </Typography>
                            <Typography variant="body2" color="textSecondary">
                              {address.comuna} - {address.telefono}
                            </Typography>
                          </Box>
                        }
                      />
                    </CardContent>
                  </Card>
                ))}
              </RadioGroup>
            </FormControl>
          </Box>
        );

      case 2:
        return (
          <Box>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
              Método de Pago
            </Typography>
            <FormControl component="fieldset" sx={{ width: '100%' }}>
              <RadioGroup
                value={selectedPayment}
                onChange={(e) => setSelectedPayment(e.target.value)}
              >
                <MercadoPagoOption sx={{ mb: 2 }}>
                  <FormControlLabel
                    value="mercadopago"
                    control={<Radio sx={{ color: '#00a8ff' }} />}
                    label={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
                        <Avatar sx={{ bgcolor: '#00a8ff' }}>
                          <AccountBalanceWalletIcon />
                        </Avatar>
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                            MercadoPago
                          </Typography>
                          <Typography variant="body2" color="textSecondary">
                            Pago seguro con tarjetas, débito o saldo MercadoPago
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                            <SecurityIcon fontSize="small" sx={{ color: '#00a8ff' }} />
                            <Typography variant="caption" sx={{ color: '#00a8ff' }}>
                              Pago protegido
                            </Typography>
                          </Box>
                        </Box>
                      </Box>
                    }
                  />
                </MercadoPagoOption>

                <Card 
                  sx={{ 
                    border: selectedPayment === 'tarjeta' ? '2px solid #2e5a33' : '1px solid #e0e0e0',
                    borderRadius: '15px',
                  }}
                >
                  <CardContent>
                    <FormControlLabel
                      value="tarjeta"
                      control={<Radio sx={{ color: '#2e5a33' }} />}
                      label={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Avatar sx={{ bgcolor: '#2e5a33' }}>
                            <CreditCardIcon />
                          </Avatar>
                          <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                              Tarjeta de Crédito/Débito
                            </Typography>
                            <Typography variant="body2" color="textSecondary">
                              Visa, MasterCard, American Express
                            </Typography>
                          </Box>
                        </Box>
                      }
                    />
                  </CardContent>
                </Card>
              </RadioGroup>
            </FormControl>
          </Box>
        );

      case 3:
        const selectedAddr = mockAddresses.find(addr => addr.id === selectedAddress);
        return (
          <Box>
            <Typography variant="h6" sx={{ mb: 3, fontWeight: 'bold' }}>
              Confirmar Compra
            </Typography>
            
            <Alert severity="info" sx={{ mb: 3, borderRadius: '15px' }}>
              Revisa todos los datos antes de confirmar tu compra
            </Alert>

            <Card sx={{ mb: 3, borderRadius: '15px' }}>
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>
                  📦 Productos ({getTotalItems()})
                </Typography>
                {items.slice(0, 3).map(item => (
                  <Typography key={item.product.id_producto} variant="body2" color="textSecondary">
                    • {item.product.nombre_producto} x{item.quantity}
                  </Typography>
                ))}
                {items.length > 3 && (
                  <Typography variant="body2" color="textSecondary">
                    ... y {items.length - 3} producto{items.length - 3 !== 1 ? 's' : ''} más
                  </Typography>
                )}
              </CardContent>
            </Card>

            <Card sx={{ mb: 3, borderRadius: '15px' }}>
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>
                  🏠 Dirección de Envío
                </Typography>
                <Typography variant="body2">{selectedAddr?.nombre}</Typography>
                <Typography variant="body2" color="textSecondary">
                  {selectedAddr?.direccion}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {selectedAddr?.comuna} - {selectedAddr?.telefono}
                </Typography>
              </CardContent>
            </Card>

            <Card sx={{ borderRadius: '15px' }}>
              <CardContent>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>
                  💳 Método de Pago
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Avatar sx={{ 
                    bgcolor: selectedPayment === 'mercadopago' ? '#00a8ff' : '#2e5a33',
                    width: 24,
                    height: 24
                  }}>
                    {selectedPayment === 'mercadopago' ? 
                      <AccountBalanceWalletIcon fontSize="small" /> : 
                      <CreditCardIcon fontSize="small" />
                    }
                  </Avatar>
                  <Typography variant="body2">
                    {selectedPayment === 'mercadopago' ? 'MercadoPago' : 'Tarjeta de Crédito/Débito'}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <CheckoutContainer maxWidth="lg">
      <Typography variant="h4" sx={{ mb: 4, fontWeight: 'bold', textAlign: 'center', color: '#2e5a33' }}>
        Finalizar Compra
      </Typography>

      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 8 }}>
          <StepCard>
            <CardContent sx={{ p: 4 }}>
              <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
                {steps.map((label) => (
                  <Step key={label}>
                    <StepLabel
                      sx={{
                        '& .MuiStepLabel-label.Mui-active': {
                          color: '#2e5a33',
                          fontWeight: 'bold',
                        },
                        '& .MuiStepLabel-label.Mui-completed': {
                          color: '#2e5a33',
                        },
                      }}
                    >
                      {label}
                    </StepLabel>
                  </Step>
                ))}
              </Stepper>

              {renderStepContent(activeStep)}

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
                <Button
                  disabled={activeStep === 0}
                  onClick={handleBack}
                  sx={{ color: '#666' }}
                >
                  Atrás
                </Button>
                <Button
                  variant="contained"
                  onClick={handleNext}
                  disabled={processing}
                  sx={{
                    background: activeStep === steps.length - 1 ? 
                      'linear-gradient(45deg, #4caf50, #66bb6a)' :
                      'linear-gradient(45deg, #2e5a33, #4a7c59)',
                    '&:hover': {
                      background: activeStep === steps.length - 1 ?
                        'linear-gradient(45deg, #388e3c, #4caf50)' :
                        'linear-gradient(45deg, #1a3d1e, #2e5a33)',
                    },
                  }}
                >
                  {processing ? 'Procesando...' : 
                   activeStep === steps.length - 1 ? 'Confirmar Compra' : 'Continuar'}
                </Button>
              </Box>
            </CardContent>
          </StepCard>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <SummaryCard>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3 }}>
                Resumen del Pedido
              </Typography>
              
              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Productos ({getTotalItems()})</Typography>
                  <Typography variant="body2">{formatPrice(getTotalPrice())}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Envío</Typography>
                  <Typography variant="body2" sx={{ color: '#4caf50', fontWeight: 'bold' }}>
                    Gratis
                  </Typography>
                </Box>
                <Divider sx={{ my: 2 }} />
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                    Total
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#2e5a33' }}>
                    {formatPrice(getTotalPrice())}
                  </Typography>
                </Box>
              </Box>

              <Alert severity="success" sx={{ borderRadius: '15px' }}>
                <Typography variant="body2">
                  🚚 <strong>Envío gratis</strong> en compras sobre $15.000
                </Typography>
              </Alert>
            </CardContent>
          </SummaryCard>
        </Grid>
      </Grid>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </CheckoutContainer>
  );
};

export default Checkout;