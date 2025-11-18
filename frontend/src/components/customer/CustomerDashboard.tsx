import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Avatar,
  Tabs,
  Tab,
  CircularProgress,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PaymentIcon from '@mui/icons-material/Payment';
import TrackChangesIcon from '@mui/icons-material/TrackChanges';
import { db } from '../../config/firebase';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';

// Componentes de las diferentes secciones
import CustomerProfile from './CustomerProfile';
import CustomerOrders from './CustomerOrders';
import CustomerAddresses from './CustomerAddresses';
import CustomerPayments from './CustomerPayments';

const DashboardContainer = styled(Box)({
  minHeight: '100vh',
});

const StatsCard = styled(Card)({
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
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    totalSpent: 0,
    addressCount: 0,
  });
  const { user } = useFirebaseAuth();

  // Detectar parámetro 'tab' en la URL para abrir pestaña específica
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get('tab');
    
    if (tabParam) {
      const tabMap: { [key: string]: number } = {
        'profile': 0,
        'orders': 1,
        'addresses': 2,
        'payments': 3,
      };
      
      const tabIndex = tabMap[tabParam];
      if (tabIndex !== undefined) {
        setTabValue(tabIndex);
      }
    }
  }, []);

  useEffect(() => {
    const fetchUserStats = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        // Obtener todas las transacciones del usuario
        const transaccionesQuery = query(
          collection(db, 'transacciones'),
          where('usuario_id', '==', user.uid),
          orderBy('fecha_creacion', 'desc')
        );
        const transaccionesSnapshot = await getDocs(transaccionesQuery);
        
        let total = 0;
        let pending = 0;
        let totalSpent = 0;

        transaccionesSnapshot.forEach((doc) => {
          const data = doc.data();
          total++;
          
          if (data.estado === 'pending') {
            pending++;
          }
          
          if (data.estado === 'approved') {
            totalSpent += data.monto || 0;
          }
        });

        // Obtener direcciones (si tienes colección de direcciones)
        // Por ahora, usar un valor predeterminado
        const addressCount = 0; // TODO: Implementar cuando tengas colección de direcciones

        setStats({
          totalOrders: total,
          pendingOrders: pending,
          totalSpent: totalSpent,
          addressCount: addressCount,
        });
      } catch (error) {
        console.error('Error fetching user stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserStats();
  }, [user]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress sx={{ color: '#2e5a33' }} />
      </Box>
    );
  }

  return (
    <DashboardContainer>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {/* Título de la página */}
        <Box sx={{ mb: 4, textAlign: 'center' }}>
          <Typography variant="h3" component="h1" sx={{ 
            fontWeight: 'bold', 
            color: '#2e5a33',
            mb: 1,
            fontFamily: "'Playfair Display', serif"
          }}>
            Mi Cuenta
          </Typography>
          <Typography variant="h6" color="text.secondary">
            Gestiona tu perfil y pedidos
          </Typography>
        </Box>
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
                {stats.totalOrders}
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
                {stats.pendingOrders}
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
                ${stats.totalSpent.toLocaleString('es-CL')}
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
                {stats.addressCount}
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
