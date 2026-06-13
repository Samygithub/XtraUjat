import { useState, useEffect } from 'react';
import { useApp } from '../hooks/useApp.jsx';
import { actividadIcon, actividadColor, estadoBadge, formatFecha } from '../data/mockData.js';
import { suscribirInscritosActividad, confirmarAsistenciaActividad, eliminarInscripcionActividad } from '../services/inscripcionesService.js';
import { getUsuario } from '../services/usuariosService.js';

const COL_VAR = {
  green:'var(--green-primary)', blue:'var(--blue-accent)',
  amber:'var(--amber)', teal:'#4db8d4', purple:'#b57bee', '':'var(--text-muted)',
};

export default function DetalleActividad() {
  const { selectedActividad: a, navigate } = useApp();
  const [inscritos,   setInscritos]  = useState([]);
  const [usuariosMap, setUsuariosMap] = useState({});
  const [loadingIds,  setLoadingIds]  = useState({});

  // ✅ Cargar inscritos en tiempo real desde Firestore
  useEffect(() => {
    if (!a?.id) return;
    const unsub = suscribirInscritosActividad(a.id, async (insc) => {
      setInscritos(insc);
      const map = {};
      await Promise.all(insc.map(async (i) => {
        if (i.usuarioId && !map[i.usuarioId]) {
          const u = await getUsuario(i.usuarioId);
          if (u) map[i.usuarioId] = u;
        }
      }));
      setUsuariosMap(map);
    });
    return () => unsub();
  }, [a?.id]);

  if (!a) return (
    <div className="empty-state">
      <span className="material-icons-round">event_busy</span>
      <p>No se seleccionó ninguna actividad.</p>
    </div>
  );

  const col = actividadColor(a.categoria);
  const imagenSrc = a.imagenURL || a.foto || '';

  const handleConfirmarAsistencia = async (inscripcionId, valorActual) => {
    setLoadingIds(p => ({ ...p, [inscripcionId]: true }));
    try {
      await confirmarAsistenciaActividad(inscripcionId, !valorActual);
    } finally {
      setLoadingIds(p => ({ ...p, [inscripcionId]: false }));
    }
  };

  const handleEliminarInscripcion = async (inscripcionId) => {
    if (!window.confirm('¿Eliminar la inscripción de este alumno?')) return;
    setLoadingIds(p => ({ ...p, [inscripcionId]: true }));
    try {
      await eliminarInscripcionActividad(inscripcionId, a.id);
    } finally {
      setLoadingIds(p => ({ ...p, [inscripcionId]: false }));
    }
  };

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('actividades')}>
          <span className="material-icons-round">arrow_back</span>
        </button>
        <h1 style={{ flex:1 }} className="truncate">{a.titulo}</h1>
        <button className="btn-primary" onClick={() => navigate('editar_actividad', { actividad:a, edit:true })}>
          <span className="material-icons-round">edit</span>Editar
        </button>
      </div>

      {/* Hero */}
      {imagenSrc ? (
        <img src={imagenSrc} alt={a.titulo} className="event-detail-hero" />
      ) : (
        <div className="event-detail-hero-placeholder">
          <span className="material-icons-round" style={{ color: COL_VAR[col] }}>{actividadIcon(a.categoria)}</span>
        </div>
      )}

      {/* Badges */}
      <div style={{ display:'flex', gap:10, marginBottom:20, flexWrap:'wrap' }}>
        <span className={`badge ${col}`} style={{ fontSize:13, padding:'5px 14px' }}>
          <span className="material-icons-round" style={{ fontSize:14 }}>{actividadIcon(a.categoria)}</span>
          {a.categoria}
        </span>
        <span className={`badge ${estadoBadge(a.estado)}`} style={{ fontSize:13, padding:'5px 14px' }}>
          {a.estado}
        </span>
      </div>

      {/* Info grid */}
      <div className="detail-grid" style={{ marginBottom:20 }}>
        <div className="detail-info-item">
          <span className="material-icons-round">calendar_today</span>
          <div>
            <div className="info-label">Fecha</div>
            <div className="info-value">{formatFecha(a.fechaActividad || a.fecha)}</div>
          </div>
        </div>
        <div className="detail-info-item">
          <span className="material-icons-round">schedule</span>
          <div>
            <div className="info-label">Horario</div>
            <div className="info-value">{a.horaInicio} – {a.horaFin}</div>
          </div>
        </div>
        <div className="detail-info-item">
          <span className="material-icons-round">location_on</span>
          <div>
            <div className="info-label">Ubicación</div>
            <div className="info-value">{a.ubicacion}</div>
          </div>
        </div>
        <div className="detail-info-item">
          <span className="material-icons-round">group</span>
          <div>
            <div className="info-label">Inscritos</div>
            <div className="info-value">{inscritos.length} alumno{inscritos.length !== 1 ? 's' : ''}</div>
          </div>
        </div>
        {a.cupos > 0 && (
          <div className="detail-info-item">
            <span className="material-icons-round">confirmation_number</span>
            <div>
              <div className="info-label">Cupos disponibles</div>
              <div className="info-value">{a.cupos - inscritos.length} / {a.cupos}</div>
            </div>
          </div>
        )}
        <div className="detail-info-item">
          <span className="material-icons-round">person</span>
          <div>
            <div className="info-label">Creado por</div>
            <div className="info-value">{a.creadoPorNombre || '—'}</div>
          </div>
        </div>
      </div>

      {/* Descripción */}
      <div className="card" style={{ padding:24, marginBottom:20 }}>
        <h3 style={{ fontFamily:'var(--font-display)', fontSize:14, fontWeight:700, marginBottom:12, color:'var(--text-secondary)', textTransform:'uppercase', letterSpacing:1 }}>
          Descripción
        </h3>
        <p style={{ lineHeight:1.7, color:'var(--text-primary)', fontSize:14 }}>{a.descripcion}</p>
      </div>

      {/* ✅ Alumnos inscritos con acciones */}
      <div className="card">
        <div style={{ padding:'18px 20px 12px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <h3 style={{ fontFamily:'var(--font-display)', fontSize:18, fontWeight:700 }}>Alumnos Inscritos</h3>
          <span className="badge green">{inscritos.length}</span>
        </div>

        {inscritos.length === 0 ? (
          <div className="empty-state">
            <span className="material-icons-round">person_off</span>
            <p>Aún no hay alumnos inscritos en esta actividad.</p>
          </div>
        ) : (
          <table className="event-table">
            <thead>
              <tr>
                <th>Alumno</th>
                <th>Matrícula</th>
                <th>Correo</th>
                <th style={{ textAlign:'center' }}>Asistió</th>
                <th style={{ textAlign:'center' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {inscritos.map(insc => {
                const u = usuariosMap[insc.usuarioId] || {};
                const loading = loadingIds[insc.id];
                const nombre = u.nombre
                  ? `${u.nombre} ${u.apellidoPaterno || ''} ${u.apellidoMaterno || ''}`.trim()
                  : insc.usuarioId;

                return (
                  <tr key={insc.id}>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                        <div className="user-avatar" style={{ width:32, height:32, fontSize:14 }}>
                          {nombre[0]?.toUpperCase() || '?'}
                        </div>
                        <span style={{ fontWeight:500, fontSize:13 }}>{nombre}</span>
                      </div>
                    </td>
                    <td style={{ color:'var(--text-secondary)', fontSize:13 }}>{u.matricula || '—'}</td>
                    <td style={{ color:'var(--text-secondary)', fontSize:13 }}>{u.correo || '—'}</td>
                    <td style={{ textAlign:'center' }}>
                      <button
                        onClick={() => handleConfirmarAsistencia(insc.id, insc.asistio)}
                        disabled={loading}
                        title={insc.asistio ? 'Quitar confirmación' : 'Confirmar asistencia'}
                        style={{
                          border:'none', cursor:'pointer', borderRadius:8, padding:'4px 10px',
                          background: insc.asistio ? 'rgba(45,211,111,0.15)' : 'var(--bg-elevated)',
                          color: insc.asistio ? 'var(--green-primary)' : 'var(--text-muted)',
                          fontSize:12, fontWeight:600, display:'flex', alignItems:'center', gap:4,
                          margin:'0 auto',
                        }}
                      >
                        <span className="material-icons-round" style={{ fontSize:15 }}>
                          {insc.asistio ? 'check_circle' : 'radio_button_unchecked'}
                        </span>
                        {insc.asistio ? 'Confirmado' : 'Confirmar'}
                      </button>
                    </td>
                    <td className="td-actions">
                      <div style={{ display:'flex', gap:6, justifyContent:'center' }}>
                        <button
                          className="action-btn danger"
                          title="Eliminar inscripción"
                          disabled={loading}
                          onClick={() => handleEliminarInscripcion(insc.id)}
                        >
                          <span className="material-icons-round">person_remove</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
