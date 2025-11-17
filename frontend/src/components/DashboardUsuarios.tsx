/**
 * Dashboard de Gestión de Usuarios
 * Permite asignar roles a usuarios por correo electrónico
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
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  IconButton,
  Alert,
  Snackbar,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { usuariosFirestore, rolesUsuarioFirestore, Usuario, RolUsuario } from '../services/firestore-usuarios';

export default function DashboardUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [roles, setRoles] = useState<RolUsuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedUsuario, setSelectedUsuario] = useState<Usuario | null>(null);
  const [formData, setFormData] = useState({
    nombre_completo: '',
    correo_electronico: '',
    telefono: '',
    id_rol: '',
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
      const [usuariosData, rolesData] = await Promise.all([
        usuariosFirestore.getAll(),
        rolesUsuarioFirestore.getAll(),
      ]);
      setUsuarios(usuariosData);
      setRoles(rolesData);
    } catch (error) {
      console.error('Error al cargar datos:', error);
      showSnackbar('Error al cargar datos', 'error');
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

  const handleOpenDialog = (usuario?: Usuario) => {
    if (usuario) {
      setSelectedUsuario(usuario);
      setFormData({
        nombre_completo: usuario.nombre_completo,
        correo_electronico: usuario.correo_electronico,
        telefono: usuario.telefono || '',
        id_rol: usuario.id_rol,
      });
    } else {
      setSelectedUsuario(null);
      setFormData({
        nombre_completo: '',
        correo_electronico: '',
        telefono: '',
        id_rol: roles.find(r => r.codigo === 'cliente')?.id_rol || '',
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedUsuario(null);
    setFormData({
      nombre_completo: '',
      correo_electronico: '',
      telefono: '',
      id_rol: '',
    });
  };

  const handleSave = async () => {
    try {
      if (!formData.nombre_completo || !formData.correo_electronico || !formData.id_rol) {
        showSnackbar('Por favor completa todos los campos requeridos', 'error');
        return;
      }

      if (selectedUsuario) {
        // Actualizar usuario existente
        const updateData: any = {
          nombre_completo: formData.nombre_completo,
          correo_electronico: formData.correo_electronico,
          id_rol: formData.id_rol,
        };
        
        // Solo incluir teléfono si tiene valor
        if (formData.telefono && formData.telefono.trim() !== '') {
          updateData.telefono = formData.telefono;
        }
        
        await usuariosFirestore.update(selectedUsuario.id_usuario!, updateData);
        showSnackbar('Usuario actualizado correctamente', 'success');
      } else {
        // Crear nuevo usuario
        const newUser: any = {
          nombre_completo: formData.nombre_completo,
          correo_electronico: formData.correo_electronico,
          id_rol: formData.id_rol,
          esta_activo: true,
        };
        
        // Solo incluir teléfono si tiene valor
        if (formData.telefono && formData.telefono.trim() !== '') {
          newUser.telefono = formData.telefono;
        }
        
        await usuariosFirestore.create(newUser);
        showSnackbar('Usuario creado correctamente', 'success');
      }

      handleCloseDialog();
      loadData();
    } catch (error) {
      console.error('Error al guardar usuario:', error);
      showSnackbar('Error al guardar usuario', 'error');
    }
  };

  const handleDelete = async (usuario: Usuario) => {
    if (!window.confirm(`¿Estás seguro de eliminar al usuario ${usuario.nombre_completo}?`)) {
      return;
    }

    try {
      await usuariosFirestore.delete(usuario.id_usuario!);
      showSnackbar('Usuario eliminado correctamente', 'success');
      loadData();
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
      showSnackbar('Error al eliminar usuario', 'error');
    }
  };

  const handleToggleActivo = async (usuario: Usuario) => {
    try {
      await usuariosFirestore.update(usuario.id_usuario!, {
        esta_activo: !usuario.esta_activo,
      });
      showSnackbar(
        `Usuario ${usuario.esta_activo ? 'desactivado' : 'activado'} correctamente`,
        'success'
      );
      loadData();
    } catch (error) {
      console.error('Error al cambiar estado:', error);
      showSnackbar('Error al cambiar estado del usuario', 'error');
    }
  };

  const getRolNombre = (id_rol: string): string => {
    const rol = roles.find(r => r.id_rol === id_rol);
    return rol?.nombre_rol || 'Sin rol';
  };

  const getRolColor = (id_rol: string): 'default' | 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success' => {
    const rol = roles.find(r => r.id_rol === id_rol);
    if (rol?.codigo === 'admin') return 'error';
    if (rol?.codigo === 'repartidor') return 'info';
    return 'default';
  };

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography>Cargando usuarios...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Gestión de Usuarios
        </Typography>
        <Button
          variant="contained"
          startIcon={<PersonAddIcon />}
          onClick={() => handleOpenDialog()}
        >
          Agregar Usuario
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Nombre</TableCell>
              <TableCell>Correo Electrónico</TableCell>
              <TableCell>Teléfono</TableCell>
              <TableCell>Rol</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {usuarios.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  <Typography variant="body2" color="textSecondary" sx={{ py: 3 }}>
                    No hay usuarios registrados
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              usuarios.map((usuario) => (
                <TableRow key={usuario.id_usuario}>
                  <TableCell>{usuario.nombre_completo}</TableCell>
                  <TableCell>{usuario.correo_electronico}</TableCell>
                  <TableCell>{usuario.telefono || '-'}</TableCell>
                  <TableCell>
                    <Chip
                      label={getRolNombre(usuario.id_rol)}
                      color={getRolColor(usuario.id_rol)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={usuario.esta_activo ? 'Activo' : 'Inactivo'}
                      color={usuario.esta_activo ? 'success' : 'default'}
                      size="small"
                      onClick={() => handleToggleActivo(usuario)}
                      sx={{ cursor: 'pointer' }}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={() => handleOpenDialog(usuario)}
                      color="primary"
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(usuario)}
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Dialog para crear/editar usuario */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {selectedUsuario ? 'Editar Usuario' : 'Agregar Usuario'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
            <TextField
              label="Nombre Completo"
              value={formData.nombre_completo}
              onChange={(e) => setFormData({ ...formData, nombre_completo: e.target.value })}
              fullWidth
              required
            />
            <TextField
              label="Correo Electrónico"
              type="email"
              value={formData.correo_electronico}
              onChange={(e) => setFormData({ ...formData, correo_electronico: e.target.value })}
              fullWidth
              required
              disabled={!!selectedUsuario} // No permitir cambiar email en edición
            />
            <TextField
              label="Teléfono"
              value={formData.telefono}
              onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
              fullWidth
            />
            <FormControl fullWidth required>
              <InputLabel>Rol</InputLabel>
              <Select
                value={formData.id_rol}
                onChange={(e) => setFormData({ ...formData, id_rol: e.target.value })}
                label="Rol"
              >
                {roles.map((rol) => (
                  <MenuItem key={rol.id_rol} value={rol.id_rol}>
                    {rol.nombre_rol} ({rol.codigo})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancelar</Button>
          <Button onClick={handleSave} variant="contained">
            {selectedUsuario ? 'Guardar Cambios' : 'Crear Usuario'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar para notificaciones */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
