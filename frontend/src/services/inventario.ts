import api from './api';
import { 
  MovimientoInventario, 
  MovimientoFormData, 
  AlertaStock, 
  StockProducto, 
  ApiResponse 
} from '../types';

// Servicios para Movimientos de Inventario
export const movimientoService = {
  getAll: (params?: {
    producto?: number;
    tipo_movimiento?: string;
    fecha_desde?: string;
    fecha_hasta?: string;
  }) => 
    api.get<ApiResponse<MovimientoInventario>>('/inventario/movimientos/', { params }),
  
  getById: (id: number) => 
    api.get<MovimientoInventario>(`/inventario/movimientos/${id}/`),
  
  create: (data: MovimientoFormData) => 
    api.post<MovimientoInventario>('/inventario/movimientos/', data),
  
  update: (id: number, data: Partial<MovimientoFormData>) => 
    api.put<MovimientoInventario>(`/inventario/movimientos/${id}/`, data),
  
  delete: (id: number) => 
    api.delete(`/inventario/movimientos/${id}/`),
  
  getReporteStock: () => 
    api.get<StockProducto[]>('/inventario/movimientos/reporte_stock/'),
};

// Servicios para Alertas de Stock
export const alertaService = {
  getAll: (params?: {
    activa?: boolean;
    tipo_alerta?: string;
  }) => 
    api.get<ApiResponse<AlertaStock>>('/inventario/alertas/', { params }),
  
  getById: (id: number) => 
    api.get<AlertaStock>(`/inventario/alertas/${id}/`),
  
  create: (data: Omit<AlertaStock, 'id' | 'fecha_creacion' | 'fecha_resolucion' | 'producto_nombre' | 'producto_codigo'>) => 
    api.post<AlertaStock>('/inventario/alertas/', data),
  
  update: (id: number, data: Partial<AlertaStock>) => 
    api.put<AlertaStock>(`/inventario/alertas/${id}/`, data),
  
  delete: (id: number) => 
    api.delete(`/inventario/alertas/${id}/`),
  
  resolver: (id: number) => 
    api.post(`/inventario/alertas/${id}/resolver/`),
};