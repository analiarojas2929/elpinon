import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Paper,
  Alert,
  CircularProgress,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import {
  LocalShipping,
  Receipt,
  TrendingUp,
  Assignment,
  DirectionsBike,
} from '@mui/icons-material';
import { pedidoOnlineService, repartidorService } from '../services/api';
import { EstadisticasPedidos, PedidoOnlineListItem, Repartidor, EstadoPedido } from '../types';

interface EstadisticasDelivery {
  estadisticasPedidos: EstadisticasPedidos;
  repartidoresActivos: Repartidor[];
  pedidosPendientes: PedidoOnlineListItem[];
}

const StatCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
}> = ({ title, value, icon, color, subtitle }) => (
  <Card sx={{ height: '100%' }}>
    <CardContent>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          width: 50, 
          height: 50, 
          borderRadius: '50%', 
          bgcolor: `${color}15`,
          color: color,
          mr: 2 
        }}>
          {icon}
        </Box>
        <Box>
          <Typography variant="h4" fontWeight="bold" color={color}>
            {value}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>
    </CardContent>
  </Card>
);

const getEstadoColor = (estado: EstadoPedido): string => {
  const colores = {
    'pendiente': '#ff9800',
    'confirmado': '#2196f3',
    'preparando': '#9c27b0',
    'listo': '#4caf50',
    'en_camino': '#00bcd4',
    'entregado': '#8bc34a',
    'cancelado': '#f44336',
    'devuelto': '#795548',
  };
  return colores[estado] || '#666';
};

const DashboardPedidos: React.FC = () => {
  const [data, setData] = useState<EstadisticasDelivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [estadisticas, repartidores, pendientes] = await Promise.all([
          pedidoOnlineService.estadisticas(),
          repartidorService.list({ activo: true }),
          pedidoOnlineService.pendientesAsignacion(),
        ]);

        setData({
          estadisticasPedidos: estadisticas,
          repartidoresActivos: repartidores,
          pedidosPendientes: pendientes,
        });
      } catch (err) {
        console.error('Error cargando datos del dashboard:', err);
        setError('Error al cargar los datos del dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    
    // Actualizar cada 30 segundos
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {error}
      </Alert>
    );
  }

  if (!data) {
    return null;
  }

  const { estadisticasPedidos, repartidoresActivos, pedidosPendientes } = data;
  const repartidoresEnServicio = repartidoresActivos.filter(r => r.en_servicio);

  return (
    <Box>
      <Typography variant="h4" gutterBottom fontWeight="bold" color="primary">
        Dashboard de Delivery
      </Typography>

      {/* Estadísticas Principales */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
        gap: 3, 
        mb: 3 
      }}>
        <StatCard
          title="Pedidos Hoy"
          value={estadisticasPedidos.pedidos_hoy}
          icon={<Receipt />}
          color="#1976d2"
          subtitle="Pedidos del día actual"
        />
        <StatCard
          title="Ingresos Hoy"
          value={`S/ ${estadisticasPedidos.ingresos_hoy.toFixed(2)}`}
          icon={<TrendingUp />}
          color="#2e7d32"
          subtitle="Ingresos del día"
        />
        <StatCard
          title="Repartidores Activos"
          value={`${repartidoresEnServicio.length}/${repartidoresActivos.length}`}
          icon={<DirectionsBike />}
          color="#9c27b0"
          subtitle="En servicio / Total"
        />
        <StatCard
          title="Pendientes Asignación"
          value={pedidosPendientes.length}
          icon={<Assignment />}
          color="#ed6c02"
          subtitle="Requieren repartidor"
        />
      </Box>

      {/* Estadísticas Adicionales */}
      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
        gap: 3, 
        mb: 3 
      }}>
        <StatCard
          title="Pedidos Esta Semana"
          value={estadisticasPedidos.pedidos_semana}
          icon={<LocalShipping />}
          color="#00bcd4"
        />
        <StatCard
          title="Pedidos Este Mes"
          value={estadisticasPedidos.pedidos_mes}
          icon={<LocalShipping />}
          color="#4caf50"
        />
        <StatCard
          title="Ingresos del Mes"
          value={`S/ ${estadisticasPedidos.ingresos_mes.toFixed(2)}`}
          icon={<TrendingUp />}
          color="#ff5722"
        />
        <StatCard
          title="Total Pedidos"
          value={estadisticasPedidos.total_pedidos}
          icon={<Receipt />}
          color="#795548"
        />
      </Box>

      <Box sx={{ 
        display: 'grid', 
        gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, 
        gap: 3,
        mb: 3
      }}>
        {/* Estados de Pedidos */}
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Pedidos por Estado
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {Object.entries(estadisticasPedidos.pedidos_por_estado).map(([estado, cantidad]) => (
              <Chip
                key={estado}
                label={`${estado}: ${cantidad}`}
                sx={{ 
                  bgcolor: `${getEstadoColor(estado as EstadoPedido)}15`,
                  color: getEstadoColor(estado as EstadoPedido),
                  fontWeight: 'bold'
                }}
              />
            ))}
          </Box>
        </Paper>

        {/* Repartidores en Servicio */}
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Repartidores en Servicio
          </Typography>
          {repartidoresEnServicio.length > 0 ? (
            <Box sx={{ maxHeight: 200, overflow: 'auto' }}>
              {repartidoresEnServicio.map((repartidor) => (
                <Box key={repartidor.id} sx={{ display: 'flex', justifyContent: 'space-between', py: 1 }}>
                  <Typography variant="body2">
                    {repartidor.nombre_completo}
                  </Typography>
                  <Chip 
                    size="small" 
                    label={repartidor.zona_asignada}
                    color="primary"
                    variant="outlined"
                  />
                </Box>
              ))}
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No hay repartidores en servicio
            </Typography>
          )}
        </Paper>
      </Box>

      {/* Pedidos Pendientes de Asignación */}
      {pedidosPendientes.length > 0 && (
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Pedidos Pendientes de Asignación
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Pedido</TableCell>
                  <TableCell>Cliente</TableCell>
                  <TableCell>Estado</TableCell>
                  <TableCell>Total</TableCell>
                  <TableCell>Fecha</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pedidosPendientes.slice(0, 10).map((pedido) => (
                  <TableRow key={pedido.id}>
                    <TableCell>{pedido.numero_pedido}</TableCell>
                    <TableCell>{pedido.cliente_nombre}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={pedido.estado_display}
                        sx={{
                          bgcolor: `${getEstadoColor(pedido.estado)}15`,
                          color: getEstadoColor(pedido.estado),
                        }}
                      />
                    </TableCell>
                    <TableCell>S/ {parseFloat(pedido.total).toFixed(2)}</TableCell>
                    <TableCell>
                      {new Date(pedido.fecha_pedido).toLocaleString('es-PE')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
};

export default DashboardPedidos;