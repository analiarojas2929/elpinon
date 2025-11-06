import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Chip,
  Alert,
  Snackbar,
  Grid,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import HomeIcon from '@mui/icons-material/Home';
import WorkIcon from '@mui/icons-material/Work';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import StarIcon from '@mui/icons-material/Star';

const AddressCard = styled(Card)({
  borderRadius: '15px',
  boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
  border: '1px solid rgba(46, 90, 51, 0.1)',
  transition: 'all 0.3s ease',
  cursor: 'pointer',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(0,0,0,0.12)',
  },
});

const AddAddressCard = styled(Card)({
  borderRadius: '15px',
  border: '2px dashed #2e5a33',
  backgroundColor: 'rgba(46, 90, 51, 0.02)',
  cursor: 'pointer',
  transition: 'all 0.3s ease',
  '&:hover': {
    backgroundColor: 'rgba(46, 90, 51, 0.05)',
    borderColor: '#1a3d1e',
  },
});

interface Address {
  id: string;
  alias: string;
  tipo: 'casa' | 'trabajo' | 'otro';
  direccion: string;
  comuna: string;
  region: string;
  codigoPostal: string;
  referencia: string;
  telefono: string;
  predeterminada: boolean;
}

// Direcciones de ejemplo
const initialAddresses: Address[] = [
  {
    id: '1',
    alias: 'Mi Casa',
    tipo: 'casa',
    direccion: 'Av. Las Condes 1234, Depto 501',
    comuna: 'Las Condes',
    region: 'Región Metropolitana',
    codigoPostal: '7550000',
    referencia: 'Edificio color beige, portón negro',
    telefono: '+56 9 8765 4321',
    predeterminada: true,
  },
  {
    id: '2',
    alias: 'Oficina',
    tipo: 'trabajo',
    direccion: 'Paseo Huérfanos 670, Piso 12',
    comuna: 'Santiago Centro',
    region: 'Región Metropolitana',
    codigoPostal: '8320000',
    referencia: 'Torre empresarial, recepción en el primer piso',
    telefono: '+56 2 2234 5678',
    predeterminada: false,
  },
];

const emptyAddress: Omit<Address, 'id'> = {
  alias: '',
  tipo: 'casa',
  direccion: '',
  comuna: '',
  region: 'Región Metropolitana',
  codigoPostal: '',
  referencia: '',
  telefono: '',
  predeterminada: false,
};

const getAddressIcon = (tipo: Address['tipo']) => {
  switch (tipo) {
    case 'casa': return <HomeIcon />;
    case 'trabajo': return <WorkIcon />;
    default: return <LocationOnIcon />;
  }
};

const CustomerAddresses: React.FC = () => {
  const [addresses, setAddresses] = useState<Address[]>(initialAddresses);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [formData, setFormData] = useState(emptyAddress);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info'
  });

  const handleAddNew = () => {
    setEditingAddress(null);
    setFormData(emptyAddress);
    setDialogOpen(true);
  };

  const handleEdit = (address: Address) => {
    setEditingAddress(address);
    setFormData(address);
    setDialogOpen(true);
  };

  const handleDelete = (addressId: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar esta dirección?')) {
      setAddresses(prev => prev.filter(addr => addr.id !== addressId));
      setSnackbar({
        open: true,
        message: 'Dirección eliminada exitosamente',
        severity: 'success'
      });
    }
  };

  const handleSetDefault = (addressId: string) => {
    setAddresses(prev => prev.map(addr => ({
      ...addr,
      predeterminada: addr.id === addressId
    })));
    setSnackbar({
      open: true,
      message: 'Dirección predeterminada actualizada',
      severity: 'success'
    });
  };

  const handleSave = () => {
    if (!formData.alias || !formData.direccion || !formData.comuna || !formData.telefono) {
      setSnackbar({
        open: true,
        message: 'Por favor completa todos los campos obligatorios',
        severity: 'error'
      });
      return;
    }

    if (editingAddress) {
      // Editar dirección existente
      setAddresses(prev => prev.map(addr => 
        addr.id === editingAddress.id ? { ...formData, id: editingAddress.id } : addr
      ));
      setSnackbar({
        open: true,
        message: 'Dirección actualizada exitosamente',
        severity: 'success'
      });
    } else {
      // Agregar nueva dirección
      const newAddress: Address = {
        ...formData,
        id: Date.now().toString(),
        predeterminada: addresses.length === 0, // Primera dirección será predeterminada
      };
      setAddresses(prev => [...prev, newAddress]);
      setSnackbar({
        open: true,
        message: 'Nueva dirección agregada exitosamente',
        severity: 'success'
      });
    }

    setDialogOpen(false);
  };

  const handleChange = (field: keyof typeof formData) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#2e5a33' }}>
          Mis Direcciones
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddNew}
          sx={{
            background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
            '&:hover': {
              background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
            },
          }}
        >
          Agregar Dirección
        </Button>
      </Box>

      <Grid container spacing={3}>
        {addresses.map((address) => (
          <Grid size={{ xs: 12, md: 6 }} key={address.id}>
            <AddressCard>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {getAddressIcon(address.tipo)}
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                      {address.alias}
                    </Typography>
                    {address.predeterminada && (
                      <Chip
                        icon={<StarIcon />}
                        label="Predeterminada"
                        size="small"
                        sx={{ bgcolor: '#2e5a33', color: 'white' }}
                      />
                    )}
                  </Box>
                  <Box>
                    <IconButton
                      size="small"
                      onClick={() => handleEdit(address)}
                      sx={{ color: '#2e5a33' }}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(address.id)}
                      sx={{ color: '#f44336' }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                </Box>

                <Typography variant="body1" sx={{ fontWeight: 500, mb: 1 }}>
                  {address.direccion}
                </Typography>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  {address.comuna}, {address.region}
                </Typography>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Código Postal: {address.codigoPostal}
                </Typography>
                
                {address.referencia && (
                  <Typography variant="body2" sx={{ fontStyle: 'italic', color: '#666', mb: 2 }}>
                    "{address.referencia}"
                  </Typography>
                )}

                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  Teléfono: {address.telefono}
                </Typography>

                {!address.predeterminada && (
                  <Button
                    size="small"
                    onClick={() => handleSetDefault(address.id)}
                    sx={{ mt: 2, color: '#2e5a33' }}
                  >
                    Establecer como predeterminada
                  </Button>
                )}
              </CardContent>
            </AddressCard>
          </Grid>
        ))}

        {/* Card para agregar nueva dirección */}
        <Grid size={{ xs: 12, md: 6 }}>
          <AddAddressCard onClick={handleAddNew}>
            <CardContent sx={{ 
              p: 4, 
              textAlign: 'center',
              minHeight: '200px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center'
            }}>
              <AddIcon sx={{ fontSize: 48, color: '#2e5a33', mb: 2 }} />
              <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#2e5a33', mb: 1 }}>
                Agregar Nueva Dirección
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Añade una nueva dirección para tus envíos
              </Typography>
            </CardContent>
          </AddAddressCard>
        </Grid>
      </Grid>

      {/* Dialog para agregar/editar dirección */}
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {editingAddress ? 'Editar Dirección' : 'Agregar Nueva Dirección'}
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Nombre de la dirección *"
                value={formData.alias}
                onChange={handleChange('alias')}
                placeholder="Ej: Mi Casa, Oficina"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                select
                label="Tipo de dirección"
                value={formData.tipo}
                onChange={handleChange('tipo')}
                SelectProps={{ native: true }}
              >
                <option value="casa">Casa</option>
                <option value="trabajo">Trabajo</option>
                <option value="otro">Otro</option>
              </TextField>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Dirección completa *"
                value={formData.direccion}
                onChange={handleChange('direccion')}
                placeholder="Calle, número, depto/casa"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Comuna *"
                value={formData.comuna}
                onChange={handleChange('comuna')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Región"
                value={formData.region}
                onChange={handleChange('region')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Código Postal"
                value={formData.codigoPostal}
                onChange={handleChange('codigoPostal')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Teléfono de contacto *"
                value={formData.telefono}
                onChange={handleChange('telefono')}
                placeholder="+56 9 XXXX XXXX"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField
                fullWidth
                label="Referencias adicionales"
                value={formData.referencia}
                onChange={handleChange('referencia')}
                placeholder="Color del edificio, puntos de referencia, etc."
                multiline
                rows={2}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSave}
            variant="contained"
            sx={{
              background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
              '&:hover': {
                background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
              },
            }}
          >
            {editingAddress ? 'Actualizar' : 'Agregar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default CustomerAddresses;
