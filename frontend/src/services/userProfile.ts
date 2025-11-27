import api from './api';

export interface UserProfile {
  id: number;
  user: number;
  nombre_completo: string;
  telefono: string;
  rut?: string;
  direccion?: string;
  fecha_nacimiento?: string;
  foto_perfil?: string;
  fecha_registro: string;
  ultima_actualizacion: string;
}

export interface UpdateUserProfileData {
  nombre_completo?: string;
  telefono?: string;
  rut?: string;
  direccion?: string;
  fecha_nacimiento?: string;
  foto_perfil?: string;
}

// Obtener perfil del usuario actual
export const getUserProfile = async (): Promise<UserProfile> => {
  const response = await api.get('/auth/profile/');
  return response.data;
};

// Actualizar perfil del usuario
export const updateUserProfile = async (data: UpdateUserProfileData): Promise<UserProfile> => {
  const response = await api.put('/auth/profile/', data);
  return response.data;
};

// Actualizar parcialmente el perfil
export const patchUserProfile = async (data: Partial<UpdateUserProfileData>): Promise<UserProfile> => {
  const response = await api.patch('/auth/profile/', data);
  return response.data;
};
