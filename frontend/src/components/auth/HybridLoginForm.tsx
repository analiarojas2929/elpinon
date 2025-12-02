import React from 'react';
import { Box, Typography, Paper } from '@mui/material';
import { Link } from 'react-router-dom';
import LoginForm from './LoginForm';

const HybridLoginForm: React.FC = () => {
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
        </Box>

        <LoginForm />

        <Box sx={{ textAlign: 'center', mt: 2 }}>
          <Typography variant="body2">
            ¿No tienes cuenta?{' '}
            <Link to="/register" style={{ textDecoration: 'none' }}>
              Regístrate aquí
            </Link>
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
};

export default HybridLoginForm;