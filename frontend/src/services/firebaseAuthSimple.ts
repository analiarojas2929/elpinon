// Firebase Authentication service - Simple version without Firestore
import { 
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  updateProfile,
  updatePassword,
  sendPasswordResetEmail,
  deleteUser,
  AuthError
} from 'firebase/auth';
import { auth } from '../config/firebase';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  firstName?: string;
  lastName?: string;
  photoURL: string | null;
  telefono?: string;
  direccion?: string;
  fechaNacimiento?: string;
  rol?: 'cliente' | 'admin' | 'repartidor';
  emailVerified: boolean;
  createdAt: Date;
  lastLoginAt: Date;
}

class FirebaseAuthSimpleService {
  private googleProvider: GoogleAuthProvider;

  constructor() {
    this.googleProvider = new GoogleAuthProvider();
    this.googleProvider.setCustomParameters({
      prompt: 'select_account'
    });
  }

  // Registro con email y password
  async register(email: string, password: string, displayName: string, additionalData?: Partial<UserProfile>): Promise<UserProfile> {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Actualizar el displayName en el perfil de Firebase Auth
      await updateProfile(user, {
        displayName: displayName
      });

      // Crear perfil con datos adicionales
      const profile = this.createUserProfile(user);
      
      // Agregar datos adicionales si se proporcionan
      if (additionalData) {
        Object.assign(profile, additionalData);
      }

      return profile;
    } catch (error) {
      console.error('Error al registrar usuario:', error);
      throw this.handleAuthError(error as AuthError);
    }
  }

  // Login con email y password
  async login(email: string, password: string): Promise<UserProfile> {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      return this.createUserProfile(userCredential.user);
    } catch (error) {
      console.error('Error al iniciar sesión:', error);
      throw this.handleAuthError(error as AuthError);
    }
  }

  // Login con Google
  async loginWithGoogle(): Promise<UserProfile> {
    try {
      const result = await signInWithPopup(auth, this.googleProvider);
      return this.createUserProfile(result.user);
    } catch (error) {
      console.error('Error al iniciar sesión con Google:', error);
      throw this.handleAuthError(error as AuthError);
    }
  }

  // Cerrar sesión
  async logout(): Promise<void> {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
      throw this.handleAuthError(error as AuthError);
    }
  }

  // Observar cambios en el estado de autenticación
  onAuthStateChange(callback: (user: UserProfile | null) => void): () => void {
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        callback(this.createUserProfile(user));
      } else {
        callback(null);
      }
    });
  }

  // Actualizar perfil (solo displayName y photoURL en Firebase Auth)
  async updateUserProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No hay usuario autenticado');
      }

      // Solo actualizamos lo que Firebase Auth permite
      const authUpdates: { displayName?: string; photoURL?: string } = {};
      
      if (updates.displayName !== undefined) {
        authUpdates.displayName = updates.displayName || undefined;
      }
      
      if (updates.photoURL !== undefined) {
        authUpdates.photoURL = updates.photoURL || undefined;
      }

      if (Object.keys(authUpdates).length > 0) {
        await updateProfile(user, authUpdates);
      }

      // Refrescar el token para obtener la información actualizada
      await user.reload();

      return this.createUserProfile(user);
    } catch (error) {
      console.error('Error al actualizar perfil:', error);
      throw this.handleAuthError(error as AuthError);
    }
  }

  // Cambiar contraseña
  async changePassword(newPassword: string): Promise<void> {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No hay usuario autenticado');
      }

      await updatePassword(user, newPassword);
    } catch (error) {
      console.error('Error al cambiar contraseña:', error);
      throw this.handleAuthError(error as AuthError);
    }
  }

  // Recuperar contraseña
  async resetPassword(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error) {
      console.error('Error al enviar email de recuperación:', error);
      throw this.handleAuthError(error as AuthError);
    }
  }

  // Eliminar cuenta
  async deleteAccount(): Promise<void> {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No hay usuario autenticado');
      }

      await deleteUser(user);
    } catch (error) {
      console.error('Error al eliminar cuenta:', error);
      throw this.handleAuthError(error as AuthError);
    }
  }

  // Obtener usuario actual
  getCurrentUser(): UserProfile | null {
    const user = auth.currentUser;
    return user ? this.createUserProfile(user) : null;
  }

  // Crear perfil de usuario a partir del usuario de Firebase
  private createUserProfile(user: User): UserProfile {
    return {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName,
      firstName: undefined,
      lastName: undefined,
      photoURL: user.photoURL,
      emailVerified: user.emailVerified,
      createdAt: new Date(user.metadata.creationTime || Date.now()),
      lastLoginAt: new Date(user.metadata.lastSignInTime || Date.now()),
      // Campos adicionales se almacenarán localmente o en otra base de datos
      telefono: undefined,
      direccion: undefined,
      fechaNacimiento: undefined,
      rol: 'cliente' // Por defecto, los usuarios son clientes
    };
  }

  // Manejar errores de Firebase Auth
  private handleAuthError(error: AuthError): Error {
    let message = 'Error de autenticación';

    switch (error.code) {
      case 'auth/email-already-in-use':
        message = 'Este correo electrónico ya está registrado. Por favor inicia sesión o usa otro correo.';
        break;
      case 'auth/weak-password':
        message = 'La contraseña es muy débil. Debe tener al menos 6 caracteres.';
        break;
      case 'auth/invalid-email':
        message = 'El correo electrónico no es válido';
        break;
      case 'auth/user-not-found':
        message = 'No existe una cuenta con este correo electrónico';
        break;
      case 'auth/wrong-password':
        message = 'Contraseña incorrecta';
        break;
      case 'auth/too-many-requests':
        message = 'Demasiados intentos fallidos. Por favor intenta más tarde';
        break;
      case 'auth/user-disabled':
        message = 'Esta cuenta ha sido deshabilitada';
        break;
      case 'auth/operation-not-allowed':
        message = 'El registro con email/contraseña no está habilitado';
        break;
      case 'auth/popup-closed-by-user':
        message = 'Inicio de sesión cancelado';
        break;
      case 'auth/cancelled-popup-request':
        message = 'Solicitud de autenticación cancelada';
        break;
      case 'auth/popup-blocked':
        message = 'Por favor permite las ventanas emergentes para iniciar sesión con Google';
        break;
      case 'auth/network-request-failed':
        message = 'Error de conexión. Por favor verifica tu conexión a internet';
        break;
      case 'auth/account-exists-with-different-credential':
        message = 'Ya existe una cuenta con este correo usando un método diferente de inicio de sesión';
        break;
      default:
        message = error.message || 'Error desconocido';
    }

    return new Error(message);
  }
}

export const firebaseAuthSimpleService = new FirebaseAuthSimpleService();
export default firebaseAuthSimpleService;