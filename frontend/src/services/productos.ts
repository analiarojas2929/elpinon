import api from './api';
import { Categoria, Proveedor, Producto, ProductoFormData, ApiResponse } from '../types';

// Servicios para Categorías
export const categoriaService = {
  getAll: (params?: { activo?: boolean }) => 
    api.get<ApiResponse<Categoria>>('/productos/categorias/', { params }),
  
  getById: (id: number) => 
    api.get<Categoria>(`/productos/categorias/${id}/`),
  
  create: (data: Omit<Categoria, 'id' | 'fecha_creacion' | 'fecha_actualizacion' | 'productos_count'>) => 
    api.post<Categoria>('/productos/categorias/', data),
  
  update: (id: number, data: Partial<Categoria>) => 
    api.put<Categoria>(`/productos/categorias/${id}/`, data),
  
  delete: (id: number) => 
    api.delete(`/productos/categorias/${id}/`),
  
  toggleStatus: (id: number) => 
    api.post(`/productos/categorias/${id}/toggle_status/`),
};

// Servicios para Proveedores
export const proveedorService = {
  getAll: (params?: { activo?: boolean }) => 
    api.get<ApiResponse<Proveedor>>('/productos/proveedores/', { params }),
  
  getById: (id: number) => 
    api.get<Proveedor>(`/productos/proveedores/${id}/`),
  
  create: (data: Omit<Proveedor, 'id' | 'fecha_creacion' | 'productos_count'>) => 
    api.post<Proveedor>('/productos/proveedores/', data),
  
  update: (id: number, data: Partial<Proveedor>) => 
    api.put<Proveedor>(`/productos/proveedores/${id}/`, data),
  
  delete: (id: number) => 
    api.delete(`/productos/proveedores/${id}/`),
  
  toggleStatus: (id: number) => 
    api.post(`/productos/proveedores/${id}/toggle_status/`),
};

// Servicios para Productos
export const productoService = {
  getAll: (params?: { 
    activo?: boolean;
    categoria?: number;
    proveedor?: number;
    search?: string;
    stock_bajo?: boolean;
  }) => 
    api.get<ApiResponse<Producto>>('/productos/productos/', { params }),
  
  getById: (id: number) => 
    api.get<Producto>(`/productos/productos/${id}/`),
  
  create: (data: ProductoFormData) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key === 'imagen' && value instanceof File) {
          formData.append(key, value);
        } else {
          formData.append(key, value.toString());
        }
      }
    });
    
    return api.post<Producto>('/productos/productos/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  update: (id: number, data: Partial<ProductoFormData>) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key === 'imagen' && value instanceof File) {
          formData.append(key, value);
        } else {
          formData.append(key, value.toString());
        }
      }
    });
    
    return api.put<Producto>(`/productos/productos/${id}/`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  delete: (id: number) => 
    api.delete(`/productos/productos/${id}/`),
  
  toggleStatus: (id: number) => 
    api.post(`/productos/productos/${id}/toggle_status/`),
  
  getStockBajo: () => 
    api.get<Producto[]>('/productos/productos/stock_bajo/'),
};