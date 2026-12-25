/**
 * Google sign-in with Firebase. Only the Settings page loads this file, and only
 * when Firebase is set up, so the other pages stay small.
 */
import { initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import { CLOUD } from "./cloud";

export type { User };

let auth: Auth | null = null;

function getSignIn(): Auth {
  if (auth) return auth;
  if (!CLOUD) throw new Error("Firebase is not set up.");
  auth = getAuth(initializeApp(CLOUD));
  // Only for tests on this computer, with the Firebase emulators.
  const emulator = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR;
  if (emulator) connectAuthEmulator(auth, emulator, { disableWarnings: true });
  return auth;
}

export const watchUser = (listener: (user: User | null) => void) => onAuthStateChanged(getSignIn(), listener);

/** Call it straight from a click, or the browser blocks the window. */
export async function signIn(): Promise<void> {
  await signInWithPopup(getSignIn(), new GoogleAuthProvider());
}

export const leave = () => signOut(getSignIn());
