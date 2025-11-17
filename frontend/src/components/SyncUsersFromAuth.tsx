import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Alert,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  Divider,
  Chip,
} from '@mui/material';
import SyncIcon from '@mui/icons-material/Sync';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import { usuariosFirestore, rolesUsuarioFirestore } from '../services/firestore-usuarios';
import { auth } from '../config/firebase';

interface SyncResult {
  email: string;
  uid: string;
  displayName: string;
  status: 'success' | 'error' | 'skipped';
  message: string;
}

interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  phoneNumber: string | null;
}

export default function SyncUsersFromAuth() {
  const [syncing, setSyncing] = useState(false);
  const [results, setResults] = useState<SyncResult[]>([]);
  const [summary, setSummary] = useState({ success: 0, error: 0, skipped: 0 });
  const [authUsers, setAuthUsers] = useState<AuthUser[]>([]);
  const [showManualSync, setShowManualSync] = useState(false);

  // Función para obtener el usuario actual de Firebase Auth
  const getCurrentUser = () => {
    return auth.currentUser;
  };

  // Sincronizar solo el usuario actual
  const syncCurrentUser = async () => {
    const currentUser = getCurrentUser();
    
    if (!currentUser) {
      alert('❌ No hay usuario autenticado. Por favor inicia sesión primero.');
      return;
    }

    setSyncing(true);
    setResults([]);
    setSummary({ success: 0, error: 0, skipped: 0 });

    try {
      // Obtener rol de cliente
      const rolCliente = await rolesUsuarioFirestore.getByCode('cliente');
      
      if (!rolCliente) {
        alert('❌ Error: No se encontró el rol "cliente". Por favor inicializa los roles primero.');
        setSyncing(false);
        return;
      }

      const syncResults: SyncResult[] = [];
      let successCount = 0;
      let errorCount = 0;
      let skippedCount = 0;

      const uid = currentUser.uid;
      const email = currentUser.email || 'sin-email';
      const displayName = currentUser.displayName || email;

      try {
        // Verificar si ya existe en 'usuarios'
        const existingUser = await usuariosFirestore.getByUidFirebase(uid);

        if (existingUser) {
          syncResults.push({
            email,
            uid,
            displayName,
            status: 'skipped',
            message: 'Usuario ya existe en Firestore con roles',
          });
          skippedCount++;
        } else {
          // No existe, crear en 'usuarios'
          const newUser: any = {
            nombre_completo: displayName,
            correo_electronico: email,
            uid_firebase: uid,
            id_rol: rolCliente.id_rol!,
            esta_activo: true,
          };
          
          // Solo agregar teléfono si existe
          if (currentUser.phoneNumber) {
            newUser.telefono = currentUser.phoneNumber;
          }
          
          await usuariosFirestore.create(newUser);

          syncResults.push({
            email,
            uid,
            displayName,
            status: 'success',
            message: 'Usuario creado con rol "Cliente"',
          });
          successCount++;
        }
      } catch (error: any) {
        console.error(`Error sincronizando usuario ${email}:`, error);
        syncResults.push({
          email,
          uid,
          displayName,
          status: 'error',
          message: error.message || 'Error desconocido',
        });
        errorCount++;
      }

      setResults(syncResults);
      setSummary({ success: successCount, error: errorCount, skipped: skippedCount });
      
    } catch (error: any) {
      console.error('Error en sincronización:', error);
      alert(`❌ Error: ${error.message}`);
    } finally {
      setSyncing(false);
    }
  };

  // Sincronizar múltiples usuarios manualmente ingresados
  const syncManualUsers = async () => {
    if (authUsers.length === 0) {
      alert('Por favor agrega al menos un usuario para sincronizar');
      return;
    }

    setSyncing(true);
    setResults([]);
    setSummary({ success: 0, error: 0, skipped: 0 });

    try {
      const rolCliente = await rolesUsuarioFirestore.getByCode('cliente');
      
      if (!rolCliente) {
        alert('❌ Error: No se encontró el rol "cliente". Por favor inicializa los roles primero.');
        setSyncing(false);
        return;
      }

      const syncResults: SyncResult[] = [];
      let successCount = 0;
      let errorCount = 0;
      let skippedCount = 0;

      for (const user of authUsers) {
        const uid = user.uid;
        const email = user.email || 'sin-email';
        const displayName = user.displayName || email;

        try {
          const existingUser = await usuariosFirestore.getByUidFirebase(uid);

          if (existingUser) {
            syncResults.push({
              email,
              uid,
              displayName,
              status: 'skipped',
              message: 'Usuario ya existe en Firestore con roles',
            });
            skippedCount++;
          } else {
            const newUser: any = {
              nombre_completo: displayName,
              correo_electronico: email,
              uid_firebase: uid,
              id_rol: rolCliente.id_rol!,
              esta_activo: true,
            };
            
            // Solo agregar teléfono si existe
            if (user.phoneNumber) {
              newUser.telefono = user.phoneNumber;
            }
            
            await usuariosFirestore.create(newUser);

            syncResults.push({
              email,
              uid,
              displayName,
              status: 'success',
              message: 'Usuario creado con rol "Cliente"',
            });
            successCount++;
          }
        } catch (error: any) {
          console.error(`Error sincronizando usuario ${email}:`, error);
          syncResults.push({
            email,
            uid,
            displayName,
            status: 'error',
            message: error.message || 'Error desconocido',
          });
          errorCount++;
        }
      }

      setResults(syncResults);
      setSummary({ success: successCount, error: errorCount, skipped: skippedCount });
      
    } catch (error: any) {
      console.error('Error en sincronización:', error);
      alert(`❌ Error: ${error.message}`);
    } finally {
      setSyncing(false);
    }
  };

  const addManualUser = () => {
    const uid = prompt('Ingresa el UID del usuario:');
    const email = prompt('Ingresa el email del usuario:');
    
    if (uid && email) {
      setAuthUsers([...authUsers, {
        uid,
        email,
        displayName: email,
        phoneNumber: null,
      }]);
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 900, margin: '0 auto' }}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          🔄 Sincronizar Usuarios de Firebase Auth
        </Typography>
        
        <Alert severity="info" sx={{ mb: 3 }}>
          <Typography variant="body2">
            <strong>¿Qué hace esta herramienta?</strong>
            <br />
            • Toma tu usuario actual de Firebase Authentication
            <br />
            • Verifica si existe en la colección 'usuarios' (nueva estructura con roles)
            <br />
            • Si no existe, lo crea con rol de "Cliente" automáticamente
            <br />
            • NO modifica usuarios que ya existen
          </Typography>
        </Alert>

        <Alert severity="warning" sx={{ mb: 3 }}>
          <Typography variant="body2">
            <strong>⚠️ Importante:</strong> 
            <br />
            1. Asegúrate de haber inicializado los roles primero (cliente, admin, repartidor)
            <br />
            2. Debes estar autenticado para sincronizar tu usuario
            <br />
            3. Para sincronizar OTROS usuarios, copia sus UIDs desde Firebase Console
          </Typography>
        </Alert>

        <Box sx={{ mb: 3 }}>
          <Button
            variant="contained"
            color="primary"
            size="large"
            startIcon={syncing ? <CircularProgress size={20} color="inherit" /> : <SyncIcon />}
            onClick={syncCurrentUser}
            disabled={syncing}
            fullWidth
          >
            {syncing ? 'Sincronizando...' : 'Sincronizar MI Usuario Actual'}
          </Button>
        </Box>

        <Divider sx={{ my: 3 }}>
          <Chip label="O" />
        </Divider>

        <Box sx={{ mb: 3 }}>
          <Button
            variant="outlined"
            color="secondary"
            onClick={() => setShowManualSync(!showManualSync)}
            fullWidth
          >
            {showManualSync ? 'Ocultar' : 'Mostrar'} Sincronización Manual de Otros Usuarios
          </Button>
        </Box>

        {showManualSync && (
          <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Sincronizar Otros Usuarios Manualmente
            </Typography>
            <Alert severity="info" sx={{ mb: 2 }}>
              Copia los UIDs desde Firebase Console → Authentication
            </Alert>
            
            <Box sx={{ mb: 2 }}>
              <Button variant="outlined" onClick={addManualUser}>
                Agregar Usuario Manualmente
              </Button>
            </Box>

            {authUsers.length > 0 && (
              <>
                <Typography variant="subtitle2" gutterBottom>
                  Usuarios a sincronizar ({authUsers.length}):
                </Typography>
                <List dense>
                  {authUsers.map((user, index) => (
                    <ListItem key={index}>
                      <ListItemText
                        primary={user.email}
                        secondary={`UID: ${user.uid}`}
                      />
                    </ListItem>
                  ))}
                </List>
                <Button
                  variant="contained"
                  color="secondary"
                  onClick={syncManualUsers}
                  disabled={syncing}
                  fullWidth
                  sx={{ mt: 2 }}
                >
                  Sincronizar Usuarios Agregados
                </Button>
              </>
            )}
          </Paper>
        )}

        {results.length > 0 && (
          <>
            <Divider sx={{ my: 3 }} />
            
            {/* Resumen */}
            <Box sx={{ mb: 3, display: 'flex', gap: 2, justifyContent: 'center' }}>
              <Chip
                icon={<CheckCircleIcon />}
                label={`Creados: ${summary.success}`}
                color="success"
              />
              <Chip
                label={`Ya existían: ${summary.skipped}`}
                color="default"
              />
              <Chip
                icon={<ErrorIcon />}
                label={`Errores: ${summary.error}`}
                color="error"
              />
            </Box>

            <Typography variant="h6" gutterBottom>
              Resultados de Sincronización:
            </Typography>

            <List>
              {results.map((result, index) => (
                <React.Fragment key={index}>
                  <ListItem>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {result.status === 'success' && <CheckCircleIcon color="success" />}
                          {result.status === 'error' && <ErrorIcon color="error" />}
                          {result.status === 'skipped' && <CheckCircleIcon color="disabled" />}
                          <Typography component="span">{result.email}</Typography>
                        </Box>
                      }
                      secondary={
                        <Box component="span">
                          <Typography variant="caption" display="block" component="span" color="textSecondary">
                            UID: {result.uid}
                          </Typography>
                          <Typography 
                            variant="body2"
                            component="span"
                            display="block"
                            color={
                              result.status === 'success' ? 'success.main' :
                              result.status === 'error' ? 'error.main' :
                              'text.secondary'
                            }
                          >
                            {result.message}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                  {index < results.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>

            <Alert severity="success" sx={{ mt: 3 }}>
              <Typography variant="body2">
                ✅ Sincronización completada. Ahora puedes ir a <strong>/dashboard/usuarios</strong> para ver y gestionar los roles de todos los usuarios.
              </Typography>
            </Alert>
          </>
        )}
      </Paper>
    </Box>
  );
}