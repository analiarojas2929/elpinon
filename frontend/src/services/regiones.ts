import api from './api';

export interface Region {
  id: number;
  nombre: string;
  codigo: string;
}

export interface Comuna {
  id: number;
  nombre: string;
  region_id: number;
  region_nombre: string;
}

// Obtener todas las regiones
export const getRegiones = async (): Promise<Region[]> => {
  const response = await api.get('/auth/regiones/');
  // La API puede devolver { results: [...] } o directamente [...]
  const data = response.data;
  return Array.isArray(data) ? data : (data.results || []);
};

// Obtener todas las comunas
export const getComunas = async (): Promise<Comuna[]> => {
  const response = await api.get('/auth/comunas/');
  // La API puede devolver { results: [...] } o directamente [...]
  const data = response.data;
  return Array.isArray(data) ? data : (data.results || []);
};

// Obtener comunas por región
export const getComunasByRegion = async (regionId: number): Promise<Comuna[]> => {
  const response = await api.get<Comuna[]>(`/auth/comunas/?region=${regionId}`);
  return response.data;
};

// Obtener una región por nombre (útil para conversión)
export const getRegionByNombre = (regiones: Region[], nombre: string): Region | undefined => {
  return regiones.find(region => region.nombre === nombre);
};
