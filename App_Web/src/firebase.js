import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, setPersistence, browserLocalPersistence } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDlMlMGZ4u3flhW55Gc7o5iPJIsm4poPs8",
  authDomain: "xtraujat-9ed20.firebaseapp.com",
  projectId: "xtraujat-9ed20",
  storageBucket: "xtraujat-9ed20.firebasestorage.app",
  messagingSenderId: "775145747429",
  appId: "1:775145747429:web:d5ba80a64875f29748f50c"
};

const app = initializeApp(firebaseConfig);

export const db   = getFirestore(app);
export const auth = getAuth(app);

// Sesión persistente — se mantiene aunque cierre el navegador
setPersistence(auth, browserLocalPersistence);
