import React, { useState, useEffect } from 'react';
import {
  Container, Card, CardMedia, CardContent, Typography,
  Box, Button, Chip, CircularProgress, Alert, TextField,
  InputAdornment, FormControl, InputLabel, Select, MenuItem
} from '@mui/material';
import { Search, Add, Remove, ShoppingCart } from '@mui/icons-material';
import { productosFirestore, Producto } from '../../services/firestore-productos';
import { useCart } from '../../context';

// Función simple para formatear precio
const formatPrice = (amount: number): string => {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
  }).format(amount);
};

// Función para obtener imagen del producto
const getProductImage = (product: Producto): string => {
  return product.url_imagen || 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop&auto=format';
};

const ProductCatalog: React.FC = () => {
  const [products, setProducts] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [quantities, setQuantities] = useState<{ [key: string]: number }>({});
  
  const { addToCart } = useCart();

  // Obtener productos disponibles
  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      console.log('🔄 Iniciando carga de productos desde Firestore...');
      const data = await productosFirestore.getAll();
      console.log('📦 Datos recibidos de Firestore:', data);
      console.log('📊 Cantidad de productos:', data.length);
      
      // Filtrar solo productos activos con stock disponible
      const availableProducts = data.filter((product: Producto) => {
        console.log(`Producto ${product.nombre_producto}: activo=${product.esta_activo}, stock=${product.stock_disponible}`);
        return product.esta_activo && product.stock_disponible > 0;
      });
      console.log('✅ Productos disponibles después del filtro:', availableProducts.length);
      setProducts(availableProducts);
      
      // Inicializar cantidades
      const initialQuantities: { [key: string]: number } = {};
      availableProducts.forEach((product: Producto) => {
        if (product.id_producto) {
          initialQuantities[product.id_producto] = 1;
        }
      });
      setQuantities(initialQuantities);
    } catch (error) {
      console.error('❌ Error al cargar productos:', error);
      setError('Error al cargar productos desde Firestore: ' + (error as any).message);
    } finally {
      setLoading(false);
    }
  };

  // Filtrar productos
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.nombre_producto.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (product.descripcion?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
    const matchesCategory = !categoryFilter || product.id_categoria === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Obtener categorías únicas
  const categoryIds = new Set(products.map((product: Producto) => product.id_categoria).filter(Boolean));
  const categories = Array.from(categoryIds);

  // Manejar cantidad
  const handleQuantityChange = (productId: string, newQuantity: number) => {
    const product = products.find(p => p.id_producto === productId);
    if (product && newQuantity >= 1 && newQuantity <= product.stock_disponible) {
      setQuantities({
        ...quantities,
        [productId]: newQuantity
      });
    }
  };

  // Agregar al carrito
  const handleAddToCart = (product: Producto) => {
    const quantity = product.id_producto ? (quantities[product.id_producto] || 1) : 1;
    addToCart(product, quantity);
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
          <Typography sx={{ ml: 2 }}>Cargando productos...</Typography>
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error">
          <Typography variant="h6">Error al cargar productos</Typography>
          <Typography>{error}</Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>
            URL de API: http://localhost:8001/api/productos/productos/
          </Typography>
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Título */}
      <Typography variant="h4" component="h1" gutterBottom align="center">
        Catálogo de Productos
      </Typography>
      <Typography variant="subtitle1" color="text.secondary" align="center" sx={{ mb: 4 }}>
        Descubre nuestros productos frescos y de calidad
      </Typography>

      {/* Filtros */}
      <Box sx={{ mb: 4, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          placeholder="Buscar productos..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search />
              </InputAdornment>
            ),
          }}
          sx={{ flexGrow: 1, minWidth: 250 }}
        />
        
        <FormControl sx={{ minWidth: 200 }}>
          <InputLabel>Categoría</InputLabel>
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            label="Categoría"
          >
            <MenuItem value="">Todas las categorías</MenuItem>
            {categories.map(categoryId => (
              <MenuItem key={categoryId} value={categoryId}>
                {categoryId}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {filteredProducts.length === 0 ? (
        <Alert severity="info">
          <Typography variant="h6">No se encontraron productos disponibles</Typography>
          <Typography>Total de productos cargados: {products.length}</Typography>
          <Typography>Productos después del filtro: {filteredProducts.length}</Typography>
          {products.length > 0 && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              Productos disponibles: {products.map(p => `${p.nombre_producto} (activo: ${p.esta_activo}, stock: ${p.stock_disponible})`).join(', ')}
            </Typography>
          )}
        </Alert>
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 3 }}>
          {filteredProducts.map((product) => (
            <Box key={product.id_producto}>
              <Card 
                sx={{ 
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.2s',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: 3
                  }
                }}
              >
                <CardMedia
                  component="img"
                  height="200"
                  image={getProductImage(product)}
                  alt={product.nombre_producto}
                  sx={{ 
                    objectFit: 'cover',
                    backgroundColor: '#f5f5f5'
                  }}
                  onError={(e) => {
                    // Fallback en caso de error al cargar la imagen
                    const target = e.target as HTMLImageElement;
                    target.src = 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop&auto=format';
                  }}
                />
                
                <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                  {/* Categoría */}
                  <Chip 
                    label={product.id_categoria || 'Sin categoría'}
                    size="small"
                    sx={{ alignSelf: 'flex-start', mb: 1 }}
                  />
                  
                  {/* Nombre */}
                  <Typography variant="h6" component="h2" gutterBottom>
                    {product.nombre_producto}
                  </Typography>
                  
                  {/* Descripción */}
                  <Typography 
                    variant="body2" 
                    color="text.secondary"
                    sx={{ 
                      flexGrow: 1,
                      mb: 2,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}
                  >
                    {product.descripcion}
                  </Typography>
                  
                  {/* Precio y stock */}
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="h6" color="primary" sx={{ mb: 0.5, fontWeight: 'bold' }}>
                      {formatPrice(product.precio)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Stock: {product.stock_disponible} unidades
                    </Typography>
                  </Box>
                  
                  {/* Controles de cantidad */}
                  {product.id_producto && (
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Button
                        size="small"
                        onClick={() => handleQuantityChange(product.id_producto!, quantities[product.id_producto!] - 1)}
                        disabled={quantities[product.id_producto!] <= 1}
                      >
                        <Remove />
                      </Button>
                      
                      <Typography sx={{ mx: 2, minWidth: 30, textAlign: 'center' }}>
                        {quantities[product.id_producto!]}
                      </Typography>
                      
                      <Button
                        size="small"
                        onClick={() => handleQuantityChange(product.id_producto!, quantities[product.id_producto!] + 1)}
                        disabled={quantities[product.id_producto!] >= product.stock_disponible}
                      >
                        <Add />
                      </Button>
                    </Box>
                  )}
                  
                  {/* Botón agregar al carrito */}
                  <Button
                    variant="contained"
                    startIcon={<ShoppingCart />}
                    onClick={() => handleAddToCart(product)}
                    fullWidth
                    sx={{ mt: 'auto' }}
                  >
                    Agregar al Carrito
                  </Button>
                </CardContent>
              </Card>
            </Box>
          ))}
        </Box>
      )}
    </Container>
  );
};

export default ProductCatalog;