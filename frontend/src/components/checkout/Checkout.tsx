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
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import PaymentIcon from '@mui/icons-material/Payment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import SecurityIcon from '@mui/icons-material/Security';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { Producto } from '../../services/firestore-productos';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';
import { WHATSAPP_BUSINESS_NUMBER } from '../../config/whatsapp';
import MercadoPagoButton from './MercadoPagoButton';
import GooglePayButton from './GooglePayButton';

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
  const { user } = useFirebaseAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [activeStep, setActiveStep] = useState(0);
  const [selectedAddress, setSelectedAddress] = useState('1');
  const [selectedPayment, setSelectedPayment] = useState('mercadopago');
  const [paymentMethod, setPaymentMethod] = useState<'whatsapp' | 'online'>('online');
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
    if (paymentMethod === 'whatsapp') {
      handleWhatsAppOrder();
      return;
    }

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

  const handleWhatsAppOrder = () => {
    const selectedAddr = mockAddresses.find(addr => addr.id === selectedAddress);
    
    // Construir el mensaje de WhatsApp
    let message = `¡Hola! 👋 Quisiera hacer un pedido:\n\n`;
    message += `*PRODUCTOS:*\n`;
    
    items.forEach((item, index) => {
      message += `${index + 1}. ${item.product.nombre_producto}\n`;
      message += `   Cantidad: ${item.quantity}\n`;
      message += `   Precio: ${formatPrice(item.product.precio)} c/u\n`;
      message += `   Subtotal: ${formatPrice(Number(item.product.precio) * item.quantity)}\n\n`;
    });
    
    message += `*DIRECCIÓN DE ENVÍO:*\n`;
    message += `📍 ${selectedAddr?.direccion}\n`;
    message += `📍 ${selectedAddr?.comuna}\n`;
    message += `📞 ${selectedAddr?.telefono}\n\n`;
    
    message += `*TOTAL A PAGAR:* ${formatPrice(getTotalPrice())}\n\n`;
    message += `Usuario: ${user?.email || 'Cliente'}\n`;
    message += `Fecha: ${new Date().toLocaleDateString('es-CL')}\n`;
    
    // Codificar el mensaje para URL
    const encodedMessage = encodeURIComponent(message);
    
    // Crear el enlace de WhatsApp
    const whatsappUrl = `https://wa.me/${WHATSAPP_BUSINESS_NUMBER}?text=${encodedMessage}`;
    
    // Abrir WhatsApp en una nueva ventana
    window.open(whatsappUrl, '_blank');
    
    // Mostrar mensaje de confirmación
    setSnackbar({
      open: true,
      message: 'Te redirigimos a WhatsApp para completar tu pedido 📱',
      severity: 'info'
    });
    
    // Opcional: Limpiar el carrito después de enviar a WhatsApp
    setTimeout(() => {
      clearCart();
      navigate('/');
    }, 2000);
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
            <Typography variant="h6" sx={{ mb: 3, fontWeight: 'bold' }}>
              Selecciona cómo deseas realizar tu pedido
            </Typography>

            {/* Selector de método de pedido (responsive) */}
            <Box sx={{ mb: 4 }}>
              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
                <Box sx={{ flex: 1 }}>
                  <Card
                    onClick={() => setPaymentMethod('whatsapp')}
                    sx={{
                      cursor: 'pointer',
                      border: paymentMethod === 'whatsapp' ? '3px solid #25D366' : '2px solid #e0e0e0',
                      borderRadius: '15px',
                      transition: 'all 0.3s ease',
                      height: '100%',
                      '&:hover': {
                        boxShadow: '0 8px 25px rgba(37, 211, 102, 0.2)',
                        transform: 'translateY(-2px)',
                      },
                      display: 'flex',
                      alignItems: 'stretch',
                    }}
                  >
                    <CardContent sx={{ textAlign: 'center', p: 3 }}>
                      <Avatar
                        sx={{
                          width: { xs: 56, sm: 70 },
                          height: { xs: 56, sm: 70 },
                          bgcolor: '#25D366',
                          margin: '0 auto 16px',
                        }}
                      >
                        <WhatsAppIcon sx={{ fontSize: 40 }} />
                      </Avatar>
                      <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
                        Pedir por WhatsApp
                      </Typography>
                      <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                        Envía tu pedido directamente y coordina el pago con nosotros
                      </Typography>
                      <Chip
                        label="Recomendado"
                        size="small"
                        sx={{
                          bgcolor: '#25D366',
                          color: 'white',
                          fontWeight: 'bold',
                        }}
                      />
                    </CardContent>
                  </Card>
                </Box>

                <Box sx={{ flex: 1 }}>
                  <Card
                    onClick={() => setPaymentMethod('online')}
                    sx={{
                      cursor: 'pointer',
                      border: paymentMethod === 'online' ? '3px solid #2e5a33' : '2px solid #e0e0e0',
                      borderRadius: '15px',
                      transition: 'all 0.3s ease',
                      height: '100%',
                      '&:hover': {
                        boxShadow: '0 8px 25px rgba(46, 90, 51, 0.2)',
                        transform: 'translateY(-2px)',
                      },
                      display: 'flex',
                      alignItems: 'stretch',
                    }}
                  >
                    <CardContent sx={{ textAlign: 'center', p: 3 }}>
                      <Avatar
                        sx={{
                          width: { xs: 56, sm: 70 },
                          height: { xs: 56, sm: 70 },
                          bgcolor: '#2e5a33',
                          margin: '0 auto 16px',
                        }}
                      >
                        <PaymentIcon sx={{ fontSize: 40 }} />
                      </Avatar>
                      <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
                        Pagar en Línea
                      </Typography>
                      <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                        Completa tu compra de forma segura con tarjeta o MercadoPago
                      </Typography>
                      <Chip
                        label="Pago Seguro"
                        size="small"
                        sx={{
                          bgcolor: '#2e5a33',
                          color: 'white',
                          fontWeight: 'bold',
                        }}
                      />
                    </CardContent>
                  </Card>
                </Box>
              </Box>
            </Box>

            {/* Mostrar métodos de pago solo si se seleccionó "Pagar en Línea" */}
            {paymentMethod === 'online' && (
              <Box>
                <Divider sx={{ my: 3 }} />
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                  Método de Pago
                </Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                  Selecciona tu método de pago preferido
                </Typography>
                
                {/* Botón de MercadoPago */}
                <Box sx={{ mb: 2 }}>
                  <MercadoPagoButton
                    orderId={`ORD-${Date.now()}`}
                    amount={getTotalPrice()}
                    items={items}
                    onError={(error) => {
                      setSnackbar({
                        open: true,
                        message: error,
                        severity: 'error'
                      });
                    }}
                  />
                </Box>

                {/* Separador */}
                <Box sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  my: 3 
                }}>
                  <Box sx={{ flex: 1, height: '1px', bgcolor: 'divider' }} />
                  <Typography sx={{ px: 2, color: 'text.secondary', fontSize: '0.875rem' }}>
                    o
                  </Typography>
                  <Box sx={{ flex: 1, height: '1px', bgcolor: 'divider' }} />
                </Box>
                
                {/* Botón de Google Pay */}
                <GooglePayButton
                  orderId={`ORD-${Date.now()}`}
                  amount={getTotalPrice()}
                  items={items}
                  onError={(error) => {
                    setSnackbar({
                      open: true,
                      message: error,
                      severity: 'error'
                    });
                  }}
                />
                
                {/* Información de seguridad */}
                <Box sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 1, 
                  mt: 2,
                  p: 2,
                  bgcolor: '#f5f5f5',
                  borderRadius: 2
                }}>
                  <SecurityIcon sx={{ color: '#4285F4' }} />
                  <Typography variant="caption" color="textSecondary">
                    Pago 100% seguro procesado por Transbank. Tus datos están protegidos.
                  </Typography>
                </Box>
              </Box>
            )}
          </Box>
        );

      case 3:
        const selectedAddr = mockAddresses.find(addr => addr.id === selectedAddress);
        return (
          <Box>
            <Typography variant="h6" sx={{ mb: 3, fontWeight: 'bold' }}>
              Confirmar {paymentMethod === 'whatsapp' ? 'Pedido' : 'Compra'}
            </Typography>
            
            {paymentMethod === 'whatsapp' ? (
              <Alert severity="info" sx={{ mb: 3, borderRadius: '15px' }}>
                <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 1 }}>
                  📱 Pedido por WhatsApp
                </Typography>
                <Typography variant="body2">
                  Al confirmar, serás redirigido a WhatsApp con los detalles de tu pedido. 
                  Podrás coordinar el pago y entrega directamente con nosotros.
                </Typography>
              </Alert>
            ) : (
              <Alert severity="info" sx={{ mb: 3, borderRadius: '15px' }}>
                Revisa todos los datos antes de confirmar tu compra
              </Alert>
            )}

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
                  {paymentMethod === 'whatsapp' ? '💬 Método de Contacto' : '💳 Método de Pago'}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Avatar sx={{ 
                    bgcolor: paymentMethod === 'whatsapp' ? '#25D366' : 
                             selectedPayment === 'mercadopago' ? '#00a8ff' : '#2e5a33',
                    width: 24,
                    height: 24
                  }}>
                    {paymentMethod === 'whatsapp' ? 
                      <WhatsAppIcon fontSize="small" /> :
                      selectedPayment === 'mercadopago' ? 
                        <AccountBalanceWalletIcon fontSize="small" /> : 
                        <CreditCardIcon fontSize="small" />
                    }
                  </Avatar>
                  <Typography variant="body2">
                    {paymentMethod === 'whatsapp' ? 'WhatsApp - Coordinar pago' :
                     selectedPayment === 'mercadopago' ? 'MercadoPago' : 'Tarjeta de Crédito/Débito'}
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

      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 4 }}>
        <Box sx={{ width: { xs: '100%', md: '66.6667%' } }}>
          <StepCard>
            <CardContent sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
              <Stepper 
                activeStep={activeStep} 
                orientation={isMobile ? 'vertical' : 'horizontal'}
                sx={{ 
                  mb: 4,
                  '& .MuiStepLabel-root': {
                    padding: { xs: '0 4px', sm: '0 8px' }
                  },
                  '& .MuiStepConnector-line': {
                    minHeight: { xs: '20px', sm: '24px' }
                  }
                }}
              >
                {steps.map((label) => (
                  <Step key={label}>
                    <StepLabel
                      sx={{
                        '& .MuiStepLabel-label': {
                          fontSize: { xs: '0.875rem', sm: '0.875rem' },
                          marginTop: { xs: '4px !important', sm: '8px !important' }
                        },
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
                  startIcon={activeStep === steps.length - 1 && paymentMethod === 'whatsapp' ? <WhatsAppIcon /> : null}
                  sx={{
                    background: activeStep === steps.length - 1 ? 
                      paymentMethod === 'whatsapp' ?
                        'linear-gradient(45deg, #25D366, #128C7E)' :
                        'linear-gradient(45deg, #4caf50, #66bb6a)' :
                      'linear-gradient(45deg, #2e5a33, #4a7c59)',
                    '&:hover': {
                      background: activeStep === steps.length - 1 ?
                        paymentMethod === 'whatsapp' ?
                          'linear-gradient(45deg, #128C7E, #075E54)' :
                          'linear-gradient(45deg, #388e3c, #4caf50)' :
                        'linear-gradient(45deg, #1a3d1e, #2e5a33)',
                    },
                  }}
                >
                  {processing ? 'Procesando...' : 
                   activeStep === steps.length - 1 ? 
                     paymentMethod === 'whatsapp' ? 'Enviar Pedido por WhatsApp' : 'Confirmar Compra' : 
                   'Continuar'}
                </Button>
              </Box>
            </CardContent>
          </StepCard>

        </Box>

        <Box sx={{ width: { xs: '100%', md: '33.3333%' } }}>
          <SummaryCard sx={{ p: 4, position: { xs: 'static', md: 'sticky' }, top: { md: '20px' } }}>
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
  </Box>

    </Box>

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