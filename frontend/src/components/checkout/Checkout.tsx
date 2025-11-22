import React, { useState, useEffect } from 'react';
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
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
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
import AddIcon from '@mui/icons-material/Add';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { Producto } from '../../services/firestore-productos';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';
import { WHATSAPP_BUSINESS_NUMBER } from '../../config/whatsapp';
import MercadoPagoButton from './MercadoPagoButton';
import GooglePayButton from './GooglePayButton';
import { db } from '../../config/firebase';
import { collection, query, where, getDocs, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { 
  getAddresses, 
  addAddress, 
  deleteAddress, 
  setDefaultAddress,
  formatAddress,
  validateAddress,
  Address,
  AddressFormData
} from '../../services/address-service';
import { migrateUserAddresses } from '../../scripts/migrate-addresses';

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

// Estilos comunes para los TextFields
const textFieldStyles = {
  '& .MuiOutlinedInput-root': {
    borderRadius: { xs: '12px', sm: '14px' },
    backgroundColor: '#ffffff',
    fontSize: { xs: '0.875rem', sm: '1rem' },
    border: '1.5px solid #e8e8e8',
    transition: 'all 0.3s ease',
    '& fieldset': {
      border: 'none',
    },
    '&:hover': {
      backgroundColor: '#ffffff',
      border: '1.5px solid #2e5a33',
      boxShadow: '0 2px 8px rgba(46, 90, 51, 0.1)',
      transform: 'translateY(-1px)',
    },
    '&.Mui-focused': {
      backgroundColor: '#ffffff',
      border: '2px solid #2e5a33',
      boxShadow: '0 4px 12px rgba(46, 90, 51, 0.15)',
    },
    '& input::placeholder': {
      color: '#aaa',
      opacity: 1,
    },
    '& textarea::placeholder': {
      color: '#aaa',
      opacity: 1,
    }
  },
  '& .MuiInputLabel-root': {
    fontSize: { xs: '0.875rem', sm: '1rem' },
    fontWeight: 500,
    color: '#555',
    backgroundColor: 'transparent',
    '&.Mui-focused': {
      color: '#2e5a33',
      fontWeight: 600,
    },
    '&.MuiInputLabel-shrink': {
      backgroundColor: '#fafbfc',
      padding: '0 8px',
    }
  },
  '& .MuiFormHelperText-root': {
    marginLeft: '8px',
    fontSize: '0.75rem',
    color: '#777',
  }
};

const steps = [
  'Revisar Pedido',
  'Dirección de Envío',
  'Método de Pago',
  'Confirmar Compra'
];

// Interfaces para los datos de Firestore
// Usando Address del servicio address-service.ts
type Direccion = Address;

interface MetodoPago {
  id: string;
  tipo: 'tarjeta_credito' | 'tarjeta_debito' | 'google_pay' | 'mercado_pago';
  apodo?: string;
  banco?: string;
  ultimos_digitos?: string;
  email_wallet?: string;
  es_principal: boolean;
  verificado?: boolean;
}

interface Region {
  id: string;
  nombre: string;
  codigo: string;
}

interface Comuna {
  id: string;
  nombre: string;
  region_id: string;
}

const emptyDireccion: Omit<Direccion, 'id' | 'fecha_creacion' | 'fecha_actualizacion'> = {
  apodo: '',
  calle: '',
  numero: '',
  comuna: '',
  ciudad: '',
  region: '',
  codigo_postal: '',
  referencia: '',
  telefono: '',
  nombre_contacto: '',
  es_principal: false,
};

const Checkout: React.FC = () => {
  const navigate = useNavigate();
  const { items, getTotalItems, getTotalPrice, clearCart } = useCart();
  const { user } = useFirebaseAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [activeStep, setActiveStep] = useState(0);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [selectedPayment, setSelectedPayment] = useState('mercadopago');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'whatsapp' | 'online'>('online');
  const [processing, setProcessing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [direcciones, setDirecciones] = useState<Direccion[]>([]);
  const [metodosPago, setMetodosPago] = useState<MetodoPago[]>([]);
  const [dialogDireccionOpen, setDialogDireccionOpen] = useState(false);
  const [formDireccion, setFormDireccion] = useState(emptyDireccion);
  const [regiones, setRegiones] = useState<Region[]>([]);
  const [comunas, setComunas] = useState<Comuna[]>([]);
  const [comunasFiltradas, setComunasFiltradas] = useState<Comuna[]>([]);
  const [savingAddress, setSavingAddress] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info'
  });

  // Cargar direcciones y métodos de pago del usuario
  useEffect(() => {
    const loadUserData = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        // Cargar regiones
        const regionesRef = collection(db, 'regiones');
        const regionesSnapshot = await getDocs(regionesRef);
        const regionesData: Region[] = [];
        regionesSnapshot.forEach((doc) => {
          regionesData.push({
            id: doc.id,
            ...doc.data()
          } as Region);
        });
        setRegiones(regionesData);

        // Cargar comunas
        const comunasRef = collection(db, 'comunas');
        const comunasSnapshot = await getDocs(comunasRef);
        const comunasData: Comuna[] = [];
        comunasSnapshot.forEach((doc) => {
          comunasData.push({
            id: doc.id,
            ...doc.data()
          } as Comuna);
        });
        setComunas(comunasData);

        // Migrar direcciones antiguas antes de cargarlas
        try {
          await migrateUserAddresses(user.uid);
        } catch (migrationError) {
          console.warn('⚠️  Error en migración de direcciones (no crítico):', migrationError);
        }

        // Cargar direcciones usando el servicio
        const direccionesData = await getAddresses(user.uid);
        setDirecciones(direccionesData);

        // Seleccionar la dirección predeterminada o la primera
        const defaultDir = direccionesData.find(d => d.es_principal);
        if (defaultDir) {
          setSelectedAddress(defaultDir.id);
        } else if (direccionesData.length > 0) {
          setSelectedAddress(direccionesData[0].id);
        }

        // Cargar métodos de pago
        const metodosRef = collection(db, 'usuarios', user.uid, 'metodos_pago');
        const metodosQuery = query(metodosRef, orderBy('es_principal', 'desc'));
        const metodosSnapshot = await getDocs(metodosQuery);

        const metodosData = metodosSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as MetodoPago[];

        setMetodosPago(metodosData);

      } catch (error) {
        console.error('Error al cargar datos del usuario:', error);
        setSnackbar({
          open: true,
          message: 'Error al cargar tus datos. Por favor, recarga la página.',
          severity: 'error'
        });
      } finally {
        setLoading(false);
      }
    };

    loadUserData();
  }, [user]);

  // Filtrar comunas según la región seleccionada
  useEffect(() => {
    if (formDireccion.region) {
      const regionSeleccionada = regiones.find(r => r.nombre === formDireccion.region);
      if (regionSeleccionada) {
        const comunasFiltradas = comunas.filter(c => c.region_id === regionSeleccionada.id);
        setComunasFiltradas(comunasFiltradas);
      }
    } else {
      setComunasFiltradas([]);
    }
  }, [formDireccion.region, regiones, comunas]);

  const handleOpenDialogDireccion = () => {
    setFormDireccion(emptyDireccion);
    setDialogDireccionOpen(true);
  };

  const handleCloseDialogDireccion = () => {
    setDialogDireccionOpen(false);
    setFormDireccion(emptyDireccion);
    setComunasFiltradas([]);
  };

  const handleSaveDireccion = async () => {
    if (!user) return;

    // Preparar datos en el formato del servicio
    const addressData: AddressFormData = {
      calle: formDireccion.calle || '',
      numero: formDireccion.numero || '',
      comuna: formDireccion.comuna || '',
      ciudad: formDireccion.comuna || '', // Usar comuna como ciudad por ahora
      region: formDireccion.region || '',
      referencia: formDireccion.referencia || '',
      telefono: formDireccion.telefono || '',
      nombre_contacto: user.displayName || '',
      apodo: formDireccion.apodo || '',
      es_principal: formDireccion.es_principal || false,
    };

    // Validar usando el servicio
    const { valid, errors } = validateAddress(addressData);
    if (!valid) {
      const errorMessages = Object.values(errors).join(', ');
      setSnackbar({
        open: true,
        message: `Por favor completa correctamente: ${errorMessages}`,
        severity: 'error'
      });
      return;
    }

    try {
      setSavingAddress(true);

      // Usar el servicio para guardar
      const newAddress = await addAddress(user.uid, addressData);

      // Recargar direcciones
      const direccionesData = await getAddresses(user.uid);
      setDirecciones(direccionesData);

      // Seleccionar la nueva dirección automáticamente
      setSelectedAddress(newAddress.id);

      setSnackbar({
        open: true,
        message: '✅ Dirección guardada exitosamente',
        severity: 'success'
      });

      handleCloseDialogDireccion();
    } catch (error) {
      console.error('Error al guardar dirección:', error);
      setSnackbar({
        open: true,
        message: 'Error al guardar la dirección. Intenta nuevamente.',
        severity: 'error'
      });
    } finally {
      setSavingAddress(false);
    }
  };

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

  // Mostrar loading mientras se cargan los datos
  if (loading) {
    return (
      <CheckoutContainer maxWidth="md">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
          <CircularProgress sx={{ color: '#2e5a33' }} />
        </Box>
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
        direccion: direcciones.find(addr => addr.id === selectedAddress),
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
    const selectedAddr = direcciones.find(addr => addr.id === selectedAddress);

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
    message += `📍 ${selectedAddr?.apodo || 'Dirección'}\n`;
    message += `📍 ${selectedAddr?.calle} ${selectedAddr?.numero}\n`;
    message += `📍 ${selectedAddr?.comuna}, ${selectedAddr?.region}\n`;
    message += `📞 ${selectedAddr?.telefono}\n`;
    if (selectedAddr?.referencia) {
      message += `📝 ${selectedAddr.referencia}\n`;
    }
    message += `\n`;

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

            {direcciones.length === 0 ? (
              <Alert severity="warning" sx={{ mb: 2, borderRadius: '15px' }}>
                <Typography variant="body2" sx={{ mb: 1 }}>
                  No tienes direcciones guardadas
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={handleOpenDialogDireccion}
                  startIcon={<AddIcon />}
                  sx={{
                    borderColor: '#2e5a33',
                    color: '#2e5a33',
                    '&:hover': {
                      borderColor: '#1a3d1e',
                      bgcolor: 'rgba(46, 90, 51, 0.04)',
                    },
                  }}
                >
                  Agregar Dirección
                </Button>
              </Alert>
            ) : (
              <FormControl component="fieldset" fullWidth>
                <RadioGroup
                  value={selectedAddress}
                  onChange={(e) => setSelectedAddress(e.target.value)}
                >
                  {direcciones.map((address) => (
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
                                  {address.apodo || 'Sin nombre'}
                                </Typography>
                                {address.es_principal && (
                                  <Chip
                                    label="Predeterminada"
                                    size="small"
                                    sx={{ bgcolor: '#2e5a33', color: 'white' }}
                                  />
                                )}
                              </Box>
                              <Typography variant="body2" color="textSecondary" gutterBottom>
                                {address.calle} {address.numero}
                              </Typography>
                              <Typography variant="body2" color="textSecondary">
                                {address.comuna}, {address.region} - {address.telefono}
                              </Typography>
                              {address.referencia && (
                                <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5, fontStyle: 'italic' }}>
                                  📝 {address.referencia}
                                </Typography>
                              )}
                            </Box>
                          }
                        />
                      </CardContent>
                    </Card>
                  ))}
                </RadioGroup>

                {/* Botón para agregar otra dirección */}
                <Button
                  variant="outlined"
                  fullWidth
                  onClick={handleOpenDialogDireccion}
                  startIcon={<AddIcon />}
                  sx={{
                    mt: 2,
                    borderColor: '#2e5a33',
                    color: '#2e5a33',
                    borderStyle: 'dashed',
                    borderWidth: 2,
                    py: 1.5,
                    '&:hover': {
                      borderColor: '#1a3d1e',
                      bgcolor: 'rgba(46, 90, 51, 0.04)',
                      borderStyle: 'dashed',
                      borderWidth: 2,
                    },
                  }}
                >
                  Agregar otra dirección
                </Button>
              </FormControl>
            )}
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

                {loading ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                    <CircularProgress />
                  </Box>
                ) : metodosPago.length > 0 ? (
                  <Box sx={{ mb: 3 }}>
                    <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 'bold' }}>
                      Mis Métodos de Pago
                    </Typography>
                    <RadioGroup
                      value={selectedPaymentMethod}
                      onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                    >
                      {metodosPago.map((metodo) => (
                        <Card
                          key={metodo.id}
                          sx={{
                            mb: 2,
                            border: selectedPaymentMethod === metodo.id ? '2px solid #2e5a33' : '1px solid #e0e0e0',
                            borderRadius: '12px',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease',
                            '&:hover': {
                              boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                            },
                          }}
                          onClick={() => setSelectedPaymentMethod(metodo.id || '')}
                        >
                          <CardContent sx={{ display: 'flex', alignItems: 'center', py: 2 }}>
                            <FormControlLabel
                              value={metodo.id}
                              control={<Radio />}
                              label=""
                              sx={{ m: 0, mr: 2 }}
                            />
                            <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
                              {(metodo.tipo === 'tarjeta_credito' || metodo.tipo === 'tarjeta_debito') ? (
                                <>
                                  <CreditCardIcon sx={{ color: '#2e5a33', fontSize: 32 }} />
                                  <Box sx={{ flex: 1 }}>
                                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                                      {metodo.apodo || metodo.banco}
                                    </Typography>
                                    <Typography variant="body2" color="textSecondary">
                                      •••• {metodo.ultimos_digitos}
                                    </Typography>
                                  </Box>
                                </>
                              ) : metodo.tipo === 'google_pay' ? (
                                <>
                                  <AccountBalanceWalletIcon sx={{ color: '#4285F4', fontSize: 32 }} />
                                  <Box sx={{ flex: 1 }}>
                                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                                      Google Pay
                                    </Typography>
                                    <Typography variant="body2" color="textSecondary">
                                      {metodo.email_wallet}
                                    </Typography>
                                  </Box>
                                </>
                              ) : (
                                <>
                                  <PaymentIcon sx={{ color: '#009ee3', fontSize: 32 }} />
                                  <Box sx={{ flex: 1 }}>
                                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                                      MercadoPago
                                    </Typography>
                                    <Typography variant="body2" color="textSecondary">
                                      {metodo.email_wallet}
                                    </Typography>
                                  </Box>
                                </>
                              )}
                              {metodo.es_principal && (
                                <Chip
                                  label="Principal"
                                  size="small"
                                  sx={{
                                    bgcolor: '#2e5a33',
                                    color: 'white',
                                    fontWeight: 'bold',
                                  }}
                                />
                              )}
                            </Box>
                          </CardContent>
                        </Card>
                      ))}
                    </RadioGroup>

                    {/* Botón para agregar otro método de pago */}
                    <Button
                      variant="outlined"
                      fullWidth
                      onClick={() => navigate('/mi-cuenta/metodos-pago')}
                      sx={{
                        mt: 2,
                        borderColor: '#2e5a33',
                        color: '#2e5a33',
                        borderStyle: 'dashed',
                        borderWidth: 2,
                        py: 1.5,
                        '&:hover': {
                          borderColor: '#1a3d1e',
                          bgcolor: 'rgba(46, 90, 51, 0.04)',
                          borderStyle: 'dashed',
                          borderWidth: 2,
                        },
                      }}
                    >
                      + Agregar otro método de pago
                    </Button>

                    <Divider sx={{ my: 3 }} />
                    <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 'bold' }}>
                      O paga ahora con
                    </Typography>
                  </Box>
                ) : null}

                {/* Botón de MercadoPago */}
                <Box sx={{ mb: 2 }}>
                  <MercadoPagoButton
                    orderId={`ORD-${Date.now()}`}
                    amount={getTotalPrice()}
                    items={items}
                    disabled={false}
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
        const selectedAddr = direcciones.find(addr => addr.id === selectedAddress);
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
                {selectedAddr ? (
                  <>
                    <Typography variant="body2">{selectedAddr.apodo || 'Dirección'}</Typography>
                    <Typography variant="body2" color="textSecondary">
                      {selectedAddr.calle} {selectedAddr.numero}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {selectedAddr.comuna}, {selectedAddr.region}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {selectedAddr.telefono}
                    </Typography>
                    {selectedAddr.referencia && (
                      <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5, fontStyle: 'italic' }}>
                        📝 {selectedAddr.referencia}
                      </Typography>
                    )}
                  </>
                ) : (
                  <Typography variant="body2" color="error">
                    No se ha seleccionado una dirección
                  </Typography>
                )}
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
                
                {/* Si está en el paso de pago y seleccionó "online", no mostrar botón Continuar */}
                {!(activeStep === steps.length - 1 && paymentMethod === 'online') && (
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
                )}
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

      {/* Diálogo para agregar dirección */}
      <Dialog
        open={dialogDireccionOpen}
        onClose={handleCloseDialogDireccion}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            m: { xs: 2, sm: 6 },
            maxWidth: { xs: 'calc(100% - 32px)', sm: '900px' },
            borderRadius: { xs: '16px', sm: '20px' },
            boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
          }
        }}
      >
        <DialogTitle sx={{
          pb: 2,
          pt: 3,
          px: { xs: 2, sm: 6 },
          background: 'linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%)',
          color: 'white',
          borderTopLeftRadius: { xs: '16px', sm: '20px' },
          borderTopRightRadius: { xs: '16px', sm: '20px' },
        }}>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 'bold',
              fontSize: { xs: '1.25rem', sm: '1.5rem' }
            }}
          >
            Agregar Nueva Dirección
          </Typography>
        </DialogTitle>
        <DialogContent sx={{
          pt: 4,
          pb: 3,
          px: { xs: 2.5, sm: 3.5 },
          backgroundColor: '#fafbfc'
        }}>
          <Grid container spacing={3} sx={{ mt: 5 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Nombre de la dirección *"
                value={formDireccion.apodo}
                onChange={(e) => setFormDireccion({ ...formDireccion, apodo: e.target.value })}
                placeholder="Ej: Mi Casa, Oficina"
                sx={textFieldStyles}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Nombre de contacto"
                value={formDireccion.nombre_contacto}
                onChange={(e) => setFormDireccion({ ...formDireccion, nombre_contacto: e.target.value })}
                placeholder="Ej: Juan Pérez"
                sx={textFieldStyles}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Calle *"
                value={formDireccion.calle}
                onChange={(e) => setFormDireccion({ ...formDireccion, calle: e.target.value })}
                placeholder="Av. Las Condes"
                sx={textFieldStyles}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Número *"
                value={formDireccion.numero}
                onChange={(e) => setFormDireccion({ ...formDireccion, numero: e.target.value })}
                placeholder="1234"
                sx={textFieldStyles}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                select
                label="Región *"
                value={formDireccion.region}
                onChange={(e) => {
                  setFormDireccion({ ...formDireccion, region: e.target.value, comuna: '' });
                }}
                SelectProps={{ native: true }}
                InputLabelProps={{ shrink: true }}
                sx={textFieldStyles}
              >
                <option value="">Seleccione una región</option>
                {regiones.map((region) => (
                  <option key={region.id} value={region.nombre}>
                    {region.nombre}
                  </option>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                select
                label="Comuna *"
                value={formDireccion.comuna}
                onChange={(e) => setFormDireccion({ ...formDireccion, comuna: e.target.value })}
                SelectProps={{ native: true }}
                InputLabelProps={{ shrink: true }}
                disabled={!formDireccion.region}
                sx={textFieldStyles}
              >
                <option value="">Seleccione una comuna</option>
                {comunasFiltradas.map((comuna) => (
                  <option key={comuna.id} value={comuna.nombre}>
                    {comuna.nombre}
                  </option>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Ciudad *"
                value={formDireccion.ciudad}
                onChange={(e) => setFormDireccion({ ...formDireccion, ciudad: e.target.value })}
                placeholder="Ej: Santiago"
                sx={textFieldStyles}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Código Postal"
                value={formDireccion.codigo_postal}
                onChange={(e) => setFormDireccion({ ...formDireccion, codigo_postal: e.target.value })}
                placeholder="Ej: 7500000"
                sx={textFieldStyles}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Teléfono de contacto *"
                value={formDireccion.telefono}
                onChange={(e) => setFormDireccion({ ...formDireccion, telefono: e.target.value })}
                placeholder="+56 9 XXXX XXXX"
                helperText="Formato: +56 9 XXXX XXXX"
                sx={{
                  ...textFieldStyles,
                  '& .MuiFormHelperText-root': {
                    fontSize: { xs: '0.7rem', sm: '0.75rem' }
                  }
                }}
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Referencia o instrucciones de entrega"
                value={formDireccion.referencia}
                onChange={(e) => setFormDireccion({ ...formDireccion, referencia: e.target.value })}
                placeholder="Edificio color beige, portón negro, etc."
                multiline
                rows={2}
                sx={textFieldStyles}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{
          px: { xs: 2.5, sm: 3.5 },
          py: { xs: 2, sm: 2.5 },
          backgroundColor: '#fafbfc',
          gap: { xs: 1.5, sm: 2 },
          flexDirection: { xs: 'column', sm: 'row' },
          borderTop: '1px solid #e8e8e8'
        }}>
          <Button
            onClick={handleCloseDialogDireccion}
            fullWidth={true}
            sx={{
              borderRadius: { xs: '12px', sm: '12px' },
              px: { xs: 3, sm: 4 },
              py: { xs: 1.2, sm: 1.3 },
              fontSize: { xs: '0.9rem', sm: '1rem' },
              fontWeight: 600,
              color: '#555',
              backgroundColor: '#f0f0f0',
              border: '1.5px solid #e0e0e0',
              width: { xs: '100%', sm: 'auto' },
              minWidth: { sm: '140px' },
              transition: 'all 0.3s ease',
              '&:hover': {
                backgroundColor: '#e8e8e8',
                borderColor: '#d0d0d0',
                transform: 'translateY(-1px)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
              }
            }}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSaveDireccion}
            variant="contained"
            disabled={savingAddress}
            fullWidth={true}
            sx={{
              borderRadius: { xs: '12px', sm: '12px' },
              px: { xs: 3, sm: 4 },
              py: { xs: 1.2, sm: 1.3 },
              fontSize: { xs: '0.9rem', sm: '1rem' },
              fontWeight: 600,
              width: { xs: '100%', sm: 'auto' },
              minWidth: { sm: '140px' },
              background: 'linear-gradient(135deg, #2e5a33 0%, #3d7547 50%, #4a8c5a 100%)',
              boxShadow: '0 4px 14px rgba(46, 90, 51, 0.35)',
              transition: 'all 0.3s ease',
              '&:hover': {
                background: 'linear-gradient(135deg, #1a3d1e 0%, #2e5a33 50%, #3d7547 100%)',
                boxShadow: '0 6px 20px rgba(46, 90, 51, 0.45)',
                transform: 'translateY(-2px)',
              },
              '&:active': {
                transform: 'translateY(0px)',
                boxShadow: '0 2px 8px rgba(46, 90, 51, 0.3)',
              }
            }}
          >
            {savingAddress ? 'Guardando...' : 'Agregar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </CheckoutContainer>
  );
};

export default Checkout;