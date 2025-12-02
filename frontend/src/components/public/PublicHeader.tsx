import React, { useState } from 'react';
import {
  AppBar, Toolbar, Typography, Button, Box, Badge, IconButton,
  Menu, MenuItem, Avatar, Tooltip
} from '@mui/material';
import { 
  ShoppingCart, Person, ExitToApp, Dashboard as DashboardIcon,
  Store as StoreIcon
} from '@mui/icons-material';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context';
import { useAuth } from '../../context/AuthContext';

interface PublicHeaderProps {
  onCartClick?: () => void;
}

const PublicHeader: React.FC<PublicHeaderProps> = ({ onCartClick }) => {
  const { user, logout } = useAuth();
  // Usar solo AuthContext
  const { getTotalItems } = useCart();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  
  const isAuthenticated = !!user;

  const handleUserMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleUserMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    try {
  await logout();
      handleUserMenuClose();
      navigate('/');
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  const goToDashboard = () => {
    handleUserMenuClose();
    navigate('/dashboard');
  };

  return (
    <AppBar position="sticky" sx={{ backgroundColor: '#2E7D32' }}>
      <Toolbar>
        {/* Logo y nombre */}
        <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
          <StoreIcon sx={{ mr: 1 }} />
          <Typography
            variant="h6"
            component={Link}
            to="/"
            sx={{
              textDecoration: 'none',
              color: 'inherit',
              fontWeight: 'bold'
            }}
          >
            Abarrotes Express
          </Typography>
        </Box>

        {/* Navegación */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {/* Carrito de compras */}
          <Tooltip title="Carrito de compras">
            <IconButton
              color="inherit"
              onClick={onCartClick}
            >
              <Badge badgeContent={getTotalItems()} color="error">
                <ShoppingCart />
              </Badge>
            </IconButton>
          </Tooltip>

          {/* Menú de usuario */}
          {isAuthenticated ? (
            <Box>
              <Tooltip title="Menú de usuario">
                <IconButton
                  color="inherit"
                  onClick={handleUserMenuOpen}
                >
                  <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.dark' }}>
                     {user?.first_name ? user.first_name[0].toUpperCase() : user?.email ? user.email[0].toUpperCase() : 'U'}
                  </Avatar>
                </IconButton>
              </Tooltip>
              
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleUserMenuClose}
                anchorOrigin={{
                  vertical: 'bottom',
                  horizontal: 'right',
                }}
                transformOrigin={{
                  vertical: 'top',
                  horizontal: 'right',
                }}
              >
                <MenuItem disabled>
                  <Typography variant="body2">
                     {user?.nombre_completo || user?.email}
                  </Typography>
                </MenuItem>
                
                <MenuItem onClick={goToDashboard}>
                  <DashboardIcon sx={{ mr: 1 }} />
                  Dashboard
                </MenuItem>
                
                <MenuItem onClick={handleLogout}>
                  <ExitToApp sx={{ mr: 1 }} />
                  Cerrar Sesión
                </MenuItem>
              </Menu>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                color="inherit"
                component={Link}
                to="/login"
                startIcon={<Person />}
              >
                Iniciar Sesión
              </Button>
              <Button
                variant="outlined"
                color="inherit"
                component={Link}
                to="/register"
                sx={{
                  borderColor: 'white',
                  '&:hover': {
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    borderColor: 'white'
                  }
                }}
              >
                Registrarse
              </Button>
            </Box>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default PublicHeader;