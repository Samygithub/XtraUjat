import {
  collection, doc,
  getDoc, addDoc, updateDoc, deleteDoc,
  query, orderBy, serverTimestamp,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../firebase.js";

const COL = "actividades";

// ── Escuchar en tiempo real ──────────────────────────────
export function suscribirActividades(callback) {
  const q = query(collection(db, COL), orderBy("fechaCreacion", "desc"));
  return onSnapshot(q, (snap) => {
    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(data);
  });
}

// ── Obtener uno ──────────────────────────────────────────
export async function getActividad(id) {
  const snap = await getDoc(doc(db, COL, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

// ── Crear ────────────────────────────────────────────────
export async function crearActividad(data, adminUid, adminNombre) {
  const ref = await addDoc(collection(db, COL), {
    ...data,
    inscritosCount:  0,
    creadoPor:       adminUid,
    creadoPorNombre: adminNombre,
    fechaCreacion:   serverTimestamp(),
  });
  return ref.id;
}

// ── Editar ───────────────────────────────────────────────
export async function editarActividad(id, data) {
  await updateDoc(doc(db, COL, id), {
    ...data,
    fechaActualizacion: serverTimestamp(),
  });
}

// ── Eliminar ─────────────────────────────────────────────
export async function eliminarActividad(id) {
  await deleteDoc(doc(db, COL, id));
}
