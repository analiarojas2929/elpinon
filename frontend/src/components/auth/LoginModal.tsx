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
  Google,
  Facebook,
  Close,
} from '@mui/icons-material';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../../context/AuthContext';

// Styled Components
const LoginContainer = styled(Paper)({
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

const LoginCard = styled(Card)({
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  borderRadius: '20px',
  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.3)',
  maxWidth: '450px',
  width: '90%',
  position: 'relative',
  overflow: 'visible',
});

const LogoContainer = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  marginBottom: '30px',
  position: 'relative',
  top: '-30px',
});

const LogoImage = styled('img')({
  width: '100px',
  height: '100px',
  borderRadius: '50%',
  border: '4px solid #2e5a33',
  backgroundColor: '#fff',
  padding: '5px',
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

const LoginButton = styled(Button)({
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

const GoogleButton = styled(Button)({
  borderRadius: '12px',
  padding: '12px 24px',
  textTransform: 'none',
  fontWeight: 500,
  fontSize: '15px',
  border: '2px solid #e0e0e0',
  backgroundColor: '#fff',
  color: '#444',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '12px',
  transition: 'all 0.3s ease',
  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
  '&:hover': {
    backgroundColor: '#f8f9fa',
    borderColor: '#4285f4',
    transform: 'translateY(-2px)',
    boxShadow: '0 4px 12px rgba(66, 133, 244, 0.25)',
  },
  '&:active': {
    transform: 'translateY(0)',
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

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
  onSwitchToRegister: () => void;
}

const LoginModal: React.FC<LoginModalProps> = ({ open, onClose, onSwitchToRegister }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login, loginWithGoogle } = useAuth();

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    setError(''); // Limpiar error al escribir
  };

  const validateEmail = (email: string): string => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) return 'El correo electrónico es requerido';
    if (!emailRegex.test(email)) return 'Por favor ingresa un correo electrónico válido';
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Validaciones
    const emailError = validateEmail(formData.email);
    if (emailError) {
      setError(emailError);
      return;
    }
    
    if (!formData.password) {
      setError('La contraseña es requerida');
      return;
    }

    if (formData.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    setLoading(true);
    try {
      await login(formData.email, formData.password);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    setLoading(true);
    setError('');
    
    try {
      if (credentialResponse.credential) {
        await loginWithGoogle(credentialResponse.credential);
        onClose();
      } else {
        setError('No se recibió el token de Google');
      }
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesión con Google');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError('Error al iniciar sesión con Google. Por favor intenta de nuevo.');
  };

  if (!open) return null;

  return (
    <LoginContainer onClick={(e) => e.target === e.currentTarget && onClose()}>
      <LoginCard>
        <CloseButton onClick={onClose}>
          <Close />
        </CloseButton>
        
        <CardContent sx={{ padding: '40px', paddingTop: '20px' }}>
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
              Bienvenido
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: '#666',
                textAlign: 'center',
                marginTop: '5px',
              }}
            >
              Ingresa a tu cuenta de El Piñón
            </Typography>
          </LogoContainer>

          {error && (
            <Alert severity="error" sx={{ marginBottom: '20px', borderRadius: '12px' }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <StyledTextField
              fullWidth
              type="email"
              label="Correo electrónico"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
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
              type={showPassword ? 'text' : 'password'}
              label="Contraseña"
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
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

            <LoginButton
              type="submit"
              fullWidth
              variant="contained"
              disabled={loading}
              sx={{ marginBottom: '15px' }}
            >
              {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
            </LoginButton>
          </form>

          <Box textAlign="center" sx={{ marginBottom: '20px' }}>
            <Link
              href="#"
              sx={{
                color: '#2e5a33',
                fontSize: '14px',
                fontWeight: 500,
                textDecoration: 'none',
                '&:hover': {
                  textDecoration: 'underline',
                },
              }}
            >
              ¿Olvidaste tu contraseña?
            </Link>
          </Box>

          <Divider sx={{ marginBottom: '20px', color: '#ccc' }}>
            <Typography variant="body2" color="textSecondary">
              o continúa con
            </Typography>
          </Divider>

          <Box sx={{ 
            display: 'flex', 
            flexDirection: 'column',
            gap: '12px', 
            marginBottom: '20px',
          }}>
            <GoogleButton
              fullWidth
              onClick={() => {
                const googleButton = document.querySelector('[aria-labelledby="button-label"]') as HTMLElement;
                googleButton?.click();
              }}
              disabled={loading}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19.8055 10.2292C19.8055 9.55102 19.7501 8.86718 19.6305 8.19922H10.2002V12.0492H15.6014C15.3773 13.2911 14.6571 14.3898 13.6025 15.0875V17.5863H16.8251C18.7173 15.8449 19.8055 13.2728 19.8055 10.2292Z" fill="#4285F4"/>
                <path d="M10.2002 20.0006C12.9516 20.0006 15.2726 19.1151 16.8296 17.5865L13.607 15.0877C12.7096 15.6979 11.5521 16.043 10.2047 16.043C7.54359 16.043 5.28128 14.2834 4.48608 11.9102H1.16602V14.4819C2.76053 17.6477 6.30928 20.0006 10.2002 20.0006Z" fill="#34A853"/>
                <path d="M4.48154 11.9098C4.06246 10.6679 4.06246 9.33413 4.48154 8.09229V5.52051H1.16597C-0.242975 8.33785 -0.242975 11.6641 1.16597 14.4815L4.48154 11.9098Z" fill="#FBBC04"/>
                <path d="M10.2002 3.95805C11.6253 3.936 13.0042 4.47247 14.036 5.45722L16.8933 2.60218C15.1826 0.990732 12.9344 0.0953407 10.2002 0.121951C6.30928 0.121951 2.76053 2.47489 1.16602 5.52053L4.48158 8.09231C5.27224 5.71464 7.53905 3.95805 10.2002 3.95805Z" fill="#EA4335"/>
              </svg>
              Continuar con Google
            </GoogleButton>
            
            {/* Google Login oculto para mantener la funcionalidad */}
            <Box sx={{ display: 'none' }}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                theme="outline"
                size="large"
                text="signin_with"
                shape="rectangular"
              />
            </Box>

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
            ¿No tienes cuenta?{' '}
            <Link
              href="#"
              onClick={(e) => {
                e.preventDefault();
                onSwitchToRegister();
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
              Regístrate aquí
            </Link>
          </Box>
        </CardContent>
      </LoginCard>
    </LoginContainer>
  );
};

export default LoginModal;