// hooks/usePedidos.ts
import { useState, useEffect, useCallback } from 'react';
import { pedidosService, PedidoOnline, DireccionEntrega } from '../services';

export const usePedidos = (params?: {
  estado?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
  autoLoad?: boolean;
}) => {
  const [pedidos, setPedidos] = useState<PedidoOnline[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadPedidos = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await pedidosService.getPedidos(params);
      setPedidos(data);
    } catch (err: any) {
      const errorMessage = err.message || 'Error al cargar pedidos';
      setError(errorMessage);
      console.error('Error loading pedidos:', err);
    } finally {
      setLoading(false);
    }
  }, [params?.estado, params?.fecha_desde, params?.fecha_hasta]);

  useEffect(() => {
    if (params?.autoLoad !== false) {
      loadPedidos();
    }
  }, [loadPedidos, params?.autoLoad]);

  const createPedido = useCallback(async (data: any) => {
    try {
      setLoading(true);
      setError(null);
      const newPedido = await pedidosService.createPedido(data);
      setPedidos(prev => [newPedido, ...prev]);
      return newPedido;
    } catch (err: any) {
      const errorMessage = err.message || 'Error al crear pedido';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateEstado = useCallback(async (id: number, estado: any, descripcion?: string) => {
    try {
      setLoading(true);
      setError(null);
      const updatedPedido = await pedidosService.updateEstadoPedido(id, estado, descripcion);
      setPedidos(prev => prev.map(p => p.id === id ? updatedPedido : p));
      return updatedPedido;
    } catch (err: any) {
      const errorMessage = err.message || 'Error al actualizar estado';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const asignarRepartidor = useCallback(async (pedidoId: number, repartidorId: number) => {
    try {
      setLoading(true);
      setError(null);
      const updatedPedido = await pedidosService.asignarRepartidor(pedidoId, repartidorId);
      setPedidos(prev => prev.map(p => p.id === pedidoId ? updatedPedido : p));
      return updatedPedido;
    } catch (err: any) {
      const errorMessage = err.message || 'Error al asignar repartidor';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const cancelarPedido = useCallback(async (id: number, motivo?: string) => {
    try {
      setLoading(true);
      setError(null);
      const updatedPedido = await pedidosService.cancelarPedido(id, motivo);
      setPedidos(prev => prev.map(p => p.id === id ? updatedPedido : p));
      return updatedPedido;
    } catch (err: any) {
      const errorMessage = err.message || 'Error al cancelar pedido';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const calificarPedido = useCallback(async (id: number, calificacion: number, comentario?: string) => {
    try {
      setLoading(true);
      setError(null);
      const updatedPedido = await pedidosService.calificarPedido(id, calificacion, comentario);
      setPedidos(prev => prev.map(p => p.id === id ? updatedPedido : p));
      return updatedPedido;
    } catch (err: any) {
      const errorMessage = err.message || 'Error al calificar pedido';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    pedidos,
    loading,
    error,
    loadPedidos,
    createPedido,
    updateEstado,
    asignarRepartidor,
    cancelarPedido,
    calificarPedido,
  };
};

export const useMisPedidos = (params?: {
  estado?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
}) => {
  const [pedidos, setPedidos] = useState<PedidoOnline[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadPedidos = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await pedidosService.getMisPedidos(params);
      setPedidos(data);
    } catch (err: any) {
      const errorMessage = err.message || 'Error al cargar mis pedidos';
      setError(errorMessage);
      console.error('Error loading mis pedidos:', err);
    } finally {
      setLoading(false);
    }
  }, [params?.estado, params?.fecha_desde, params?.fecha_hasta]);

  useEffect(() => {
    loadPedidos();
  }, [loadPedidos]);

  return {
    pedidos,
    loading,
    error,
    loadPedidos,
  };
};

export const useDirecciones = () => {
  const [direcciones, setDirecciones] = useState<DireccionEntrega[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadDirecciones = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await pedidosService.getDirecciones();
      setDirecciones(data);
    } catch (err: any) {
      const errorMessage = err.message || 'Error al cargar direcciones';
      setError(errorMessage);
      console.error('Error loading direcciones:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDirecciones();
  }, [loadDirecciones]);

  const createDireccion = useCallback(async (data: any) => {
    try {
      setLoading(true);
      setError(null);
      const newDireccion = await pedidosService.createDireccion(data);
      setDirecciones(prev => [...prev, newDireccion]);
      return newDireccion;
    } catch (err: any) {
      const errorMessage = err.message || 'Error al crear dirección';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateDireccion = useCallback(async (id: number, data: any) => {
    try {
      setLoading(true);
      setError(null);
      const updatedDireccion = await pedidosService.updateDireccion(id, data);
      setDirecciones(prev => prev.map(d => d.id === id ? updatedDireccion : d));
      return updatedDireccion;
    } catch (err: any) {
      const errorMessage = err.message || 'Error al actualizar dirección';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteDireccion = useCallback(async (id: number) => {
    try {
      setLoading(true);
      setError(null);
      await pedidosService.deleteDireccion(id);
      setDirecciones(prev => prev.filter(d => d.id !== id));
    } catch (err: any) {
      const errorMessage = err.message || 'Error al eliminar dirección';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const setPredeterminada = useCallback(async (id: number) => {
    try {
      setLoading(true);
      setError(null);
      const updatedDireccion = await pedidosService.setDireccionPredeterminada(id);
      // Actualizar todas las direcciones (la nueva predeterminada y quitar la anterior)
      setDirecciones(prev => prev.map(d => ({
        ...d,
        es_predeterminada: d.id === id
      })));
      return updatedDireccion;
    } catch (err: any) {
      const errorMessage = err.message || 'Error al establecer dirección predeterminada';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    direcciones,
    loading,
    error,
    loadDirecciones,
    createDireccion,
    updateDireccion,
    deleteDireccion,
    setPredeterminada,
  };
};

export default usePedidos;
