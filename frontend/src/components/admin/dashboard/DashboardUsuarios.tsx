/**
 * Dashboard de Gestión de Usuarios
 * Permite ver y editar los roles de usuarios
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
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://127.0.0.1:8001/api';

interface Usuario {
  id: number;
  username: string;
  email: string;
  rol?: string;
  profile?: {
    rol?: string;
    es_admin?: boolean;
    es_cliente?: boolean;
    es_repartidor?: boolean;
  };
  fecha_registro?: string;
  esta_activo?: boolean;
}

export default function DashboardUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedUsuario, setSelectedUsuario] = useState<Usuario | null>(null);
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
            {usuarios.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center">
                  <Typography variant="body2" color="textSecondary" sx={{ py: 3 }}>
                    No hay usuarios registrados
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              usuarios.map((usuario) => (
                <TableRow key={usuario.id}>
                  <TableCell>{usuario.id}</TableCell>
                  <TableCell>{usuario.username}</TableCell>
                  <TableCell>{usuario.email}</TableCell>
                  <TableCell>
                    <Chip label={getRolNombre(usuario)} color={getRolColor(usuario)} size="small" />
                  </TableCell>
                  <TableCell>
                    {usuario.fecha_registro ? new Date(usuario.fecha_registro).toLocaleDateString() : '-'}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={usuario.esta_activo ? 'Activo' : 'Inactivo'}
                      color={usuario.esta_activo ? 'success' : 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => handleOpenDialog(usuario)}
                      title="Editar usuario"
                    >
                      <EditIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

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