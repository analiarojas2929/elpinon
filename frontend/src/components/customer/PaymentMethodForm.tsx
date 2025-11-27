import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Checkbox,
  Alert,
  Grid,
  InputAdornment,
  IconButton,
} from '@mui/material';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import {
  createMetodoPago,
  MetodoPagoFormData,
  MetodoPago,
} from '../../services/metodosPago';

// Función para validar número de tarjeta usando algoritmo de Luhn
const validateCardNumber = (cardNumber: string): boolean => {
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let isEven = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
};

// Función para validar fecha de expiración
const validateExpirationDate = (expDate: string): boolean => {
  const match = expDate.match(/^(\d{2})\/(\d{2})$/);
  if (!match) return false;

  const month = parseInt(match[1], 10);
  const year = parseInt('20' + match[2], 10);

  if (month < 1 || month > 12) return false;

  const now = new Date();
  const expiry = new Date(year, month - 1);
  const current = new Date(now.getFullYear(), now.getMonth());

  return expiry >= current;
};

// Función para validar CVV
const validateCVV = (cvv: string, cardType: string): boolean => {
  const digits = cvv.replace(/\D/g, '');
  if (cardType.toLowerCase() === 'amex') {
    return digits.length === 4;
  }
  return digits.length === 3;
};

// Función para detectar tipo de tarjeta
const detectCardType = (cardNumber: string): string => {
  const digits = cardNumber.replace(/\D/g, '');

  if (/^4/.test(digits)) return 'Visa';
  if (/^5[1-5]/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^6(?:011|5)/.test(digits)) return 'Discover';

  return 'Desconocida';
};

interface PaymentMethodFormProps {
  open: boolean;
  onClose: () => void;
  userId: number; // Cambiar a number para Django
  onSuccess?: (newCard: MetodoPago) => void;
}

const PaymentMethodForm: React.FC<PaymentMethodFormProps> = ({
  open,
  onClose,
  userId,
  onSuccess,
}) => {
  const [formData, setFormData] = useState<MetodoPagoFormData>({
    tipo: 'tarjeta_credito',
    apodo: '',
    banco: '',
    ultimos_digitos: '',
    titular: '',
    mes_expiracion: '',
    anio_expiracion: '',
    es_principal: false,
  });

  const [numeroTarjeta, setNumeroTarjeta] = useState(''); // Para el input temporal
  const [cvv, setCvv] = useState(''); // Para el input temporal
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [cardType, setCardType] = useState('');

  const handleCardNumberChange = (value: string) => {
    // Formatear número de tarjeta con espacios cada 4 dígitos
    const cleaned = value.replace(/\s/g, '');
    const formatted = cleaned.match(/.{1,4}/g)?.join(' ') || cleaned;
    
    setNumeroTarjeta(formatted);
    
    // Guardar últimos 4 dígitos en formData
    if (cleaned.length >= 4) {
      setFormData({ 
        ...formData, 
        ultimos_digitos: cleaned.slice(-4) 
      });
    }
    
    // Detectar tipo de tarjeta
    if (cleaned.length >= 4) {
      const type = detectCardType(cleaned);
      setCardType(type);
    } else {
      setCardType('');
    }

    // Validar
    if (cleaned.length >= 13) {
      if (!validateCardNumber(cleaned)) {
        setErrors({ ...errors, numero_tarjeta: 'Número de tarjeta inválido' });
      } else {
        const newErrors = { ...errors };
        delete newErrors.numero_tarjeta;
        setErrors(newErrors);
      }
    }
  };

  const handleExpirationChange = (value: string) => {
    // Auto-formatear MM/YY
    let formatted = value.replace(/\D/g, '');
    if (formatted.length >= 2) {
      formatted = formatted.slice(0, 2) + '/' + formatted.slice(2, 4);
    }
    
    // Extraer mes y año para Django
    if (formatted.length === 5) {
      const [mes, anio] = formatted.split('/');
      setFormData({ 
        ...formData, 
        mes_expiracion: mes,
        anio_expiracion: '20' + anio // Convertir YY a YYYY
      });

      if (!validateExpirationDate(formatted)) {
        setErrors({ ...errors, fecha_expiracion: 'Fecha expirada o inválida' });
      } else {
        const newErrors = { ...errors };
        delete newErrors.fecha_expiracion;
        setErrors(newErrors);
      }
    }
  };

  const handleCVVChange = (value: string) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 4);
    setCvv(cleaned);

    if (cleaned.length >= 3) {
      if (!validateCVV(cleaned, cardType)) {
        setErrors({ ...errors, cvv: 'CVV inválido' });
      } else {
        const newErrors = { ...errors };
        delete newErrors.cvv;
        setErrors(newErrors);
      }
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    const cleanedCard = numeroTarjeta.replace(/\s/g, '');
    if (!cleanedCard) {
      newErrors.numero_tarjeta = 'Número de tarjeta requerido';
    } else if (!validateCardNumber(cleanedCard)) {
      newErrors.numero_tarjeta = 'Número de tarjeta inválido';
    }

    if (!formData.titular || !formData.titular.trim()) {
      newErrors.titular = 'Nombre del titular requerido';
    }

    if (!formData.mes_expiracion || !formData.anio_expiracion) {
      newErrors.fecha_expiracion = 'Fecha de expiración requerida';
    } else {
      const formattedDate = `${formData.mes_expiracion}/${formData.anio_expiracion.slice(-2)}`;
      if (!validateExpirationDate(formattedDate)) {
        newErrors.fecha_expiracion = 'Fecha expirada o inválida';
      }
    }

    if (!cvv) {
      newErrors.cvv = 'CVV requerido';
    } else if (!validateCVV(cvv, cardType)) {
      newErrors.cvv = 'CVV inválido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const newCard = await createMetodoPago(formData);
      
      // Resetear formulario
      setFormData({
        tipo: 'tarjeta_credito',
        apodo: '',
        banco: '',
        ultimos_digitos: '',
        titular: '',
        mes_expiracion: '',
        anio_expiracion: '',
        es_principal: false,
      });
      setNumeroTarjeta('');
      setCvv('');
      setCardType('');
      
      if (onSuccess) {
        onSuccess(newCard);
      }
      
      onClose();
    } catch (error) {
      console.error('Error guardando tarjeta:', error);
      setErrors({ ...errors, submit: 'Error al guardar la tarjeta. Intenta nuevamente.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="sm" 
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '20px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
        }
      }}
    >
      <DialogTitle sx={{ 
        fontWeight: 'bold', 
        fontSize: '1.5rem',
        pb: 1,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
      }}>
        <CreditCardIcon sx={{ color: '#2e5a33' }} />
        Agregar Tarjeta
      </DialogTitle>

      <DialogContent>
        {errors.submit && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {errors.submit}
          </Alert>
        )}

        <Box sx={{ mt: 2 }}>
          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel>Tipo de Tarjeta</InputLabel>
            <Select
              value={formData.tipo}
              label="Tipo de Tarjeta"
              onChange={(e) => setFormData({ ...formData, tipo: e.target.value as any })}
            >
              <MenuItem value="tarjeta_credito">Tarjeta de Crédito</MenuItem>
              <MenuItem value="tarjeta_debito">Tarjeta de Débito</MenuItem>
            </Select>
          </FormControl>

          <TextField
            fullWidth
            label="Número de Tarjeta"
            value={numeroTarjeta}
            onChange={(e) => handleCardNumberChange(e.target.value)}
            error={!!errors.numero_tarjeta}
            helperText={errors.numero_tarjeta || cardType}
            placeholder="1234 5678 9012 3456"
            inputProps={{ maxLength: 23 }}
            sx={{ mb: 3 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <CreditCardIcon color={cardType ? 'primary' : 'disabled'} />
                </InputAdornment>
              ),
            }}
          />

          <TextField
            fullWidth
            label="Nombre del Titular"
            value={formData.titular || ''}
            onChange={(e) => setFormData({ ...formData, titular: e.target.value.toUpperCase() })}
            error={!!errors.titular}
            helperText={errors.titular || 'Como aparece en la tarjeta'}
            placeholder="JUAN PEREZ"
            sx={{ mb: 3 }}
          />

          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 6 }}>
              <TextField
                fullWidth
                label="Fecha de Expiración"
                value={formData.mes_expiracion && formData.anio_expiracion 
                  ? `${formData.mes_expiracion}/${formData.anio_expiracion.slice(-2)}` 
                  : ''}
                onChange={(e) => handleExpirationChange(e.target.value)}
                error={!!errors.fecha_expiracion}
                helperText={errors.fecha_expiracion}
                placeholder="MM/YY"
                inputProps={{ maxLength: 5 }}
              />
            </Grid>
            <Grid size={{ xs: 6 }}>
              <TextField
                fullWidth
                label="CVV"
                type="password"
                value={cvv}
                onChange={(e) => handleCVVChange(e.target.value)}
                error={!!errors.cvv}
                helperText={errors.cvv || '3-4 dígitos'}
                placeholder="123"
                inputProps={{ maxLength: 4 }}
              />
            </Grid>
          </Grid>

          <TextField
            fullWidth
            label="Apodo (Opcional)"
            value={formData.apodo || ''}
            onChange={(e) => setFormData({ ...formData, apodo: e.target.value })}
            placeholder="Mi tarjeta principal"
            sx={{ mb: 3 }}
          />

          <TextField
            fullWidth
            label="Banco (Opcional)"
            value={formData.banco || ''}
            onChange={(e) => setFormData({ ...formData, banco: e.target.value })}
            placeholder="Banco de Chile"
            sx={{ mb: 2 }}
          />

          <FormControlLabel
            control={
              <Checkbox
                checked={formData.es_principal || false}
                onChange={(e) => setFormData({ ...formData, es_principal: e.target.checked })}
              />
            }
            label="Establecer como método de pago principal"
          />

          <Alert severity="info" sx={{ mt: 2 }}>
            Tu información está segura. Solo se guardarán los últimos 4 dígitos de tu tarjeta.
          </Alert>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={loading}
          sx={{
            background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
            '&:hover': {
              background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
            },
          }}
        >
          {loading ? 'Guardando...' : 'Guardar Tarjeta'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PaymentMethodForm;
