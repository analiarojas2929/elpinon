// firebaseAuth.ts - Servicio de autenticación con Firebase
import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User as FirebaseUser,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

// Interfaces
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  firstName: string;
  lastName: string;
  telefono: string;
  direccion: string;
  rol: 'cliente' | 'admin' | 'repartidor';
  photoURL?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  telefono?: string;
  direccion?: string;
  rol?: 'cliente' | 'admin' | 'repartidor';
}

export class FirebaseAuthService {
  
  // Registrar usuario con email y contraseña
  async register(data: RegisterData): Promise<UserProfile> {
    try {
      // Crear usuario en Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth, 
        data.email, 
        data.password
      );
      
      const user = userCredential.user;
      const displayName = `${data.firstName} ${data.lastName}`.trim();
      
      // Actualizar perfil en Firebase Auth
      await updateProfile(user, {
        displayName: displayName
      });
      
      // Crear perfil en Firestore
      const userProfile: UserProfile = {
        uid: user.uid,
        email: data.email,
        displayName: displayName,
        firstName: data.firstName,
        lastName: data.lastName,
        telefono: data.telefono || '',
        direccion: data.direccion || '',
        rol: data.rol || 'cliente',
        photoURL: user.photoURL || undefined,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      await setDoc(doc(db, 'users', user.uid), userProfile);
      
      return userProfile;
    } catch (error: any) {
      console.error('Error en registro:', error);
      throw this.handleAuthError(error);
    }
  }
  
  // Iniciar sesión con email y contraseña
  async login(email: string, password: string): Promise<UserProfile> {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Obtener perfil completo de Firestore (throwError = true por defecto)
      const userProfile = await this.getUserProfile(user.uid, true);
      if (!userProfile) {
        throw new Error('No se pudo obtener el perfil del usuario');
      }
      return userProfile;
    } catch (error: any) {
      console.error('Error en login:', error);
      throw this.handleAuthError(error);
    }
  }
  
  // Iniciar sesión con Google
  async loginWithGoogle(): Promise<UserProfile> {
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;
      
      // Verificar si es la primera vez que inicia sesión
      let userProfile = await this.getUserProfile(user.uid, false);
      
      if (!userProfile) {
        // Crear perfil si es la primera vez
        userProfile = {
          uid: user.uid,
          email: user.email!,
          displayName: user.displayName || '',
          firstName: user.displayName?.split(' ')[0] || '',
          lastName: user.displayName?.split(' ').slice(1).join(' ') || '',
          telefono: '',
          direccion: '',
          rol: 'cliente',
          photoURL: user.photoURL || undefined,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        
        await setDoc(doc(db, 'users', user.uid), userProfile);
      }
      
      return userProfile;
    } catch (error: any) {
      console.error('Error en login con Google:', error);
      throw this.handleAuthError(error);
    }
  }
  
  // Cerrar sesión
  async logout(): Promise<void> {
    try {
      await signOut(auth);
    } catch (error: any) {
      console.error('Error en logout:', error);
      throw this.handleAuthError(error);
    }
  }
  
  // Obtener perfil de usuario
  async getUserProfile(uid: string, throwError: boolean = true): Promise<UserProfile | null> {
    try {
      const docRef = doc(db, 'users', uid);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date()
        } as UserProfile;
      } else {
        if (throwError) {
          throw new Error('Perfil de usuario no encontrado');
        }
        return null;
      }
    } catch (error: any) {
      console.error('Error obteniendo perfil:', error);
      if (throwError) {
        throw error;
      }
      return null;
    }
  }
  
  // Actualizar perfil de usuario
  async updateProfile(uid: string, data: Partial<UserProfile>): Promise<UserProfile> {
    try {
      const updateData = {
        ...data,
        updatedAt: new Date()
      };
      
      // Actualizar en Firestore
      await updateDoc(doc(db, 'users', uid), updateData);
      
      // Si se actualiza el nombre, también actualizar en Firebase Auth
      if (data.firstName || data.lastName) {
        const user = auth.currentUser;
        if (user) {
          const displayName = `${data.firstName || ''} ${data.lastName || ''}`.trim();
          await updateProfile(user, { displayName });
        }
      }
      
      // Obtener perfil actualizado
      const updatedProfile = await this.getUserProfile(uid, true);
      if (!updatedProfile) {
        throw new Error('No se pudo obtener el perfil actualizado');
      }
      return updatedProfile;
    } catch (error: any) {
      console.error('Error actualizando perfil:', error);
      throw this.handleAuthError(error);
    }
  }
  
  // Restablecer contraseña
  async resetPassword(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error: any) {
      console.error('Error restableciendo contraseña:', error);
      throw this.handleAuthError(error);
    }
  }
  
  // Cambiar contraseña
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    try {
      const user = auth.currentUser;
      if (!user || !user.email) {
        throw new Error('Usuario no autenticado');
      }
      
      // Reautenticar usuario
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      
      // Cambiar contraseña
      await updatePassword(user, newPassword);
    } catch (error: any) {
      console.error('Error cambiando contraseña:', error);
      throw this.handleAuthError(error);
    }
  }
  
  // Observar cambios de autenticación
  onAuthStateChanged(callback: (user: UserProfile | null) => void): () => void {
    return onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        try {
          const userProfile = await this.getUserProfile(firebaseUser.uid);
          callback(userProfile);
        } catch (error) {
          console.error('Error obteniendo perfil en auth state change:', error);
          callback(null);
        }
      } else {
        callback(null);
      }
    });
  }
  
  // Obtener usuario actual
  getCurrentUser(): FirebaseUser | null {
    return auth.currentUser;
  }
  
  // Manejar errores de Firebase Auth
  private handleAuthError(error: any): Error {
    let message = 'Error de autenticación';
    
    switch (error.code) {
      case 'auth/user-not-found':
        message = 'Usuario no encontrado';
        break;
      case 'auth/wrong-password':
        message = 'Contraseña incorrecta';
        break;
      case 'auth/email-already-in-use':
        message = 'El email ya está en uso';
        break;
      case 'auth/weak-password':
        message = 'La contraseña es muy débil';
        break;
      case 'auth/invalid-email':
        message = 'Email inválido';
        break;
      case 'auth/user-disabled':
        message = 'Usuario deshabilitado';
        break;
      case 'auth/too-many-requests':
        message = 'Demasiados intentos, intenta más tarde';
        break;
      case 'auth/network-request-failed':
        message = 'Error de conexión';
        break;
      case 'auth/requires-recent-login':
        message = 'Necesitas iniciar sesión nuevamente';
        break;
      default:
        message = error.message || 'Error desconocido';
    }
    
    return new Error(message);
  }
}

// Instancia singleton del servicio
export const firebaseAuthService = new FirebaseAuthService();