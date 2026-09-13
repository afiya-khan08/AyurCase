import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyB98lxmSpOFHSfB4FiOiDcmWntuE1N0Gho",
    authDomain: "sih2026-be957.firebaseapp.com",
    projectId: "sih2026-be957",
    storageBucket: "sih2026-be957.firebasestorage.app",
    messagingSenderId: "976897308141",
    appId: "1:976897308141:web:738a84a92029398765e3e4",
    measurementId: "G-92W7SB26EP",
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);