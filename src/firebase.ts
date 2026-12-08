import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore';

/**
 * Pega aquí el firebaseConfig de tu proyecto «atlas»
 * (Firebase › Configuración del proyecto › Tus apps › App web).
 * Mientras esté vacío, la app funciona en «modo prueba» y guarda los datos solo en este dispositivo.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyDt4VrGo26PNJ3CmNTnX8tUuD4kH_r2VRE',
  authDomain: 'atlas-80901.firebaseapp.com',
  projectId: 'atlas-80901',
  storageBucket: 'atlas-80901.firebasestorage.app',
  messagingSenderId: '284153287135',
  appId: '1:284153287135:web:b77f9a99997013dd0ab46a',
};

export const demoMode = !firebaseConfig.apiKey;

let app: FirebaseApp | null = null;
export let auth: Auth | null = null;
export let db: Firestore | null = null;

if (!demoMode) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
}
