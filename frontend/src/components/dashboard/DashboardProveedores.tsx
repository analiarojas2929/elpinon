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
  Business,
  Phone,
  Email,
  LocationOn,
  Person,
  TrendingUp,
  LocalShipping,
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
interface Proveedor {
  id: string;
  nombre: string;
  rut: string;
  contacto: string;
  telefono: string;
  email: string;
  direccion: string;
  activo: boolean;
  totalProductos: number;
  ultimaCompra: string;
  montoTotal: number;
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

const DashboardProveedores: React.FC = () => {
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [filteredProveedores, setFilteredProveedores] = useState<Proveedor[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProveedor, setEditingProveedor] = useState<Proveedor | null>(null);
  const [formData, setFormData] = useState({
    nombre: '',
    rut: '',
    contacto: '',
    telefono: '',
    email: '',
    direccion: '',
    activo: true,
  });

  // Mock data
  useEffect(() => {
    const mockProveedores: Proveedor[] = [
      {
        id: '1',
        nombre: 'Cooperativa Araucaria',
        rut: '76.123.456-7',
        contacto: 'Juan Pérez',
        telefono: '+56 9 8765 4321',
        email: 'juan@araucaria.cl',
        direccion: 'Temuco, Región de La Araucanía',
        activo: true,
        totalProductos: 15,
        ultimaCompra: '2024-10-28',
        montoTotal: 2450000,
      },
      {
        id: '2',
        nombre: 'Apiarios del Sur',
        rut: '77.234.567-8',
        contacto: 'María González',
        telefono: '+56 9 7654 3210',
        email: 'maria@apiarios.cl',
        direccion: 'Valdivia, Región de Los Ríos',
        activo: true,
        totalProductos: 8,
        ultimaCompra: '2024-10-25',
        montoTotal: 890000,
      },
      {
        id: '3',
        nombre: 'Frutos Secos Andinos',
        rut: '78.345.678-9',
        contacto: 'Carlos Rodríguez',
        telefono: '+56 9 6543 2109',
        email: 'carlos@frutosandinos.cl',
        direccion: 'Santiago, Región Metropolitana',
        activo: true,
        totalProductos: 22,
        ultimaCompra: '2024-10-30',
        montoTotal: 3200000,
      },
      {
        id: '4',
        nombre: 'Aceites Orgánicos Chile',
        rut: '79.456.789-0',
        contacto: 'Ana Silva',
        telefono: '+56 9 5432 1098',
        email: 'ana@aceitesorganicos.cl',
        direccion: 'Rancagua, Región de O\'Higgins',
        activo: false,
        totalProductos: 5,
        ultimaCompra: '2024-08-15',
        montoTotal: 650000,
      },
    ];
    
    setProveedores(mockProveedores);
    setFilteredProveedores(mockProveedores);
  }, []);

  // Search filter
  useEffect(() => {
    const filtered = proveedores.filter(proveedor =>
      proveedor.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proveedor.rut.includes(searchTerm) ||
      proveedor.contacto.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proveedor.email.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredProveedores(filtered);
  }, [searchTerm, proveedores]);

  const handleOpenDialog = (proveedor?: Proveedor) => {
    if (proveedor) {
      setEditingProveedor(proveedor);
      setFormData({
        nombre: proveedor.nombre,
        rut: proveedor.rut,
        contacto: proveedor.contacto,
        telefono: proveedor.telefono,
        email: proveedor.email,
        direccion: proveedor.direccion,
        activo: proveedor.activo,
      });
    } else {
      setEditingProveedor(null);
      setFormData({
        nombre: '',
        rut: '',
        contacto: '',
        telefono: '',
        email: '',
        direccion: '',
        activo: true,
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingProveedor(null);
  };

  const handleSave = () => {
    if (editingProveedor) {
      // Actualizar proveedor existente
      setProveedores(proveedores.map(prov => 
        prov.id === editingProveedor.id 
          ? { ...prov, ...formData }
          : prov
      ));
    } else {
      // Crear nuevo proveedor
      const nuevoProveedor: Proveedor = {
        id: Date.now().toString(),
        ...formData,
        totalProductos: 0,
        ultimaCompra: '',
        montoTotal: 0,
      };
      setProveedores([...proveedores, nuevoProveedor]);
    }
    handleCloseDialog();
  };

  const toggleEstado = (id: string) => {
    setProveedores(proveedores.map(prov => 
      prov.id === id ? { ...prov, activo: !prov.activo } : prov
    ));
  };

  const eliminarProveedor = (id: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este proveedor?')) {
      setProveedores(proveedores.filter(prov => prov.id !== id));
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
    }).format(amount);
  };

  const stats = {
    total: proveedores.length,
    activos: proveedores.filter(p => p.activo).length,
    inactivos: proveedores.filter(p => !p.activo).length,
    montoTotal: proveedores.reduce((sum, p) => sum + p.montoTotal, 0),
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
              Gestión de Proveedores - El Piñón
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Administra tus proveedores y relaciones comerciales
            </Typography>
          </Box>
        </Box>
        <ActionButton onClick={() => handleOpenDialog()}>
          <Add sx={{ mr: 1 }} />
          Nuevo Proveedor
        </ActionButton>
      </HeaderSection>

      {/* Stats Cards */}
      <Box display="flex" gap={3} marginBottom={4} flexWrap="wrap">
        <Box flex="1 1 250px">
          <StatCard
            title="Total Proveedores"
            value={stats.total.toString()}
            icon={<Business />}
            color="#2e5a33"
            subtitle="Todos los proveedores"
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Proveedores Activos"
            value={stats.activos.toString()}
            icon={<LocalShipping />}
            color="#4caf50"
            subtitle="En operación"
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Proveedores Inactivos"
            value={stats.inactivos.toString()}
            icon={<Person />}
            color="#ff9800"
            subtitle="Suspendidos"
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Valor Total Compras"
            value={formatCurrency(stats.montoTotal)}
            icon={<TrendingUp />}
            color="#9c27b0"
            subtitle="Monto acumulado"
          />
        </Box>
      </Box>

      {/* Search and Table */}
      <Paper sx={{ p: 3, borderRadius: '16px', boxShadow: '0 4px 20px rgba(46, 90, 51, 0.1)' }}>
        <Box mb={3}>
          <TextField
            fullWidth
            placeholder="Buscar proveedores..."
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
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Proveedor</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>RUT</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Contacto</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Estado</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Productos</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Última Compra</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Monto Total</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredProveedores.map((proveedor) => (
                <TableRow key={proveedor.id} hover>
                  <TableCell>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Avatar sx={{ backgroundColor: '#2e5a33', color: 'white' }}>
                        <Business />
                      </Avatar>
                      <Box>
                        <Typography fontWeight={600}>{proveedor.nombre}</Typography>
                        <Box display="flex" alignItems="center" gap={1} mt={0.5}>
                          <LocationOn fontSize="small" color="action" />
                          <Typography variant="body2" color="text.secondary">
                            {proveedor.direccion}
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{proveedor.rut}</Typography>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Box display="flex" alignItems="center" gap={1}>
                        <Person fontSize="small" color="action" />
                        <Typography variant="body2">{proveedor.contacto}</Typography>
                      </Box>
                      <Box display="flex" alignItems="center" gap={1} mt={0.5}>
                        <Phone fontSize="small" color="action" />
                        <Typography variant="body2">{proveedor.telefono}</Typography>
                      </Box>
                      <Box display="flex" alignItems="center" gap={1} mt={0.5}>
                        <Email fontSize="small" color="action" />
                        <Typography variant="body2">{proveedor.email}</Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={proveedor.activo ? 'Activo' : 'Inactivo'}
                      color={proveedor.activo ? 'success' : 'default'}
                      size="small"
                      onClick={() => toggleEstado(proveedor.id)}
                      sx={{ cursor: 'pointer' }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={proveedor.totalProductos}
                      color="primary"
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    {proveedor.ultimaCompra ? 
                      new Date(proveedor.ultimaCompra).toLocaleDateString('es-CL') : 
                      'Sin compras'
                    }
                  </TableCell>
                  <TableCell>
                    <Typography fontWeight={600} color="#2e5a33">
                      {formatCurrency(proveedor.montoTotal)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box display="flex" gap={1}>
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(proveedor)}
                        sx={{ color: '#2e5a33' }}
                      >
                        <Edit />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => eliminarProveedor(proveedor.id)}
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
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={2}>
            <Avatar sx={{ backgroundColor: '#2e5a33', color: 'white' }}>
              <Business />
            </Avatar>
            <Typography variant="h6" fontWeight={600}>
              {editingProveedor ? 'Editar Proveedor' : 'Nuevo Proveedor'}
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, paddingTop: 2 }}>
            <Box display="flex" gap={2}>
              <TextField
                label="Nombre de la empresa"
                fullWidth
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                required
              />
              <TextField
                label="RUT"
                fullWidth
                value={formData.rut}
                onChange={(e) => setFormData({ ...formData, rut: e.target.value })}
                required
              />
            </Box>
            <Box display="flex" gap={2}>
              <TextField
                label="Persona de contacto"
                fullWidth
                value={formData.contacto}
                onChange={(e) => setFormData({ ...formData, contacto: e.target.value })}
              />
              <TextField
                label="Teléfono"
                fullWidth
                value={formData.telefono}
                onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
              />
            </Box>
            <TextField
              label="Email"
              fullWidth
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            <TextField
              label="Dirección"
              fullWidth
              multiline
              rows={2}
              value={formData.direccion}
              onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
            />
            <Box display="flex" alignItems="center" gap={1}>
              <Typography>Estado:</Typography>
              <Chip
                label={formData.activo ? 'Activo' : 'Inactivo'}
                color={formData.activo ? 'success' : 'default'}
                onClick={() => setFormData({ ...formData, activo: !formData.activo })}
                sx={{ cursor: 'pointer' }}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancelar</Button>
          <ActionButton onClick={handleSave}>
            {editingProveedor ? 'Actualizar' : 'Crear'}
          </ActionButton>
        </DialogActions>
      </Dialog>
    </DashboardContainer>
  );
};

export default DashboardProveedores;