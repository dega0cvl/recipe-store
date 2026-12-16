import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore/lite';

let services: { auth: Auth; db: Firestore } | undefined;

export function getFirebase() {
  if (services) return services;

  const values = {
    VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
    VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID,
  };
  const missing = Object.entries(values).filter(([, value]) => !value?.trim()).map(([key]) => key);
  if (missing.length) {
    throw new Error(`Firebaseの設定が不足しています: ${missing.join(', ')}。READMEを確認し、設定後に再起動・再ビルドしてください。`);
  }
  const app = initializeApp({
    apiKey: values.VITE_FIREBASE_API_KEY.trim(),
    authDomain: values.VITE_FIREBASE_AUTH_DOMAIN.trim(),
    projectId: values.VITE_FIREBASE_PROJECT_ID.trim(),
    appId: values.VITE_FIREBASE_APP_ID.trim(),
  });
  services = {
    auth: initializeAuth(app, { persistence: browserLocalPersistence }),
    // Lite は毎回サーバーへアクセスし、オフライン保存・同期を行わない。
    db: getFirestore(app),
  };
  return services;
}
