import { initializeApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  User,
} from 'firebase/auth';

// Firebase config - users will need to set their own config
const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

let app: ReturnType<typeof initializeApp> | null = null;
let auth: ReturnType<typeof getAuth> | null = null;

export function initFirebase(config: typeof firebaseConfig) {
  if (app) {
    return auth;
  }
  app = initializeApp(config);
  auth = getAuth(app);
  setPersistence(auth, browserLocalPersistence);
  return auth;
}

export function getFirebaseAuth() {
  return auth;
}

export async function registerUser(email: string, password: string): Promise<User> {
  if (!auth) throw new Error('Firebase not initialized');
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function loginUser(email: string, password: string): Promise<User> {
  if (!auth) throw new Error('Firebase not initialized');
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function logoutUser(): Promise<void> {
  if (!auth) throw new Error('Firebase not initialized');
  await signOut(auth);
}

export async function resendVerification(): Promise<void> {
  if (!auth?.currentUser) throw new Error('No user logged in');
  await sendEmailVerification(auth.currentUser);
}

export function onAuthChange(callback: (user: User | null) => void): () => void {
  if (!auth) throw new Error('Firebase not initialized');
  return onAuthStateChanged(auth, callback);
}

export { firebaseConfig };
