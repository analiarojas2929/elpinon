import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Chip,
  Alert,
  Snackbar,
  Avatar,
  Grid,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import StarIcon from '@mui/icons-material/Star';
import SecurityIcon from '@mui/icons-material/Security';
import { useCart } from '../../context/CartContext';
import { formatPrice } from '../../services';

const PaymentCard = styled(Card)({
  borderRadius: '15px',
  boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
  border: '1px solid rgba(46, 90, 51, 0.1)',
  transition: 'all 0.3s ease',
  cursor: 'pointer',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(0,0,0,0.12)',
  },
});

const AddPaymentCard = styled(Card)({
  borderRadius: '15px',
  border: '2px dashed #2e5a33',
  backgroundColor: 'rgba(46, 90, 51, 0.02)',
  cursor: 'pointer',
  transition: 'all 0.3s ease',
  '&:hover': {
    backgroundColor: 'rgba(46, 90, 51, 0.05)',
    borderColor: '#1a3d1e',
  },
});

const MercadoPagoCard = styled(Card)({
  background: 'linear-gradient(135deg, #00a8ff 0%, #0097e6 100%)',
  color: 'white',
  borderRadius: '20px',
  boxShadow: '0 8px 30px rgba(0,168,255,0.3)',
});

interface PaymentMethod {
  id: string;
  tipo: 'tarjeta' | 'mercadopago' | 'transferencia';
  nombre: string;
  numeroTarjeta?: string; // Solo últimos 4 dígitos
  fechaVencimiento?: string;
  titular?: string;
  predeterminado: boolean;
  activo: boolean;
}

// Métodos de pago de ejemplo
const initialPayments: PaymentMethod[] = [
  {
    id: 'mp1',
    tipo: 'mercadopago',
    nombre: 'MercadoPago Principal',
    predeterminado: true,
    activo: true,
  },
  {
    id: '1',
    tipo: 'tarjeta',
    nombre: 'Tarjeta Visa',
    numeroTarjeta: '4532',
    fechaVencimiento: '12/26',
    titular: 'Juan Pérez González',
    predeterminado: false,
    activo: true,
  },
];

const getPaymentIcon = (tipo: PaymentMethod['tipo']) => {
  switch (tipo) {
    case 'tarjeta': return <CreditCardIcon />;
    case 'mercadopago': return <AccountBalanceWalletIcon />;
    case 'transferencia': return <AccountBalanceIcon />;
    default: return <CreditCardIcon />;
  }
};

const getCardBrand = (numero: string) => {
  if (numero.startsWith('4')) return 'Visa';
  if (numero.startsWith('5')) return 'MasterCard';
  return 'Tarjeta';
};

const CustomerPayments: React.FC = () => {
  const [payments, setPayments] = useState<PaymentMethod[]>(initialPayments);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [paymentType, setPaymentType] = useState<'tarjeta' | 'mercadopago'>('tarjeta');
  const [checkoutDialogOpen, setCheckoutDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    nombre: '',
    numeroTarjeta: '',
    fechaVencimiento: '',
    cvv: '',
    titular: '',
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info'
  });

  const { items, getTotalPrice, clearCart } = useCart();

  const handleAddPayment = (tipo: 'tarjeta' | 'mercadopago') => {
    setPaymentType(tipo);
    if (tipo === 'mercadopago') {
      // Simular conexión con MercadoPago
      handleMercadoPagoSetup();
    } else {
      setDialogOpen(true);
    }
  };

  const handleMercadoPagoSetup = async () => {
    // Simular proceso de setup de MercadoPago
    setSnackbar({
      open: true,
      message: 'Redirigiendo a MercadoPago para configurar tu cuenta...',
      severity: 'info'
    });

    // Simular delay de redirección
    setTimeout(() => {
      const newPayment: PaymentMethod = {
        id: Date.now().toString(),
        tipo: 'mercadopago',
        nombre: 'MercadoPago Secundaria',
        predeterminado: false,
        activo: true,
      };
      setPayments(prev => [...prev, newPayment]);
      setSnackbar({
        open: true,
        message: 'Cuenta de MercadoPago conectada exitosamente',
        severity: 'success'
      });
    }, 2000);
  };

  const handleSaveCard = () => {
    if (!formData.numeroTarjeta || !formData.fechaVencimiento || !formData.cvv || !formData.titular) {
      setSnackbar({
        open: true,
        message: 'Por favor completa todos los campos',
        severity: 'error'
      });
      return;
    }

    const newPayment: PaymentMethod = {
      id: Date.now().toString(),
      tipo: 'tarjeta',
      nombre: `Tarjeta ${getCardBrand(formData.numeroTarjeta)}`,
      numeroTarjeta: formData.numeroTarjeta.slice(-4),
      fechaVencimiento: formData.fechaVencimiento,
      titular: formData.titular,
      predeterminado: payments.length === 0,
      activo: true,
    };

    setPayments(prev => [...prev, newPayment]);
    setDialogOpen(false);
    setFormData({
      nombre: '',
      numeroTarjeta: '',
      fechaVencimiento: '',
      cvv: '',
      titular: '',
    });
    setSnackbar({
      open: true,
      message: 'Tarjeta agregada exitosamente',
      severity: 'success'
    });
  };

  const handleSetDefault = (paymentId: string) => {
    setPayments(prev => prev.map(payment => ({
      ...payment,
      predeterminado: payment.id === paymentId
    })));
    setSnackbar({
      open: true,
      message: 'Método de pago predeterminado actualizado',
      severity: 'success'
    });
  };

  const handleDelete = (paymentId: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar este método de pago?')) {
      setPayments(prev => prev.filter(payment => payment.id !== paymentId));
      setSnackbar({
        open: true,
        message: 'Método de pago eliminado',
        severity: 'success'
      });
    }
  };

  const handleMercadoPagoCheckout = async () => {
    if (items.length === 0) {
      setSnackbar({
        open: true,
        message: 'No tienes productos en tu carrito',
        severity: 'warning'
      });
      return;
    }

    setSnackbar({
      open: true,
      message: 'Procesando pago con MercadoPago...',
      severity: 'info'
    });

    // Simular proceso de pago
    setTimeout(() => {
      setSnackbar({
        open: true,
        message: `¡Pago exitoso! Total: ${formatPrice(getTotalPrice())}`,
        severity: 'success'
      });
      clearCart();
      setCheckoutDialogOpen(false);
    }, 3000);
  };

  const handleChange = (field: keyof typeof formData) => (event: React.ChangeEvent<HTMLInputElement>) => {
    let value = event.target.value;
    
    // Formateo automático para número de tarjeta
    if (field === 'numeroTarjeta') {
      value = value.replace(/\D/g, '').replace(/(\d{4})(?=\d)/g, '$1 ').trim();
      if (value.length > 19) value = value.substring(0, 19);
    }
    
    // Formateo automático para fecha de vencimiento
    if (field === 'fechaVencimiento') {
      value = value.replace(/\D/g, '');
      if (value.length >= 2) value = value.substring(0, 2) + '/' + value.substring(2, 4);
      if (value.length > 5) value = value.substring(0, 5);
    }
    
    // Solo números para CVV
    if (field === 'cvv') {
      value = value.replace(/\D/g, '');
      if (value.length > 4) value = value.substring(0, 4);
    }

    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#2e5a33' }}>
          Métodos de Pago
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<AccountBalanceWalletIcon />}
            onClick={() => handleAddPayment('mercadopago')}
            sx={{
              borderColor: '#00a8ff',
              color: '#00a8ff',
              '&:hover': {
                borderColor: '#0097e6',
                backgroundColor: 'rgba(0, 168, 255, 0.04)',
              },
            }}
          >
            Conectar MercadoPago
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleAddPayment('tarjeta')}
            sx={{
              background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
              '&:hover': {
                background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
              },
            }}
          >
            Agregar Tarjeta
          </Button>
        </Box>
      </Box>

      {/* MercadoPago Integration Card */}
      {items.length > 0 && (
        <MercadoPagoCard sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Avatar sx={{ bgcolor: 'white', color: '#00a8ff' }}>
                  <AccountBalanceWalletIcon />
                </Avatar>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                    Pago Rápido con MercadoPago
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    {items.length} producto{items.length !== 1 ? 's' : ''} en tu carrito
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                  {formatPrice(getTotalPrice())}
                </Typography>
                <Button
                  variant="contained"
                  onClick={() => setCheckoutDialogOpen(true)}
                  sx={{
                    mt: 1,
                    bgcolor: 'white',
                    color: '#00a8ff',
                    '&:hover': {
                      bgcolor: '#f8f9fa',
                    },
                  }}
                >
                  Pagar Ahora
                </Button>
              </Box>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, opacity: 0.8 }}>
              <SecurityIcon fontSize="small" />
              <Typography variant="body2">
                Pago seguro y protegido por MercadoPago
              </Typography>
            </Box>
          </CardContent>
        </MercadoPagoCard>
      )}

      <Grid container spacing={3}>
        {payments.map((payment) => (
          <Grid size={{ xs: 12, md: 6 }} key={payment.id}>
            <PaymentCard>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Avatar sx={{ bgcolor: payment.tipo === 'mercadopago' ? '#00a8ff' : '#2e5a33' }}>
                      {getPaymentIcon(payment.tipo)}
                    </Avatar>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                        {payment.nombre}
                      </Typography>
                      {payment.numeroTarjeta && (
                        <Typography variant="body2" color="textSecondary">
                          •••• •••• •••• {payment.numeroTarjeta}
                        </Typography>
                      )}
                    </Box>
                    {payment.predeterminado && (
                      <Chip
                        icon={<StarIcon />}
                        label="Predeterminado"
                        size="small"
                        sx={{ bgcolor: '#2e5a33', color: 'white', ml: 1 }}
                      />
                    )}
                  </Box>
                  <Box>
                    {payment.tipo !== 'mercadopago' && (
                      <IconButton
                        size="small"
                        sx={{ color: '#f44336' }}
                        onClick={() => handleDelete(payment.id)}
                      >
                        <DeleteIcon />
                      </IconButton>
                    )}
                  </Box>
                </Box>

                {payment.titular && (
                  <Typography variant="body2" color="textSecondary" gutterBottom>
                    {payment.titular}
                  </Typography>
                )}

                {payment.fechaVencimiento && (
                  <Typography variant="body2" color="textSecondary" gutterBottom>
                    Vence: {payment.fechaVencimiento}
                  </Typography>
                )}

                {payment.tipo === 'mercadopago' && (
                  <Box sx={{ mt: 2 }}>
                    <Chip
                      label="Cuenta Verificada"
                      size="small"
                      icon={<SecurityIcon />}
                      sx={{ bgcolor: '#e8f5e8', color: '#2e7d32' }}
                    />
                  </Box>
                )}

                {!payment.predeterminado && (
                  <Button
                    size="small"
                    onClick={() => handleSetDefault(payment.id)}
                    sx={{ mt: 2, color: '#2e5a33' }}
                  >
                    Establecer como predeterminado
                  </Button>
                )}
              </CardContent>
            </PaymentCard>
          </Grid>
        ))}

        {/* Card para agregar método de pago */}
        <Grid size={{ xs: 12, md: 6 }}>
          <AddPaymentCard onClick={() => handleAddPayment('tarjeta')}>
            <CardContent sx={{ 
              p: 4, 
              textAlign: 'center',
              minHeight: '200px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center'
            }}>
              <AddIcon sx={{ fontSize: 48, color: '#2e5a33', mb: 2 }} />
              <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#2e5a33', mb: 1 }}>
                Agregar Método de Pago
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Añade una tarjeta o conecta MercadoPago
              </Typography>
            </CardContent>
          </AddPaymentCard>
        </Grid>
      </Grid>

      {/* Dialog para agregar tarjeta */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Agregar Nueva Tarjeta</DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Número de tarjeta *"
                value={formData.numeroTarjeta}
                onChange={handleChange('numeroTarjeta')}
                placeholder="1234 5678 9012 3456"
              />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField
                fullWidth
                label="Fecha vencimiento *"
                value={formData.fechaVencimiento}
                onChange={handleChange('fechaVencimiento')}
                placeholder="MM/YY"
              />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField
                fullWidth
                label="CVV *"
                value={formData.cvv}
                onChange={handleChange('cvv')}
                placeholder="123"
                type="password"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Nombre del titular *"
                value={formData.titular}
                onChange={handleChange('titular')}
                placeholder="Como aparece en la tarjeta"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSaveCard}
            variant="contained"
            sx={{
              background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
              '&:hover': {
                background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
              },
            }}
          >
            Agregar Tarjeta
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog de checkout MercadoPago */}
      <Dialog
        open={checkoutDialogOpen}
        onClose={() => setCheckoutDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Completar Pago con MercadoPago</DialogTitle>
        <DialogContent>
          <Box sx={{ textAlign: 'center', py: 3 }}>
            <Avatar sx={{ mx: 'auto', mb: 2, bgcolor: '#00a8ff', width: 60, height: 60 }}>
              <AccountBalanceWalletIcon sx={{ fontSize: 30 }} />
            </Avatar>
            <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 1 }}>
              {formatPrice(getTotalPrice())}
            </Typography>
            <Typography variant="body1" color="textSecondary" gutterBottom>
              {items.length} producto{items.length !== 1 ? 's' : ''} en tu carrito
            </Typography>
            <Typography variant="body2" sx={{ mt: 2, p: 2, bgcolor: '#f8f9fa', borderRadius: '10px' }}>
              Serás redirigido a MercadoPago para completar el pago de forma segura
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCheckoutDialogOpen(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleMercadoPagoCheckout}
            variant="contained"
            sx={{
              background: 'linear-gradient(45deg, #00a8ff, #0097e6)',
              '&:hover': {
                background: 'linear-gradient(45deg, #0097e6, #00a8ff)',
              },
            }}
          >
            Pagar con MercadoPago
          </Button>
        </DialogActions>
      </Dialog>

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
    </Box>
  );
};

export default CustomerPayments;
