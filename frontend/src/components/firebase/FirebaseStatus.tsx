// components/firebase/FirebaseStatus.tsx
import React, { useState, useEffect } from 'react';
import { Alert, Box, Typography, CircularProgress } from '@mui/material';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';

const FirebaseStatus: React.FC = () => {
  const [status, setStatus] = useState<'loading' | 'connected' | 'error'>('loading');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const checkFirebaseConnection = async () => {
      try {
        // Intentar una operación simple de lectura
        const testDoc = doc(db, 'test', 'connection');
        await getDoc(testDoc);
        setStatus('connected');
      } catch (err: any) {
        console.error('Error de conexión a Firebase:', err);
        setError(err.message || 'Error desconocido');
        setStatus('error');
      }
    };

    checkFirebaseConnection();
  }, []);

  if (status === 'loading') {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2 }}>
        <CircularProgress size={20} />
        <Typography>Verificando conexión a Firebase...</Typography>
      </Box>
    );
  }

  if (status === 'error') {
    return (
      <Alert severity="warning" sx={{ m: 2 }}>
        <Typography variant="h6">Problema de conexión con Firebase</Typography>
        <Typography variant="body2" sx={{ mt: 1 }}>
          {error.includes('permission') 
            ? 'Las reglas de Firestore necesitan ser configuradas. Contacta al administrador.'
            : error.includes('billing')
            ? 'La facturación de Firebase debe estar habilitada.'
            : 'Error de conexión. Intenta recargar la página.'
          }
        </Typography>
        <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic' }}>
          La aplicación funcionará con datos locales mientras tanto.
        </Typography>
      </Alert>
    );
  }

  return (
    <Alert severity="success" sx={{ m: 2 }}>
      Firebase conectado correctamente ✅
    </Alert>
  );
};

export default FirebaseStatus;