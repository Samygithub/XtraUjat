import { createContext, useContext, useState, useEffect } from 'react';
import { observarSesion, logout as firebaseLogout } from '../services/authService.js';
import { suscribirEventos, crearEvento as fsCrearEvento, editarEvento as fsEditarEvento, eliminarEvento as fsEliminarEvento } from '../services/eventosService.js';
import { suscribirActividades, crearActividad as fsCrearActividad, editarActividad as fsEditarActividad, eliminarActividad as fsEliminarActividad } from '../services/actividadesService.js';
import { suscribirNotificaciones, crearNotificacion as fsCrearNotif, editarNotificacion as fsEditarNotif, eliminarNotificacion as fsEliminarNotif, crearNotificacionAutomatica } from '../services/notificacionesService.js';
import { suscribirUsuarios, actualizarPerfil } from '../services/usuariosService.js';

const AppCtx = createContext(null);

export function AppProvider({ children }) {
  // ── Auth ────────────────────────────────────────────────
  const [authed,      setAuthed]      = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminProfile, setAdminProfile] = useState(null);

  // ── Navegación ──────────────────────────────────────────
  const [page, setPage] = useState('inicio');

  // ── Data desde Firestore ────────────────────────────────
  const [eventos,     setEventos]     = useState([]);
  const [actividades, setActividades] = useState([]);
  const [notifs,      setNotifs]      = useState([]);
  const [users,       setUsers]       = useState([]);

  // ── Loading states ──────────────────────────────────────
  const [loadingEventos,     setLoadingEventos]     = useState(true);
  const [loadingActividades, setLoadingActividades] = useState(true);
  const [loadingNotifs,      setLoadingNotifs]      = useState(true);
  const [loadingUsers,       setLoadingUsers]       = useState(true);

  // ── Selección y edición ─────────────────────────────────
  const [selectedEvento,    setSelectedEvento]    = useState(null);
  const [selectedActividad, setSelectedActividad] = useState(null);
  const [selectedNotif,     setSelectedNotif]     = useState(null);
  const [selectedUser,      setSelectedUser]      = useState(null);
  const [editMode,          setEditMode]          = useState(false);

  // ── Observador de sesión Firebase ──────────────────────
  useEffect(() => {
    const unsub = observarSesion(
      (perfil) => { setAdminProfile(perfil); setAuthed(true);  setAuthLoading(false); },
      ()       => { setAdminProfile(null);   setAuthed(false); setAuthLoading(false); }
    );
    return () => unsub();
  }, []);

  // ── Suscripciones Firestore (solo cuando está autenticado) ─
  useEffect(() => {
    if (!authed) return;

    const unsubEventos = suscribirEventos((data) => {
      setEventos(data);
      setLoadingEventos(false);
    });

    const unsubActividades = suscribirActividades((data) => {
      setActividades(data);
      setLoadingActividades(false);
    });

    const unsubNotifs = suscribirNotificaciones((data) => {
      setNotifs(data);
      setLoadingNotifs(false);
    });

    const unsubUsers = suscribirUsuarios((data) => {
      setUsers(data);
      setLoadingUsers(false);
    });

    return () => {
      unsubEventos();
      unsubActividades();
      unsubNotifs();
      unsubUsers();
    };
  }, [authed]);

  // ── Navegación ──────────────────────────────────────────
  const navigate = (to, extra = {}) => {
    setPage(to);
    if (extra.evento     !== undefined) { setSelectedEvento(extra.evento);       setEditMode(extra.edit || false); }
    if (extra.actividad  !== undefined) { setSelectedActividad(extra.actividad); setEditMode(extra.edit || false); }
    if (extra.notif      !== undefined) { setSelectedNotif(extra.notif);         setEditMode(extra.edit || false); }
    if (extra.user       !== undefined)   setSelectedUser(extra.user);
  };

  // ── Logout ──────────────────────────────────────────────
  const logout = async () => {
    await firebaseLogout();
    setAuthed(false);
    setAdminProfile(null);
    setPage('inicio');
  };

  // ── Eventos CRUD ────────────────────────────────────────
  const crearEvento = async (data) => {
    const id = await fsCrearEvento(data, adminProfile.uid, `${adminProfile.nombre} ${adminProfile.apellidoPaterno}`);
    // ✅ Notificación automática al crear evento
    await crearNotificacionAutomatica({
      titulo:      `Nuevo evento: ${data.titulo}`,
      mensaje:     `Se ha publicado un nuevo evento: "${data.titulo}". Fecha: ${data.fechaEvento || ''}. Ubicación: ${data.ubicacion || ''}. ¡Inscríbete ahora!`,
      tipo:        'evento',
      referenciaId: id,
      adminUid:    adminProfile.uid,
    });
    navigate('eventos');
  };

  const editarEvento = async (id, data) => {
    await fsEditarEvento(id, data);
    // ✅ Notificación automática al editar evento
    await crearNotificacionAutomatica({
      titulo:      `Evento actualizado: ${data.titulo}`,
      mensaje:     `El evento "${data.titulo}" ha sido actualizado. Revisa los nuevos detalles en la app.`,
      tipo:        'evento',
      referenciaId: id,
      adminUid:    adminProfile.uid,
    });
    navigate('eventos');
  };

  const eliminarEvento = async (id) => {
    await fsEliminarEvento(id);
    navigate('eventos');
  };

  // ── Actividades CRUD ────────────────────────────────────
  const crearActividad = async (data) => {
    const id = await fsCrearActividad(data, adminProfile.uid, `${adminProfile.nombre} ${adminProfile.apellidoPaterno}`);
    // ✅ Notificación automática al crear actividad
    await crearNotificacionAutomatica({
      titulo:      `Nueva actividad: ${data.titulo}`,
      mensaje:     `Se ha publicado una nueva actividad: "${data.titulo}". Fecha: ${data.fechaActividad || ''}. ¡Inscríbete ahora!`,
      tipo:        'actividad',
      referenciaId: id,
      adminUid:    adminProfile.uid,
    });
    navigate('actividades');
  };

  const editarActividad = async (id, data) => {
    await fsEditarActividad(id, data);
    // ✅ Notificación automática al editar actividad
    await crearNotificacionAutomatica({
      titulo:      `Actividad actualizada: ${data.titulo}`,
      mensaje:     `La actividad "${data.titulo}" ha sido actualizada. Revisa los nuevos detalles en la app.`,
      tipo:        'actividad',
      referenciaId: id,
      adminUid:    adminProfile.uid,
    });
    navigate('actividades');
  };

  const eliminarActividad = async (id) => {
    await fsEliminarActividad(id);
    navigate('actividades');
  };

  // ── Notificaciones CRUD ─────────────────────────────────
  const crearNotif = async (data) => {
    await fsCrearNotif(data, adminProfile.uid);
    navigate('notificaciones');
  };

  const editarNotif = async (id, data) => {
    await fsEditarNotif(id, data);
    navigate('notificaciones');
  };

  const eliminarNotif = async (id) => {
    await fsEliminarNotif(id);
    navigate('notificaciones');
  };

  // ── Admin profile ───────────────────────────────────────
  const guardarAdmin = async (data) => {
    if (adminProfile?.uid) {
      await actualizarPerfil(adminProfile.uid, data);
    }
    setAdminProfile(prev => ({ ...prev, ...data }));
  };

  return (
    <AppCtx.Provider value={{
      // Auth
      authed, setAuthed, authLoading,
      adminProfile, setAdminProfile, guardarAdmin,
      logout,
      // Navegación
      page, navigate,
      // Data
      eventos,     loadingEventos,
      actividades, loadingActividades,
      notifs,      loadingNotifs,
      users,       loadingUsers,
      // CRUD Eventos
      crearEvento, editarEvento, eliminarEvento,
      // CRUD Actividades
      crearActividad, editarActividad, eliminarActividad,
      // CRUD Notificaciones
      crearNotif, editarNotif, eliminarNotif,
      // Selección
      selectedEvento, selectedActividad, selectedNotif, selectedUser,
      editMode,
    }}>
      {children}
    </AppCtx.Provider>
  );
}

export const useApp = () => useContext(AppCtx);
