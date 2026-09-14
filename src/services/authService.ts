/**
 * Firebase Authentication Service
 * Uses real Firebase Authentication for the SIH2026 project.
 */
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  User,
  NextOrObserver,
} from "firebase/auth";
import { auth, isFirebaseConfigured } from "../firebase";

export function getFirebaseAuthUser(): User | null {
  return auth.currentUser;
}

export function subscribeToAuth(callback: NextOrObserver<User>): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function loginWithEmail(email: string, pass: string): Promise<User> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }
  const credential = await signInWithEmailAndPassword(auth, email, pass);
  return credential.user;
}

export async function registerWithEmail(email: string, pass: string): Promise<User> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }
  const credential = await createUserWithEmailAndPassword(auth, email, pass);
  return credential.user;
}

export async function loginAnonymously(): Promise<User> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured.");
  }
  const credential = await signInAnonymously(auth);
  return credential.user;
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export function formatAuthError(err: any): string {
  const code = err?.code || "";
  const msg = err?.message || "";

  switch (code) {
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Invalid email or password. If you don't have an account yet, please sign up or use guest sign-in.";
    case "auth/email-already-in-use":
      return "An account with this email address already exists.";
    case "auth/weak-password":
      return "Password is too weak. Please use at least 6 characters.";
    case "auth/invalid-email":
      return "Please provide a valid email address.";
    case "auth/operation-not-allowed":
      return "This sign-in provider is not enabled in Firebase Console. Please enable Email/Password or Anonymous under Firebase Console > Authentication > Sign-in method.";
    case "auth/too-many-requests":
      return "Access temporarily disabled due to multiple failed attempts. Please try again later.";
    default:
      return msg || "Authentication error occurred.";
  }
}
