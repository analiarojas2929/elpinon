import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  IconButton,
  InputAdornment,
  Alert,
  Divider,
  Link,
  Paper,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  Visibility,
  VisibilityOff,
  Email,
  Lock,
  Person,
  Phone,
  Google,
  Facebook,
  Close,
  BadgeOutlined,
} from '@mui/icons-material';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../../context/AuthContext';
import { validateEmail, validateTelefonoChileno, validateRUT, formatRUT } from '../../utils/validations';

// Reutilizar los estilos del LoginModal
const RegisterContainer = styled(Paper)({
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.6)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
  backdropFilter: 'blur(5px)',
});

const RegisterCard = styled(Card)({
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  borderRadius: '20px',
  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
  maxWidth: '500px',
  width: '90%',
  maxHeight: '90vh',
  overflowY: 'auto',
  position: 'relative',
});

const LogoContainer = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  marginBottom: '30px',
  position: 'relative',
  top: '-20px',
});

const LogoImage = styled('img')({
  width: '80px',
  height: '80px',
  borderRadius: '50%',
  border: '3px solid #2e5a33',
  backgroundColor: '#fff',
  padding: '3px',
  boxShadow: '0 4px 15px rgba(46, 90, 51, 0.3)',
});

const StyledTextField = styled(TextField)({
  marginBottom: '20px',
  '& .MuiOutlinedInput-root': {
    borderRadius: '12px',
    backgroundColor: '#fafafa',
    '& fieldset': {
      borderColor: '#e0e0e0',
    },
    '&:hover fieldset': {
      borderColor: '#2e5a33',
    },
    '&.Mui-focused fieldset': {
      borderColor: '#2e5a33',
    },
  },
});

const RegisterButton = styled(Button)({
  background: 'linear-gradient(135deg, #2e5a33 0%, #3d7342 100%)',
  borderRadius: '12px',
  padding: '12px',
  fontSize: '16px',
  fontWeight: 600,
  textTransform: 'none',
  boxShadow: '0 4px 15px rgba(46, 90, 51, 0.3)',
  '&:hover': {
    background: 'linear-gradient(135deg, #3d7342 0%, #2e5a33 100%)',
    transform: 'translateY(-2px)',
    boxShadow: '0 6px 20px rgba(46, 90, 51, 0.4)',
  },
});

const SocialButton = styled(Button)({
  borderRadius: '12px',
  padding: '10px',
  textTransform: 'none',
  fontWeight: 500,
  border: '2px solid #e0e0e0',
  backgroundColor: '#fff',
  '&:hover': {
    backgroundColor: '#f5f5f5',
    transform: 'translateY(-1px)',
  },
});

const CloseButton = styled(IconButton)({
  position: 'absolute',
  top: '15px',
  right: '15px',
  color: '#666',
  '&:hover': {
    color: '#2e5a33',
    backgroundColor: 'rgba(46, 90, 51, 0.1)',
  },
});

interface RegisterModalProps {
  open: boolean;
  onClose: () => void;
  onSwitchToLogin: () => void;
}

const RegisterModal: React.FC<RegisterModalProps> = ({ open, onClose, onSwitchToLogin }) => {
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    email: '',
    telefono: '+56 ',
    rut: '',
    password: '',
    confirmPassword: '',
  });
  
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const { register, loginWithGoogle } = useAuth();

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    // Para el campo teléfono, asegurar que siempre empiece con +56
    if (field === 'telefono') {
      if (!value.startsWith('+56')) {
        value = '+56 ' + value.replace(/^\+?56\s?/, '');
      }
      // Evitar que se borre el prefijo +56
      if (value.length < 4) {
        value = '+56 ';
      }
    }
    
    // Para el campo RUT, formatear automáticamente
    if (field === 'rut') {
      value = formatRUT(value);
    }
    
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Limpiar error del campo al escribir
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
    
    // Validación en tiempo real para confirmación de contraseña
    if (field === 'confirmPassword') {
      if (value && formData.password && value !== formData.password) {
        setErrors(prev => ({
          ...prev,
          confirmPassword: 'Las contraseñas no coinciden'
        }));
      } else {
        setErrors(prev => ({
          ...prev,
          confirmPassword: ''
        }));
      }
    }
    
    // Validación en tiempo real cuando se cambia la contraseña principal
    if (field === 'password') {
      if (formData.confirmPassword && value !== formData.confirmPassword) {
        setErrors(prev => ({
          ...prev,
          confirmPassword: 'Las contraseñas no coinciden'
        }));
      } else if (formData.confirmPassword && value === formData.confirmPassword) {
        setErrors(prev => ({
          ...prev,
          confirmPassword: ''
        }));
      }
    }
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    // Validar nombre
    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es requerido';
    }

    // Validar apellido
    if (!formData.apellido.trim()) {
      newErrors.apellido = 'El apellido es requerido';
    }

    // Validar email
    const emailError = validateEmail(formData.email);
    if (emailError) {
      newErrors.email = emailError;
    }

    // Validar teléfono
    const phoneError = validateTelefonoChileno(formData.telefono);
    if (phoneError) {
      newErrors.telefono = phoneError;
    }

    // Validar RUT
    if (!formData.rut.trim()) {
      newErrors.rut = 'El RUT es requerido';
    } else if (!validateRUT(formData.rut)) {
      newErrors.rut = 'RUT inválido';
    }

    // Validar contraseña
    if (!formData.password) {
      newErrors.password = 'La contraseña es requerida';
    } else if (formData.password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
    }

    // Validar confirmación de contraseña
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Debes confirmar tu contraseña';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      // Registrar con el backend de Django
      await register({
        username: formData.email, // Usar email como username
        email: formData.email,
        password: formData.password,
        password2: formData.confirmPassword, // Corregido: usar confirmPassword
        first_name: formData.nombre,
        last_name: formData.apellido,
        telefono: formData.telefono,
        rut: formData.rut, // Agregar RUT
        rol: 'cliente',
      });
      onClose();
    } catch (err: any) {
      const errorMessage = err.message || 'Error al crear la cuenta';
      setErrors({ general: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    setLoading(true);
    setErrors({});
    
    try {
      if (credentialResponse.credential) {
        await loginWithGoogle(credentialResponse.credential);
        onClose();
      } else {
        setErrors({ general: 'No se recibió el token de Google' });
      }
    } catch (err: any) {
      const errorMessage = err.message || 'Error al registrar con Google';
      setErrors({ general: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setErrors({ general: 'Error al registrar con Google. Por favor intenta de nuevo.' });
  };

  if (!open) return null;

  return (
    <RegisterContainer onClick={(e) => e.target === e.currentTarget && onClose()}>
      <RegisterCard>
        <CloseButton onClick={onClose}>
          <Close />
        </CloseButton>
        
        <CardContent sx={{ padding: '40px', paddingTop: '30px' }}>
          <LogoContainer>
            <LogoImage
              src="/assets/logos/logo-el-pinon-nuevo.png"
              alt="El Piñón - Hacienda Las Araucarias"
            />
            <Typography
              variant="h4"
              component="h2"
              sx={{
                color: '#2e5a33',
                fontFamily: "'Playfair Display', serif",
                fontWeight: 700,
                marginTop: '15px',
                textAlign: 'center',
              }}
            >
              Crear Cuenta
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: '#666',
                textAlign: 'center',
                marginTop: '5px',
              }}
            >
              Únete a la familia El Piñón
            </Typography>
          </LogoContainer>

          {errors.general && (
            <Alert severity="error" sx={{ marginBottom: '20px', borderRadius: '12px' }}>
              {errors.general}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <StyledTextField
                fullWidth
                label="Nombre"
                value={formData.nombre}
                onChange={(e) => handleInputChange('nombre', e.target.value)}
                error={!!errors.nombre}
                helperText={errors.nombre}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Person sx={{ color: '#666' }} />
                    </InputAdornment>
                  ),
                }}
              />
              <StyledTextField
                fullWidth
                label="Apellido"
                value={formData.apellido}
                onChange={(e) => handleInputChange('apellido', e.target.value)}
                error={!!errors.apellido}
                helperText={errors.apellido}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Person sx={{ color: '#666' }} />
                    </InputAdornment>
                  ),
                }}
              />
            </Box>

            <StyledTextField
              fullWidth
              type="email"
              label="Correo electrónico"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              error={!!errors.email}
              helperText={errors.email}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Email sx={{ color: '#666' }} />
                  </InputAdornment>
                ),
              }}
            />

            <StyledTextField
              fullWidth
              label="Teléfono"
              placeholder="+56 9 1234 5678"
              value={formData.telefono}
              onChange={(e) => handleInputChange('telefono', e.target.value)}
              error={!!errors.telefono}
              helperText={errors.telefono}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Phone sx={{ color: '#666' }} />
                  </InputAdornment>
                ),
              }}
            />

            <StyledTextField
              fullWidth
              label="RUT"
              placeholder="12.345.678-9"
              value={formData.rut}
              onChange={(e) => handleInputChange('rut', e.target.value)}
              error={!!errors.rut}
              helperText={errors.rut}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <BadgeOutlined sx={{ color: '#666' }} />
                  </InputAdornment>
                ),
              }}
            />

            <StyledTextField
              fullWidth
              type={showPassword ? 'text' : 'password'}
              label="Contraseña"
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              error={!!errors.password}
              helperText={errors.password}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock sx={{ color: '#666' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <StyledTextField
              fullWidth
              type={showConfirmPassword ? 'text' : 'password'}
              label="Confirmar contraseña"
              value={formData.confirmPassword}
              onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
              error={!!errors.confirmPassword}
              helperText={errors.confirmPassword}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock sx={{ color: '#666' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      edge="end"
                    >
                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <RegisterButton
              type="submit"
              fullWidth
              variant="contained"
              disabled={loading}
              sx={{ marginBottom: '20px' }}
            >
              {loading ? 'Creando cuenta...' : 'Crear Cuenta'}
            </RegisterButton>
          </form>

          <Divider sx={{ marginBottom: '20px', color: '#ccc' }}>
            <Typography variant="body2" color="textSecondary">
              o regístrate con
            </Typography>
          </Divider>

          <Box sx={{ 
            display: 'flex', 
            flexDirection: 'column',
            gap: '12px', 
            marginBottom: '20px',
            '& .nsm7Bb-HzV7m-LgbsSe': {
              width: '100% !important',
              justifyContent: 'center !important'
            }
          }}>
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              theme="outline"
              size="large"
              text="signup_with"
              shape="rectangular"
              width="400"
              logo_alignment="left"
            />
            <SocialButton
              fullWidth
              startIcon={<Facebook />}
              disabled={true}
            >
              Facebook
            </SocialButton>
          </Box>

          <Box
            sx={{
              textAlign: 'center',
              paddingTop: '20px',
              borderTop: '1px solid #e0e0e0',
              color: '#666',
              fontSize: '14px',
            }}
          >
            ¿Ya tienes cuenta?{' '}
            <Link
              href="#"
              onClick={(e) => {
                e.preventDefault();
                onSwitchToLogin();
              }}
              sx={{
                color: '#2e5a33',
                fontWeight: 600,
                textDecoration: 'none',
                '&:hover': {
                  textDecoration: 'underline',
                },
              }}
            >
              Inicia sesión aquí
            </Link>
          </Box>
        </CardContent>
      </RegisterCard>
    </RegisterContainer>
  );
};

export default RegisterModal;