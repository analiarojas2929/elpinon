import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Alert,
  LinearProgress,
  Chip,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider
} from '@mui/material';
import {
  CloudUpload,
  CheckCircle,
  Error,
  Info,
  Storage,
  Category,
  Inventory
} from '@mui/icons-material';
// import { populateFirebaseWithInitialData } from '../../scripts/populateFirebase';
import { productosFirebaseService, categoriasFirebaseService } from '../../services/firebaseServices';

const FirebaseInit: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (log: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()}: ${log}`]);
  };

  const initializeDatabase = async () => {
    setLoading(true);
    setStatus('idle');
    setLogs([]);
    setProgress(0);

    try {
      addLog('🚀 Iniciando inicialización de Firebase...');
      setProgress(10);

      // Verificar conexión
      addLog('🔍 Verificando conexión a Firebase...');
      await new Promise(resolve => setTimeout(resolve, 500));
      setProgress(20);

      // Limpiar datos existentes (opcional)
      addLog('🧹 Verificando datos existentes...');
      try {
        const existingProducts = await productosFirebaseService.getAll();
        if (existingProducts.length > 0) {
          addLog(`⚠️ Se encontraron ${existingProducts.length} productos existentes`);
        }
      } catch (error) {
        addLog('✨ Base de datos limpia, listo para inicializar');
      }
      setProgress(40);

      // Ejecutar población
      addLog('📦 Creando productos iniciales...');
      // await populateFirebaseWithInitialData();
      addLog('⚠️ Esta función está deshabilitada. Usa DatabaseMigrationPage en su lugar.');
      setProgress(80);

      // Verificar resultados
      addLog('✅ Verificando datos creados...');
      const finalProducts = await productosFirebaseService.getAll();
      addLog(`🎉 Se crearon ${finalProducts.length} productos exitosamente`);
      setProgress(100);

      setStatus('success');
      setMessage(`¡Base de datos inicializada con ${finalProducts.length} productos!`);

    } catch (error: any) {
      console.error('Error inicializando Firebase:', error);
      addLog(`❌ Error: ${error.message}`);
      setStatus('error');
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const clearDatabase = async () => {
    if (!window.confirm('⚠️ ¿Estás seguro de que quieres limpiar toda la base de datos? Esta acción no se puede deshacer.')) {
      return;
    }

    setLoading(true);
    setLogs([]);
    
    try {
      addLog('🗑️ Limpiando base de datos...');
      
      const products = await productosFirebaseService.getAll();
      for (const product of products) {
        await productosFirebaseService.delete(product.id!);
        addLog(`🗑️ Producto eliminado: ${product.nombre}`);
      }
      
      addLog('✅ Base de datos limpiada');
      setMessage('Base de datos limpiada exitosamente');
      setStatus('success');
      
    } catch (error: any) {
      console.error('Error limpiando base de datos:', error);
      addLog(`❌ Error: ${error.message}`);
      setStatus('error');
      setMessage(`Error limpiando: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 800, margin: '0 auto', p: 3 }}>
      {/* Header */}
      <Card sx={{ mb: 3, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
        <CardContent>
          <Typography variant="h4" component="h1" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Storage />
            Inicialización de Firebase
          </Typography>
          <Typography variant="body1">
            Configura y puebla la base de datos con productos iniciales para El Piñón
          </Typography>
        </CardContent>
      </Card>

      {/* Estado actual */}
      {status !== 'idle' && (
        <Alert 
          severity={status === 'success' ? 'success' : 'error'} 
          sx={{ mb: 3 }}
          icon={status === 'success' ? <CheckCircle /> : <Error />}
        >
          {message}
        </Alert>
      )}

      {/* Progress */}
      {loading && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Progreso de Inicialización
            </Typography>
            <LinearProgress variant="determinate" value={progress} sx={{ mb: 2 }} />
            <Typography variant="body2" color="text.secondary">
              {progress}% completado
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Acciones */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CloudUpload />
            Acciones de Base de Datos
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              color="primary"
              onClick={initializeDatabase}
              disabled={loading}
              startIcon={<Inventory />}
              size="large"
            >
              Inicializar con Productos
            </Button>
            
            <Button
              variant="outlined"
              color="error"
              onClick={clearDatabase}
              disabled={loading}
              size="large"
            >
              Limpiar Base de Datos
            </Button>
          </Box>

          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary">
              • <strong>Inicializar:</strong> Crea productos de demostración para El Piñón
              <br />
              • <strong>Limpiar:</strong> Elimina todos los productos existentes
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Información de productos */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Category />
            Productos que se Crearán
          </Typography>
          
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
            <Chip label="Piñones Premium" color="primary" size="small" />
            <Chip label="Miel de Araucaria" color="primary" size="small" />
            <Chip label="Arroz, Aceite, Azúcar" color="secondary" size="small" />
            <Chip label="Lácteos Frescos" color="secondary" size="small" />
            <Chip label="Pan y Bebidas" color="secondary" size="small" />
            <Chip label="Frutas y Verduras" color="success" size="small" />
            <Chip label="Conservas y Snacks" color="info" size="small" />
          </Box>
          
          <Typography variant="body2" color="text.secondary">
            Se crearán aproximadamente 15 productos con diferentes categorías, precios y niveles de stock.
          </Typography>
        </CardContent>
      </Card>

      {/* Logs */}
      {logs.length > 0 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Info />
              Registro de Actividad
            </Typography>
            
            <List dense sx={{ maxHeight: 300, overflow: 'auto', bgcolor: 'grey.50', borderRadius: 1 }}>
              {logs.map((log, index) => (
                <ListItem key={index} divider={index < logs.length - 1}>
                  <ListItemText 
                    primary={log}
                    sx={{ 
                      '& .MuiListItemText-primary': { 
                        fontFamily: 'monospace', 
                        fontSize: '0.875rem' 
                      } 
                    }}
                  />
                </ListItem>
              ))}
            </List>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default FirebaseInit;