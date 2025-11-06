import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Grid,
  Avatar,
  IconButton,
  Alert,
  Snackbar,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import { auth } from '../../config/firebase';
import { updateProfile } from 'firebase/auth';

const ProfileCard = styled(Card)({
  borderRadius: '20px',
  boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
  border: '1px solid rgba(46, 90, 51, 0.1)',
});

const AvatarContainer = styled(Box)({
  position: 'relative',
  display: 'inline-block',
});

const CameraButton = styled(IconButton)({
  position: 'absolute',
  bottom: -5,
  right: -5,
  backgroundColor: '#2e5a33',
  color: 'white',
  width: 40,
  height: 40,
  '&:hover': {
    backgroundColor: '#1a3d1e',
  },
});

interface UserProfile {
  displayName: string;
  email: string;
  phone: string;
  birthDate: string;
  preferredLanguage: string;
}

const CustomerProfile: React.FC = () => {
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState<UserProfile>({
    displayName: auth.currentUser?.displayName || '',
    email: auth.currentUser?.email || '',
    phone: '',
    birthDate: '',
    preferredLanguage: 'es',
  });
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error' | 'warning' | 'info'
  });

  useEffect(() => {
    // Cargar datos adicionales del perfil desde localStorage o API
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
      const parsedProfile = JSON.parse(savedProfile);
      setProfile(prev => ({ ...prev, ...parsedProfile }));
    }
  }, []);

  const handleEdit = () => {
    setEditing(true);
  };

  const handleCancel = () => {
    setEditing(false);
    // Restaurar datos originales
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
      const parsedProfile = JSON.parse(savedProfile);
      setProfile(prev => ({ ...prev, ...parsedProfile }));
    }
  };

  const handleSave = async () => {
    try {
      // Actualizar en Firebase Auth
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, {
          displayName: profile.displayName,
        });
      }

      // Guardar datos adicionales en localStorage (en una app real, sería en una base de datos)
      localStorage.setItem('userProfile', JSON.stringify(profile));
      
      setEditing(false);
      setSnackbar({
        open: true,
        message: 'Perfil actualizado exitosamente',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error al actualizar perfil:', error);
      setSnackbar({
        open: true,
        message: 'Error al actualizar el perfil',
        severity: 'error'
      });
    }
  };

  const handleChange = (field: keyof UserProfile) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setProfile(prev => ({
      ...prev,
      [field]: event.target.value
    }));
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // En una app real, aquí subirías la imagen a un servidor
      console.log('Nueva foto de perfil:', file);
      setSnackbar({
        open: true,
        message: 'Funcionalidad de cambio de avatar en desarrollo',
        severity: 'info'
      });
    }
  };

  return (
    <Box>
      <ProfileCard>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 3, color: '#2e5a33' }}>
            Información Personal
          </Typography>

          <Grid container spacing={4}>
            <Grid size={{ xs: 12, md: 4 }} sx={{ textAlign: 'center' }}>
              <AvatarContainer>
                <Avatar
                  src={auth.currentUser?.photoURL || ''}
                  alt={profile.displayName}
                  sx={{ width: 120, height: 120, mx: 'auto', mb: 2 }}
                >
                  {profile.displayName.charAt(0).toUpperCase()}
                </Avatar>
                {editing && (
                  <>
                    <input
                      accept="image/*"
                      style={{ display: 'none' }}
                      id="avatar-upload"
                      type="file"
                      onChange={handleAvatarChange}
                    />
                    <label htmlFor="avatar-upload">
                      <CameraButton>
                        <PhotoCameraIcon fontSize="small" />
                      </CameraButton>
                    </label>
                  </>
                )}
              </AvatarContainer>
              <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
                {profile.displayName || 'Usuario'}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Cliente desde marzo 2024
              </Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 8 }}>
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Nombre completo"
                    value={profile.displayName}
                    onChange={handleChange('displayName')}
                    disabled={!editing}
                    variant={editing ? 'outlined' : 'filled'}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Correo electrónico"
                    value={profile.email}
                    disabled
                    variant="filled"
                    helperText="No se puede modificar el email"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Teléfono móvil"
                    value={profile.phone}
                    onChange={handleChange('phone')}
                    disabled={!editing}
                    variant={editing ? 'outlined' : 'filled'}
                    placeholder="+56 9 XXXX XXXX"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Fecha de nacimiento"
                    type="date"
                    value={profile.birthDate}
                    onChange={handleChange('birthDate')}
                    disabled={!editing}
                    variant={editing ? 'outlined' : 'filled'}
                    InputLabelProps={{
                      shrink: true,
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    select
                    label="Idioma preferido"
                    value={profile.preferredLanguage}
                    onChange={handleChange('preferredLanguage')}
                    disabled={!editing}
                    variant={editing ? 'outlined' : 'filled'}
                    SelectProps={{
                      native: true,
                    }}
                  >
                    <option value="es">Español</option>
                    <option value="en">English</option>
                  </TextField>
                </Grid>
              </Grid>
            </Grid>
          </Grid>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 4 }}>
            {editing ? (
              <>
                <Button
                  variant="outlined"
                  startIcon={<CancelIcon />}
                  onClick={handleCancel}
                  sx={{ borderColor: '#f44336', color: '#f44336' }}
                >
                  Cancelar
                </Button>
                <Button
                  variant="contained"
                  startIcon={<SaveIcon />}
                  onClick={handleSave}
                  sx={{
                    background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
                    '&:hover': {
                      background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
                    },
                  }}
                >
                  Guardar Cambios
                </Button>
              </>
            ) : (
              <Button
                variant="contained"
                startIcon={<EditIcon />}
                onClick={handleEdit}
                sx={{
                  background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
                  '&:hover': {
                    background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
                  },
                }}
              >
                Editar Perfil
              </Button>
            )}
          </Box>
        </CardContent>
      </ProfileCard>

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

export default CustomerProfile;
