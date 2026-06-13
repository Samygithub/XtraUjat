import {
  collection, doc,
  query, where, getDocs,
  onSnapshot, updateDoc, deleteDoc,
  increment,
} from "firebase/firestore";
import { db } from "../firebase.js";

// ── Inscripciones de un evento en tiempo real ────────────
export function suscribirInscritosEvento(eventoId, callback) {
  const q = query(
    collection(db, "inscripciones_eventos"),
    where("eventoId", "==", eventoId),
    where("estado", "==", "activa")
  );
  return onSnapshot(q, (snap) => {
    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(data);
  });
}

// ── Inscripciones de una actividad en tiempo real ────────
export function suscribirInscritosActividad(actividadId, callback) {
  const q = query(
    collection(db, "inscripciones_actividades"),
    where("actividadId", "==", actividadId),
    where("estado", "==", "activa")
  );
  return onSnapshot(q, (snap) => {
    const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(data);
  });
}

// ── Confirmar/quitar asistencia en evento ────────────────
export async function confirmarAsistenciaEvento(inscripcionId, asistio) {
  await updateDoc(doc(db, "inscripciones_eventos", inscripcionId), { asistio });
}

// ── Confirmar/quitar asistencia en actividad ─────────────
export async function confirmarAsistenciaActividad(inscripcionId, asistio) {
  await updateDoc(doc(db, "inscripciones_actividades", inscripcionId), { asistio });
}

// ── Eliminar inscripción de evento ───────────────────────
export async function eliminarInscripcionEvento(inscripcionId, eventoId) {
  await deleteDoc(doc(db, "inscripciones_eventos", inscripcionId));
  // Decrementar contador
  await updateDoc(doc(db, "eventos", eventoId), {
    inscritosCount: increment(-1),
  });
}

// ── Eliminar inscripción de actividad ────────────────────
export async function eliminarInscripcionActividad(inscripcionId, actividadId) {
  await deleteDoc(doc(db, "inscripciones_actividades", inscripcionId));
  await updateDoc(doc(db, "actividades", actividadId), {
    inscritosCount: increment(-1),
  });
}

// ── Eventos en los que está inscrito un usuario ──────────
export async function getEventosDeUsuario(usuarioId) {
  const q = query(
    collection(db, "inscripciones_eventos"),
    where("usuarioId", "==", usuarioId)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ── Actividades en las que está inscrito un usuario ──────
export async function getActividadesDeUsuario(usuarioId) {
  const q = query(
    collection(db, "inscripciones_actividades"),
    where("usuarioId", "==", usuarioId)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
