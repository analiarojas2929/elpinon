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
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          Gestión de Productos
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => alert('Función de agregar producto próximamente')}
          size="large"
        >
          Agregar Producto
        </Button>
      </Box>

      {/* Estadísticas simples */}
      <Box display="flex" gap={2} mb={3} flexWrap="wrap">
        <Card sx={{ minWidth: 200 }}>
          <CardContent>
            <Typography color="textSecondary" gutterBottom>
              Total Productos
            </Typography>
            <Typography variant="h4">
              {productos.length}
            </Typography>
          </CardContent>
        </Card>
        
        <Card sx={{ minWidth: 200 }}>
          <CardContent>
            <Typography color="textSecondary" gutterBottom>
              Productos Activos
            </Typography>
            <Typography variant="h4">
              {productos.filter(p => p.activo).length}
            </Typography>
          </CardContent>
        </Card>
        
        <Card sx={{ minWidth: 200 }}>
          <CardContent>
            <Typography color="textSecondary" gutterBottom>
              Stock Bajo
            </Typography>
            <Typography variant="h4">
              {productos.filter(p => p.stock_actual <= p.stock_minimo && p.stock_actual > 0).length}
            </Typography>
          </CardContent>
        </Card>
        
        <Card sx={{ minWidth: 200 }}>
          <CardContent>
            <Typography color="textSecondary" gutterBottom>
              Sin Stock
            </Typography>
            <Typography variant="h4">
              {productos.filter(p => p.stock_actual === 0).length}
            </Typography>
          </CardContent>
        </Card>
      </Box>

      {/* Búsqueda */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            placeholder="Buscar productos..."
            variant="outlined"
            size="small"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: <SearchIcon sx={{ mr: 1, color: 'action.active' }} />
            }}
            sx={{ width: 300 }}
          />
        </CardContent>
      </Card>

      {/* Mensajes */}
      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Tabla de productos */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Producto</TableCell>
              <TableCell>Código</TableCell>
              <TableCell>Precio Venta</TableCell>
              <TableCell>Stock</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Categoría</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredProductos.map((producto) => {
              const stockStatus = getStockStatus(producto);
              return (
                <TableRow key={producto.id}>
                  <TableCell>
                    <Typography variant="subtitle2">
                      {producto.nombre}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {producto.descripcion}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="textSecondary">
                      {producto.codigo}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="subtitle2">
                      {formatCurrency(producto.precio_venta)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="subtitle2">
                      {producto.stock_actual} {producto.unidad_medida}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Min: {producto.stock_minimo}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box display="flex" flexDirection="column" gap={1}>
                      <Chip
                        label={stockStatus.label}
                        color={stockStatus.color}
                        size="small"
                      />
                      <Chip
                        label={producto.activo ? 'Activo' : 'Inactivo'}
                        color={producto.activo ? 'success' : 'default'}
                        size="small"
                        variant="outlined"
                      />
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {producto.categoria_nombre}
                    </Typography>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {filteredProductos.length === 0 && (
        <Box p={3} textAlign="center">
          <Typography variant="h6" color="textSecondary">
            No se encontraron productos
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {searchTerm ? `No hay productos que coincidan con "${searchTerm}"` : 'No hay productos disponibles'}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default DashboardProductosBasic;