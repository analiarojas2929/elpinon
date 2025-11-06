import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Paper,
  Button,
  IconButton,
  Avatar,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  LinearProgress,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  TrendingUp,
  TrendingDown,
  AttachMoney,
  Receipt,
  ShoppingCart,
  Person,
  CalendarToday,
  Assessment,
  Download,
  Print,
  Inventory2,
  Business,
  Star,
  BarChart,
  PieChart,
  ShowChart,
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

const ReportCard = styled(Paper)({
  borderRadius: '16px',
  padding: '24px',
  border: '2px solid #e8f5e8',
  boxShadow: '0 4px 20px rgba(46, 90, 51, 0.1)',
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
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

// Interfaces
interface ReporteVentas {
  periodo: string;
  ventas: number;
  monto: number;
  crecimiento: number;
}

interface ProductoTop {
  id: string;
  nombre: string;
  categoria: string;
  vendidos: number;
  ingresos: number;
  porcentaje: number;
}

interface ClienteTop {
  id: string;
  nombre: string;
  compras: number;
  monto: number;
  categoria: string;
}

interface InventarioReporte {
  categoria: string;
  productos: number;
  valorTotal: number;
  stockCritico: number;
  rotacion: string;
}

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
  trend?: number;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, color, subtitle, trend }) => (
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
          {trend !== undefined && (
            <Box display="flex" alignItems="center" gap={0.5} mt={1}>
              {trend > 0 ? (
                <TrendingUp fontSize="small" color="success" />
              ) : (
                <TrendingDown fontSize="small" color="error" />
              )}
              <Typography 
                variant="body2" 
                color={trend > 0 ? 'success.main' : 'error.main'}
                fontWeight={600}
              >
                {Math.abs(trend)}% vs mes anterior
              </Typography>
            </Box>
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

const DashboardReportes: React.FC = () => {
  const [tabValue, setTabValue] = useState(0);
  const [periodo, setPeriodo] = useState('mes');
  const [fechaInicio, setFechaInicio] = useState('2024-11-01');
  const [fechaFin, setFechaFin] = useState('2024-11-30');

  // Mock data
  const reporteVentas: ReporteVentas[] = [
    { periodo: 'Enero 2024', ventas: 145, monto: 3250000, crecimiento: 12.5 },
    { periodo: 'Febrero 2024', ventas: 128, monto: 2890000, crecimiento: -8.2 },
    { periodo: 'Marzo 2024', ventas: 167, monto: 3680000, crecimiento: 15.3 },
    { periodo: 'Octubre 2024', ventas: 189, monto: 4125000, crecimiento: 8.7 },
    { periodo: 'Noviembre 2024', ventas: 156, monto: 3560000, crecimiento: -5.2 },
  ];

  const productosTop: ProductoTop[] = [
    { id: '1', nombre: 'Piñones Premium 500g', categoria: 'Frutos Secos', vendidos: 45, ingresos: 1125000, porcentaje: 28.5 },
    { id: '2', nombre: 'Miel de Araucaria 250ml', categoria: 'Mieles', vendidos: 32, ingresos: 384000, porcentaje: 18.2 },
    { id: '3', nombre: 'Aceite de Araucaria 500ml', categoria: 'Aceites', vendidos: 28, ingresos: 784000, porcentaje: 16.8 },
    { id: '4', nombre: 'Mix Frutos Secos 1kg', categoria: 'Frutos Secos', vendidos: 22, ingresos: 330000, porcentaje: 12.3 },
    { id: '5', nombre: 'Semillas Orgánicas', categoria: 'Semillas', vendidos: 18, ingresos: 270000, porcentaje: 10.1 },
  ];

  const clientesTop: ClienteTop[] = [
    { id: '1', nombre: 'María González', compras: 15, monto: 450000, categoria: 'premium' },
    { id: '2', nombre: 'Roberto Sánchez', compras: 25, monto: 750000, categoria: 'vip' },
    { id: '3', nombre: 'Carlos Rodríguez', compras: 8, monto: 180000, categoria: 'regular' },
    { id: '4', nombre: 'Laura Martínez', compras: 3, monto: 95000, categoria: 'nuevo' },
  ];

  const inventarioReporte: InventarioReporte[] = [
    { categoria: 'Frutos Secos', productos: 12, valorTotal: 2450000, stockCritico: 2, rotacion: 'Alta' },
    { categoria: 'Mieles', productos: 8, valorTotal: 890000, stockCritico: 1, rotacion: 'Media' },
    { categoria: 'Aceites', productos: 5, valorTotal: 1200000, stockCritico: 0, rotacion: 'Alta' },
    { categoria: 'Condimentos', productos: 15, valorTotal: 450000, stockCritico: 3, rotacion: 'Baja' },
  ];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
    }).format(amount);
  };

  const getCategoriaColor = (categoria: string) => {
    switch (categoria) {
      case 'vip': return '#9c27b0';
      case 'premium': return '#ff9800';
      case 'regular': return '#2196f3';
      case 'nuevo': return '#4caf50';
      default: return '#757575';
    }
  };

  const getRotacionColor = (rotacion: string) => {
    switch (rotacion.toLowerCase()) {
      case 'alta': return '#4caf50';
      case 'media': return '#ff9800';
      case 'baja': return '#f44336';
      default: return '#757575';
    }
  };

  // Estadísticas generales
  const statsGenerales = {
    ventasMes: 156,
    ingresosMes: 3560000,
    clientesActivos: 247,
    productosVendidos: 1283,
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
              Reportes y Análisis - El Piñón
            </Typography>
            <Typography variant="body1" sx={{ opacity: 0.9 }}>
              Insights y métricas para la toma de decisiones
            </Typography>
          </Box>
        </Box>
        <Box display="flex" gap={2}>
          <ActionButton onClick={() => {}}>
            <Download sx={{ mr: 1 }} />
            Exportar Reporte
          </ActionButton>
          <ActionButton onClick={() => {}} variant="outlined" sx={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
            <Print sx={{ mr: 1 }} />
            Imprimir
          </ActionButton>
        </Box>
      </HeaderSection>

      {/* Filtros */}
      <Paper sx={{ p: 3, mb: 4, borderRadius: '16px', boxShadow: '0 4px 20px rgba(46, 90, 51, 0.1)' }}>
        <Box display="flex" gap={3} alignItems="center" flexWrap="wrap">
          <FormControl sx={{ minWidth: 150 }}>
            <InputLabel>Período</InputLabel>
            <Select
              value={periodo}
              label="Período"
              onChange={(e) => setPeriodo(e.target.value)}
            >
              <MenuItem value="dia">Día</MenuItem>
              <MenuItem value="semana">Semana</MenuItem>
              <MenuItem value="mes">Mes</MenuItem>
              <MenuItem value="trimestre">Trimestre</MenuItem>
              <MenuItem value="año">Año</MenuItem>
              <MenuItem value="personalizado">Personalizado</MenuItem>
            </Select>
          </FormControl>
          
          {periodo === 'personalizado' && (
            <>
              <TextField
                type="date"
                label="Fecha Inicio"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                type="date"
                label="Fecha Fin"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </>
          )}
          
          <ActionButton size="small">
            <Assessment sx={{ mr: 1 }} />
            Generar Reporte
          </ActionButton>
        </Box>
      </Paper>

      {/* Stats Cards Principales */}
      <Box display="flex" gap={3} marginBottom={4} flexWrap="wrap">
        <Box flex="1 1 250px">
          <StatCard
            title="Ventas del Mes"
            value={statsGenerales.ventasMes.toString()}
            icon={<Receipt />}
            color="#2e5a33"
            subtitle="Transacciones completadas"
            trend={-5.2}
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Ingresos del Mes"
            value={formatCurrency(statsGenerales.ingresosMes)}
            icon={<AttachMoney />}
            color="#4caf50"
            subtitle="Facturación total"
            trend={12.8}
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Clientes Activos"
            value={statsGenerales.clientesActivos.toString()}
            icon={<Person />}
            color="#2196f3"
            subtitle="Con compras recientes"
            trend={8.3}
          />
        </Box>
        <Box flex="1 1 250px">
          <StatCard
            title="Productos Vendidos"
            value={statsGenerales.productosVendidos.toString()}
            icon={<ShoppingCart />}
            color="#9c27b0"
            subtitle="Unidades totales"
            trend={15.7}
          />
        </Box>
      </Box>

      {/* Tabs para diferentes reportes */}
      <Paper sx={{ borderRadius: '16px', overflow: 'hidden' }}>
        <Tabs
          value={tabValue}
          onChange={(e, newValue) => setTabValue(newValue)}
          sx={{
            backgroundColor: '#f8fffe',
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 600,
              minHeight: 64,
            },
            '& .Mui-selected': {
              color: '#2e5a33 !important',
            },
            '& .MuiTabs-indicator': {
              backgroundColor: '#2e5a33',
              height: 3,
            },
          }}
        >
          <Tab icon={<BarChart />} label="Ventas" />
          <Tab icon={<Star />} label="Productos Top" />
          <Tab icon={<Person />} label="Clientes" />
          <Tab icon={<Inventory2 />} label="Inventario" />
        </Tabs>

        <Box sx={{ p: 3 }}>
          {/* Tab Ventas */}
          {tabValue === 0 && (
            <Box>
              <Typography variant="h6" fontWeight={600} color="#2e5a33" mb={3}>
                Análisis de Ventas por Período
              </Typography>
              
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Período</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Ventas</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Monto</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Crecimiento</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Promedio por Venta</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {reporteVentas.map((reporte, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Typography fontWeight={600}>{reporte.periodo}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography>{reporte.ventas}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography fontWeight={600} color="#2e5a33">
                            {formatCurrency(reporte.monto)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center" gap={1}>
                            {reporte.crecimiento > 0 ? (
                              <TrendingUp fontSize="small" color="success" />
                            ) : (
                              <TrendingDown fontSize="small" color="error" />
                            )}
                            <Typography 
                              color={reporte.crecimiento > 0 ? 'success.main' : 'error.main'}
                              fontWeight={600}
                            >
                              {Math.abs(reporte.crecimiento)}%
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography>
                            {formatCurrency(reporte.monto / reporte.ventas)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}

          {/* Tab Productos Top */}
          {tabValue === 1 && (
            <Box>
              <Typography variant="h6" fontWeight={600} color="#2e5a33" mb={3}>
                Productos Más Vendidos
              </Typography>
              
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Posición</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Producto</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Unidades</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Ingresos</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Participación</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {productosTop.map((producto, index) => (
                      <TableRow key={producto.id}>
                        <TableCell>
                          <Chip
                            label={`#${index + 1}`}
                            color={index < 3 ? 'primary' : 'default'}
                            size="small"
                            sx={{ fontWeight: 600 }}
                          />
                        </TableCell>
                        <TableCell>
                          <Box>
                            <Typography fontWeight={600}>{producto.nombre}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              {producto.categoria}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography fontWeight={600}>{producto.vendidos}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography fontWeight={600} color="#2e5a33">
                            {formatCurrency(producto.ingresos)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ width: '100%' }}>
                            <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                              <Typography variant="body2">{producto.porcentaje}%</Typography>
                            </Box>
                            <LinearProgress
                              variant="determinate"
                              value={producto.porcentaje}
                              sx={{
                                height: 8,
                                borderRadius: 4,
                                backgroundColor: '#f5f5f5',
                                '& .MuiLinearProgress-bar': {
                                  backgroundColor: '#2e5a33',
                                  borderRadius: 4,
                                },
                              }}
                            />
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}

          {/* Tab Clientes */}
          {tabValue === 2 && (
            <Box>
              <Typography variant="h6" fontWeight={600} color="#2e5a33" mb={3}>
                Mejores Clientes
              </Typography>
              
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Cliente</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Categoría</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Compras</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Monto Total</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Promedio por Compra</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {clientesTop.map((cliente) => (
                      <TableRow key={cliente.id}>
                        <TableCell>
                          <Box display="flex" alignItems="center" gap={2}>
                            <Avatar sx={{ backgroundColor: '#2e5a33', color: 'white' }}>
                              <Person />
                            </Avatar>
                            <Typography fontWeight={600}>{cliente.nombre}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={cliente.categoria.toUpperCase()}
                            size="small"
                            sx={{
                              backgroundColor: `${getCategoriaColor(cliente.categoria)}15`,
                              color: getCategoriaColor(cliente.categoria),
                              fontWeight: 600,
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography fontWeight={600}>{cliente.compras}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography fontWeight={600} color="#2e5a33">
                            {formatCurrency(cliente.monto)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography>
                            {formatCurrency(cliente.monto / cliente.compras)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}

          {/* Tab Inventario */}
          {tabValue === 3 && (
            <Box>
              <Typography variant="h6" fontWeight={600} color="#2e5a33" mb={3}>
                Análisis de Inventario por Categoría
              </Typography>
              
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Categoría</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Productos</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Valor Total</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Stock Crítico</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: '#2e5a33' }}>Rotación</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {inventarioReporte.map((categoria, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Box display="flex" alignItems="center" gap={2}>
                            <Avatar sx={{ backgroundColor: '#2e5a33', color: 'white' }}>
                              <Inventory2 />
                            </Avatar>
                            <Typography fontWeight={600}>{categoria.categoria}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography>{categoria.productos}</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography fontWeight={600} color="#2e5a33">
                            {formatCurrency(categoria.valorTotal)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={categoria.stockCritico}
                            color={categoria.stockCritico > 0 ? 'error' : 'success'}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={categoria.rotacion}
                            size="small"
                            sx={{
                              backgroundColor: `${getRotacionColor(categoria.rotacion)}15`,
                              color: getRotacionColor(categoria.rotacion),
                              fontWeight: 600,
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </Box>
      </Paper>
    </DashboardContainer>
  );
};

export default DashboardReportes;