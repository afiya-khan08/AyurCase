import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyB98lxmSpOFHSfB4FiOiDcmWntuE1N0Gho",
  authDomain: "sih2026-be957.firebaseapp.com",
  projectId: "sih2026-be957",
  storageBucket: "sih2026-be957.firebasestorage.app",
  messagingSenderId: "976897308141",
  appId: "1:976897308141:web:738a84a92029398765e3e4",
  measurementId: "G-92W7SB26EP"
};

const app = getApps().length > 0
  ? getApp()
  : initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const db = getFirestore(app);

// Keep this because other parts of the application
// such as OCR may still use Firebase Storage.
// Voice Case will NOT use it for audio.
export const storage = getStorage(app);

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
  );
}

console.log("Firebase connected:", app.options.projectId);

export default app;