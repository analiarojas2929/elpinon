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
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  Add,
  Edit,
  Delete,
  Search,
  Person,
  Phone,
  Email,
  LocationOn,
  ShoppingBag,
  TrendingUp,
  CalendarToday,
  Star,
  Visibility,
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
interface Cliente {
  id: string;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  direccion: string;
  rut: string;
  fechaRegistro: string;
  ultimaCompra: string;
  totalCompras: number;
  montoTotal: number;
  activo: boolean;
  categoria: 'nuevo' | 'regular' | 'premium' | 'vip';
  comprasRealizadas: CompraCliente[];
}

interface CompraCliente {
  id: string;
  fecha: string;
  total: number;
  productos: number;
  estado: string;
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

const DashboardClientes: React.FC = () => {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [filteredClientes, setFilteredClientes] = useState<Cliente[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogDetalle, setDialogDetalle] = useState(false);
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null);
  const [selectedCliente, setSelectedCliente] = useState<Cliente | null>(null);
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    email: '',
    telefono: '',
    direccion: '',
    rut: '',
    activo: true,
  });

  // Mock data
  useEffect(() => {
    const mockClientes: Cliente[] = [
      {
        id: '1',
        nombre: 'María',
        apellido: 'González',
        email: 'maria.gonzalez@email.com',
        telefono: '+56 9 8765 4321',
        direccion: 'Las Condes 123, Santiago',
        rut: '12.345.678-9',
        fechaRegistro: '2024-01-15',
        ultimaCompra: '2024-11-05',
        totalCompras: 15,
        montoTotal: 450000,
        activo: true,
        categoria: 'premium',
        comprasRealizadas: [
          { id: '1', fecha: '2024-11-05', total: 62000, productos: 3, estado: 'Completada' },
          { id: '2', fecha: '2024-10-28', total: 85000, productos: 5, estado: 'Completada' },
          { id: '3', fecha: '2024-10-15', total: 34000, productos: 2, estado: 'Completada' },
        ],
      },
      {
        id: '2',
        nombre: 'Carlos',
        apellido: 'Rodríguez',
        email: 'carlos.rodriguez@email.com',
        telefono: '+56 9 7654 3210',
        direccion: 'Providencia 456, Santiago',
        rut: '23.456.789-0',
        fechaRegistro: '2024-03-20',
        ultimaCompra: '2024-11-03',
        totalCompras: 8,
        montoTotal: 180000,
        activo: true,
        categoria: 'regular',
        comprasRealizadas: [
          { id: '4', fecha: '2024-11-03', total: 25200, productos: 1, estado: 'Completada' },
          { id: '5', fecha: '2024-10-20', total: 48000, productos: 3, estado: 'Completada' },
        ],
      },
      {
        id: '3',
        nombre: 'Laura',
        apellido: 'Martínez',
        email: 'laura.martinez@email.com',
        telefono: '+56 9 6543 2109',
        direccion: 'Ñuñoa 789, Santiago',
        rut: '34.567.890-1',
        fechaRegistro: '2024-10-01',
        ultimaCompra: '2024-11-05',
        totalCompras: 3,
        montoTotal: 95000,
        activo: true,
        categoria: 'nuevo',
        comprasRealizadas: [
          { id: '6', fecha: '2024-11-05', total: 70000, productos: 4, estado: 'Completada' },
        ],
      },
      {
        id: '4',
        nombre: 'Roberto',
        apellido: 'Sánchez',
        email: 'roberto.sanchez@email.com',
        telefono: '+56 9 5432 1098',
        direccion: 'Maipú 321, Santiago',
        rut: '45.678.901-2',
        fechaRegistro: '2023-08-10',
        ultimaCompra: '2024-08-15',
        totalCompras: 25,
        montoTotal: 750000,
        activo: false,
        categoria: 'vip',
        comprasRealizadas: [],
      },
    ];
    
    setClientes(mockClientes);
    setFilteredClientes(mockClientes);
  }, []);

  // Search filter
  useEffect(() => {
    const filtered = clientes.filter(cliente =>
      `${cliente.nombre} ${cliente.apellido}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cliente.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cliente.rut.includes(searchTerm) ||
      cliente.telefono.includes(searchTerm)
    );
    setFilteredClientes(filtered);
  }, [searchTerm, clientes]);

  const getCategoriaInfo = (categoria: string) => {
    switch (categoria) {
      case 'vip':
        return { color: '#9c27b0', label: 'VIP', icon: <Star /> };
      case 'premium':
        return { color: '#ff9800', label: 'Premium', icon: <Star /> };
      case 'regular':
        return { color: '#2196f3', label: 'Regular', icon: <Person /> };
      case 'nuevo':
        return { color: '#4caf50', label: 'Nuevo', icon: <Person /> };
      default:
        return { color: '#757575', label: 'Sin categoría', icon: <Person /> };
    }
  };

  const handleOpenDialog = (cliente?: Cliente) => {
    if (cliente) {
      setEditingCliente(cliente);
      setFormData({
        nombre: cliente.nombre,
        apellido: cliente.apellido,
        email: cliente.email,
        telefono: cliente.telefono,
        direccion: cliente.direccion,
        rut: cliente.rut,
        activo: cliente.activo,
      });
    } else {
      setEditingCliente(null);
      setFormData({
        nombre: '',
        apellido: '',
        email: '',
        telefono: '',
        direccion: '',
        rut: '',
        activo: true,
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingCliente(null);
  };

  const handleSave = () => {
    if (editingCliente) {
      // Actualizar cliente existente
      setClientes(clientes.map(cli => 
        cli.id === editingCliente.id 
          ? { ...cli, ...formData }
          : cli
      ));
    } else {
      // Crear nuevo cliente
      const nuevoCliente: Cliente = {
        id: Date.now().toString(),
        ...formData,
        fechaRegistro: new Date().toISOString().split('T')[0],
        ultimaCompra: '',
        totalCompras: 0,
        montoTotal: 0,
        categoria: 'nuevo',
        comprasRealizadas: [],
      };
      setClientes([...clientes, nuevoCliente]);
    }
    handleCloseDialog();
  };

  const toggleEstado = (id: string) => {
    setClientes(clientes.map(cli => 
      cli.id === id ? { ...cli, activo: !cli.activo } : cli
    ));
  };

  const eliminarCliente = (id: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este cliente?')) {
      setClientes(clientes.filter(cli => cli.id !== id));
    }
  };

  const verDetalle = (cliente: Cliente) => {
    setSelectedCliente(cliente);
    setDialogDetalle(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
    }).format(amount);
  };

  const stats = {
    total: clientes.length,
    activos: clientes.filter(c => c.activo).length,
    nuevos: clientes.filter(c => c.categoria === 'nuevo').length,
    montoTotal: clientes.reduce((sum, c) => sum + c.montoTotal, 0),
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
              Gestión de Clientes - El Piñón
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Administra tu base de clientes y relaciones
            </Typography>
          </Box>
        </Box>
        <ActionButton onClick={() => handleOpenDialog()}>
          <Add sx={{ mr: 1 }} />
          Nuevo Cliente
        </ActionButton>
      </HeaderSection>

      {/* Stats Cards */}
      <Box display="flex" gap={3} marginBottom={4} flexWrap="wrap">
        <Box flex="1 1 250px">
          <StatCard
            title="Total Clientes"
            value={stats.total.toString()}
            icon={<Person />}
            color="#2e5a33"
            subtitle="Base de clientes"
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Clientes Activos"
            value={stats.activos.toString()}
            icon={<ShoppingBag />}
            color="#4caf50"
            subtitle="Con compras recientes"
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Clientes Nuevos"
            value={stats.nuevos.toString()}
            icon={<CalendarToday />}
            color="#2196f3"
            subtitle="Registrados recientemente"
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Valor Total Clientes"
            value={formatCurrency(stats.montoTotal)}
            icon={<TrendingUp />}
            color="#9c27b0"
            subtitle="Compras acumuladas"
          />
        </Box>
      </Box>

      {/* Search and Table */}
      <Paper sx={{ p: 3, borderRadius: '16px', boxShadow: '0 4px 20px rgba(46, 90, 51, 0.1)' }}>
        <Box mb={3}>
          <TextField
            fullWidth
            placeholder="Buscar clientes..."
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
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Cliente</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Contacto</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Categoría</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Compras</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Última Compra</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Total Gastado</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Estado</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredClientes.map((cliente) => {
                const categoriaInfo = getCategoriaInfo(cliente.categoria);
                return (
                  <TableRow key={cliente.id} hover>
                    <TableCell>
                      <Box display="flex" alignItems="center" gap={2}>
                        <Avatar sx={{ backgroundColor: '#2e5a33', color: 'white' }}>
                          <Person />
                        </Avatar>
                        <Box>
                          <Typography fontWeight={600}>
                            {cliente.nombre} {cliente.apellido}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {cliente.rut}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box>
                        <Box display="flex" alignItems="center" gap={1}>
                          <Phone fontSize="small" color="action" />
                          <Typography variant="body2">{cliente.telefono}</Typography>
                        </Box>
                        <Box display="flex" alignItems="center" gap={1} mt={0.5}>
                          <Email fontSize="small" color="action" />
                          <Typography variant="body2">{cliente.email}</Typography>
                        </Box>
                        <Box display="flex" alignItems="center" gap={1} mt={0.5}>
                          <LocationOn fontSize="small" color="action" />
                          <Typography variant="body2">{cliente.direccion}</Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        icon={categoriaInfo.icon}
                        label={categoriaInfo.label}
                        size="small"
                        sx={{
                          backgroundColor: `${categoriaInfo.color}15`,
                          color: categoriaInfo.color,
                          fontWeight: 600,
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography fontWeight={600}>{cliente.totalCompras}</Typography>
                    </TableCell>
                    <TableCell>
                      {cliente.ultimaCompra ? 
                        new Date(cliente.ultimaCompra).toLocaleDateString('es-CL') : 
                        'Sin compras'
                      }
                    </TableCell>
                    <TableCell>
                      <Typography fontWeight={600} color="#2e5a33">
                        {formatCurrency(cliente.montoTotal)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={cliente.activo ? 'Activo' : 'Inactivo'}
                        color={cliente.activo ? 'success' : 'default'}
                        size="small"
                        onClick={() => toggleEstado(cliente.id)}
                        sx={{ cursor: 'pointer' }}
                      />
                    </TableCell>
                    <TableCell>
                      <Box display="flex" gap={1}>
                        <IconButton
                          size="small"
                          onClick={() => verDetalle(cliente)}
                          sx={{ color: '#2e5a33' }}
                        >
                          <Visibility />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleOpenDialog(cliente)}
                          sx={{ color: '#2196f3' }}
                        >
                          <Edit />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => eliminarCliente(cliente.id)}
                          sx={{ color: '#d32f2f' }}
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
        </TableContainer>
      </Paper>

      {/* Dialog Crear/Editar Cliente */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={2}>
            <Avatar sx={{ backgroundColor: '#2e5a33', color: 'white' }}>
              <Person />
            </Avatar>
            <Typography variant="h6" fontWeight={600}>
              {editingCliente ? 'Editar Cliente' : 'Nuevo Cliente'}
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, paddingTop: 2 }}>
            <Box display="flex" gap={2}>
              <TextField
                label="Nombre"
                fullWidth
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                required
              />
              <TextField
                label="Apellido"
                fullWidth
                value={formData.apellido}
                onChange={(e) => setFormData({ ...formData, apellido: e.target.value })}
                required
              />
            </Box>
            <Box display="flex" gap={2}>
              <TextField
                label="RUT"
                fullWidth
                value={formData.rut}
                onChange={(e) => setFormData({ ...formData, rut: e.target.value })}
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
            {editingCliente ? 'Actualizar' : 'Crear'}
          </ActionButton>
        </DialogActions>
      </Dialog>

      {/* Dialog Detalle Cliente */}
      <Dialog 
        open={dialogDetalle} 
        onClose={() => setDialogDetalle(false)} 
        maxWidth="md" 
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={2}>
            <Avatar sx={{ backgroundColor: '#2e5a33', color: 'white' }}>
              <Person />
            </Avatar>
            <Box>
              <Typography variant="h6" fontWeight={600}>
                {selectedCliente && `${selectedCliente.nombre} ${selectedCliente.apellido}`}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Cliente desde {selectedCliente && new Date(selectedCliente.fechaRegistro).toLocaleDateString('es-CL')}
              </Typography>
            </Box>
          </Box>
        </DialogTitle>
        <DialogContent>
          {selectedCliente && (
            <Box sx={{ paddingTop: 2 }}>
              {/* Información básica */}
              <Typography variant="h6" color="#2e5a33" mb={2}>
                Información de Contacto
              </Typography>
              <Box display="flex" flexDirection="column" gap={1} mb={3}>
                <Typography><strong>Email:</strong> {selectedCliente.email}</Typography>
                <Typography><strong>Teléfono:</strong> {selectedCliente.telefono}</Typography>
                <Typography><strong>Dirección:</strong> {selectedCliente.direccion}</Typography>
                <Typography><strong>RUT:</strong> {selectedCliente.rut}</Typography>
              </Box>

              <Divider sx={{ mb: 3 }} />

              {/* Estadísticas */}
              <Typography variant="h6" color="#2e5a33" mb={2}>
                Estadísticas de Compra
              </Typography>
              <Box display="flex" gap={3} mb={3}>
                <Box>
                  <Typography variant="h4" fontWeight={700} color="#2e5a33">
                    {selectedCliente.totalCompras}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Compras
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="h4" fontWeight={700} color="#2e5a33">
                    {formatCurrency(selectedCliente.montoTotal)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Monto Total
                  </Typography>
                </Box>
              </Box>

              <Divider sx={{ mb: 3 }} />

              {/* Historial de compras */}
              <Typography variant="h6" color="#2e5a33" mb={2}>
                Historial de Compras
              </Typography>
              <List>
                {selectedCliente.comprasRealizadas.map((compra) => (
                  <ListItem key={compra.id}>
                    <ListItemAvatar>
                      <Avatar sx={{ backgroundColor: '#e8f5e8', color: '#2e5a33' }}>
                        <ShoppingBag />
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={`Compra del ${new Date(compra.fecha).toLocaleDateString('es-CL')}`}
                      secondary={`${compra.productos} productos • ${compra.estado}`}
                    />
                    <Typography fontWeight={600} color="#2e5a33">
                      {formatCurrency(compra.total)}
                    </Typography>
                  </ListItem>
                ))}
                {selectedCliente.comprasRealizadas.length === 0 && (
                  <Typography variant="body2" color="text.secondary" textAlign="center">
                    No hay compras registradas
                  </Typography>
                )}
              </List>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogDetalle(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </DashboardContainer>
  );
};

export default DashboardClientes;