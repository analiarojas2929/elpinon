/**
 * Componente botón para inicializar roles en Firestore
 */

import React, { useState } from 'react';
import { Button, CircularProgress, Alert, Box } from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import { initRoles } from '../scripts/initRoles';

export default function InitRolesButton() {
  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'success' | 'error' | 'info'; texto: string } | null>(null);

  const handleInitRoles = async () => {
    setLoading(true);
    setMensaje(null);
    
    try {
      await initRoles();
      setMensaje({
        tipo: 'success',
        texto: '✅ Roles inicializados correctamente. Revisa la consola para más detalles.'
      });
    } catch (error) {
      console.error('Error:', error);
      setMensaje({
        tipo: 'error',
        texto: '❌ Error al inicializar roles. Revisa la consola.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ my: 2 }}>
      <Button
        variant="contained"
        color="secondary"
        startIcon={loading ? <CircularProgress size={20} /> : <AdminPanelSettingsIcon />}
        onClick={handleInitRoles}
        disabled={loading}
        sx={{ mb: 2 }}
      >
        {loading ? 'Inicializando Roles...' : 'Inicializar Roles en Firestore'}
      </Button>
      
      {mensaje && (
        <Alert severity={mensaje.tipo} sx={{ mt: 2 }}>
          {mensaje.texto}
        </Alert>
      )}
    </Box>
  );
}
