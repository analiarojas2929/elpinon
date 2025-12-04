// Tipos para Productos
export interface Categoria {
  id: number;
  nombre: string;
  descripcion?: string;
  activo: boolean;
  fecha_creacion: string;
  fecha_actualizacion: string;
  productos_count: number;
}

export interface Proveedor {
  id: number;
  nombre: string;
  ruc?: string;
  contacto?: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  activo: boolean;
  fecha_creacion: string;
  productos_count: number;
}

export interface Producto {
  id: number;
  codigo: string;
  nombre: string;
  descripcion?: string;
  categoria: number;
  categoria_nombre: string;
  proveedor?: number;
  proveedor_nombre?: string;
  precio_compra: number;
  precio_venta: number;
  unidad_medida: string;
  stock_minimo: number;
  imagen?: string;
  activo: boolean;
  fecha_creacion: string;
  fecha_actualizacion: string;
  stock_actual: number;
  necesita_reposicion: boolean;
  margen_ganancia: number;
}

// Tipos para Inventario
export interface MovimientoInventario {
  id: number;
  producto: number;
  producto_nombre: string;
  producto_codigo: string;
  tipo_movimiento: 'entrada' | 'salida' | 'ajuste' | 'devolucion';
  motivo: string;
  cantidad: number;
  precio_unitario?: number;
  fecha_movimiento: string;
  fecha_vencimiento?: string;
  usuario?: number;
  usuario_nombre?: string;
  observaciones?: string;
  numero_factura?: string;
  lote?: string;
}

export interface AlertaStock {
  id: number;
  producto: number;
  producto_nombre: string;
  producto_codigo: string;
  tipo_alerta: 'stock_minimo' | 'producto_vencido' | 'producto_por_vencer';
  mensaje: string;
  activa: boolean;
  fecha_creacion: string;
  fecha_resolucion?: string;
}

// Tipos para Ventas
export interface Cliente {
  id: number;
  nombre: string;
  apellido?: string;
  dni?: string;
  ruc?: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  activo: boolean;
  fecha_registro: string;
  ventas_count: number;
  total_compras: number;
}

export interface DetalleVenta {
  id: number;
  producto: number;
  producto_nombre: string;
  producto_codigo: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

export interface Venta {
  id: number;
  numero_venta: string;
  cliente?: number;
  cliente_nombre?: string;
  vendedor?: number;
  vendedor_nombre?: string;
  fecha_venta: string;
  estado: 'pendiente' | 'completada' | 'cancelada' | 'devuelta';
  tipo_comprobante: 'boleta' | 'factura' | 'ticket';
  subtotal: number;
  descuento: number;
  igv: number;
  total: number;
  observaciones?: string;
  detalles: DetalleVenta[];
}

// Tipos para formularios
export interface ProductoFormData {
  codigo: string;
  nombre: string;
  descripcion?: string;
  categoria: number;
  proveedor?: number;
  precio_compra: number;
  precio_venta: number;
  unidad_medida: string;
  stock_minimo: number;
  imagen?: File;
  activo: boolean;
}

export interface MovimientoFormData {
  producto: number;
  tipo_movimiento: 'entrada' | 'salida' | 'ajuste' | 'devolucion';
  motivo: string;
  cantidad: number;
  precio_unitario?: number;
  fecha_vencimiento?: string;
  observaciones?: string;
  numero_factura?: string;
  lote?: string;
}

export interface VentaFormData {
  cliente?: number;
  tipo_comprobante: 'boleta' | 'factura' | 'ticket';
  descuento: number;
  observaciones?: string;
  detalles: {
    producto: number;
    cantidad: number;
    precio_unitario: number;
  }[];
}

// Tipos para respuestas de API
export interface ApiResponse<T> {
  count: number;
  next?: string;
  previous?: string;
  results: T[];
}

export interface StockProducto {
  producto_id: number;
  codigo: string;
  nombre: string;
  categoria: string;
  stock_actual: number;
  stock_minimo: number;
  necesita_reposicion: boolean;
  precio_venta: number;
}

export interface ReporteVenta {
  fecha: string;
  total_ventas: number;
  cantidad_ventas: number;
  productos_vendidos: number;
}

// Tipos para el sistema de pedidos online y delivery
export interface DireccionEntrega {
  id: number;
  cliente: number;
  cliente_nombre?: string;
  nombre: string;
  direccion_linea1: string;
  direccion_linea2?: string;
  ciudad: string;
  distrito: string;
  codigo_postal?: string;
  telefono_contacto?: string;
  referencia?: string;
  es_predeterminada: boolean;
  activa: boolean;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface Repartidor {
  id: number;
  usuario: number;
  usuario_username?: string;
  nombre: string;
  apellido: string;
  nombre_completo: string;
  telefono: string;
  dni: string;
  vehiculo_tipo: 'moto' | 'bicicleta' | 'auto' | 'pie';
  placa_vehiculo?: string;
  zona_asignada: string;
  activo: boolean;
  en_servicio: boolean;
  latitud_actual?: string;
  longitud_actual?: string;
  fecha_ingreso: string;
}

export interface DetallePedidoOnline {
  id: number;
  pedido: number;
  producto: number;
  producto_nombre?: string;
  producto_detalle?: Producto;
  cantidad: number;
  precio_unitario: string;
  precio_total: string;
  notas?: string;
}

export interface SeguimientoPedido {
  id: number;
  pedido: number;
  estado_anterior?: string;
  estado_anterior_display?: string;
  estado_nuevo: string;
  estado_nuevo_display: string;
  fecha_cambio: string;
  usuario?: number;
  usuario_username?: string;
  notas?: string;
  latitud?: string;
  longitud?: string;
}

export type EstadoPedido = 
  | 'pendiente' 
  | 'confirmado' 
  | 'preparando' 
  | 'listo' 
  | 'en_camino' 
  | 'entregado' 
  | 'cancelado' 
  | 'devuelto';

export type MetodoPago = 
  | 'efectivo' 
  | 'tarjeta' 
  | 'transferencia' 
  | 'mercadopago'
  | 'webpay'
  | 'khipu'
  | 'flow'
  | 'yape' 
  | 'plin' 
  | 'digital';

export interface PedidoOnline {
  id: number;
  numero_pedido: string;
  codigo_seguimiento: string;
  cliente: number;
  cliente_detalle?: Cliente;
  direccion_entrega: number;
  direccion_entrega_detalle?: DireccionEntrega;
  estado: EstadoPedido;
  estado_display: string;
  repartidor?: number;
  repartidor_detalle?: Repartidor;
  subtotal: string;
  costo_delivery: string;
  descuento: string;
  total: string;
  metodo_pago: MetodoPago;
  pagado: boolean;
  fecha_pedido: string;
  fecha_entrega_estimada?: string;
  fecha_entrega_real?: string;
  tiempo_preparacion_estimado: number;
  notas_cliente?: string;
  notas_internas?: string;
  calificacion?: number;
  comentario_calificacion?: string;
  puede_cancelar: boolean;
  esta_en_proceso: boolean;
  items: DetallePedidoOnline[];
  seguimiento: SeguimientoPedido[];
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface PedidoOnlineListItem {
  id: number;
  numero_pedido: string;
  cliente_nombre: string;
  estado: EstadoPedido;
  estado_display: string;
  total: string;
  metodo_pago: MetodoPago;
  pagado: boolean;
  fecha_pedido: string;
  repartidor_nombre?: string;
  items_count: number;
}

export interface ConfiguracionDelivery {
  id: number;
  radio_cobertura_km: string;
  costo_delivery_base: string;
  costo_por_km_adicional: string;
  tiempo_preparacion_promedio: number;
  tiempo_delivery_por_km: number;
  pedido_minimo: string;
  delivery_gratis_desde: string;
  horario_inicio: string;
  horario_fin: string;
  activo: boolean;
}

export interface EstadisticasPedidos {
  total_pedidos: number;
  pedidos_hoy: number;
  pedidos_semana: number;
  pedidos_mes: number;
  pedidos_por_estado: Record<EstadoPedido, number>;
  ingresos_hoy: number;
  ingresos_mes: number;
}

// Tipos para crear pedidos
export interface CrearPedidoOnline {
  cliente: number;
  direccion_entrega: number;
  metodo_pago: MetodoPago;
  notas_cliente?: string;
  items: {
    producto: number;
    cantidad: number;
    precio_unitario: string;
    notas?: string;
  }[];
}