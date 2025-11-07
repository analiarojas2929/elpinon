// DashboardProductos.tsx - Gestión de productos con diseño El Piñón
import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TextField,
  Chip,
  Avatar,
  IconButton,
  Badge,
  Fab,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  Add as AddIcon,
  Search as SearchIcon,
  Inventory,
  TrendingUp,
  TrendingDown,
  Warning,
  CheckCircle,
  Edit,
  Delete,
  Visibility,
  ShoppingCart,
  Category,
  LocalOffer,
} from '@mui/icons-material';
import { productoService, Producto } from '../../../services/productos';

// Styled Components con diseño El Piñón
const DashboardContainer = styled(Box)({
  background: 'linear-gradient(135deg, #f8fffe 0%, #e8f5e8 100%)',
  minHeight: '100vh',
  padding: '24px',
});

const HeaderSection = styled(Box)({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: '32px',
  padding: '24px',
  background: 'linear-gradient(135deg, #2e5a33 0%, #3d7342 100%)',
  borderRadius: '20px',
  color: 'white',
  boxShadow: '0 8px 32px rgba(46, 90, 51, 0.3)',
});

const StatsCard = styled(Card)({
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  borderRadius: '16px',
  border: '2px solid #e8f5e8',
  boxShadow: '0 4px 20px rgba(46, 90, 51, 0.1)',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  '&:hover': {
    transform: 'translateY(-4px)',
    boxShadow: '0 8px 30px rgba(46, 90, 51, 0.2)',
    borderColor: '#2e5a33',
  },
});

const ProductCard = styled(Card)({
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  borderRadius: '16px',
  border: '1px solid #e8f5e8',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 6px 25px rgba(46, 90, 51, 0.15)',
    borderColor: '#2e5a33',
  },
});

const ActionButton = styled(Button)({
  background: 'linear-gradient(135deg, #2e5a33 0%, #3d7342 100%)',
  color: 'white',
  borderRadius: '12px',
  textTransform: 'none',
  fontWeight: 600,
  padding: '12px 24px',
  boxShadow: '0 4px 15px rgba(46, 90, 51, 0.3)',
  '&:hover': {
    background: 'linear-gradient(135deg, #3d7342 0%, #2e5a33 100%)',
    transform: 'translateY(-2px)',
    boxShadow: '0 6px 20px rgba(46, 90, 51, 0.4)',
  },
});

const SearchCard = styled(Card)({
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  borderRadius: '16px',
  border: '1px solid #e8f5e8',
  marginBottom: '24px',
});

const StyledTableContainer = styled(TableContainer)({
  borderRadius: '16px',
  border: '1px solid #e8f5e8',
  background: 'linear-gradient(135deg, #fff 0%, #fdfaf4 100%)',
  boxShadow: '0 4px 20px rgba(46, 90, 51, 0.1)',
});

// Función simple para formatear moneda
const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
  }).format(amount);
};

const DashboardProductosBasic: React.FC = () => {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [filteredProductos, setFilteredProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadProductos();
  }, []);

  useEffect(() => {
    // Aplicar filtro de búsqueda
    if (searchTerm) {
      const filtered = productos.filter(producto =>
        producto.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        producto.descripcion?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        producto.categoria_nombre.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredProductos(filtered);
    } else {
      setFilteredProductos(productos);
    }
  }, [productos, searchTerm]);

  const loadProductos = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await productoService.getProductos();
      setProductos(data);
      console.log('✅ Productos cargados:', data.length);
    } catch (error) {
      console.error('❌ Error al cargar productos:', error);
      setError('Error al cargar productos. Mostrando datos de respaldo.');
    } finally {
      setLoading(false);
    }
  };

  const getStockStatus = (producto: Producto) => {
    if (producto.stock_actual === 0) {
      return { label: 'Sin Stock', color: 'error' as const };
    } else if (producto.stock_actual <= producto.stock_minimo) {
      return { label: 'Stock Bajo', color: 'warning' as const };
    } else {
      return { label: 'Stock OK', color: 'success' as const };
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Cargando productos...</Typography>
      </Box>
    );
  }

  return (
    <DashboardContainer>
      {/* Header */}
      <HeaderSection>
        <Box display="flex" alignItems="center" gap={2}>
          <Avatar
            src="/assets/logos/logo-el-pinon-nuevo.png"
            sx={{ width: 60, height: 60, border: '3px solid rgba(255,255,255,0.3)' }}
          />
          <Box>
            <Typography variant="h4" fontWeight={700} fontFamily="'Playfair Display', serif">
              Productos - El Piñón
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Gestión completa del inventario y catálogo
            </Typography>
          </Box>
        </Box>
        <ActionButton
          startIcon={<AddIcon />}
          onClick={() => alert('Función de agregar producto próximamente')}
          sx={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
        >
          Nuevo Producto
        </ActionButton>
      </HeaderSection>

      {/* Stats Cards */}
      <Box display="flex" gap={3} marginBottom={4} flexWrap="wrap">
        <Box flex="1 1 250px">
          <StatsCard>
            <CardContent sx={{ padding: '24px' }}>
              <Box display="flex" justifyContent="space-between" alignItems="start">
                <Box>
                  <Typography variant="h4" fontWeight={700} color="#2e5a33">
                    {productos.length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" marginBottom={1}>
                    Total Productos
                  </Typography>
                  <Chip
                    label="Catálogo completo"
                    size="small"
                    sx={{
                      backgroundColor: '#e8f5e9',
                      color: '#2e7d32',
                      fontWeight: 600,
                    }}
                  />
                </Box>
                <Avatar
                  sx={{
                    backgroundColor: '#2e5a33',
                    color: 'white',
                    width: 56,
                    height: 56,
                  }}
                >
                  <Inventory />
                </Avatar>
              </Box>
            </CardContent>
          </StatsCard>
        </Box>

        <Box flex="1 1 250px">
          <StatsCard>
            <CardContent sx={{ padding: '24px' }}>
              <Box display="flex" justifyContent="space-between" alignItems="start">
                <Box>
                  <Typography variant="h4" fontWeight={700} color="#3d7342">
                    {productos.filter(p => p.activo).length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" marginBottom={1}>
                    Productos Activos
                  </Typography>
                  <Chip
                    label="Disponibles"
                    size="small"
                    sx={{
                      backgroundColor: '#e8f5e9',
                      color: '#2e7d32',
                      fontWeight: 600,
                    }}
                  />
                </Box>
                <Avatar
                  sx={{
                    backgroundColor: '#3d7342',
                    color: 'white',
                    width: 56,
                    height: 56,
                  }}
                >
                  <CheckCircle />
                </Avatar>
              </Box>
            </CardContent>
          </StatsCard>
        </Box>

        <Box flex="1 1 250px">
          <StatsCard>
            <CardContent sx={{ padding: '24px' }}>
              <Box display="flex" justifyContent="space-between" alignItems="start">
                <Box>
                  <Typography variant="h4" fontWeight={700} color="#ff8f00">
                    {productos.filter(p => p.stock_actual <= p.stock_minimo && p.stock_actual > 0).length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" marginBottom={1}>
                    Stock Bajo
                  </Typography>
                  <Chip
                    label="Requiere atención"
                    size="small"
                    sx={{
                      backgroundColor: '#fff3e0',
                      color: '#f57c00',
                      fontWeight: 600,
                    }}
                  />
                </Box>
                <Avatar
                  sx={{
                    backgroundColor: '#ff8f00',
                    color: 'white',
                    width: 56,
                    height: 56,
                  }}
                >
                  <Warning />
                </Avatar>
              </Box>
            </CardContent>
          </StatsCard>
        </Box>

        <Box flex="1 1 250px">
          <StatsCard>
            <CardContent sx={{ padding: '24px' }}>
              <Box display="flex" justifyContent="space-between" alignItems="start">
                <Box>
                  <Typography variant="h4" fontWeight={700} color="#d32f2f">
                    {productos.filter(p => p.stock_actual === 0).length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" marginBottom={1}>
                    Sin Stock
                  </Typography>
                  <Chip
                    label="Crítico"
                    size="small"
                    sx={{
                      backgroundColor: '#ffebee',
                      color: '#d32f2f',
                      fontWeight: 600,
                    }}
                  />
                </Box>
                <Avatar
                  sx={{
                    backgroundColor: '#d32f2f',
                    color: 'white',
                    width: 56,
                    height: 56,
                  }}
                >
                  <TrendingDown />
                </Avatar>
              </Box>
            </CardContent>
          </StatsCard>
        </Box>
      </Box>

      {/* Búsqueda */}
      <SearchCard>
        <CardContent sx={{ padding: '24px' }}>
          <Box display="flex" alignItems="center" gap={2}>
            <TextField
              placeholder="Buscar productos por nombre, descripción o categoría..."
              variant="outlined"
              size="medium"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: '#2e5a33' }} />
              }}
              sx={{ 
                flex: 1,
                '& .MuiOutlinedInput-root': {
                  borderRadius: '12px',
                  '& fieldset': {
                    borderColor: '#e8f5e8',
                  },
                  '&:hover fieldset': {
                    borderColor: '#2e5a33',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: '#2e5a33',
                  },
                },
              }}
            />
            <Typography variant="body2" color="text.secondary">
              {filteredProductos.length} de {productos.length} productos
            </Typography>
          </Box>
        </CardContent>
      </SearchCard>

      {/* Mensajes */}
      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Tabla de productos */}
      <StyledTableContainer>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: '#f8fffe' }}>
              <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Producto</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Código</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Precio Venta</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Stock</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Estado</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Categoría</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredProductos.map((producto, index) => {
              const stockStatus = getStockStatus(producto);
              return (
                <TableRow 
                  key={producto.id}
                  sx={{
                    '&:hover': { 
                      backgroundColor: 'rgba(46, 90, 51, 0.05)',
                      transform: 'scale(1.002)',
                    },
                    transition: 'all 0.2s ease',
                  }}
                >
                  <TableCell>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Avatar
                        sx={{
                          backgroundColor: '#e8f5e8',
                          color: '#2e5a33',
                          width: 40,
                          height: 40,
                        }}
                      >
                        {producto.nombre.charAt(0).toUpperCase()}
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle2" fontWeight={600}>
                          {producto.nombre}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          {producto.descripcion}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={producto.codigo}
                      size="small"
                      variant="outlined"
                      sx={{
                        borderColor: '#e8f5e8',
                        color: '#666',
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Typography variant="h6" fontWeight={600} color="#2e5a33">
                      {formatCurrency(producto.precio_venta)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {producto.stock_actual} {producto.unidad_medida}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        Mín: {producto.stock_minimo}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box display="flex" flexDirection="column" gap={1}>
                      <Chip
                        label={stockStatus.label}
                        color={stockStatus.color}
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                      <Chip
                        label={producto.activo ? 'Activo' : 'Inactivo'}
                        size="small"
                        sx={{
                          backgroundColor: producto.activo ? '#e8f5e9' : '#f5f5f5',
                          color: producto.activo ? '#2e7d32' : '#666',
                          fontWeight: 600,
                        }}
                      />
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={producto.categoria_nombre}
                      size="small"
                      icon={<Category />}
                      sx={{
                        backgroundColor: '#e8f5e8',
                        color: '#2e5a33',
                        fontWeight: 600,
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Box display="flex" gap={1}>
                      <IconButton
                        size="small"
                        sx={{
                          color: '#2e5a33',
                          '&:hover': { backgroundColor: 'rgba(46, 90, 51, 0.1)' },
                        }}
                      >
                        <Visibility />
                      </IconButton>
                      <IconButton
                        size="small"
                        sx={{
                          color: '#3d7342',
                          '&:hover': { backgroundColor: 'rgba(61, 115, 66, 0.1)' },
                        }}
                      >
                        <Edit />
                      </IconButton>
                      <IconButton
                        size="small"
                        sx={{
                          color: '#d32f2f',
                          '&:hover': { backgroundColor: 'rgba(211, 47, 47, 0.1)' },
                        }}
                      >
                        <Delete />
                      </IconButton>
                    </Box>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </StyledTableContainer>

      {/* Floating Action Button */}
      <Fab
        color="primary"
        aria-label="add product"
        sx={{
          position: 'fixed',
          bottom: 32,
          right: 32,
          background: 'linear-gradient(135deg, #2e5a33 0%, #3d7342 100%)',
          '&:hover': {
            background: 'linear-gradient(135deg, #3d7342 0%, #2e5a33 100%)',
            transform: 'scale(1.1)',
          },
        }}
        onClick={() => alert('Función de agregar producto próximamente')}
      >
        <AddIcon />
      </Fab>

      {filteredProductos.length === 0 && (
        <Box p={6} textAlign="center">
          <Avatar
            sx={{
              width: 80,
              height: 80,
              backgroundColor: '#e8f5e8',
              color: '#2e5a33',
              margin: '0 auto 16px',
            }}
          >
            <Inventory sx={{ fontSize: 40 }} />
          </Avatar>
          <Typography variant="h5" fontWeight={600} color="#2e5a33" marginBottom={2}>
            No se encontraron productos
          </Typography>
          <Typography variant="body1" color="text.secondary" marginBottom={3}>
            {searchTerm 
              ? `No hay productos que coincidan con "${searchTerm}"` 
              : 'No hay productos disponibles en el catálogo'
            }
          </Typography>
          {!searchTerm && (
            <ActionButton
              startIcon={<AddIcon />}
              onClick={() => alert('Función de agregar producto próximamente')}
            >
              Agregar Primer Producto
            </ActionButton>
          )}
        </Box>
      )}
    </DashboardContainer>
  );
};

export default DashboardProductosBasic;