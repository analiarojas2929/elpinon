import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Box } from '@mui/material';
import PublicHeader from './PublicHeader';
import { CartDrawer, CartButton } from '../cart';

const PublicLayout: React.FC = () => {
  const [cartOpen, setCartOpen] = useState(false);

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <PublicHeader onCartClick={() => setCartOpen(true)} />
      <Box component="main" sx={{ flexGrow: 1 }}>
        <Outlet />
      </Box>
      
      {/* Botón flotante del carrito */}
      <CartButton onClick={() => setCartOpen(true)} />
      
      {/* Drawer del carrito */}
      <CartDrawer 
        open={cartOpen} 
        onClose={() => setCartOpen(false)} 
      />
    </Box>
  );
};

export default PublicLayout;