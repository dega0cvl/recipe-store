import { browserLocalPersistence, setPersistence, signInAnonymously } from 'firebase/auth';
import { getFirebase } from './firebase';

export async function restoreOrCreateUser() {
  const { auth } = getFirebase();
  await auth.authStateReady();
  // ストレージが使えない環境で、使い捨てのUIDを発行し続けない。
  await setPersistence(auth, browserLocalPersistence);
  if (auth.currentUser) return auth.currentUser;
  return (await signInAnonymously(auth)).user;
}
