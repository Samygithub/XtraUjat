import { useState, useEffect } from 'react';
import { useApp } from '../hooks/useApp.jsx';
import { categoryIcon, estadoBadge, categoryColor, formatFecha } from '../data/mockData.js';
import { suscribirInscritosEvento, confirmarAsistenciaEvento, eliminarInscripcionEvento } from '../services/inscripcionesService.js';
import { getUsuario } from '../services/usuariosService.js';

export default function DetalleEvento() {
  const { selectedEvento: ev, navigate } = useApp();
  const [inscritos,   setInscritos]  = useState([]);
  const [usuariosMap, setUsuariosMap] = useState({});
  const [loadingIds,  setLoadingIds]  = useState({});

  // ✅ Cargar inscritos en tiempo real desde Firestore
  useEffect(() => {
    if (!ev?.id) return;
    const unsub = suscribirInscritosEvento(ev.id, async (insc) => {
      setInscritos(insc);
      // Cargar datos de cada usuario inscrito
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
  }, [ev?.id]);

  if (!ev) return (
    <div className="empty-state">
      <span className="material-icons-round">event_busy</span>
      <p>No se seleccionó ningún evento.</p>
    </div>
  );

  const inscritosCount = ev.inscritosCount ?? inscritos.length;
  const imagenSrc = ev.imagenURL || ev.foto || '';

  const handleConfirmarAsistencia = async (inscripcionId, valorActual) => {
    setLoadingIds(p => ({ ...p, [inscripcionId]: true }));
    try {
      await confirmarAsistenciaEvento(inscripcionId, !valorActual);
    } finally {
      setLoadingIds(p => ({ ...p, [inscripcionId]: false }));
    }
  };

  const handleEliminarInscripcion = async (inscripcionId) => {
    if (!window.confirm('¿Eliminar la inscripción de este alumno?')) return;
    setLoadingIds(p => ({ ...p, [inscripcionId]: true }));
    try {
      await eliminarInscripcionEvento(inscripcionId, ev.id);
    } finally {
      setLoadingIds(p => ({ ...p, [inscripcionId]: false }));
    }
  };

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('eventos')}>
          <span className="material-icons-round">arrow_back</span>
        </button>
        <h1 style={{ flex:1 }} className="truncate">{ev.titulo}</h1>
        <button className="btn-primary" onClick={() => navigate('editar_evento', { evento:ev, edit:true })}>
          <span className="material-icons-round">edit</span>Editar
        </button>
      </div>

      {/* Hero */}
      {imagenSrc ? (
        <img src={imagenSrc} alt={ev.titulo} className="event-detail-hero" />
      ) : (
        <div className="event-detail-hero-placeholder">
          <span className="material-icons-round">{categoryIcon(ev.categoria)}</span>
        </div>
      )}

      {/* Badges */}
      <div style={{ display:'flex', gap:10, marginBottom:20, flexWrap:'wrap' }}>
        <span className={`badge ${categoryColor(ev.categoria)}`} style={{ fontSize:13, padding:'5px 14px' }}>
          <span className="material-icons-round" style={{ fontSize:14 }}>{categoryIcon(ev.categoria)}</span>
          {ev.categoria}
        </span>
        <span className={`badge ${estadoBadge(ev.estado)}`} style={{ fontSize:13, padding:'5px 14px' }}>
          {ev.estado}
        </span>
      </div>

      {/* Info grid */}
      <div className="detail-grid" style={{ marginBottom:20 }}>
        <div className="detail-info-item">
          <span className="material-icons-round">calendar_today</span>
          <div>
            <div className="info-label">Fecha</div>
            <div className="info-value">{formatFecha(ev.fechaEvento || ev.fecha)}</div>
          </div>
        </div>
        <div className="detail-info-item">
          <span className="material-icons-round">schedule</span>
          <div>
            <div className="info-label">Horario</div>
            <div className="info-value">{ev.horaInicio} – {ev.horaFin}</div>
          </div>
        </div>
        <div className="detail-info-item">
          <span className="material-icons-round">location_on</span>
          <div>
            <div className="info-label">Ubicación</div>
            <div className="info-value">{ev.ubicacion}</div>
          </div>
        </div>
        <div className="detail-info-item">
          <span className="material-icons-round">group</span>
          <div>
            <div className="info-label">Inscritos</div>
            <div className="info-value">{inscritos.length} alumno{inscritos.length !== 1 ? 's' : ''}</div>
          </div>
        </div>
        {ev.cupos > 0 && (
          <div className="detail-info-item">
            <span className="material-icons-round">confirmation_number</span>
            <div>
              <div className="info-label">Cupos disponibles</div>
              <div className="info-value">{ev.cupos - inscritos.length} / {ev.cupos}</div>
            </div>
          </div>
        )}
        <div className="detail-info-item">
          <span className="material-icons-round">person</span>
          <div>
            <div className="info-label">Creado por</div>
            <div className="info-value">{ev.creadoPorNombre || '—'}</div>
          </div>
        </div>
      </div>

      {/* Descripción */}
      <div className="card" style={{ padding:24, marginBottom:20 }}>
        <h3 style={{ fontFamily:'var(--font-display)', fontSize:14, fontWeight:700, marginBottom:12, color:'var(--text-secondary)', textTransform:'uppercase', letterSpacing:1 }}>
          Descripción
        </h3>
        <p style={{ lineHeight:1.7, color:'var(--text-primary)', fontSize:14 }}>{ev.descripcion}</p>
      </div>

      {/* ✅ Alumnos inscritos desde Firestore con acciones */}
      <div className="card">
        <div style={{ padding:'18px 20px 12px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <h3 style={{ fontFamily:'var(--font-display)', fontSize:18, fontWeight:700 }}>Alumnos Inscritos</h3>
          <span className="badge green">{inscritos.length}</span>
        </div>

        {inscritos.length === 0 ? (
          <div className="empty-state">
            <span className="material-icons-round">person_off</span>
            <p>Aún no hay alumnos inscritos en este evento.</p>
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
                      {/* ✅ Botón confirmar asistencia */}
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
                        {/* ✅ Botón eliminar inscripción */}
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
