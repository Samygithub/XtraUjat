import {
  collection, doc,
  getDoc, updateDoc, deleteDoc,
  query,
  onSnapshot, getDocs,
} from "firebase/firestore";
import { db } from "../firebase.js";

const COL = "usuarios";

// ── Escuchar usuarios en tiempo real ────────────────────
// ✅ Sin filtro de rol — el componente filtra según el rol del admin
export function suscribirUsuarios(callback) {
  const q = query(collection(db, COL));
  return onSnapshot(q, (snap) => {
    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    // Ordenar en cliente por fechaRegistro desc
    data.sort((a, b) => {
      const fa = a.fechaRegistro?.seconds ?? 0;
      const fb = b.fechaRegistro?.seconds ?? 0;
      return fb - fa;
    });
    callback(data);
  });
}

// ── Obtener uno ──────────────────────────────────────────
export async function getUsuario(id) {
  const snap = await getDoc(doc(db, COL, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

// ── Actualizar perfil ────────────────────────────────────
export async function actualizarPerfil(id, data) {
  await updateDoc(doc(db, COL, id), data);
}

// ── Desactivar usuario (soft delete) ────────────────────
export async function desactivarUsuario(id) {
  await updateDoc(doc(db, COL, id), { activo: false });
}

// ── Reactivar usuario ────────────────────────────────────
export async function reactivarUsuario(id) {
  await updateDoc(doc(db, COL, id), { activo: true });
}

// ── Eliminar usuario permanentemente ────────────────────
export async function eliminarUsuario(id) {
  await deleteDoc(doc(db, COL, id));
}
