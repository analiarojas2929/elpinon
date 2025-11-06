import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Paper,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Avatar,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  InputAdornment,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  Add,
  Edit,
  Delete,
  Search,
  Category,
  Inventory2,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';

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

// Interfaces
interface Categoria {
  id: string;
  nombre: string;
  descripcion: string;
  activa: boolean;
  totalProductos: number;
  fechaCreacion: string;
  color: string;
}

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, color, subtitle }) => (
  <StatsCard>
    <CardContent>
      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Box>
          <Typography variant="h4" fontWeight={700} color={color} gutterBottom>
            {value}
          </Typography>
          <Typography variant="h6" color="#2e5a33" fontWeight={600}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        <Avatar
          sx={{
            backgroundColor: `${color}15`,
            color: color,
            width: 64,
            height: 64,
          }}
        >
          {icon}
        </Avatar>
      </Box>
    </CardContent>
  </StatsCard>
);

const DashboardCategorias: React.FC = () => {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [filteredCategorias, setFilteredCategorias] = useState<Categoria[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategoria, setEditingCategoria] = useState<Categoria | null>(null);
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    activa: true,
    color: '#2e5a33',
  });

  // Mock data
  useEffect(() => {
    const mockCategorias: Categoria[] = [
      {
        id: '1',
        nombre: 'Frutos Secos Premium',
        descripcion: 'Piñones, almendras y nueces de alta calidad',
        activa: true,
        totalProductos: 12,
        fechaCreacion: '2024-01-15',
        color: '#2e5a33',
      },
      {
        id: '2',
        nombre: 'Mieles Artesanales',
        descripcion: 'Mieles naturales de diferentes flores',
        activa: true,
        totalProductos: 8,
        fechaCreacion: '2024-02-10',
        color: '#d4942b',
      },
      {
        id: '3',
        nombre: 'Aceites Orgánicos',
        descripcion: 'Aceites de oliva y araucaria prensados en frío',
        activa: true,
        totalProductos: 5,
        fechaCreacion: '2024-03-05',
        color: '#8bc34a',
      },
      {
        id: '4',
        nombre: 'Condimentos',
        descripcion: 'Especias y hierbas aromáticas',
        activa: false,
        totalProductos: 15,
        fechaCreacion: '2024-01-20',
        color: '#ff9800',
      },
    ];
    
    setCategorias(mockCategorias);
    setFilteredCategorias(mockCategorias);
  }, []);

  // Search filter
  useEffect(() => {
    const filtered = categorias.filter(categoria =>
      categoria.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      categoria.descripcion.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredCategorias(filtered);
  }, [searchTerm, categorias]);

  const handleOpenDialog = (categoria?: Categoria) => {
    if (categoria) {
      setEditingCategoria(categoria);
      setFormData({
        nombre: categoria.nombre,
        descripcion: categoria.descripcion,
        activa: categoria.activa,
        color: categoria.color,
      });
    } else {
      setEditingCategoria(null);
      setFormData({
        nombre: '',
        descripcion: '',
        activa: true,
        color: '#2e5a33',
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingCategoria(null);
  };

  const handleSave = () => {
    if (editingCategoria) {
      // Actualizar categoría existente
      setCategorias(categorias.map(cat => 
        cat.id === editingCategoria.id 
          ? { ...cat, ...formData }
          : cat
      ));
    } else {
      // Crear nueva categoría
      const nuevaCategoria: Categoria = {
        id: Date.now().toString(),
        ...formData,
        totalProductos: 0,
        fechaCreacion: new Date().toISOString().split('T')[0],
      };
      setCategorias([...categorias, nuevaCategoria]);
    }
    handleCloseDialog();
  };

  const toggleEstado = (id: string) => {
    setCategorias(categorias.map(cat => 
      cat.id === id ? { ...cat, activa: !cat.activa } : cat
    ));
  };

  const eliminarCategoria = (id: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar esta categoría?')) {
      setCategorias(categorias.filter(cat => cat.id !== id));
    }
  };

  const stats = {
    total: categorias.length,
    activas: categorias.filter(c => c.activa).length,
    inactivas: categorias.filter(c => !c.activa).length,
    totalProductos: categorias.reduce((sum, c) => sum + c.totalProductos, 0),
  };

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
              Gestión de Categorías - El Piñón
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Administra las categorías de productos de tu tienda
            </Typography>
          </Box>
        </Box>
        <ActionButton onClick={() => handleOpenDialog()}>
          <Add sx={{ mr: 1 }} />
          Nueva Categoría
        </ActionButton>
      </HeaderSection>

      {/* Stats Cards */}
      <Box display="flex" gap={3} marginBottom={4} flexWrap="wrap">
        <Box flex="1 1 250px">
          <StatCard
            title="Total Categorías"
            value={stats.total.toString()}
            icon={<Category />}
            color="#2e5a33"
            subtitle="Todas las categorías"
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Categorías Activas"
            value={stats.activas.toString()}
            icon={<Visibility />}
            color="#4caf50"
            subtitle="En uso actualmente"
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Categorías Inactivas"
            value={stats.inactivas.toString()}
            icon={<VisibilityOff />}
            color="#ff9800"
            subtitle="Deshabilitadas"
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Total Productos"
            value={stats.totalProductos.toString()}
            icon={<Inventory2 />}
            color="#9c27b0"
            subtitle="En todas las categorías"
          />
        </Box>
      </Box>

      {/* Search and Table */}
      <Paper sx={{ p: 3, borderRadius: '16px', boxShadow: '0 4px 20px rgba(46, 90, 51, 0.1)' }}>
        <Box mb={3}>
          <TextField
            fullWidth
            placeholder="Buscar categorías..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search color="action" />
                </InputAdornment>
              ),
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '12px',
                '&:hover fieldset': {
                  borderColor: '#2e5a33',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#2e5a33',
                },
              },
            }}
          />
        </Box>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Categoría</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Descripción</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Estado</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Productos</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Fecha Creación</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredCategorias.map((categoria) => (
                <TableRow key={categoria.id} hover>
                  <TableCell>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Avatar 
                        sx={{ 
                          backgroundColor: categoria.color, 
                          color: 'white',
                          width: 40,
                          height: 40 
                        }}
                      >
                        <Category />
                      </Avatar>
                      <Typography fontWeight={600}>{categoria.nombre}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" color="text.secondary">
                      {categoria.descripcion}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={categoria.activa ? 'Activa' : 'Inactiva'}
                      color={categoria.activa ? 'success' : 'default'}
                      size="small"
                      onClick={() => toggleEstado(categoria.id)}
                      sx={{ cursor: 'pointer' }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={categoria.totalProductos}
                      color="primary"
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    {new Date(categoria.fechaCreacion).toLocaleDateString('es-CL')}
                  </TableCell>
                  <TableCell>
                    <Box display="flex" gap={1}>
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(categoria)}
                        sx={{ color: '#2e5a33' }}
                      >
                        <Edit />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => eliminarCategoria(categoria.id)}
                        sx={{ color: '#d32f2f' }}
                      >
                        <Delete />
                      </IconButton>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={2}>
            <Avatar sx={{ backgroundColor: '#2e5a33', color: 'white' }}>
              <Category />
            </Avatar>
            <Typography variant="h6" fontWeight={600}>
              {editingCategoria ? 'Editar Categoría' : 'Nueva Categoría'}
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, paddingTop: 2 }}>
            <TextField
              label="Nombre de la categoría"
              fullWidth
              value={formData.nombre}
              onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              required
            />
            <TextField
              label="Descripción"
              fullWidth
              multiline
              rows={3}
              value={formData.descripcion}
              onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
            />
            <TextField
              label="Color"
              type="color"
              value={formData.color}
              onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              sx={{ width: 120 }}
            />
            <Box display="flex" alignItems="center" gap={1}>
              <Typography>Estado:</Typography>
              <Chip
                label={formData.activa ? 'Activa' : 'Inactiva'}
                color={formData.activa ? 'success' : 'default'}
                onClick={() => setFormData({ ...formData, activa: !formData.activa })}
                sx={{ cursor: 'pointer' }}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancelar</Button>
          <ActionButton onClick={handleSave}>
            {editingCategoria ? 'Actualizar' : 'Crear'}
          </ActionButton>
        </DialogActions>
      </Dialog>
    </DashboardContainer>
  );
};

export default DashboardCategorias;