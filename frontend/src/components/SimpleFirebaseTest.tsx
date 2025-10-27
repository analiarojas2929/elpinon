import React, { useState } from 'react';
import { 
  Button, TextField, Box, Typography, Paper, Alert, CircularProgress 
} from '@mui/material';
import { firebaseAuthService } from '../services/firebaseAuth';

const SimpleFirebaseTest: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRegister = async () => {
    if (!email || !password || !firstName) {
      setError('Completa todos los campos');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const result = await firebaseAuthService.register({
        email,
        password,
        firstName,
        lastName: 'Test'
      });
      setMessage(`Usuario registrado: ${result.email}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Completa email y contraseña');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const result = await firebaseAuthService.login(email, password);
      setMessage(`Login exitoso: ${result.email}`);
    } catch (err: any) {
      setError(err.message);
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
        p: 2
      }}
    >
      <Paper elevation={3} sx={{ p: 4, maxWidth: 400, width: '100%' }}>
        <Typography variant="h5" gutterBottom align="center">
          Test Firebase
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {message && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {message}
          </Alert>
        )}

        <TextField
          fullWidth
          label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          margin="normal"
          type="email"
        />

        <TextField
          fullWidth
          label="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          margin="normal"
          type="password"
        />

        <TextField
          fullWidth
          label="Nombre"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          margin="normal"
        />

        <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
          <Button
            variant="contained"
            onClick={handleRegister}
            disabled={loading}
            fullWidth
          >
            {loading ? <CircularProgress size={20} /> : 'Registrar'}
          </Button>

          <Button
            variant="outlined"
            onClick={handleLogin}
            disabled={loading}
            fullWidth
          >
            Login
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};

export default SimpleFirebaseTest;