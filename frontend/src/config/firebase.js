// firebase.js - Configuración de Firebase
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics } from 'firebase/analytics';
import { enableNetwork, disableNetwork, connectFirestoreEmulator } from 'firebase/firestore';

// ⚠️ FIREBASE DESACTIVADO TEMPORALMENTE - USANDO SOLO DJANGO
// Si necesitas Firebase para autenticación, descomenta el código abajo
const FIREBASE_ENABLED = false;

// Configuración de Firebase desde variables de entorno
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID
};

// Solo inicializar Firebase si está habilitado
let app = null;
let auth = null;
let db = null;
let storage = null;
let analytics = null;

if (FIREBASE_ENABLED) {
  // Verificar que las variables de entorno estén cargadas
  if (!firebaseConfig.apiKey) {
    console.error('Error: Variables de entorno de Firebase no configuradas');
    throw new Error('Firebase configuration is incomplete. Check your .env file.');
  }

  // Inicializar Firebase
  app = initializeApp(firebaseConfig);
  
  // Servicios de Firebase
  auth = getAuth(app);
  
  // Configurar Firestore con configuraciones adicionales para evitar errores
  db = getFirestore(app);
  
  // Configurar persistencia offline para mejorar la experiencia
  // Solo en desarrollo, mostrar información de conexión
  if (process.env.NODE_ENV === 'development') {
    console.log('Conectando a Firestore...');
  }
  
  storage = getStorage(app);
  analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
} else {
  console.warn('⚠️ Firebase está desactivado. La aplicación usa solo Django para backend.');
  
  // Crear objetos mock para evitar errores en componentes que aún referencian Firebase
  auth = {
    currentUser: null,
    onAuthStateChanged: () => () => {},
    signOut: () => Promise.resolve(),
  };
  
  db = null; // Dejar como null para que falle rápido si alguien intenta usarlo
  storage = null;
  analytics = null;
}

export { auth, db, storage, analytics };
export default app;