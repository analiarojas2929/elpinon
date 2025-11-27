// hooks/useProductos.ts
import { useState, useEffect, useCallback } from 'react';
import { productosService, Producto, Categoria, Proveedor } from '../services';

export const useProductos = (params?: {
  activo?: boolean;
  categoria?: number;
  search?: string;
  autoLoad?: boolean;
}) => {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadProductos = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await productosService.getProductos(params);
      setProductos(data);
    } catch (err: any) {
      const errorMessage = err.message || 'Error al cargar productos';
      setError(errorMessage);
      console.error('Error loading productos:', err);
    } finally {
      setLoading(false);
    }
  }, [params?.activo, params?.categoria, params?.search]);

  useEffect(() => {
    if (params?.autoLoad !== false) {
      loadProductos();
    }
  }, [loadProductos, params?.autoLoad]);

  const createProducto = useCallback(async (data: any) => {
    try {
      setLoading(true);
      setError(null);
      const newProducto = await productosService.createProducto(data);
      setProductos(prev => [...prev, newProducto]);
      return newProducto;
    } catch (err: any) {
      const errorMessage = err.message || 'Error al crear producto';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateProducto = useCallback(async (id: number, data: any) => {
    try {
      setLoading(true);
      setError(null);
      const updatedProducto = await productosService.updateProducto(id, data);
      setProductos(prev => prev.map(p => p.id === id ? updatedProducto : p));
      return updatedProducto;
    } catch (err: any) {
      const errorMessage = err.message || 'Error al actualizar producto';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteProducto = useCallback(async (id: number) => {
    try {
      setLoading(true);
      setError(null);
      await productosService.deleteProducto(id);
      setProductos(prev => prev.filter(p => p.id !== id));
    } catch (err: any) {
      const errorMessage = err.message || 'Error al eliminar producto';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    productos,
    loading,
    error,
    loadProductos,
    createProducto,
    updateProducto,
    deleteProducto,
  };
};

export const useCategorias = (activo?: boolean) => {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadCategorias = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await productosService.getCategorias(activo);
      setCategorias(data);
    } catch (err: any) {
      const errorMessage = err.message || 'Error al cargar categorías';
      setError(errorMessage);
      console.error('Error loading categorias:', err);
    } finally {
      setLoading(false);
    }
  }, [activo]);

  useEffect(() => {
    loadCategorias();
  }, [loadCategorias]);

  return {
    categorias,
    loading,
    error,
    loadCategorias,
  };
};

export const useProveedores = (activo?: boolean) => {
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadProveedores = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await productosService.getProveedores(activo);
      setProveedores(data);
    } catch (err: any) {
      const errorMessage = err.message || 'Error al cargar proveedores';
      setError(errorMessage);
      console.error('Error loading proveedores:', err);
    } finally {
      setLoading(false);
    }
  }, [activo]);

  useEffect(() => {
    loadProveedores();
  }, [loadProveedores]);

  return {
    proveedores,
    loading,
    error,
    loadProveedores,
  };
};

export default useProductos;
