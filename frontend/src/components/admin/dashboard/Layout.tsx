import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  CssBaseline,
  IconButton,
  Button,
  Menu,
  MenuItem,
  Avatar,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard,
  Inventory,
  ShoppingCart,
  People,
  Category,
  LocalShipping,
  Assessment,
  Settings,
  Business,
  Logout,
  AccountCircle,
  Payment,
  Assignment,
  ManageAccounts,
  Home,
} from '@mui/icons-material';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';

const drawerWidth = 240;

interface LayoutProps {
  children: React.ReactNode;
}

const menuItems = [
  { text: 'Ir al Inicio', icon: <Home />, path: '/', isExternal: true },
  { text: 'Dashboard', icon: <Dashboard />, path: '/dashboard' },
  { text: 'Pedidos Online', icon: <LocalShipping />, path: '/dashboard/pedidos-online' },
  { text: 'Pagos Online', icon: <Payment />, path: '/dashboard/pagos' },
  { text: 'Productos', icon: <Inventory />, path: '/dashboard/productos' },
  { text: 'Categorías', icon: <Category />, path: '/dashboard/categorias' },
  { text: 'Inventario', icon: <Assessment />, path: '/dashboard/inventario' },
  { text: 'Ventas', icon: <ShoppingCart />, path: '/dashboard/ventas' },
  { text: 'Usuarios', icon: <ManageAccounts />, path: '/dashboard/usuarios' },
  { text: 'Cerrar Sesión', icon: <Logout />, path: '/logout', isAction: true },
];

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    try {
      await logout();
      // Redirigir a la página principal pública después del logout
      navigate('/', { replace: true });
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
    handleClose();
  };

  const drawer = (
    <div>
      <Toolbar>
        <Typography variant="h6" noWrap component="div">
          Abarrotes
        </Typography>
      </Toolbar>
      <List>
        {menuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              component={item.isAction ? 'div' : Link}
              to={item.isAction ? undefined : item.path}
              selected={!item.isAction && !item.isExternal && location.pathname === item.path}
              onClick={item.isAction && item.text === 'Cerrar Sesión' ? handleLogout : undefined}
              sx={{
                '&.Mui-selected': {
                  backgroundColor: 'primary.light',
                  color: 'primary.contrastText',
                  '&:hover': {
                    backgroundColor: 'primary.main',
                  },
                },
                ...(item.isAction && item.text === 'Cerrar Sesión' && {
                  '&:hover': {
                    backgroundColor: 'error.light',
                    color: 'error.contrastText',
                  },
                }),
                ...(item.isExternal && {
                  backgroundColor: 'rgba(46, 90, 51, 0.08)',
                  borderLeft: '3px solid #2e5a33',
                  '&:hover': {
                    backgroundColor: 'rgba(46, 90, 51, 0.15)',
                  },
                }),
              }}
            >
              <ListItemIcon
                sx={{
                  color: (!item.isAction && !item.isExternal && location.pathname === item.path) 
                    ? 'primary.contrastText' 
                    : item.isAction && item.text === 'Cerrar Sesión' 
                    ? 'error.main' 
                    : item.isExternal
                    ? '#2e5a33'
                    : 'inherit',
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText 
                primary={item.text}
                sx={{
                  color: item.isAction && item.text === 'Cerrar Sesión' 
                    ? 'error.main' 
                    : item.isExternal 
                    ? '#2e5a33' 
                    : 'inherit',
                  fontWeight: item.isExternal ? 600 : 'inherit',
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}
        
        {/* Información del usuario en el drawer */}
        {user && (
          <ListItem divider sx={{ mt: 2, pt: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
               <Avatar sx={{ width: 32, height: 32 }}>
                 {(user.first_name || user.email || 'U').charAt(0).toUpperCase()}
               </Avatar>
               <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                 <Typography variant="body2" noWrap>
                   {user.nombre_completo || 'Usuario'}
                 </Typography>
                 <Typography variant="caption" noWrap color="text.secondary">
                   {user.email}
                 </Typography>
              </Box>
            </Box>
          </ListItem>
        )}
      </List>
    </div>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            Sistema de Gestión de Abarrotes
          </Typography>
          
          {/* Información del usuario y menú de logout */}
          {user && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
               <Typography variant="body2" sx={{ display: { xs: 'none', sm: 'block' } }}>
                 {user.nombre_completo || user.email}
               </Typography>
              <IconButton
                size="large"
                aria-label="account of current user"
                aria-controls="menu-appbar"
                aria-haspopup="true"
                onClick={handleMenu}
                color="inherit"
              >
                 <AccountCircle />
              </IconButton>
              <Menu
                id="menu-appbar"
                anchorEl={anchorEl}
                anchorOrigin={{
                  vertical: 'top',
                  horizontal: 'right',
                }}
                keepMounted
                transformOrigin={{
                  vertical: 'top',
                  horizontal: 'right',
                }}
                open={Boolean(anchorEl)}
                onClose={handleClose}
              >
                <MenuItem onClick={handleClose}>
                  <ListItemIcon>
                    <Settings fontSize="small" />
                  </ListItemIcon>
                  <ListItemText>Configuración</ListItemText>
                </MenuItem>
                <MenuItem onClick={handleLogout}>
                  <ListItemIcon>
                    <Logout fontSize="small" />
                  </ListItemIcon>
                  <ListItemText>Cerrar Sesión</ListItemText>
                </MenuItem>
              </Menu>
            </Box>
          )}
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
        aria-label="mailbox folders"
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
        }}
      >
        <Toolbar />
        {children}
      </Box>
    </Box>
  );
};

export default Layout;