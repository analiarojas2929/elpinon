import axios from 'axios';

const API_URL = 'http://localhost:8001/api/auth';

// Configurar axios para incluir el token en las solicitudes
export const setAuthToken = (token: string | null) => {
  if (token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete axios.defaults.headers.common['Authorization'];
  }
};

// Interfaces
export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  profile: {
    telefono: string;
    direccion: string;
    rol: string;
    avatar?: string;
  };
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
  message: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  password_confirm?: string; // Para compatibilidad con backend
  password2?: string;        // Para compatibilidad con frontend
  first_name: string;
  last_name: string;
  telefono: string;
  direccion: string;
  rol?: 'cliente' | 'admin' | 'repartidor';
}

// Servicios de autenticación
export const authService = {
  // Login
  async login(username: string, password: string): Promise<LoginResponse> {
    try {
      const response = await axios.post(`${API_URL}/login/`, {
        username,
        password
      });
      
      const { access, refresh, user } = response.data;
      
      // Guardar tokens en localStorage
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
      localStorage.setItem('user', JSON.stringify(user));
      
      // Configurar token para futuras solicitudes
      setAuthToken(access);
      
      return response.data;
    } catch (error: any) {
      console.error('Error en login:', error);
      if (error.response?.data?.non_field_errors) {
        throw new Error(error.response.data.non_field_errors[0]);
      } else if (error.response?.data?.detail) {
        throw new Error(error.response.data.detail);
      } else {
        throw new Error('Error al iniciar sesión');
      }
    }
  },

  // Registro
  async register(userData: RegisterData): Promise<LoginResponse> {
    try {
      const response = await axios.post(`${API_URL}/register/`, userData);
      
      const { access, refresh, user } = response.data;
      
      // Guardar tokens en localStorage
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
      localStorage.setItem('user', JSON.stringify(user));
      
      // Configurar token para futuras solicitudes
      setAuthToken(access);
      
      return response.data;
    } catch (error: any) {
      console.error('Error en registro:', error);
      if (error.response?.data) {
        const errors = error.response.data;
        if (errors.username) {
          throw new Error(`Usuario: ${errors.username[0]}`);
        } else if (errors.email) {
          throw new Error(`Email: ${errors.email[0]}`);
        } else if (errors.password) {
          throw new Error(`Contraseña: ${errors.password[0]}`);
        } else if (errors.non_field_errors) {
          throw new Error(errors.non_field_errors[0]);
        }
      }
      throw new Error('Error al registrar usuario');
    }
  },

  // Logout
  async logout(): Promise<void> {
    try {
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        await axios.post(`${API_URL}/logout/`, {
          refresh: refreshToken
        });
      }
    } catch (error) {
      console.error('Error en logout:', error);
    } finally {
      // Limpiar localStorage
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      
      // Remover token de axios
      setAuthToken(null);
    }
  },

  // Verificar autenticación
  async checkAuth(): Promise<User> {
    try {
      const response = await axios.get(`${API_URL}/check-auth/`);
      return response.data.user;
    } catch (error) {
      throw new Error('No autenticado');
    }
  },

  // Obtener perfil
  async getProfile(): Promise<User> {
    try {
      const response = await axios.get(`${API_URL}/profile/`);
      return response.data;
    } catch (error) {
      throw new Error('Error al obtener perfil');
    }
  },

  // Actualizar perfil
  async updateProfile(userData: Partial<User>): Promise<User> {
    try {
      const response = await axios.put(`${API_URL}/profile/`, userData);
      return response.data.user;
    } catch (error: any) {
      console.error('Error al actualizar perfil:', error);
      throw new Error('Error al actualizar perfil');
    }
  },

  // Cambiar contraseña
  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    try {
      await axios.post(`${API_URL}/change-password/`, {
        old_password: oldPassword,
        new_password: newPassword
      });
    } catch (error: any) {
      console.error('Error al cambiar contraseña:', error);
      if (error.response?.data) {
        const errors = error.response.data;
        if (errors.old_password) {
          throw new Error(`Contraseña actual: ${errors.old_password[0]}`);
        } else if (errors.new_password) {
          throw new Error(`Nueva contraseña: ${errors.new_password[0]}`);
        }
      }
      throw new Error('Error al cambiar contraseña');
    }
  },

  // Refrescar token
  async refreshToken(): Promise<string> {
    try {
      const refreshToken = localStorage.getItem('refresh_token');
      if (!refreshToken) {
        throw new Error('No refresh token');
      }

      const response = await axios.post(`${API_URL}/token/refresh/`, {
        refresh: refreshToken
      });

      const { access } = response.data;
      localStorage.setItem('access_token', access);
      setAuthToken(access);

      return access;
    } catch (error) {
      // Si falla el refresh, limpiar todo
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      setAuthToken(null);
      throw new Error('Token expirado');
    }
  },

  // Verificar disponibilidad de username
  async checkUsername(username: string): Promise<boolean> {
    try {
      const response = await axios.get(`${API_URL}/check-username/?username=${username}`);
      return response.data.available;
    } catch (error) {
      return false;
    }
  },

  // Verificar disponibilidad de email
  async checkEmail(email: string): Promise<boolean> {
    try {
      const response = await axios.get(`${API_URL}/check-email/?email=${email}`);
      return response.data.available;
    } catch (error) {
      return false;
    }
  }
};

// Interceptor para manejar tokens expirados
axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      try {
        await authService.refreshToken();
        // Reintentar la solicitud original
        return axios.request(error.config);
      } catch (refreshError) {
        // Redirigir al login
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);