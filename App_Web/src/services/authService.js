import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase.js";

// ── Login ────────────────────────────────────────────────
export async function login(correo, contrasena) {
  // 1. Autenticar con Firebase Auth
  const credential = await signInWithEmailAndPassword(auth, correo, contrasena);
  const uid = credential.user.uid;

  // 2. Buscar documento en Firestore
  const userDoc = await getDoc(doc(db, "usuarios", uid));

  if (!userDoc.exists()) {
    await signOut(auth);
    throw new Error("No se encontró tu perfil en el sistema.");
  }

  const userData = userDoc.data();

  // 3. ✅ Verificar que sea admin o superadmin
  if (userData.rol !== 'admin' && userData.rol !== 'superadmin') {
    await signOut(auth);
    throw new Error('Acceso denegado. Este panel es exclusivo para administradores.');
  }

  // 4. Verificar que esté activo
  if (userData.activo === false) {
    await signOut(auth);
    throw new Error("Tu cuenta está desactivada. Contacta al administrador.");
  }

  // 5. Actualizar ultimoAcceso
  await updateDoc(doc(db, "usuarios", uid), {
    ultimoAcceso: serverTimestamp(),
  });

  return { uid, ...userData };
}

// ── Logout ───────────────────────────────────────────────
export async function logout() {
  await signOut(auth);
}

// ── Obtener perfil del admin desde Firestore ─────────────
export async function getAdminProfile(uid) {
  const userDoc = await getDoc(doc(db, "usuarios", uid));
  if (!userDoc.exists()) return null;
  return { uid, ...userDoc.data() };
}

// ── Observador de sesión activa ──────────────────────────
// Llama a onAdmin(perfil) si hay sesión válida de admin
// Llama a onNoAdmin() si no hay sesión o no es admin
export function observarSesion(onAdmin, onNoAdmin) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      onNoAdmin();
      return;
    }
    try {
      const perfil = await getAdminProfile(user.uid);
      // ✅ Permitir acceso a admin y superadmin
      if (perfil && (perfil.rol === 'admin' || perfil.rol === 'superadmin') && perfil.activo !== false) {
        onAdmin(perfil);
      } else {
        await signOut(auth);
        onNoAdmin();
      }
    } catch {
      onNoAdmin();
    }
  });
}
