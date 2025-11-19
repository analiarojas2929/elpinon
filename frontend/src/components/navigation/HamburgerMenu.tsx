// components/navigation/HamburgerMenu.tsx
import React, { useState, useEffect } from 'react';
import {
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Box,
  Avatar,
  useMediaQuery,
  useTheme,
  Button,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Close as CloseIcon,
  Home as HomeIcon,
  Store as StoreIcon,
  ShoppingCart as ShoppingCartIcon,
  Dashboard as DashboardIcon,
  Login as LoginIcon,
  PersonAdd as PersonAddIcon,
  AccountCircle as AccountCircleIcon,
  Logout as LogoutIcon,
  Settings as SettingsIcon,
  Info as InfoIcon,
  ContactMail as ContactIcon,
  LocalOffer as LocalOfferIcon,
  LocalShipping as LocalShippingIcon,
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import { useNavigate, useLocation } from 'react-router-dom';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';
import { useCart } from '../../context/CartContext';
import { useUserRole } from '../../hooks/useUserRole';
import { auth } from '../../config/firebase';

// Styled Components
const StyledAppBar = styled(AppBar)({
  background: 'linear-gradient(135deg, #4b2e12 0%, #5a3a1e 100%)',
  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
});

const LogoContainer = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  cursor: 'pointer',
  flexGrow: 1,
});

const LogoImage = styled('img')({
  width: '40px',
  height: '40px',
  borderRadius: '50%',
  objectFit: 'cover',
});

const StyledDrawer = styled(Drawer)({
  '& .MuiDrawer-paper': {
    width: 300,
    background: 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
    boxShadow: '0 0 20px rgba(0,0,0,0.1)',
  },
});

const DrawerHeader = styled(Box)({
  background: 'linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%)',
  color: 'white',
  padding: '20px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '12px',
});

const MenuSection = styled(Box)({
  padding: '16px 0',
});

const SectionTitle = styled(Typography)({
  padding: '8px 16px',
  fontWeight: 'bold',
  fontSize: '0.875rem',
  color: '#666',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
});

const StyledListItem = styled(ListItem)<{ active?: boolean }>(({ active }) => ({
  margin: '4px 8px',
  borderRadius: '12px',
  cursor: 'pointer',
  transition: 'all 0.3s ease',
  backgroundColor: active ? 'rgba(46, 90, 51, 0.1)' : 'transparent',
  '&:hover': {
    backgroundColor: active ? 'rgba(46, 90, 51, 0.15)' : 'rgba(0, 0, 0, 0.04)',
    transform: 'translateX(4px)',
  },
  '& .MuiListItemIcon-root': {
    color: active ? '#2e5a33' : '#666',
    minWidth: '40px',
  },
  '& .MuiListItemText-primary': {
    fontWeight: active ? 'bold' : 'normal',
    color: active ? '#2e5a33' : 'inherit',
  },
}));

interface MenuItem {
  text: string;
  icon: React.ReactElement;
  path: string;
  requireAuth?: boolean;
  adminOnly?: boolean;
}

const HamburgerMenu: React.FC = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adminChecked, setAdminChecked] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { user, logout } = useFirebaseAuth();
  const { getTotalItems } = useCart();
  
  // Obtener el rol del usuario
  const firebaseUser = auth.currentUser;
  const { isAdmin, loading: roleLoading } = useUserRole(firebaseUser);

  // Forzar re-render cuando cambie isAdmin
  useEffect(() => {
    if (!roleLoading) {
      setAdminChecked(isAdmin);
    }
  }, [isAdmin, roleLoading]);

  console.log('🔍 HamburgerMenu - isAdmin:', isAdmin, 'loading:', roleLoading, 'adminChecked:', adminChecked);

  const publicMenuItems: MenuItem[] = [
    { text: 'Inicio', icon: <HomeIcon />, path: '/' },
    { text: 'Productos', icon: <StoreIcon />, path: '/productos' },
    { text: 'Promociones', icon: <LocalOfferIcon />, path: '/promociones' },
    { text: 'Envíos y Retiro', icon: <LocalShippingIcon />, path: '/envios' },
    { text: 'Acerca de', icon: <InfoIcon />, path: '/acerca' },
    { text: 'Contacto', icon: <ContactIcon />, path: '/contacto' },
    { text: 'Mi Carrito', icon: <ShoppingCartIcon />, path: '/carrito' },
  ];

  const authMenuItems: MenuItem[] = [
    { text: 'Mi Cuenta', icon: <AccountCircleIcon />, path: '/mi-cuenta', requireAuth: true },
    { text: 'Checkout', icon: <ShoppingCartIcon />, path: '/checkout', requireAuth: true },
  ];

  const adminMenuItems: MenuItem[] = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard', requireAuth: true, adminOnly: true },
  ];

  const handleDrawerToggle = () => {
    setDrawerOpen(!drawerOpen);
  };

  const handleMenuClick = (path: string) => {
    navigate(path);
    setDrawerOpen(false);
  };

  const handleLogout = async () => {
    try {
      await logout();
      setDrawerOpen(false);
      navigate('/');
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  const isActivePath = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  const renderMenuItems = (items: MenuItem[], title?: string) => (
    <MenuSection>
      {title && <SectionTitle>{title}</SectionTitle>}
      <List>
        {items
          .filter(item => {
            if (item.requireAuth && !user) return false;
            if (item.adminOnly && !isAdmin) return false;
            return true;
          })
          .map((item) => (
            <StyledListItem
              key={item.path}
              active={isActivePath(item.path)}
              onClick={() => handleMenuClick(item.path)}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.text} />
            </StyledListItem>
          ))
        }
      </List>
    </MenuSection>
  );

  const drawerContent = (
    <Box>
      {/* Header del Drawer */}
      <DrawerHeader>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <LogoImage
              src="https://elpinon2.wpcomstaging.com/wp-content/uploads/2025/11/WhatsApp-Image-2025-11-03-at-16.33.01_e87d08f2.jpg"
              alt="El Piñón Logo"
            />
            <Typography variant="h6" sx={{ fontFamily: "'Playfair Display', serif", fontSize: '1.1rem' }}>
              EL PIÑÓN
            </Typography>
          </Box>
          <IconButton onClick={handleDrawerToggle} sx={{ color: 'white' }}>
            <CloseIcon />
          </IconButton>
        </Box>
        
        {/* User Info */}
        {user ? (
          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Avatar sx={{ width: 50, height: 50, mx: 'auto', mb: 1, bgcolor: 'rgba(255,255,255,0.2)' }}>
              {user.email?.charAt(0).toUpperCase()}
            </Avatar>
            <Typography variant="subtitle2" sx={{ opacity: 0.9 }}>
              {user.email}
            </Typography>
          </Box>
        ) : (
          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Typography variant="subtitle2" sx={{ opacity: 0.9 }}>
              Bienvenido a El Piñón
            </Typography>
          </Box>
        )}
      </DrawerHeader>

      {/* Menu Items */}
      {renderMenuItems(publicMenuItems, 'Navegación')}
      
      <Divider sx={{ margin: '8px 16px' }} />
      
      {user ? (
        <>
          {renderMenuItems(authMenuItems, 'Mi Cuenta')}
          
          {/* Dashboard Admin - Mostrar solo si es admin y NO está cargando */}
          {adminChecked && (
            <>
              <Divider sx={{ margin: '8px 16px' }} />
              <MenuSection>
                <SectionTitle>Administración</SectionTitle>
                <List>
                  <StyledListItem
                    active={isActivePath('/dashboard')}
                    onClick={() => handleMenuClick('/dashboard')}
                  >
                    <ListItemIcon>
                      <DashboardIcon />
                    </ListItemIcon>
                    <ListItemText primary="Dashboard" />
                  </StyledListItem>
                </List>
              </MenuSection>
            </>
          )}
          
          <Divider sx={{ margin: '8px 16px' }} />
          <MenuSection>
            <List>
              <StyledListItem onClick={handleLogout}>
                <ListItemIcon>
                  <LogoutIcon />
                </ListItemIcon>
                <ListItemText primary="Cerrar Sesión" />
              </StyledListItem>
            </List>
          </MenuSection>
        </>
      ) : (
        <MenuSection>
          <SectionTitle>Cuenta</SectionTitle>
          <List>
            <StyledListItem
              active={isActivePath('/login')}
              onClick={() => handleMenuClick('/login')}
            >
              <ListItemIcon>
                <LoginIcon />
              </ListItemIcon>
              <ListItemText primary="Iniciar Sesión" />
            </StyledListItem>
            <StyledListItem
              active={isActivePath('/register')}
              onClick={() => handleMenuClick('/register')}
            >
              <ListItemIcon>
                <PersonAddIcon />
              </ListItemIcon>
              <ListItemText primary="Registrarse" />
            </StyledListItem>
          </List>
        </MenuSection>
      )}
    </Box>
  );

  return (
    <>
      <StyledAppBar position="fixed">
        <Toolbar>
          {/* Menu Hamburguesa - Solo en móvil */}
          {isMobile && (
            <IconButton
              edge="start"
              color="inherit"
              aria-label="menu"
              onClick={handleDrawerToggle}
              sx={{ mr: 2 }}
            >
              <MenuIcon />
            </IconButton>
          )}
          
          {/* Logo - Solo visible en desktop o cuando no hay menú hamburguesa */}
          {!isMobile && (
            <LogoContainer onClick={() => navigate('/')}>
              <LogoImage
                src="https://elpinon2.wpcomstaging.com/wp-content/uploads/2025/11/WhatsApp-Image-2025-11-03-at-16.33.01_e87d08f2.jpg"
                alt="El Piñón Logo"
              />
              <Typography variant="h6" sx={{ fontFamily: "'Playfair Display', serif" }}>
                EL PIÑÓN MINIMARKET
              </Typography>
            </LogoContainer>
          )}
          
          {/* Título centrado en móvil */}
          {isMobile && (
            <Typography 
              variant="h6" 
              sx={{ 
                fontFamily: "'Playfair Display', serif",
                textAlign: 'center',
                flexGrow: 1
              }}
            >
              EL PIÑÓN
            </Typography>
          )}

          {/* Menu Desktop - Solo en desktop */}
          {!isMobile && (
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button color="inherit" onClick={() => navigate('/')}>
                Inicio
              </Button>
              <Button color="inherit" onClick={() => navigate('/productos')}>
                Productos
              </Button>
              {user ? (
                <>
                  <Button color="inherit" onClick={() => navigate('/mi-cuenta')}>
                    Mi Cuenta
                  </Button>
                  {adminChecked && (
                    <Button color="inherit" onClick={() => navigate('/dashboard')}>
                      Dashboard
                    </Button>
                  )}
                  <Button color="inherit" onClick={handleLogout}>
                    Salir
                  </Button>
                </>
              ) : (
                <>
                  <Button color="inherit" onClick={() => navigate('/login')}>
                    Iniciar Sesión
                  </Button>
                  <Button color="inherit" onClick={() => navigate('/register')}>
                    Registrarse
                  </Button>
                </>
              )}
            </Box>
          )}
        </Toolbar>
      </StyledAppBar>

      {/* Drawer para móvil */}
      <StyledDrawer
        anchor="left"
        open={drawerOpen}
        onClose={handleDrawerToggle}
        ModalProps={{
          keepMounted: true, // Mejor rendimiento en móvil
        }}
      >
        {drawerContent}
      </StyledDrawer>

      {/* Espaciador para el AppBar fijo */}
      <Toolbar />
    </>
  );
};

export default HamburgerMenu;