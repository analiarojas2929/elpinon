import React, { useState } from 'react';
import { 
  Button, Box, Typography, Paper, ToggleButton, ToggleButtonGroup 
} from '@mui/material';
import { Link } from 'react-router-dom';
import LoginForm from './LoginForm';
import LoginModal from './LoginModal';

type AuthType = 'django' | 'firebase';

const HybridLoginForm: React.FC = () => {
  const [authType, setAuthType] = useState<AuthType>('firebase');

  const handleAuthTypeChange = (
    event: React.MouseEvent<HTMLElement>,
    newAuthType: AuthType,
  ) => {
    if (newAuthType !== null) {
      setAuthType(newAuthType);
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
      <Paper elevation={3} sx={{ p: 4, maxWidth: 450, width: '100%' }}>
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Typography variant="h4" component="h1" gutterBottom>
            Iniciar Sesión
          </Typography>
          
          {/* Selector de tipo de autenticación */}
          <ToggleButtonGroup
            value={authType}
            exclusive
            onChange={handleAuthTypeChange}
            aria-label="auth type"
            size="small"
            sx={{ mb: 2 }}
          >
            <ToggleButton value="firebase" aria-label="firebase">
              Firebase
            </ToggleButton>
            <ToggleButton value="django" aria-label="django">
              Django
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>

        {/* Renderizar el formulario apropiado */}
        {authType === 'firebase' ? (
          <FirebaseLoginFormContent />
        ) : (
          <DjangoLoginFormContent />
        )}

        <Box sx={{ textAlign: 'center', mt: 2 }}>
          <Typography variant="body2">
            ¿No tienes cuenta?{' '}
            <Link 
              to={authType === 'firebase' ? '/register-firebase' : '/register'} 
              style={{ textDecoration: 'none' }}
            >
              Regístrate aquí
            </Link>
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
};

// Componente para mostrar solo el contenido del formulario Firebase
const FirebaseLoginFormContent: React.FC = () => {
  const [showModal, setShowModal] = useState(false);
  
  return (
    <>
      <Button 
        fullWidth 
        variant="contained" 
        onClick={() => setShowModal(true)}
      >
        Iniciar con Firebase
      </Button>
      {showModal && (
        <LoginModal
          open={showModal}
          onClose={() => setShowModal(false)}
          onSwitchToRegister={() => {
            setShowModal(false);
            // Aquí podrías navegar a registro si es necesario
          }}
        />
      )}
    </>
  );
};

// Componente para mostrar solo el contenido del formulario Django
const DjangoLoginFormContent: React.FC = () => {
  return <LoginForm />;
};

export default HybridLoginForm;