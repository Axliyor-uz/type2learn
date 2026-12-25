/**
 * Google sign-in with Firebase. Only store/account.ts loads this file, and only
 * when Firebase is set up, so the first page does not wait for it.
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
} from "firebase/auth";
import { CLOUD, type Account } from "./cloud";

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

export function watchAccount(listener: (account: Account | null) => void) {
  return onAuthStateChanged(getSignIn(), (user) =>
    listener(
      user && {
        id: user.uid,
        name: user.displayName || user.email || "My account",
        email: user.email ?? "",
        photo: user.photoURL,
      },
    ),
  );
}

/** Call it straight from a click, or the browser blocks the window. */
export async function signIn(): Promise<void> {
  const google = new GoogleAuthProvider();
  // Google shows the list of accounts, also when there is only one.
  google.setCustomParameters({ prompt: "select_account" });
  await signInWithPopup(getSignIn(), google);
}

export const leave = () => signOut(getSignIn());

export async function freshToken(): Promise<string> {
  const user = getSignIn().currentUser;
  if (!user) throw new Error("Nobody is signed in.");
  return user.getIdToken();
}
