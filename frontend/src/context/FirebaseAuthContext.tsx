// FirebaseAuthContext.tsx - Context para autenticación con Firebase
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { firebaseAuthSimpleService as firebaseAuthService, UserProfile } from '../services/firebaseAuthSimple';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

interface RegisterData {
  email: string;
  password: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  telefono?: string;
  rut?: string;
  direccion?: string;
  rol?: 'cliente' | 'admin' | 'repartidor';
}

interface FirebaseAuthContextType {
  user: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (userData: Partial<UserProfile>) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextType | undefined>(undefined);

interface FirebaseAuthProviderProps {
  children: ReactNode;
}

export const FirebaseAuthProvider: React.FC<FirebaseAuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Escuchar cambios de autenticación
    const unsubscribe = firebaseAuthService.onAuthStateChange((userProfile: UserProfile | null) => {
      setUser(userProfile);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const userProfile = await firebaseAuthService.login(email, password);
      setUser(userProfile);
    } catch (error) {
      console.error('Error en login:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      const userProfile = await firebaseAuthService.loginWithGoogle();
      setUser(userProfile);
    } catch (error) {
      console.error('Error en login con Google:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData: RegisterData) => {
    setLoading(true);
    try {
      const { email, password, displayName, rut, telefono, ...additionalData } = userData;
      const userProfile = await firebaseAuthService.register(email, password, displayName, additionalData);
      
      // Crear documento del usuario en Firestore con todos los datos
      const userDocRef = doc(db, 'usuarios', userProfile.uid);
      await setDoc(userDocRef, {
        nombre_completo: displayName,
        correo_electronico: email,
        telefono: telefono || '',
        rut: rut || '',
        uid_firebase: userProfile.uid,
        id_rol: 'cliente',
        idioma_preferido: 'es',
        esta_activo: true,
        fecha_registro: serverTimestamp(),
        fecha_actualizacion: serverTimestamp(),
      }, { merge: true });
      
      setUser(userProfile);
    } catch (error) {
      console.error('Error en registro:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await firebaseAuthService.logout();
      setUser(null);
    } catch (error) {
      console.error('Error en logout:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateUserProfile = async (userData: Partial<UserProfile>) => {
    if (!user) throw new Error('Usuario no autenticado');
    
    try {
      const updatedProfile = await firebaseAuthService.updateUserProfile(userData);
      setUser(updatedProfile);
    } catch (error) {
      console.error('Error al actualizar perfil:', error);
      throw error;
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await firebaseAuthService.resetPassword(email);
    } catch (error) {
      console.error('Error al restablecer contraseña:', error);
      throw error;
    }
  };

  const changePassword = async (newPassword: string) => {
    try {
      await firebaseAuthService.changePassword(newPassword);
    } catch (error) {
      console.error('Error al cambiar contraseña:', error);
      throw error;
    }
  };

  const isAuthenticated = !!user;

  const contextValue: FirebaseAuthContextType = {
    user,
    loading,
    isAuthenticated,
    login,
    loginWithGoogle,
    register,
    logout,
    updateUserProfile,
    resetPassword,
    changePassword
  };

  return (
    <FirebaseAuthContext.Provider value={contextValue}>
      {children}
    </FirebaseAuthContext.Provider>
  );
};

export const useFirebaseAuth = (): FirebaseAuthContextType => {
  const context = useContext(FirebaseAuthContext);
  if (context === undefined) {
    throw new Error('useFirebaseAuth debe ser usado dentro de un FirebaseAuthProvider');
  }
  return context;
};