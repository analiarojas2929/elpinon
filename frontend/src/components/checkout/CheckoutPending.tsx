import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
} from '@mui/material';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';

const CheckoutPending: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const transaccionId = searchParams.get('transaccion_id');

  return (
    <Container maxWidth="sm" sx={{ minHeight: '100vh', py: 8 }}>
      <Card sx={{ borderRadius: '20px', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }}>
        <CardContent sx={{ textAlign: 'center', p: 6 }}>
          <HourglassEmptyIcon sx={{ fontSize: 100, color: '#ff9800', mb: 3 }} />
          
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#ff9800', mb: 2 }}>
            Pago Pendiente
          </Typography>
          
          <Typography variant="body1" color="textSecondary" sx={{ mb: 4 }}>
            Tu pago está siendo procesado. Te notificaremos cuando se confirme.
          </Typography>

          {transaccionId && (
            <Box sx={{ mb: 4, p: 3, bgcolor: '#f5f5f5', borderRadius: '15px' }}>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                ID de Transacción
              </Typography>
              <Typography variant="h6" sx={{ fontFamily: 'monospace' }}>
                {transaccionId}
              </Typography>
            </Box>
          )}

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 4 }}>
            <Button
              variant="contained"
              onClick={() => navigate('/mi-cuenta')}
              sx={{
                background: 'linear-gradient(45deg, #2e5a33, #4a7c59)',
                '&:hover': {
                  background: 'linear-gradient(45deg, #1a3d1e, #2e5a33)',
                },
              }}
            >
              Ver Mis Pedidos
            </Button>
            <Button
              variant="outlined"
              onClick={() => navigate('/')}
              sx={{
                borderColor: '#2e5a33',
                color: '#2e5a33',
                '&:hover': {
                  borderColor: '#1a3d1e',
                  bgcolor: 'rgba(46, 90, 51, 0.04)',
                },
              }}
            >
              Volver al Inicio
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default CheckoutPending;
