import React from 'react';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemSecondaryAction,
  Avatar,
  Button,
  Divider,
  Badge,
  Fab
} from '@mui/material';
import {
  ShoppingCart,
  Close,
  Add,
  Remove,
  Delete
} from '@mui/icons-material';
import { useCart } from '../../context';
import { Producto } from '../../services/firestore-productos';

// Funciones helper
const formatPrice = (amount: number): string => {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
  }).format(amount);
};

const getProductImage = (product: Producto): string => {
  return product.url_imagen || 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop&auto=format';
};

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ open, onClose }) => {
  const { items, updateQuantity, removeFromCart, clearCart, getTotalPrice } = useCart();

  const handleQuantityChange = (productId: string, newQuantity: number) => {
    updateQuantity(productId, newQuantity);
  };

  const handleCheckout = () => {
    // TODO: Implementar lógica de checkout
    alert('Funcionalidad de checkout próximamente');
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{
        '& .MuiDrawer-paper': {
          width: { xs: '100%', sm: 400 },
          padding: 2
        }
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h6">
          Carrito de Compras
        </Typography>
        <IconButton onClick={onClose}>
          <Close />
        </IconButton>
      </Box>

      {items.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <ShoppingCart sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            Tu carrito está vacío
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Agrega productos para comenzar tu compra
          </Typography>
        </Box>
      ) : (
        <>
          <List sx={{ flexGrow: 1, maxHeight: 'calc(100vh - 200px)', overflow: 'auto' }}>
            {items.map((item) => (
              <ListItem key={item.product.id_producto} sx={{ px: 0 }}>
                <ListItemAvatar>
                  <Avatar
                    src={getProductImage(item.product)}
                    alt={item.product.nombre_producto}
                    sx={{ width: 60, height: 60 }}
                  />
                </ListItemAvatar>
                
                <ListItemText
                  primary={item.product.nombre_producto}
                  secondary={
                    <>
                      <Typography variant="body2" color="primary">
                        {formatPrice(item.product.precio)}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                        <IconButton
                          size="small"
                          onClick={() => item.product.id_producto && handleQuantityChange(item.product.id_producto, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                        >
                          <Remove fontSize="small" />
                        </IconButton>
                        <Typography sx={{ mx: 2, minWidth: 20, textAlign: 'center' }}>
                          {item.quantity}
                        </Typography>
                        <IconButton
                          size="small"
                          onClick={() => item.product.id_producto && handleQuantityChange(item.product.id_producto, item.quantity + 1)}
                          disabled={item.quantity >= item.product.stock_disponible}
                        >
                          <Add fontSize="small" />
                        </IconButton>
                      </Box>
                    </>
                  }
                  sx={{ ml: 2 }}
                />
                
                <ListItemSecondaryAction>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                      {formatPrice(item.product.precio * item.quantity)}
                    </Typography>
                    <IconButton
                      size="small"
                      onClick={() => item.product.id_producto && removeFromCart(item.product.id_producto)}
                      color="error"
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  </Box>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>

          <Divider sx={{ my: 2 }} />

          <Box sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body1">
                Subtotal:
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                {formatPrice(getTotalPrice())}
              </Typography>
            </Box>
            
            <Button
              variant="outlined"
              size="small"
              onClick={clearCart}
              sx={{ mb: 2 }}
            >
              Vaciar Carrito
            </Button>
            
            <Button
              variant="contained"
              fullWidth
              size="large"
              onClick={handleCheckout}
              sx={{ mb: 1 }}
            >
              Proceder al Pago
            </Button>
          </Box>
        </>
      )}
    </Drawer>
  );
};

interface CartButtonProps {
  onClick: () => void;
}

export const CartButton: React.FC<CartButtonProps> = ({ onClick }) => {
  const { getTotalItems } = useCart();

  return (
    <Fab
      color="primary"
      onClick={onClick}
      sx={{
        position: 'fixed',
        bottom: 20,
        right: 20,
        zIndex: 1000
      }}
    >
      <Badge badgeContent={getTotalItems()} color="error">
        <ShoppingCart />
      </Badge>
    </Fab>
  );
};