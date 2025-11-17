/**
 * Página de Administración: Migración de Base de Datos
 * Panel para inicializar la estructura de Firestore
 */

import React, { useState } from 'react';
import {
  Box,
  Container,
  Paper,
  Typography,
  Button,
  Alert,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Card,
  CardContent,
  Stack,
} from '@mui/material';
import {
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  PlayArrow as PlayIcon,
  Refresh as RefreshIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
} from '@mui/icons-material';
import {
  runFullMigration,
  verificarMigracion,
  limpiarBaseDatos,
  initRolesUsuario,
  initEstadosPedido,
  initMetodosEntrega,
  initEstadosBoleta,
  initMetodosPago,
  initEstadosPago,
  initConfiguracionGeneral,
  initConfiguracionEnvios,
  initCategorias,
  initProductosDemo,
} from '../../services/firestore-migration';

interface MigrationStep {
  id: string;
  label: string;
  description: string;
  status: 'pending' | 'running' | 'success' | 'error';
  action: () => Promise<void>;
}

const DatabaseMigrationPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [steps, setSteps] = useState<MigrationStep[]>([
    {
      id: 'roles',
      label: 'Roles de Usuario',
      description: 'Inicializar roles: cliente, admin, repartidor',
      status: 'pending',
      action: initRolesUsuario,
    },
    {
      id: 'estados_pedido',
      label: 'Estados de Pedido',
      description: 'Configurar estados del flujo de pedidos',
      status: 'pending',
      action: initEstadosPedido,
    },
    {
      id: 'metodos_entrega',
      label: 'Métodos de Entrega',
      description: 'Configurar opciones de entrega',
      status: 'pending',
      action: initMetodosEntrega,
    },
    {
      id: 'estados_boleta',
      label: 'Estados de Boleta',
      description: 'Configurar estados de boletas',
      status: 'pending',
      action: initEstadosBoleta,
    },
    {
      id: 'metodos_pago',
      label: 'Métodos de Pago',
      description: 'Configurar métodos de pago disponibles',
      status: 'pending',
      action: initMetodosPago,
    },
    {
      id: 'estados_pago',
      label: 'Estados de Pago',
      description: 'Configurar estados de transacciones',
      status: 'pending',
      action: initEstadosPago,
    },
    {
      id: 'config_general',
      label: 'Configuración General',
      description: 'Datos de la tienda y contacto',
      status: 'pending',
      action: initConfiguracionGeneral,
    },
    {
      id: 'config_envios',
      label: 'Configuración de Envíos',
      description: 'Zonas de entrega y costos',
      status: 'pending',
      action: initConfiguracionEnvios,
    },
    {
      id: 'categorias',
      label: 'Categorías',
      description: 'Crear categorías iniciales de productos',
      status: 'pending',
      action: initCategorias,
    },
    {
      id: 'productos',
      label: 'Productos de Demostración',
      description: 'Crear 5 productos de ejemplo en categoría Menestras',
      status: 'pending',
      action: initProductosDemo,
    },
  ]);

  const updateStepStatus = (id: string, status: MigrationStep['status']) => {
    setSteps(prev =>
      prev.map(step => (step.id === id ? { ...step, status } : step))
    );
  };

  const handleRunMigration = async () => {
    setLoading(true);
    setMessage(null);

    try {
      for (const step of steps) {
        updateStepStatus(step.id, 'running');
        await step.action();
        updateStepStatus(step.id, 'success');
        await new Promise(resolve => setTimeout(resolve, 500)); // Pequeña pausa visual
      }

      setMessage({
        type: 'success',
        text: '¡Migración completada exitosamente! La base de datos está lista para usar.',
      });
    } catch (error) {
      console.error('Error en migración:', error);
      setMessage({
        type: 'error',
        text: `Error durante la migración: ${error instanceof Error ? error.message : 'Error desconocido'}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerificar = async () => {
    setLoading(true);
    setMessage(null);

    try {
      const resultado = await verificarMigracion();
      if (resultado) {
        setMessage({
          type: 'success',
          text: 'Verificación completada. Revisa la consola para más detalles.',
        });
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: `Error en verificación: ${error instanceof Error ? error.message : 'Error desconocido'}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLimpiar = async () => {
    if (!window.confirm('⚠️ ADVERTENCIA: Esto eliminará TODOS los datos de Firestore. ¿Estás seguro?')) {
      return;
    }

    if (!window.confirm('⚠️ Esta acción NO se puede deshacer. ¿Confirmar eliminación?')) {
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      await limpiarBaseDatos();
      setSteps(prev => prev.map(step => ({ ...step, status: 'pending' })));
      setMessage({
        type: 'info',
        text: 'Base de datos limpiada. Puedes ejecutar la migración nuevamente.',
      });
    } catch (error) {
      setMessage({
        type: 'error',
        text: `Error al limpiar: ${error instanceof Error ? error.message : 'Error desconocido'}`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom sx={{ color: '#2e5a33', fontWeight: 'bold' }}>
          🗄️ Migración de Base de Datos
        </Typography>
        
        <Typography variant="body1" color="text.secondary" paragraph>
          Esta herramienta inicializa la estructura de Firestore basada en el esquema SQL de Oracle.
          Ejecuta la migración una sola vez al configurar el proyecto por primera vez.
        </Typography>

        <Divider sx={{ my: 3 }} />

        {/* Mensajes */}
        {message && (
          <Alert severity={message.type} sx={{ mb: 3 }} onClose={() => setMessage(null)}>
            {message.text}
          </Alert>
        )}

        {/* Barra de progreso */}
        {loading && <LinearProgress sx={{ mb: 3 }} />}

        {/* Acciones principales */}
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 4 }}>
          <Button
            variant="contained"
            color="primary"
            fullWidth
            startIcon={<PlayIcon />}
            onClick={handleRunMigration}
            disabled={loading}
            sx={{ py: 1.5 }}
          >
            Ejecutar Migración
          </Button>
          <Button
            variant="outlined"
            color="info"
            fullWidth
            startIcon={<ViewIcon />}
            onClick={handleVerificar}
            disabled={loading}
            sx={{ py: 1.5 }}
          >
            Verificar Estado
          </Button>
          <Button
            variant="outlined"
            color="error"
            fullWidth
            startIcon={<DeleteIcon />}
            onClick={handleLimpiar}
            disabled={loading || process.env.NODE_ENV === 'production'}
            sx={{ py: 1.5 }}
          >
            Limpiar BD (Dev)
          </Button>
        </Stack>

        {/* Lista de pasos */}
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Pasos de Migración
            </Typography>
            <List>
              {steps.map((step, index) => (
                <React.Fragment key={step.id}>
                  <ListItem>
                    <ListItemIcon>
                      {step.status === 'success' && <CheckIcon color="success" />}
                      {step.status === 'error' && <ErrorIcon color="error" />}
                      {step.status === 'running' && <RefreshIcon color="primary" className="rotate" />}
                      {step.status === 'pending' && (
                        <Box
                          sx={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            border: '2px solid #ccc',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12px',
                            color: '#666',
                          }}
                        >
                          {index + 1}
                        </Box>
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={step.label}
                      secondary={step.description}
                      primaryTypographyProps={{
                        fontWeight: step.status === 'running' ? 'bold' : 'normal',
                      }}
                    />
                  </ListItem>
                  {index < steps.length - 1 && <Divider variant="inset" component="li" />}
                </React.Fragment>
              ))}
            </List>
          </CardContent>
        </Card>

        {/* Notas importantes */}
        <Alert severity="info" sx={{ mt: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            📝 Notas Importantes:
          </Typography>
          <ul style={{ marginTop: 8, paddingLeft: 20 }}>
            <li>Esta migración solo inicializa las colecciones de referencia y configuración</li>
            <li>Los usuarios se crean automáticamente con Firebase Authentication</li>
            <li>Los productos se agregan desde el panel de administración</li>
            <li>Los pedidos se generan cuando los clientes realizan compras</li>
            <li>Verifica las reglas de seguridad en firestore.rules antes de producción</li>
          </ul>
        </Alert>
      </Paper>

      <style>
        {`
          @keyframes rotate {
            from {
              transform: rotate(0deg);
            }
            to {
              transform: rotate(360deg);
            }
          }
          .rotate {
            animation: rotate 1s linear infinite;
          }
        `}
      </style>
    </Container>
  );
};

export default DatabaseMigrationPage;
