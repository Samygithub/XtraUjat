import {
  collection, doc,
  addDoc, updateDoc, deleteDoc,
  query, orderBy, serverTimestamp,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../firebase.js";

const COL = "notificaciones";

// ── Escuchar en tiempo real ──────────────────────────────
export function suscribirNotificaciones(callback) {
  const q = query(collection(db, COL), orderBy("fechaCreacion", "desc"));
  return onSnapshot(q, (snap) => {
    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(data);
  });
}

// ── Crear notificación manual ────────────────────────────
export async function crearNotificacion(data, adminUid) {
  const ref = await addDoc(collection(db, COL), {
    ...data,
    enviadosCount: 0,
    estado:        data.programacion === 'Inmediatamente' ? 'ENVIADA' : 'PROGRAMADA',
    creadoPor:     adminUid,
    fechaCreacion: serverTimestamp(),
  });
  return ref.id;
}

// ── Crear notificación automática (al crear/editar evento o actividad) ──
export async function crearNotificacionAutomatica({ titulo, mensaje, tipo, referenciaId, adminUid }) {
  await addDoc(collection(db, COL), {
    titulo,
    mensaje,
    destinatario:  'Todos estudiantes',
    tipo,           // 'evento' | 'actividad'
    referenciaId,   // ID del evento o actividad
    usuarioId:     null,
    estado:        'ENVIADA',
    programacion:  'Inmediatamente',
    enviadosCount: 0,
    creadoPor:     adminUid,
    fechaCreacion: serverTimestamp(),
  });
}

// ── Editar ───────────────────────────────────────────────
export async function editarNotificacion(id, data) {
  await updateDoc(doc(db, COL, id), {
    ...data,
    fechaActualizacion: serverTimestamp(),
  });
}

// ── Eliminar ─────────────────────────────────────────────
export async function eliminarNotificacion(id) {
  await deleteDoc(doc(db, COL, id));
}
