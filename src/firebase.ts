// For Firebase JS SDK v7.20.0 and later, measurementId is optional
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyB98lxmSpOFHSfB4FiOiDcmWntuE1N0Gho",
  authDomain: "sih2026-be957.firebaseapp.com",
  projectId: "sih2026-be957",
  storageBucket: "sih2026-be957.firebasestorage.app",
  messagingSenderId: "976897308141",
  appId: "1:976897308141:web:738a8492029398765e3a4",
  measurementId: "G-92W7SB26EP"
};

// Prevent Firebase from being initialized more than once
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Firestore database
export const db = getFirestore(app);

// Authentication
export const auth = getAuth(app);

export default app;
