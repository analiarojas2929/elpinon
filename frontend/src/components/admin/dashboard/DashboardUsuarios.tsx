/**
 * Dashboard de Gestión de Usuarios
 * Permite ver, editar y desactivar/activar usuarios (eliminación lógica)
 */

import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Chip,
  Alert,
  Snackbar,
  CircularProgress,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Tooltip,
  Switch,
  FormControlLabel,
  DialogContentText,
  Tabs,
  Tab,
  Pagination,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import PersonOffIcon from '@mui/icons-material/PersonOff';
import PersonIcon from '@mui/icons-material/Person';
import RestoreIcon from '@mui/icons-material/Restore';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://127.0.0.1:8001/api';

interface Usuario {
  id: number;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  rol?: string;
  profile?: {
    rol?: string;
    es_admin?: boolean;
    es_cliente?: boolean;
    es_repartidor?: boolean;
    activo?: boolean;
  };
  fecha_registro?: string;
  esta_activo?: boolean;
}

export default function DashboardUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openPermanentDeleteDialog, setOpenPermanentDeleteDialog] = useState(false);
  const [selectedUsuario, setSelectedUsuario] = useState<Usuario | null>(null);
  const [tabValue, setTabValue] = useState(0); // 0 = activos, 1 = inactivos
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 8;
  
  const [editForm, setEditForm] = useState({
    rol: '',
    username: '',
    email: '',
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'info',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      const response = await axios.get(`${API_URL}/dashboard/usuarios/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      const usuariosData = Array.isArray(response.data) ? response.data : response.data.results || [];
      setUsuarios(usuariosData);
    } catch (error) {
      console.error('Error al cargar datos:', error);
      showSnackbar('Error al cargar usuarios', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showSnackbar = (message: string, severity: 'success' | 'error' | 'info') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const handleOpenDialog = (usuario: Usuario) => {
    setSelectedUsuario(usuario);
    setEditForm({
      rol: getRolNombre(usuario),
      username: usuario.username,
      email: usuario.email,
    });
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedUsuario(null);
    setEditForm({ rol: '', username: '', email: '' });
  };

  // Abrir diálogo de confirmación para desactivar/activar
  const handleOpenDeleteDialog = (usuario: Usuario) => {
    setSelectedUsuario(usuario);
    setOpenDeleteDialog(true);
  };

  const handleCloseDeleteDialog = () => {
    setOpenDeleteDialog(false);
    setSelectedUsuario(null);
  };

  // Abrir diálogo de confirmación para eliminar permanentemente
  const handleOpenPermanentDeleteDialog = (usuario: Usuario) => {
    setSelectedUsuario(usuario);
    setDeleteConfirmText('');
    setOpenPermanentDeleteDialog(true);
  };

  const handleClosePermanentDeleteDialog = () => {
    setOpenPermanentDeleteDialog(false);
    setSelectedUsuario(null);
    setDeleteConfirmText('');
  };

  // Eliminar usuario permanentemente
  const handlePermanentDelete = async () => {
    if (!selectedUsuario || deleteConfirmText !== selectedUsuario.username) return;

    try {
      const token = localStorage.getItem('access_token');
      
      await axios.delete(
        `${API_URL}/auth/usuarios/${selectedUsuario.id}/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      showSnackbar(
        `Usuario "${selectedUsuario.username}" eliminado permanentemente`,
        'success'
      );
      handleClosePermanentDeleteDialog();
      loadData();
    } catch (error: any) {
      console.error('Error al eliminar usuario:', error);
      const errorMsg = error.response?.data?.detail || 'Error al eliminar usuario';
      showSnackbar(errorMsg, 'error');
    }
  };

  // Desactivar o reactivar usuario (eliminación lógica)
  const handleToggleUserStatus = async () => {
    if (!selectedUsuario) return;

    const isCurrentlyActive = selectedUsuario.profile?.activo !== false && selectedUsuario.esta_activo !== false;
    const newStatus = !isCurrentlyActive;

    try {
      const token = localStorage.getItem('access_token');
      
      await axios.patch(
        `${API_URL}/auth/usuarios/${selectedUsuario.id}/`,
        {
          activo: newStatus,
          profile: {
            activo: newStatus,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      showSnackbar(
        newStatus 
          ? `Usuario "${selectedUsuario.username}" reactivado correctamente` 
          : `Usuario "${selectedUsuario.username}" desactivado correctamente`,
        'success'
      );
      handleCloseDeleteDialog();
      loadData();
    } catch (error: any) {
      console.error('Error al cambiar estado del usuario:', error);
      const errorMsg = error.response?.data?.detail || 'Error al cambiar estado del usuario';
      showSnackbar(errorMsg, 'error');
    }
  };

  const handleSaveChanges = async () => {
    if (!selectedUsuario) return;

    try {
      const token = localStorage.getItem('access_token');
      
      // Actualizar el usuario en el backend
      await axios.patch(
        `${API_URL}/auth/usuarios/${selectedUsuario.id}/`,
        {
          username: editForm.username,
          email: editForm.email,
          profile: {
            rol: editForm.rol,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      showSnackbar('Usuario actualizado correctamente', 'success');
      handleCloseDialog();
      loadData(); // Recargar la lista
    } catch (error: any) {
      console.error('Error al actualizar usuario:', error);
      const errorMsg = error.response?.data?.detail || 'Error al actualizar usuario';
      showSnackbar(errorMsg, 'error');
    }
  };

  const getRolNombre = (usuario: Usuario): string => {
    if (usuario.profile?.rol) return usuario.profile.rol;
    if (usuario.rol) return usuario.rol;
    if (usuario.profile?.es_admin) return 'admin';
    if (usuario.profile?.es_repartidor) return 'repartidor';
    if (usuario.profile?.es_cliente) return 'cliente';
    return 'Sin rol';
  };

  const getRolColor = (usuario: Usuario): 'default' | 'error' | 'info' | 'success' => {
    const rol = getRolNombre(usuario);
    if (rol === 'admin') return 'error';
    if (rol === 'repartidor') return 'info';
    if (rol === 'cliente') return 'success';
    return 'default';
  };

  // Verificar si el usuario está activo
  const isUserActive = (usuario: Usuario): boolean => {
    // Verificar profile.activo primero, luego esta_activo
    if (usuario.profile?.activo !== undefined) return usuario.profile.activo;
    if (usuario.esta_activo !== undefined) return usuario.esta_activo;
    return true; // Por defecto activo
  };

  // Filtrar usuarios según la pestaña
  const usuariosActivos = usuarios.filter(u => isUserActive(u));
  const usuariosInactivos = usuarios.filter(u => !isUserActive(u));
  const usuariosFiltrados = tabValue === 0 ? usuariosActivos : usuariosInactivos;

  // Calcular paginación
  const totalPages = Math.ceil(usuariosFiltrados.length / ITEMS_PER_PAGE);
  const paginatedUsuarios = usuariosFiltrados.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handlePageChange = (_event: React.ChangeEvent<unknown>, page: number) => {
    setCurrentPage(page);
  };

  // Resetear página cuando cambia la pestaña
  useEffect(() => {
    setCurrentPage(1);
  }, [tabValue]);

  if (loading) {
    return (
      <Box sx={{ p: 3, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>
        Gestión de Usuarios
      </Typography>

      {/* Pestañas para filtrar activos/inactivos */}
      <Paper sx={{ mb: 2 }}>
        <Tabs 
          value={tabValue} 
          onChange={(_, newValue) => setTabValue(newValue)}
          indicatorColor="primary"
          textColor="primary"
        >
          <Tab 
            icon={<PersonIcon />} 
            iconPosition="start" 
            label={`Activos (${usuariosActivos.length})`} 
          />
          <Tab 
            icon={<PersonOffIcon />} 
            iconPosition="start" 
            label={`Inactivos (${usuariosInactivos.length})`} 
            sx={{ color: usuariosInactivos.length > 0 ? 'warning.main' : 'inherit' }}
          />
        </Tabs>
      </Paper>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Username</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Rol</TableCell>
              <TableCell>Fecha Registro</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {usuariosFiltrados.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  <Typography variant="body2" color="textSecondary" sx={{ py: 3 }}>
                    {tabValue === 0 ? 'No hay usuarios activos' : 'No hay usuarios inactivos'}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedUsuarios.map((usuario) => (
                <TableRow 
                  key={usuario.id}
                  sx={{ 
                    opacity: isUserActive(usuario) ? 1 : 0.7,
                    backgroundColor: isUserActive(usuario) ? 'inherit' : 'action.hover',
                  }}
                >
                  <TableCell>{usuario.id}</TableCell>
                  <TableCell>
                    {usuario.username}
                    {usuario.first_name && usuario.last_name && (
                      <Typography variant="caption" display="block" color="textSecondary">
                        {usuario.first_name} {usuario.last_name}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>{usuario.email}</TableCell>
                  <TableCell>
                    <Chip label={getRolNombre(usuario)} color={getRolColor(usuario)} size="small" />
                  </TableCell>
                  <TableCell>
                    {usuario.fecha_registro ? new Date(usuario.fecha_registro).toLocaleDateString() : '-'}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={isUserActive(usuario) ? 'Activo' : 'Inactivo'}
                      color={isUserActive(usuario) ? 'success' : 'default'}
                      size="small"
                      variant={isUserActive(usuario) ? 'filled' : 'outlined'}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title="Editar usuario">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleOpenDialog(usuario)}
                      >
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    {isUserActive(usuario) ? (
                      <Tooltip title="Desactivar usuario">
                        <IconButton
                          size="small"
                          color="warning"
                          onClick={() => handleOpenDeleteDialog(usuario)}
                        >
                          <PersonOffIcon />
                        </IconButton>
                      </Tooltip>
                    ) : (
                      <Tooltip title="Reactivar usuario">
                        <IconButton
                          size="small"
                          color="success"
                          onClick={() => handleOpenDeleteDialog(usuario)}
                        >
                          <RestoreIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="Eliminar permanentemente">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleOpenPermanentDeleteDialog(usuario)}
                      >
                        <DeleteForeverIcon />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Paginación */}
      {usuariosFiltrados.length > ITEMS_PER_PAGE && (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 3, gap: 2 }}>
          <Typography variant="body2" color="textSecondary">
            Mostrando {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, usuariosFiltrados.length)} de {usuariosFiltrados.length} usuarios
          </Typography>
          <Pagination
            count={totalPages}
            page={currentPage}
            onChange={handlePageChange}
            color="primary"
            size="large"
            showFirstButton
            showLastButton
            sx={{
              '& .MuiPaginationItem-root': {
                fontWeight: 500,
                '&.Mui-selected': {
                  background: 'linear-gradient(135deg, #2e5a33 0%, #3d7342 100%)',
                  color: 'white',
                },
              },
            }}
          />
        </Box>
      )}

      {/* Dialog para editar usuario */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Editar Usuario</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Nombre de usuario"
              value={editForm.username}
              onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
              fullWidth
              required
            />
            <TextField
              label="Correo electrónico"
              type="email"
              value={editForm.email}
              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              fullWidth
              required
            />
            <FormControl fullWidth required>
              <InputLabel>Rol</InputLabel>
              <Select
                value={editForm.rol}
                label="Rol"
                onChange={(e) => setEditForm({ ...editForm, rol: e.target.value })}
              >
                <MenuItem value="admin">Administrador</MenuItem>
                <MenuItem value="cliente">Cliente</MenuItem>
                <MenuItem value="repartidor">Repartidor</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancelar</Button>
          <Button onClick={handleSaveChanges} variant="contained" color="primary">
            Guardar Cambios
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog de confirmación para desactivar/reactivar usuario */}
      <Dialog open={openDeleteDialog} onClose={handleCloseDeleteDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ 
          backgroundColor: selectedUsuario && isUserActive(selectedUsuario) ? 'warning.light' : 'success.light',
          color: 'white'
        }}>
          {selectedUsuario && isUserActive(selectedUsuario) 
            ? '⚠️ Desactivar Usuario' 
            : '✅ Reactivar Usuario'}
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <DialogContentText>
            {selectedUsuario && isUserActive(selectedUsuario) ? (
              <>
                ¿Estás seguro de que deseas <strong>desactivar</strong> al usuario{' '}
                <strong>"{selectedUsuario?.username}"</strong>?
                <Box component="ul" sx={{ mt: 2, pl: 2 }}>
                  <li>El usuario no podrá iniciar sesión</li>
                  <li>No podrá realizar compras ni acceder a su cuenta</li>
                  <li>Sus datos se conservarán y podrás reactivarlo cuando quieras</li>
                </Box>
              </>
            ) : (
              <>
                ¿Deseas <strong>reactivar</strong> al usuario{' '}
                <strong>"{selectedUsuario?.username}"</strong>?
                <Box component="ul" sx={{ mt: 2, pl: 2 }}>
                  <li>El usuario podrá volver a iniciar sesión</li>
                  <li>Recuperará acceso a su cuenta y funcionalidades</li>
                </Box>
              </>
            )}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseDeleteDialog} variant="outlined">
            Cancelar
          </Button>
          <Button 
            onClick={handleToggleUserStatus} 
            variant="contained" 
            color={selectedUsuario && isUserActive(selectedUsuario) ? 'warning' : 'success'}
            startIcon={selectedUsuario && isUserActive(selectedUsuario) ? <PersonOffIcon /> : <RestoreIcon />}
          >
            {selectedUsuario && isUserActive(selectedUsuario) ? 'Desactivar' : 'Reactivar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog de confirmación para eliminar permanentemente */}
      <Dialog open={openPermanentDeleteDialog} onClose={handleClosePermanentDeleteDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ backgroundColor: 'error.main', color: 'white' }}>
          🗑️ Eliminar Usuario Permanentemente
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <DialogContentText>
            <Box sx={{ mb: 2 }}>
              <strong style={{ color: 'red' }}>⚠️ ADVERTENCIA: Esta acción es irreversible.</strong>
            </Box>
            Estás a punto de eliminar permanentemente al usuario{' '}
            <strong>"{selectedUsuario?.username}"</strong>.
            <Box component="ul" sx={{ mt: 2, pl: 2 }}>
              <li>Se eliminarán todos los datos del usuario</li>
              <li>Se eliminarán sus pedidos y registros asociados</li>
              <li><strong>No se podrá recuperar esta información</strong></li>
            </Box>
            <Box sx={{ mt: 3, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
              Para confirmar, escribe el nombre de usuario: <strong>{selectedUsuario?.username}</strong>
            </Box>
          </DialogContentText>
          <TextField
            fullWidth
            placeholder={`Escribe "${selectedUsuario?.username}" para confirmar`}
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            sx={{ mt: 2 }}
            error={deleteConfirmText.length > 0 && deleteConfirmText !== selectedUsuario?.username}
            helperText={
              deleteConfirmText.length > 0 && deleteConfirmText !== selectedUsuario?.username
                ? 'El nombre no coincide'
                : ''
            }
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleClosePermanentDeleteDialog} variant="outlined">
            Cancelar
          </Button>
          <Button 
            onClick={handlePermanentDelete} 
            variant="contained" 
            color="error"
            disabled={deleteConfirmText !== selectedUsuario?.username}
            startIcon={<DeleteForeverIcon />}
          >
            Eliminar Permanentemente
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}