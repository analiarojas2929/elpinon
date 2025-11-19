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
  CircularProgress,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import HomeIcon from '@mui/icons-material/Home';
import WorkIcon from '@mui/icons-material/Work';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import StarIcon from '@mui/icons-material/Star';
import { db } from '../../config/firebase';
import { collection, query, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';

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

// Estilos comunes para los TextFields
const textFieldStyles = {
  '& .MuiOutlinedInput-root': {
    borderRadius: { xs: '12px', sm: '14px' },
    backgroundColor: '#ffffff',
    fontSize: { xs: '0.875rem', sm: '1rem' },
    border: '1.5px solid #e8e8e8',
    transition: 'all 0.3s ease',
    '& fieldset': {
      border: 'none',
    },
    '&:hover': {
      backgroundColor: '#ffffff',
      border: '1.5px solid #2e5a33',
      boxShadow: '0 2px 8px rgba(46, 90, 51, 0.1)',
      transform: 'translateY(-1px)',
    },
    '&.Mui-focused': {
      backgroundColor: '#ffffff',
      border: '2px solid #2e5a33',
      boxShadow: '0 4px 12px rgba(46, 90, 51, 0.15)',
    },
    '& input::placeholder': {
      color: '#aaa',
      opacity: 1,
    },
    '& textarea::placeholder': {
      color: '#aaa',
      opacity: 1,
    }
  },
  '& .MuiInputLabel-root': {
    fontSize: { xs: '0.875rem', sm: '1rem' },
    fontWeight: 500,
    color: '#555',
    backgroundColor: 'transparent',
    '&.Mui-focused': {
      color: '#2e5a33',
      fontWeight: 600,
    },
    '&.MuiInputLabel-shrink': {
      backgroundColor: '#fafbfc',
      padding: '0 8px',
    }
  },
  '& .MuiFormHelperText-root': {
    marginLeft: '8px',
    fontSize: '0.75rem',
    color: '#777',
  }
  
};

interface Address {
  id: string;
  alias?: string;
  tipo: 'casa' | 'trabajo' | 'otro';
  calle: string;
  numero: string;
  comuna: string;
  region: string;
  instrucciones_entrega: string;
  telefono: string;
  es_principal: boolean;
  latitud?: number;
  longitud?: number;
}

interface Region {
  id: string;
  nombre: string;
  codigo: string;
}

interface Comuna {
  id: string;
  nombre: string;
  region_id: string;
}

const emptyAddress: Omit<Address, 'id'> = {
  alias: '',
  tipo: 'casa',
  calle: '',
  numero: '',
  comuna: '',
  region: '',
  instrucciones_entrega: '',
  telefono: '',
  es_principal: false,
};

const getAddressIcon = (tipo: Address['tipo']) => {
  switch (tipo) {
    case 'casa': return <HomeIcon />;
    case 'trabajo': return <WorkIcon />;
    default: return <LocationOnIcon />;
  }
};

const CustomerAddresses: React.FC = () => {
  const { user } = useFirebaseAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [regiones, setRegiones] = useState<Region[]>([]);
  const [comunas, setComunas] = useState<Comuna[]>([]);
  const [comunasFiltradas, setComunasFiltradas] = useState<Comuna[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [formData, setFormData] = useState(emptyAddress);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info'
  });

  // Cargar regiones y comunas desde Firestore
  useEffect(() => {
    const fetchRegionesYComunas = async () => {
      try {
        console.log('📥 [REGIONES] Cargando desde Firebase...');
        
        // Cargar regiones
        const regionesRef = collection(db, 'regiones');
        const regionesSnapshot = await getDocs(regionesRef);
        const regionesData: Region[] = [];
        regionesSnapshot.forEach((doc) => {
          regionesData.push({
            id: doc.id,
            ...doc.data()
          } as Region);
        });
        setRegiones(regionesData);
        console.log('✅ [REGIONES] Cargadas:', regionesData.length);

        // Cargar comunas
        const comunasRef = collection(db, 'comunas');
        const comunasSnapshot = await getDocs(comunasRef);
        const comunasData: Comuna[] = [];
        comunasSnapshot.forEach((doc) => {
          comunasData.push({
            id: doc.id,
            ...doc.data()
          } as Comuna);
        });
        setComunas(comunasData);
        console.log('✅ [COMUNAS] Cargadas:', comunasData.length);
      } catch (error) {
        console.error('❌ [REGIONES/COMUNAS] Error al cargar:', error);
      }
    };

    fetchRegionesYComunas();
  }, []);

  useEffect(() => {
    const fetchAddresses = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        console.log('📥 [DIRECCIONES] Cargando desde Firebase...', user.uid);
        const addressesRef = collection(db, 'usuarios', user.uid, 'direcciones');
        const querySnapshot = await getDocs(addressesRef);
        
        const fetchedAddresses: Address[] = [];
        querySnapshot.forEach((doc) => {
          fetchedAddresses.push({
            id: doc.id,
            ...doc.data()
          } as Address);
        });

        console.log('✅ [DIRECCIONES] Cargadas:', fetchedAddresses.length);
        setAddresses(fetchedAddresses);
      } catch (error) {
        console.error('❌ [DIRECCIONES] Error al cargar:', error);
        setSnackbar({
          open: true,
          message: 'Error al cargar las direcciones',
          severity: 'error'
        });
      } finally {
        setLoading(false);
      }
    };

    fetchAddresses();
  }, [user]);

  const handleAddNew = () => {
    setEditingAddress(null);
    setFormData(emptyAddress);
    setComunasFiltradas([]);
    setDialogOpen(true);
  };

  const handleEdit = (address: Address) => {
    setEditingAddress(address);
    setFormData(address);
    
    // Filtrar comunas según la región de la dirección
    if (address.region) {
      const regionSeleccionada = regiones.find(r => r.nombre === address.region);
      if (regionSeleccionada) {
        const comunasFiltradas = comunas.filter(c => c.region_id === regionSeleccionada.id);
        setComunasFiltradas(comunasFiltradas);
      }
    }
    
    setDialogOpen(true);
  };

  const handleDelete = async (addressId: string) => {
    if (!user) return;
    
    if (window.confirm('¿Estás seguro de que quieres eliminar esta dirección?')) {
      try {
        console.log('🗑️ [DIRECCIONES] Eliminando:', addressId);
        await deleteDoc(doc(db, 'usuarios', user.uid, 'direcciones', addressId));
        setAddresses(prev => prev.filter(addr => addr.id !== addressId));
        console.log('✅ [DIRECCIONES] Eliminada exitosamente');
        setSnackbar({
          open: true,
          message: '✅ Dirección eliminada exitosamente',
          severity: 'success'
        });
      } catch (error) {
        console.error('❌ [DIRECCIONES] Error al eliminar:', error);
        setSnackbar({
          open: true,
          message: '❌ Error al eliminar la dirección',
          severity: 'error'
        });
      }
    }
  };

  const handleSetDefault = async (addressId: string) => {
    if (!user) return;

    try {
      console.log('⭐ [DIRECCIONES] Estableciendo predeterminada:', addressId);
      // Actualizar todas las direcciones para quitar es_principal
      const updatePromises = addresses.map(async (addr) => {
        const addressRef = doc(db, 'usuarios', user.uid, 'direcciones', addr.id);
        await updateDoc(addressRef, {
          es_principal: addr.id === addressId
        });
      });

      await Promise.all(updatePromises);

      setAddresses(prev => prev.map(addr => ({
        ...addr,
        es_principal: addr.id === addressId
      })));
      
      console.log('✅ [DIRECCIONES] Predeterminada actualizada');
      setSnackbar({
        open: true,
        message: '✅ Dirección predeterminada actualizada',
        severity: 'success'
      });
    } catch (error) {
      console.error('❌ [DIRECCIONES] Error al actualizar predeterminada:', error);
      setSnackbar({
        open: true,
        message: '❌ Error al actualizar la dirección predeterminada',
        severity: 'error'
      });
    }
  };

  const handleSave = async () => {
    if (!user) return;

    if (!formData.alias || !formData.calle || !formData.numero || !formData.comuna || !formData.region || !formData.telefono) {
      setSnackbar({
        open: true,
        message: '⚠️ Por favor completa todos los campos obligatorios',
        severity: 'error'
      });
      return;
    }

    try {
      console.log('💾 [DIRECCIONES] Guardando...', formData);
      const addressesRef = collection(db, 'usuarios', user.uid, 'direcciones');

      if (editingAddress) {
        // Editar dirección existente
        console.log('📝 [DIRECCIONES] Actualizando:', editingAddress.id);
        const addressRef = doc(db, 'usuarios', user.uid, 'direcciones', editingAddress.id);
        await updateDoc(addressRef, {
          ...formData,
          fecha_actualizacion: serverTimestamp(),
        });

        setAddresses(prev => prev.map(addr => 
          addr.id === editingAddress.id ? { ...formData, id: editingAddress.id } : addr
        ));
        
        console.log('✅ [DIRECCIONES] Actualizada exitosamente');
        setSnackbar({
          open: true,
          message: '✅ Dirección actualizada exitosamente',
          severity: 'success'
        });
      } else {
        // Agregar nueva dirección
        console.log('➕ [DIRECCIONES] Agregando nueva dirección');
        const newAddress = {
          ...formData,
          es_principal: addresses.length === 0,
          fecha_creacion: serverTimestamp(),
        };

        const docRef = await addDoc(addressesRef, newAddress);
        
        setAddresses(prev => [...prev, { ...formData, id: docRef.id, es_principal: addresses.length === 0 }]);
        
        console.log('✅ [DIRECCIONES] Agregada exitosamente, ID:', docRef.id);
        setSnackbar({
          open: true,
          message: '✅ Nueva dirección agregada exitosamente',
          severity: 'success'
        });
      }

      setDialogOpen(false);
    } catch (error) {
      console.error('❌ [DIRECCIONES] Error al guardar:', error);
      setSnackbar({
        open: true,
        message: `❌ Error: ${error instanceof Error ? error.message : 'Error al guardar la dirección'}`,
        severity: 'error'
      });
    }
  };

  const handleChange = (field: keyof typeof formData) => (event: React.ChangeEvent<HTMLInputElement>) => {
    let value = event.target.value;
    
    // Si se cambia la región, filtrar las comunas correspondientes
    if (field === 'region') {
      const regionSeleccionada = regiones.find(r => r.nombre === value);
      if (regionSeleccionada) {
        const comunasFiltradas = comunas.filter(c => c.region_id === regionSeleccionada.id);
        setComunasFiltradas(comunasFiltradas);
        // Limpiar la comuna seleccionada al cambiar de región
        setFormData(prev => ({ ...prev, region: value, comuna: '' }));
        return;
      }
    }
    
    // Formateo automático para teléfono chileno
    if (field === 'telefono') {
      // Eliminar todo excepto números
      const numbers = value.replace(/\D/g, '');
      
      // Si está vacío, permitir
      if (numbers.length === 0) {
        value = '';
      } else if (numbers.startsWith('56')) {
        // Si ya empieza con 56, formatear: +56 9 XXXX XXXX
        const phoneNumbers = numbers.substring(2); // Quitar el 56
        if (phoneNumbers.length === 0) {
          value = '+56 ';
        } else if (phoneNumbers.length <= 1) {
          value = `+56 ${phoneNumbers}`;
        } else if (phoneNumbers.length <= 5) {
          value = `+56 ${phoneNumbers.substring(0, 1)} ${phoneNumbers.substring(1)}`;
        } else {
          value = `+56 ${phoneNumbers.substring(0, 1)} ${phoneNumbers.substring(1, 5)} ${phoneNumbers.substring(5, 9)}`;
        }
      } else {
        // Si no empieza con 56, asumir que es número local (9XXXXXXXX)
        if (numbers.length <= 1) {
          value = `+56 ${numbers}`;
        } else if (numbers.length <= 5) {
          value = `+56 ${numbers.substring(0, 1)} ${numbers.substring(1)}`;
        } else {
          value = `+56 ${numbers.substring(0, 1)} ${numbers.substring(1, 5)} ${numbers.substring(5, 9)}`;
        }
      }
    }
    
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress sx={{ color: '#2e5a33' }} />
      </Box>
    );
  }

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
                      {address.alias || 'Sin nombre'}
                    </Typography>
                    {address.es_principal && (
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
                  {address.calle} {address.numero}
                </Typography>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  {address.comuna}, {address.region}
                </Typography>
                
                {address.instrucciones_entrega && (
                  <Typography variant="body2" sx={{ fontStyle: 'italic', color: '#666', mb: 2 }}>
                    "{address.instrucciones_entrega}"
                  </Typography>
                )}

                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  Teléfono: {address.telefono}
                </Typography>

                {!address.es_principal && (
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
        PaperProps={{
          sx: {
            m: { xs: 2, sm: 3 },
            maxWidth: { xs: 'calc(100% - 32px)', sm: '900px' },
            borderRadius: { xs: '16px', sm: '20px' },
            boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
          }
        }}
      >
        <DialogTitle sx={{ 
          pb: 2, 
          pt: 5,
          px: { xs: 2, sm: 5 },
          background: 'linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%)',
          color: 'white',
          borderTopLeftRadius: { xs: '16px', sm: '20px' },
          borderTopRightRadius: { xs: '16px', sm: '20px' },
        }}>
          <Typography 
            variant="h5" 
            sx={{ 
              fontWeight: 'bold',
              fontSize: { xs: '1.25rem', sm: '1.5rem' }
            }}
          >
            {editingAddress ? 'Editar Dirección' : 'Agregar Nueva Dirección'}
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 5 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Nombre de la dirección *"
                value={formData.alias}
                onChange={handleChange('alias')}
                placeholder="Ej: Mi Casa, Oficina"
                sx={textFieldStyles}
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
                InputLabelProps={{ shrink: true }}
                sx={textFieldStyles}
              >
                <option value="casa">Casa</option>
                <option value="trabajo">Trabajo</option>
                <option value="otro">Otro</option>
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Calle *"
                value={formData.calle}
                onChange={handleChange('calle')}
                placeholder="Av. Las Condes"
                sx={textFieldStyles}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Número *"
                value={formData.numero}
                onChange={handleChange('numero')}
                placeholder="1234"
                sx={textFieldStyles}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                select
                label="Región *"
                value={formData.region}
                onChange={handleChange('region')}
                SelectProps={{ native: true }}
                InputLabelProps={{ shrink: true }}
                sx={textFieldStyles}
              >
                <option value="">Seleccione una región</option>
                {regiones.map((region) => (
                  <option key={region.id} value={region.nombre}>
                    {region.nombre}
                  </option>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                select
                label="Comuna *"
                value={formData.comuna}
                onChange={handleChange('comuna')}
                SelectProps={{ native: true }}
                InputLabelProps={{ shrink: true }}
                disabled={!formData.region}
                sx={textFieldStyles}
              >
                <option value="">Seleccione una comuna</option>
                {comunasFiltradas.map((comuna) => (
                  <option key={comuna.id} value={comuna.nombre}>
                    {comuna.nombre}
                  </option>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Teléfono de contacto *"
                value={formData.telefono}
                onChange={handleChange('telefono')}
                placeholder="+56 9 XXXX XXXX"
                helperText="Formato: +56 9 XXXX XXXX"
                sx={{
                  ...textFieldStyles,
                  '& .MuiFormHelperText-root': {
                    fontSize: { xs: '0.7rem', sm: '0.75rem' }
                  }
                }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                label="Instrucciones de entrega"
                value={formData.instrucciones_entrega}
                onChange={handleChange('instrucciones_entrega')}
                placeholder="Edificio color beige, portón negro, etc."
                multiline
                rows={2}
                sx={textFieldStyles}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ 
          px: { xs: 2.5, sm: 3.5 }, 
          py: { xs: 2, sm: 2.5 }, 
          backgroundColor: '#fafbfc',
          gap: { xs: 1.5, sm: 2 },
          flexDirection: { xs: 'column', sm: 'row' },
          borderTop: '1px solid #e8e8e8'
        }}>
          <Button 
            onClick={() => setDialogOpen(false)}
            fullWidth={true}
            sx={{
              borderRadius: { xs: '12px', sm: '12px' },
              px: { xs: 3, sm: 4 },
              py: { xs: 1.2, sm: 1.3 },
              fontSize: { xs: '0.9rem', sm: '1rem' },
              fontWeight: 600,
              color: '#555',
              backgroundColor: '#f0f0f0',
              border: '1.5px solid #e0e0e0',
              width: { xs: '100%', sm: 'auto' },
              minWidth: { sm: '140px' },
              transition: 'all 0.3s ease',
              '&:hover': {
                backgroundColor: '#e8e8e8',
                borderColor: '#d0d0d0',
                transform: 'translateY(-1px)',
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
              }
            }}
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleSave}
            variant="contained"
            fullWidth={true}
            sx={{
              borderRadius: { xs: '12px', sm: '12px' },
              px: { xs: 3, sm: 4 },
              py: { xs: 1.2, sm: 1.3 },
              fontSize: { xs: '0.9rem', sm: '1rem' },
              fontWeight: 600,
              width: { xs: '100%', sm: 'auto' },
              minWidth: { sm: '140px' },
              background: 'linear-gradient(135deg, #2e5a33 0%, #3d7547 50%, #4a8c5a 100%)',
              boxShadow: '0 4px 14px rgba(46, 90, 51, 0.35)',
              transition: 'all 0.3s ease',
              '&:hover': {
                background: 'linear-gradient(135deg, #1a3d1e 0%, #2e5a33 50%, #3d7547 100%)',
                boxShadow: '0 6px 20px rgba(46, 90, 51, 0.45)',
                transform: 'translateY(-2px)',
              },
              '&:active': {
                transform: 'translateY(0px)',
                boxShadow: '0 2px 8px rgba(46, 90, 51, 0.3)',
              }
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
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default CustomerAddresses;
