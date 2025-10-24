import React from 'react';
import { Box, Container, Typography, Paper, Button } from '@mui/material';
import { Store, LocalShipping, Security, Phone } from '@mui/icons-material';
import { Link } from 'react-router-dom';

const PublicHomePage: React.FC = () => {
  return (
    <Box>
      {/* Hero Section */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #2E7D32 0%, #4CAF50 100%)',
          color: 'white',
          py: 8,
          textAlign: 'center'
        }}
      >
        <Container maxWidth="md">
          <Typography variant="h2" component="h1" gutterBottom sx={{ fontWeight: 'bold' }}>
            Abarrotes Express
          </Typography>
          <Typography variant="h5" sx={{ mb: 4, opacity: 0.9 }}>
            Tu tienda de abarrotes online con entrega a domicilio
          </Typography>
          <Typography variant="body1" sx={{ mb: 4, fontSize: '1.1rem' }}>
            Productos frescos y de calidad directamente a tu puerta. 
            Haz tu pedido online y recibe todo en pesos chilenos.
          </Typography>
          <Button
            component={Link}
            to="/productos"
            variant="contained"
            size="large"
            sx={{
              backgroundColor: 'white',
              color: 'primary.main',
              px: 4,
              py: 1.5,
              fontSize: '1.1rem',
              '&:hover': {
                backgroundColor: '#f5f5f5'
              }
            }}
          >
            Ver Productos
          </Button>
        </Container>
      </Box>

      {/* Features Section */}
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Typography variant="h3" align="center" gutterBottom sx={{ mb: 6 }}>
          ¿Por qué elegir Abarrotes Express?
        </Typography>
        
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(4, 1fr)' }, gap: 4 }}>
          <Paper elevation={2} sx={{ p: 3, textAlign: 'center', height: '100%' }}>
            <Store sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              Amplio Catálogo
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Encuentra todos los productos que necesitas para tu hogar y negocio
            </Typography>
          </Paper>
          
          <Paper elevation={2} sx={{ p: 3, textAlign: 'center', height: '100%' }}>
            <LocalShipping sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              Entrega Rápida
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Recibe tus productos en la comodidad de tu hogar de forma rápida y segura
            </Typography>
          </Paper>
          
          <Paper elevation={2} sx={{ p: 3, textAlign: 'center', height: '100%' }}>
            <Security sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              Compra Segura
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Tus datos y pagos están protegidos con la mejor tecnología de seguridad
            </Typography>
          </Paper>
          
          <Paper elevation={2} sx={{ p: 3, textAlign: 'center', height: '100%' }}>
            <Phone sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              Atención 24/7
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Nuestro equipo está disponible para ayudarte cuando lo necesites
            </Typography>
          </Paper>
        </Box>
      </Container>

      {/* CTA Section */}
      <Box sx={{ backgroundColor: '#f5f5f5', py: 6 }}>
        <Container maxWidth="md" sx={{ textAlign: 'center' }}>
          <Typography variant="h4" gutterBottom>
            ¿Listo para hacer tu primera compra?
          </Typography>
          <Typography variant="body1" sx={{ mb: 3, color: 'text.secondary' }}>
            Regístrate hoy y disfruta de nuestros productos frescos y entregas rápidas
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button
              component={Link}
              to="/register"
              variant="contained"
              size="large"
              sx={{ px: 4 }}
            >
              Registrarse
            </Button>
            <Button
              component={Link}
              to="/productos"
              variant="outlined"
              size="large"
              sx={{ px: 4 }}
            >
              Ver Catálogo
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ backgroundColor: '#2E7D32', color: 'white', py: 4 }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 200px 200px' }, gap: 4 }}>
            <Box>
              <Typography variant="h6" gutterBottom>
                Abarrotes Express
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Tu tienda de confianza para productos frescos y de calidad.
                Servicio de entrega a domicilio en toda la ciudad.
              </Typography>
            </Box>
            
            <Box>
              <Typography variant="h6" gutterBottom>
                Enlaces Rápidos
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Button component={Link} to="/productos" color="inherit" sx={{ justifyContent: 'flex-start', pl: 0 }}>
                  Productos
                </Button>
                <Button component={Link} to="/login" color="inherit" sx={{ justifyContent: 'flex-start', pl: 0 }}>
                  Iniciar Sesión
                </Button>
                <Button component={Link} to="/register" color="inherit" sx={{ justifyContent: 'flex-start', pl: 0 }}>
                  Registrarse
                </Button>
              </Box>
            </Box>
            
            <Box>
              <Typography variant="h6" gutterBottom>
                Contacto
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                📞 +56 9 1234 5678<br />
                📧 info@abarrotesexpress.cl<br />
                📍 Santiago, Chile
              </Typography>
            </Box>
          </Box>
          
          <Box sx={{ textAlign: 'center', mt: 4, pt: 3, borderTop: '1px solid rgba(255,255,255,0.2)' }}>
            <Typography variant="body2" sx={{ opacity: 0.7 }}>
              © 2024 Abarrotes Express. Todos los derechos reservados.
            </Typography>
          </Box>
        </Container>
      </Box>
    </Box>
  );
};

export default PublicHomePage;