// firebase.js - Configuración de Firebase
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics } from 'firebase/analytics';
import { enableNetwork, disableNetwork, connectFirestoreEmulator } from 'firebase/firestore';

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

// Verificar que las variables de entorno estén cargadas
if (!firebaseConfig.apiKey) {
  console.error('Error: Variables de entorno de Firebase no configuradas');
  throw new Error('Firebase configuration is incomplete. Check your .env file.');
}

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Servicios de Firebase
export const auth = getAuth(app);

// Configurar Firestore con configuraciones adicionales para evitar errores
export const db = getFirestore(app);

// Configurar persistencia offline para mejorar la experiencia
// Solo en desarrollo, mostrar información de conexión
if (process.env.NODE_ENV === 'development') {
  console.log('Conectando a Firestore...');
}

export const storage = getStorage(app);
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

export default app;