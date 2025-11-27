import React, { useState } from 'react';
import { 
  Button, TextField, Box, Typography, Paper, Alert, CircularProgress,
  FormControl, InputLabel, Select, MenuItem, InputAdornment, IconButton,
  Divider 
} from '@mui/material';
import { Visibility, VisibilityOff, Google } from '@mui/icons-material';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  validateUsername, 
  validateEmail, 
  validatePassword, 
  validatePasswordConfirmation,
  validateName,
  validateTelefonoChileno,
  formatTelefonoChileno
} from '../../utils/validations';

interface RegisterData {
  email: string;
  password: string;
  password2: string;
  firstName: string;
  lastName: string;
  telefono: string;
  direccion: string;
  rol: 'cliente' | 'admin' | 'repartidor';
}

interface FormErrors {
  email?: string;
  password?: string;
  password2?: string;
  firstName?: string;
  lastName?: string;
  telefono?: string;
  direccion?: string;
}

const FirebaseRegisterForm: React.FC = () => {
  const [formData, setFormData] = useState<RegisterData>({
    email: '',
    password: '',
    password2: '',
    firstName: '',
    lastName: '',
    telefono: '',
    direccion: '',
    rol: 'cliente'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<{[key: string]: boolean}>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showPassword2, setShowPassword2] = useState(false);
  
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleClickShowPassword = () => {
    setShowPassword(!showPassword);
  };

  const handleClickShowPassword2 = () => {
    setShowPassword2(!showPassword2);
  };

  const handleMouseDownPassword = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  };

  const validateField = (name: string, value: string): string => {
    switch (name) {
      case 'email':
        return validateEmail(value);
      case 'password':
        return validatePassword(value);
      case 'password2':
        return validatePasswordConfirmation(formData.password, value);
      case 'firstName':
        return validateName(value, true);
      case 'lastName':
        return validateName(value, false);
      case 'telefono':
        return validateTelefonoChileno(value, false);
      default:
        return '';
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement> | any) => {
    const { name, value } = e.target;
    
    // Formatear teléfono automáticamente
    const finalValue = name === 'telefono' ? formatTelefonoChileno(value) : value;
    
    setFormData({
      ...formData,
      [name]: finalValue
    });

    // Validar campo en tiempo real si ya fue tocado
    if (touched[name]) {
      const fieldError = validateField(name, finalValue);
      setFieldErrors({
        ...fieldErrors,
        [name]: fieldError
      });
    }

    // Validar password2 cuando cambie password
    if (name === 'password' && touched.password2) {
      const password2Error = validatePasswordConfirmation(value, formData.password2);
      setFieldErrors({
        ...fieldErrors,
        password2: password2Error
      });
    }

    setError('');
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    setTouched({
      ...touched,
      [name]: true
    });

    const fieldError = validateField(name, value);
    setFieldErrors({
      ...fieldErrors,
      [name]: fieldError
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Marcar todos los campos como tocados
    const allTouched = Object.keys(formData).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {} as {[key: string]: boolean});
    
    setTouched(allTouched);

    // Validar todos los campos
    const errors: FormErrors = {};
    let hasErrors = false;

    Object.keys(formData).forEach((key) => {
      const error = validateField(key, formData[key as keyof RegisterData] as string);
      if (error) {
        errors[key as keyof FormErrors] = error;
        hasErrors = true;
      }
    });

    setFieldErrors(errors);

    if (hasErrors) {
      setError('Por favor corrige los errores en el formulario');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await register({
        username: formData.email,
        email: formData.email,
        password: formData.password,
        password2: formData.password2,
        first_name: formData.firstName,
        last_name: formData.lastName,
        telefono: formData.telefono,
        direccion: formData.direccion,
        rol: formData.rol
      });
      navigate('/dashboard');
    } catch (error: any) {
      console.error('Error de registro:', error);
      setError(error.message || 'Error al registrar usuario');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setLoading(true);
    setError('');

    try {
      // TODO: Implementar Google OAuth
      setError('Registro con Google en desarrollo');
      // await loginWithGoogle(googleToken);
      // navigate('/dashboard');
    } catch (error: any) {
      console.error('Error con Google:', error);
      setError(error.message || 'Error al registrarse con Google');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        backgroundColor: '#f5f5f5',
        py: 2
      }}
    >
      <Paper elevation={3} sx={{ p: 4, maxWidth: 500, width: '100%' }}>
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Typography variant="h4" component="h1" gutterBottom>
            Registro
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Crea tu nueva cuenta
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Botón de Google */}
        <Button
          fullWidth
          variant="outlined"
          startIcon={<Google />}
          onClick={handleGoogleSignUp}
          disabled={loading}
          sx={{ mb: 2 }}
        >
          Registrarse con Google
        </Button>

        <Divider sx={{ my: 2 }}>
          <Typography variant="body2" color="text.secondary">
            o
          </Typography>
        </Divider>

        <form onSubmit={handleSubmit}>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              fullWidth
              label="Nombre *"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              onBlur={handleBlur}
              margin="normal"
              required
              disabled={loading}
              error={!!fieldErrors.firstName}
              helperText={fieldErrors.firstName}
            />
            
            <TextField
              fullWidth
              label="Apellido"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              onBlur={handleBlur}
              margin="normal"
              disabled={loading}
              error={!!fieldErrors.lastName}
              helperText={fieldErrors.lastName}
            />
          </Box>
          
          <TextField
            fullWidth
            label="Email *"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            onBlur={handleBlur}
            margin="normal"
            required
            disabled={loading}
            error={!!fieldErrors.email}
            helperText={fieldErrors.email}
          />

          <TextField
            fullWidth
            label="Teléfono"
            name="telefono"
            value={formData.telefono}
            onChange={handleChange}
            onBlur={handleBlur}
            margin="normal"
            disabled={loading}
            error={!!fieldErrors.telefono}
            helperText={fieldErrors.telefono || 'Formato: +56 9 1234 5678 o 9 1234 5678'}
            placeholder="+56 9 1234 5678"
          />

          <TextField
            fullWidth
            label="Dirección"
            name="direccion"
            value={formData.direccion}
            onChange={handleChange}
            onBlur={handleBlur}
            margin="normal"
            multiline
            rows={2}
            disabled={loading}
            error={!!fieldErrors.direccion}
            helperText={fieldErrors.direccion}
          />

          <FormControl fullWidth margin="normal">
            <InputLabel>Tipo de Usuario</InputLabel>
            <Select
              name="rol"
              value={formData.rol}
              onChange={handleChange}
              label="Tipo de Usuario"
              disabled={loading}
            >
              <MenuItem value="cliente">Cliente</MenuItem>
              <MenuItem value="admin">Administrador</MenuItem>
              <MenuItem value="repartidor">Repartidor</MenuItem>
            </Select>
          </FormControl>
          
          <TextField
            fullWidth
            label="Contraseña *"
            name="password"
            type={showPassword ? 'text' : 'password'}
            value={formData.password}
            onChange={handleChange}
            onBlur={handleBlur}
            margin="normal"
            required
            disabled={loading}
            error={!!fieldErrors.password}
            helperText={fieldErrors.password || 'Mínimo 8 caracteres, incluye mayúsculas, minúsculas y números'}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label="toggle password visibility"
                    onClick={handleClickShowPassword}
                    onMouseDown={handleMouseDownPassword}
                    edge="end"
                    disabled={loading}
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          
          <TextField
            fullWidth
            label="Confirmar Contraseña *"
            name="password2"
            type={showPassword2 ? 'text' : 'password'}
            value={formData.password2}
            onChange={handleChange}
            onBlur={handleBlur}
            margin="normal"
            required
            disabled={loading}
            error={!!fieldErrors.password2}
            helperText={fieldErrors.password2}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label="toggle password visibility"
                    onClick={handleClickShowPassword2}
                    onMouseDown={handleMouseDownPassword}
                    edge="end"
                    disabled={loading}
                  >
                    {showPassword2 ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <Button
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Registrarse'}
          </Button>
        </form>

        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="body2">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" style={{ textDecoration: 'none' }}>
              Inicia sesión aquí
            </Link>
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
};

export default FirebaseRegisterForm;