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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
  Snackbar,
  Grid,
Stack,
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
  Close as CloseIcon,
  Save as SaveIcon,
  PhotoCamera,
  CloudUpload as CloudUploadIcon,
} from '@mui/icons-material';
import { productosFirestore, Producto, Categoria, categoriasFirestore } from '../../../services/firestore-productos';
import { Timestamp } from 'firebase/firestore';
import InitDataButton from '../InitDataButton';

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
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Producto | null>(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState(false);
  
  // Estado del formulario
  const [formData, setFormData] = useState({
    nombre_producto: '',
    descripcion: '',
    id_categoria: '',
    precio: '',
    stock_disponible: '',
    codigo_sku: '',
    url_imagen: '',
    esta_activo: true,
  });

  useEffect(() => {
    loadProductos();
    loadCategorias();
  }, []);

  useEffect(() => {
    // Aplicar filtro de búsqueda
    if (searchTerm) {
      const filtered = productos.filter(producto =>
        producto.nombre_producto.toLowerCase().includes(searchTerm.toLowerCase()) ||
        producto.descripcion?.toLowerCase().includes(searchTerm.toLowerCase())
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
      const data = await productosFirestore.getAll();
      setProductos(data);
      console.log('✅ Productos cargados:', data.length);
    } catch (error) {
      console.error('❌ Error al cargar productos:', error);
      setError('Error al cargar productos. Verifica la conexión a Firestore.');
      setProductos([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCategorias = async () => {
    try {
      const data = await categoriasFirestore.getAll(false); // false para incluir inactivas también
      setCategorias(data);
      console.log('✅ Categorías cargadas:', data.length);
    } catch (error) {
      console.error('❌ Error al cargar categorías:', error);
    }
  };

  const getCategoriaName = (id_categoria: string): string => {
    const categoria = categorias.find(cat => cat.id_categoria === id_categoria);
    return categoria?.nombre_categoria || 'Sin categoría';
  };

  const handleOpenDialog = (producto?: Producto) => {
    if (producto && producto.id_producto) {
      // Modo edición
      setEditingProduct(producto);
      setFormData({
        nombre_producto: producto.nombre_producto,
        descripcion: producto.descripcion || '',
        id_categoria: producto.id_categoria,
        precio: producto.precio.toString(),
        stock_disponible: producto.stock_disponible.toString(),
        codigo_sku: producto.codigo_sku || '',
        url_imagen: producto.url_imagen || '',
        esta_activo: producto.esta_activo,
      });
      setImagePreview(producto.url_imagen || '');
    } else {
      // Modo creación
      setEditingProduct(null);
      setFormData({
        nombre_producto: '',
        descripcion: '',
        id_categoria: '',
        precio: '',
        stock_disponible: '',
        codigo_sku: '',
        url_imagen: '',
        esta_activo: true,
      });
      setImagePreview('');
    }
    setSelectedImage(null);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingProduct(null);
    setSelectedImage(null);
    setImagePreview('');
  };

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validar que sea una imagen
      if (!file.type.startsWith('image/')) {
        setSnackbar({ open: true, message: 'Por favor selecciona un archivo de imagen válido', severity: 'error' });
        return;
      }
      
      // Validar tamaño (máximo 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setSnackbar({ open: true, message: 'La imagen no debe superar los 5MB', severity: 'error' });
        return;
      }
      
      setSelectedImage(file);
      
      // Crear preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFormChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    try {
      // Validaciones básicas
      if (!formData.nombre_producto.trim()) {
        setSnackbar({ open: true, message: 'El nombre es requerido', severity: 'error' });
        return;
      }
      if (!formData.id_categoria) {
        setSnackbar({ open: true, message: 'La categoría es requerida', severity: 'error' });
        return;
      }
      if (!formData.precio || parseFloat(formData.precio) <= 0) {
        setSnackbar({ open: true, message: 'El precio debe ser mayor a 0', severity: 'error' });
        return;
      }
      if (!formData.stock_disponible || parseInt(formData.stock_disponible) < 0) {
        setSnackbar({ open: true, message: 'El stock no puede ser negativo', severity: 'error' });
        return;
      }

      let imageUrl = formData.url_imagen;

      // Si hay una nueva imagen seleccionada, subirla a Firebase Storage
      if (selectedImage) {
        setUploadingImage(true);
        try {
          imageUrl = await productosFirestore.uploadImage(selectedImage);
        } catch (uploadError) {
          console.error('Error al subir imagen:', uploadError);
          setSnackbar({ open: true, message: 'Error al subir la imagen', severity: 'error' });
          setUploadingImage(false);
          return;
        }
        setUploadingImage(false);
      }

      const productoData: Omit<Producto, 'id_producto'> = {
        nombre_producto: formData.nombre_producto.trim(),
        descripcion: formData.descripcion.trim() || undefined,
        id_categoria: formData.id_categoria,
        precio: parseFloat(formData.precio),
        stock_disponible: parseInt(formData.stock_disponible),
        codigo_sku: formData.codigo_sku.trim() || undefined,
        url_imagen: imageUrl,
        esta_activo: formData.esta_activo,
        fecha_creacion: Timestamp.now(),
        fecha_actualizacion: Timestamp.now(),
      };

      if (editingProduct && editingProduct.id_producto) {
        // Actualizar producto existente
        await productosFirestore.update(editingProduct.id_producto, {
          ...productoData,
          fecha_actualizacion: Timestamp.now(),
        });
        setSnackbar({ open: true, message: '✅ Producto actualizado exitosamente', severity: 'success' });
      } else {
        // Crear nuevo producto
        await productosFirestore.create(productoData);
        setSnackbar({ open: true, message: '✅ Producto creado exitosamente', severity: 'success' });
      }

      handleCloseDialog();
      loadProductos(); // Recargar la lista
    } catch (error) {
      console.error('Error al guardar producto:', error);
      setSnackbar({ open: true, message: '❌ Error al guardar el producto', severity: 'error' });
    }
  };

  const handleDelete = async (productoId: string) => {
    if (!window.confirm('¿Está seguro de eliminar este producto?')) {
      return;
    }

    try {
      await productosFirestore.delete(productoId);
      setSnackbar({ open: true, message: '✅ Producto eliminado', severity: 'success' });
      loadProductos();
    } catch (error) {
      console.error('Error al eliminar:', error);
      setSnackbar({ open: true, message: '❌ Error al eliminar el producto', severity: 'error' });
    }
  };

  const handleToggleActivo = async (producto: Producto) => {
    if (!producto.id_producto) return;
    
    try {
      await productosFirestore.toggleStatus(producto.id_producto);
      setSnackbar({ 
        open: true, 
        message: `✅ Producto ${!producto.esta_activo ? 'activado' : 'desactivado'}`, 
        severity: 'success' 
      });
      loadProductos();
    } catch (error) {
      console.error('Error al cambiar estado:', error);
      setSnackbar({ open: true, message: '❌ Error al cambiar el estado', severity: 'error' });
    }
  };

  const getStockStatus = (producto: Producto) => {
    if (producto.stock_disponible === 0) {
      return { label: 'Sin Stock', color: 'error' as const };
    } else if (producto.stock_disponible <= 10) { // Stock bajo si <= 10 unidades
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
          onClick={() => handleOpenDialog()}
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
              {productos.filter(p => p.esta_activo).length}
            </Typography>
          </CardContent>
        </Card>
        
        <Card sx={{ minWidth: 200 }}>
          <CardContent>
            <Typography color="textSecondary" gutterBottom>
              Stock Bajo
            </Typography>
            <Typography variant="h4">
              {productos.filter(p => p.stock_disponible <= 10 && p.stock_disponible > 0).length}
            </Typography>
          </CardContent>
        </Card>
        
        <Card sx={{ minWidth: 200 }}>
          <CardContent>
            <Typography color="textSecondary" gutterBottom>
              Sin Stock
            </Typography>
            <Typography variant="h4">
              {productos.filter(p => p.stock_disponible === 0).length}
            </Typography>
          </CardContent>
        </Card>
      </Box>

      {/* Botón temporal para inicializar datos - SOLO SI NO HAY PRODUCTOS */}
      {productos.length === 0 && (
        <Box mb={3}>
          <Alert severity="info" sx={{ mb: 2 }}>
            <Typography variant="subtitle2" gutterBottom>
              📦 No hay productos en la base de datos
            </Typography>
            <Typography variant="body2">
              Puedes crear productos manualmente con el botón "Agregar Producto" o usar el botón de abajo para crear 5 productos de demostración.
            </Typography>
          </Alert>
          <InitDataButton />
        </Box>
      )}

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
              <TableCell align="right">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredProductos.map((producto) => {
              const stockStatus = getStockStatus(producto);
              return (
                <TableRow key={producto.id_producto}>
                  <TableCell>
                    <Typography variant="subtitle2">
                      {producto.nombre_producto}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      {producto.descripcion}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="textSecondary">
                      {producto.codigo_sku}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="subtitle2">
                      {formatCurrency(producto.precio)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="subtitle2">
                      {producto.stock_disponible}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Unidades disponibles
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
                        label={producto.esta_activo ? 'Activo' : 'Inactivo'}
                        color={producto.esta_activo ? 'success' : 'default'}
                        size="small"
                        variant="outlined"
                      />
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {getCategoriaName(producto.id_categoria)}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Box display="flex" gap={1} justifyContent="flex-end">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleOpenDialog(producto)}
                        title="Editar producto"
                      >
                        <Edit fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color={producto.esta_activo ? 'warning' : 'success'}
                        onClick={() => handleToggleActivo(producto)}
                        title={producto.esta_activo ? 'Desactivar' : 'Activar'}
                      >
                        {producto.esta_activo ? <Visibility fontSize="small" /> : <CheckCircle fontSize="small" />}
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => producto.id_producto && handleDelete(producto.id_producto)}
                        title="Eliminar producto"
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Box>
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

      {/* Diálogo de Crear/Editar Producto */}
      <Dialog 
        open={openDialog} 
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Typography variant="h5">
              {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
            </Typography>
            <IconButton onClick={handleCloseDialog} size="small">
              <CloseIcon />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={3} sx={{ mt: 1 }}>
            <Box display="flex" gap={2}>
              <TextField
                fullWidth
                label="Nombre del Producto *"
                value={formData.nombre_producto}
                onChange={(e) => handleFormChange('nombre_producto', e.target.value)}
                placeholder="Ej: Arroz Grado 2 1kg"
                sx={{ flex: 2 }}
              />
              <TextField
                fullWidth
                label="Código SKU"
                value={formData.codigo_sku}
                onChange={(e) => handleFormChange('codigo_sku', e.target.value)}
                placeholder="Ej: ARR001"
                sx={{ flex: 1 }}
              />
            </Box>
            
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Descripción"
              value={formData.descripcion}
              onChange={(e) => handleFormChange('descripcion', e.target.value)}
              placeholder="Descripción detallada del producto..."
            />
            
            <Box display="flex" gap={2}>
              <FormControl fullWidth>
                <InputLabel>Categoría *</InputLabel>
                <Select
                  value={formData.id_categoria}
                  onChange={(e) => handleFormChange('id_categoria', e.target.value)}
                  label="Categoría *"
                >
                  {categorias.map((cat) => (
                    <MenuItem key={cat.id_categoria} value={cat.id_categoria}>
                      {cat.nombre_categoria}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.esta_activo}
                    onChange={(e) => handleFormChange('esta_activo', e.target.checked)}
                    color="success"
                  />
                }
                label="Producto Activo"
                sx={{ minWidth: '200px' }}
              />
            </Box>
            
            <Box display="flex" gap={2}>
              <TextField
                fullWidth
                type="number"
                label="Precio *"
                value={formData.precio}
                onChange={(e) => handleFormChange('precio', e.target.value)}
                placeholder="0"
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1 }}>$</Typography>,
                }}
              />
              <TextField
                fullWidth
                type="number"
                label="Stock Disponible *"
                value={formData.stock_disponible}
                onChange={(e) => handleFormChange('stock_disponible', e.target.value)}
                placeholder="0"
                inputProps={{ min: 0 }}
              />
            </Box>
            
            <Box>
              <Typography variant="subtitle2" gutterBottom sx={{ mb: 1 }}>
                Imagen del Producto
              </Typography>
              <Box display="flex" gap={2} alignItems="flex-start">
                <Button
                  variant="outlined"
                  component="label"
                  startIcon={<CloudUploadIcon />}
                  sx={{ minWidth: '200px' }}
                >
                  {selectedImage ? 'Cambiar Imagen' : 'Subir Imagen'}
                  <input
                    type="file"
                    hidden
                    accept="image/*"
                    onChange={handleImageSelect}
                  />
                </Button>
                
                {imagePreview && (
                  <Box 
                    sx={{ 
                      width: 150, 
                      height: 150, 
                      borderRadius: 2,
                      overflow: 'hidden',
                      border: '2px solid #e0e0e0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: '#f5f5f5'
                    }}
                  >
                    <img 
                      src={imagePreview} 
                      alt="Preview" 
                      style={{ 
                        width: '100%', 
                        height: '100%', 
                        objectFit: 'cover' 
                      }} 
                    />
                  </Box>
                )}
              </Box>
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1 }}>
                Formatos aceptados: JPG, PNG, GIF. Tamaño máximo: 5MB
              </Typography>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} startIcon={<CloseIcon />}>
            Cancelar
          </Button>
          <Button 
            onClick={handleSubmit} 
            variant="contained" 
            startIcon={<SaveIcon />}
            color="success"
            disabled={uploadingImage}
          >
            {uploadingImage ? 'Subiendo imagen...' : (editingProduct ? 'Actualizar' : 'Crear Producto')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar para notificaciones */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default DashboardProductosBasic;