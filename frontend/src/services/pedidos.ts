import api from './api';

export type EstadoPedido = 'pendiente' | 'confirmado' | 'preparando' | 'enviado' | 'entregado' | 'cancelado';
export type EstadoPago = 'pendiente' | 'procesando' | 'completado' | 'fallido' | 'reembolsado';

export interface ProductoPedido {
  id: number;
  producto: number;
  producto_nombre?: string;
  producto_codigo?: string;
  producto_imagen?: string;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
}

export interface Pedido {
  id: number;
  numero_pedido: string;
  usuario: number;
  productos: ProductoPedido[];
  direccion_envio: number;
  metodo_pago: number;
  subtotal: string;
  impuestos: string;
  costo_envio: string;
  total: string;
  estado: EstadoPedido;
  estado_pago: EstadoPago;
  notas?: string;
  fecha_pedido: string;
  fecha_entrega_estimada?: string;
  fecha_entregado?: string;
  fecha_cancelado?: string;
  razon_cancelacion?: string;
}

export interface CrearPedidoData {
  productos: Array<{
    producto: number;
    cantidad: number;
    precio_unitario: number;
  }>;
  direccion_envio: number;
  metodo_pago: number;
  notas?: string;
}

// Obtener todos los pedidos del usuario
export const getPedidos = async (): Promise<Pedido[]> => {
  const response = await api.get('/pedidos/pedidos/');
  // La API puede devolver { results: [...] } o directamente [...]
  const data = response.data;
  return Array.isArray(data) ? data : (data.results || []);
};

// Obtener un pedido por ID
export const getPedidoById = async (id: number): Promise<Pedido> => {
  const response = await api.get<Pedido>(`/pedidos/pedidos/${id}/`);
  return response.data;
};

// Crear un nuevo pedido
export const createPedido = async (data: CrearPedidoData): Promise<Pedido> => {
  const response = await api.post<Pedido>('/pedidos/pedidos/', data);
  return response.data;
};

// Cancelar un pedido
export const cancelarPedido = async (id: number, razon?: string): Promise<Pedido> => {
  const response = await api.post<Pedido>(`/pedidos/pedidos/${id}/cancelar/`, { razon_cancelacion: razon });
  return response.data;
};

// Confirmar recepción del pedido
export const confirmarRecepcion = async (id: number): Promise<Pedido> => {
  const response = await api.post<Pedido>(`/pedidos/pedidos/${id}/confirmar_recepcion/`);
  return response.data;
};

// Obtener estadísticas de pedidos
export const getEstadisticasPedidos = async () => {
  const response = await api.get('/pedidos/pedidos/estadisticas/');
  return response.data;
};

// Función auxiliar para formatear el estado
export const getEstadoLabel = (estado: EstadoPedido): string => {
  const labels: Record<EstadoPedido, string> = {
    pendiente: 'Pendiente',
    confirmado: 'Confirmado',
    preparando: 'En Preparación',
    enviado: 'Enviado',
    entregado: 'Entregado',
    cancelado: 'Cancelado'
  };
  return labels[estado] || estado;
};

// Función auxiliar para formatear el estado de pago
export const getEstadoPagoLabel = (estado: EstadoPago): string => {
  const labels: Record<EstadoPago, string> = {
    pendiente: 'Pendiente',
    procesando: 'Procesando',
    completado: 'Completado',
    fallido: 'Fallido',
    reembolsado: 'Reembolsado'
  };
  return labels[estado] || estado;
};

// Función auxiliar para obtener el color del estado
export const getEstadoColor = (estado: EstadoPedido): string => {
  const colors: Record<EstadoPedido, string> = {
    pendiente: 'warning',
    confirmado: 'info',
    preparando: 'info',
    enviado: 'primary',
    entregado: 'success',
    cancelado: 'error'
  };
  return colors[estado] || 'default';
};
