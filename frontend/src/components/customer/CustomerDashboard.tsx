import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Avatar,
  Badge,
  AppBar,
  Toolbar,
  IconButton,
  Menu,
  MenuItem,
  Tabs,
  Tab,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import PersonIcon from '@mui/icons-material/Person';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PaymentIcon from '@mui/icons-material/Payment';
import TrackChangesIcon from '@mui/icons-material/TrackChanges';
import LogoutIcon from '@mui/icons-material/Logout';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { auth } from '../../config/firebase';
import { signOut } from 'firebase/auth';

// Componentes de las diferentes secciones
import CustomerProfile from './CustomerProfile';
import CustomerOrders from './CustomerOrders';
import CustomerAddresses from './CustomerAddresses';
import CustomerPayments from './CustomerPayments';

const DashboardContainer = styled(Box)({
  minHeight: '100vh',
  background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
});

const HeaderBar = styled(AppBar)({
  background: 'linear-gradient(135deg, #2e5a33 0%, #4a7c59 100%)',
  boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
});

const StatsCard = styled(Card)({
  background: 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
  borderRadius: '20px',
  boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
  border: '1px solid rgba(46, 90, 51, 0.1)',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-5px)',
    boxShadow: '0 15px 40px rgba(0,0,0,0.12)',
  },
});

const TabPanel = (props: { children?: React.ReactNode; value: number; index: number }) => {
  const { children, value, index } = props;
  return (
    <div hidden={value !== index}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
};

const CustomerDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { getTotalItems } = useCart();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [tabValue, setTabValue] = useState(0);

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/');
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  return (
    <DashboardContainer>
      <HeaderBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
            El Piñón - Mi Cuenta
          </Typography>
          
          <IconButton
            color="inherit"
            onClick={() => navigate('/productos')}
            sx={{ mr: 2 }}
          >
            <Badge badgeContent={getTotalItems()} color="error">
              <ShoppingCartIcon />
            </Badge>
          </IconButton>

          <IconButton
            size="large"
            aria-label="account of current user"
            aria-controls="menu-appbar"
            aria-haspopup="true"
            onClick={handleMenu}
            color="inherit"
          >
            <PersonIcon />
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
            <MenuItem onClick={() => navigate('/')}>
              <ShoppingBagIcon sx={{ mr: 1 }} />
              Ir a la tienda
            </MenuItem>
            <MenuItem onClick={handleLogout}>
              <LogoutIcon sx={{ mr: 1 }} />
              Cerrar Sesión
            </MenuItem>
          </Menu>
        </Toolbar>
      </HeaderBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* Stats Cards */}
        <Box sx={{ 
          display: 'grid', 
          gridTemplateColumns: { 
            xs: '1fr', 
            sm: '1fr 1fr', 
            md: '1fr 1fr 1fr 1fr' 
          }, 
          gap: 3, 
          mb: 4 
        }}>
          <StatsCard>
            <CardContent sx={{ textAlign: 'center', py: 3 }}>
              <Avatar sx={{ mx: 'auto', mb: 2, bgcolor: '#2e5a33' }}>
                <ShoppingBagIcon />
              </Avatar>
              <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#2e5a33', mb: 1 }}>
                12
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Pedidos Realizados
              </Typography>
            </CardContent>
          </StatsCard>
          
          <StatsCard>
            <CardContent sx={{ textAlign: 'center', py: 3 }}>
              <Avatar sx={{ mx: 'auto', mb: 2, bgcolor: '#ff9800' }}>
                <TrackChangesIcon />
              </Avatar>
              <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#ff9800', mb: 1 }}>
                2
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Pedidos Pendientes
              </Typography>
            </CardContent>
          </StatsCard>

          <StatsCard>
            <CardContent sx={{ textAlign: 'center', py: 3 }}>
              <Avatar sx={{ mx: 'auto', mb: 2, bgcolor: '#4caf50' }}>
                <PaymentIcon />
              </Avatar>
              <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#4caf50', mb: 1 }}>
                $45.750
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Total Gastado
              </Typography>
            </CardContent>
          </StatsCard>

          <StatsCard>
            <CardContent sx={{ textAlign: 'center', py: 3 }}>
              <Avatar sx={{ mx: 'auto', mb: 2, bgcolor: '#f44336' }}>
                <LocationOnIcon />
              </Avatar>
              <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#f44336', mb: 1 }}>
                3
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Direcciones Guardadas
              </Typography>
            </CardContent>
          </StatsCard>
        </Box>

        {/* Navigation Tabs */}
        <Card sx={{ borderRadius: '20px', mb: 3 }}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            variant="fullWidth"
            sx={{
              '& .MuiTab-root': {
                fontWeight: 'bold',
                fontSize: '16px',
                '&.Mui-selected': {
                  color: '#2e5a33',
                },
              },
              '& .MuiTabs-indicator': {
                backgroundColor: '#2e5a33',
                height: '3px',
              },
            }}
          >
            <Tab label="Mi Perfil" />
            <Tab label="Mis Pedidos" />
            <Tab label="Direcciones" />
            <Tab label="Métodos de Pago" />
          </Tabs>
        </Card>

        {/* Tab Panels */}
        <TabPanel value={tabValue} index={0}>
          <CustomerProfile />
        </TabPanel>
        <TabPanel value={tabValue} index={1}>
          <CustomerOrders />
        </TabPanel>
        <TabPanel value={tabValue} index={2}>
          <CustomerAddresses />
        </TabPanel>
        <TabPanel value={tabValue} index={3}>
          <CustomerPayments />
        </TabPanel>
      </Container>
    </DashboardContainer>
  );
};

export default CustomerDashboard;
