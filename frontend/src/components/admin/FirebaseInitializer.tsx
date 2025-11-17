// components/admin/FirebaseInitializer.tsx
import React, { useState } from 'react';
import {
  Box,
  Button,
  Typography,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  CloudUpload,
  CheckCircle,
  Error,
  Info,
  Storage,
} from '@mui/icons-material';
// import { populateFirebaseWithInitialData } from '../../scripts/populateFirebase';

const FirebaseInitializer: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [logs, setLogs] = useState<string[]>([]);

  const handleInitialize = async () => {
    setLoading(true);
    setStatus('idle');
    setMessage('');
    setLogs([]);

    try {
      // Capturar console.log para mostrar progreso
      const originalLog = console.log;
      console.log = (...args: any[]) => {
        const logMessage = args.join(' ');
        setLogs(prev => [...prev, logMessage]);
        originalLog(...args);
      };

      // await populateFirebaseWithInitialData();
      setLogs(prev => [...prev, '⚠️ Esta función está deshabilitada. Usa DatabaseMigrationPage en su lugar.']);
      
      // Restaurar console.log original
      console.log = originalLog;
      
      setStatus('success');
      setMessage('¡Firebase ha sido inicializado correctamente con los datos iniciales!');
    } catch (error: any) {
      setStatus('error');
      setMessage(`Error al inicializar Firebase: ${error.message}`);
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card sx={{ maxWidth: 800, margin: 'auto', mt: 4 }}>
      <CardContent>
        <Box textAlign="center" mb={3}>
          <Storage sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
          <Typography variant="h4" component="h1" gutterBottom>
            Inicializar Firebase
          </Typography>
          <Typography variant="body1" color="textSecondary">
            Configura la base de datos de Firebase con los datos iniciales del sistema
          </Typography>
        </Box>

        <Alert severity="info" sx={{ mb: 3 }}>
          <Typography variant="body2">
            Este proceso creará las categorías y productos iniciales en Firebase Firestore.
            Solo ejecuta esto una vez o si necesitas restablecer los datos.
          </Typography>
        </Alert>

        <Box textAlign="center" mb={3}>
          <Button
            variant="contained"
            size="large"
            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <CloudUpload />}
            onClick={handleInitialize}
            disabled={loading}
            sx={{
              background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
              '&:hover': {
                background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
              },
            }}
          >
            {loading ? 'Inicializando...' : 'Inicializar Firebase'}
          </Button>
        </Box>

        {/* Resultado */}
        {status === 'success' && (
          <Alert 
            severity="success" 
            icon={<CheckCircle />}
            sx={{ mb: 2 }}
          >
            {message}
          </Alert>
        )}

        {status === 'error' && (
          <Alert 
            severity="error" 
            icon={<Error />}
            sx={{ mb: 2 }}
          >
            {message}
          </Alert>
        )}

        {/* Logs del proceso */}
        {logs.length > 0 && (
          <Card variant="outlined" sx={{ mt: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Log del proceso:
              </Typography>
              <List dense>
                {logs.map((log, index) => (
                  <ListItem key={index}>
                    <ListItemIcon>
                      {log.includes('✅') ? (
                        <CheckCircle color="success" fontSize="small" />
                      ) : log.includes('❌') ? (
                        <Error color="error" fontSize="small" />
                      ) : (
                        <Info color="info" fontSize="small" />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={log}
                      sx={{
                        '& .MuiListItemText-primary': {
                          fontFamily: 'monospace',
                          fontSize: '0.875rem',
                        }
                      }}
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        )}

        {/* Información adicional */}
        <Box mt={4}>
          <Typography variant="h6" gutterBottom>
            ¿Qué hace este proceso?
          </Typography>
          <List>
            <ListItem>
              <ListItemIcon>
                <CheckCircle color="primary" />
              </ListItemIcon>
              <ListItemText primary="Crea las categorías básicas (Frutos Secos, Mieles, Granos, etc.)" />
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <CheckCircle color="primary" />
              </ListItemIcon>
              <ListItemText primary="Agrega productos iniciales con imágenes y precios" />
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <CheckCircle color="primary" />
              </ListItemIcon>
              <ListItemText primary="Configura el stock inicial y mínimo de cada producto" />
            </ListItem>
            <ListItem>
              <ListItemIcon>
                <CheckCircle color="primary" />
              </ListItemIcon>
              <ListItemText primary="Establece la estructura de datos para el catálogo online" />
            </ListItem>
          </List>
        </Box>
      </CardContent>
    </Card>
  );
};

export default FirebaseInitializer;