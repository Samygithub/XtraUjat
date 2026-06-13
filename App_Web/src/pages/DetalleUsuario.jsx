import { useApp } from '../hooks/useApp.jsx';
import { estadoBadge, categoryIcon, actividadIcon } from '../data/mockData.js';

export default function DetalleUsuario() {
  const { selectedUser: u, eventos, actividades, navigate } = useApp();

  if (!u) return (
    <div className="empty-state">
      <span className="material-icons-round">person_off</span>
      <p>No se seleccionó ningún usuario.</p>
    </div>
  );

  const eventosActivos  = eventos.filter(ev => ev.inscritos.includes(u.id) && (ev.estado === 'EN_CURSO' || ev.estado === 'PENDIENTE'));
  const eventosHist     = eventos.filter(ev => ev.inscritos.includes(u.id));
  const actsActivas     = actividades.filter(a  => a.inscritos.includes(u.id) && (a.estado === 'EN_CURSO' || a.estado === 'PENDIENTE'));

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('usuarios')}>
          <span className="material-icons-round">arrow_back</span>
        </button>
        <h1>Perfil de Usuario</h1>
      </div>

      {/* Profile Hero */}
      <div className="card profile-hero" style={{ marginBottom:20 }}>
        <div className="profile-avatar-large">{u.nombre[0]}</div>
        <div className="profile-meta">
          <h2>{u.nombre}</h2>
          <p style={{ marginBottom:6 }}>
            <span className="material-icons-round" style={{ fontSize:14, verticalAlign:'middle', marginRight:4 }}>badge</span>
            Matrícula: {u.matricula}
          </p>
          <p>
            <span className="material-icons-round" style={{ fontSize:14, verticalAlign:'middle', marginRight:4 }}>mail</span>
            {u.email}
          </p>
        </div>
        <div style={{ marginLeft:'auto', display:'flex', flexDirection:'column', alignItems:'flex-end', gap:8 }}>
          <span className="badge green" style={{ fontSize:13, padding:'6px 14px' }}>Rol: usuario</span>
          <div style={{ display:'flex', gap:16, marginTop:8 }}>
            {[
              { label:'Eventos', val: eventosHist.length,  icon:'event' },
              { label:'Actividades', val: actsActivas.length, icon:'local_activity' },
            ].map(s => (
              <div key={s.label} style={{ textAlign:'center' }}>
                <div style={{ fontFamily:'var(--font-display)', fontSize:22, fontWeight:700, color:'var(--green-primary)' }}>{s.val}</div>
                <div style={{ fontSize:11, color:'var(--text-muted)' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20, marginBottom:20 }}>
        {/* Eventos activos */}
        <div className="card">
          <div style={{ padding:'18px 20px 12px', borderBottom:'1px solid var(--border)' }}>
            <h3 style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700 }}>Eventos en Curso</h3>
            <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>Inscrito y activos</p>
          </div>
          {eventosActivos.length === 0 ? (
            <div className="empty-state" style={{ padding:'32px 20px' }}>
              <span className="material-icons-round">event_busy</span>
              <p style={{ fontSize:13 }}>Sin eventos activos</p>
            </div>
          ) : (
            eventosActivos.map(ev => (
              <div key={ev.id} className="user-row" onClick={() => navigate('detalle_evento', { evento:ev })}>
                <div className="event-icon-wrap" style={{ color:'var(--green-primary)' }}>
                  <span className="material-icons-round">{categoryIcon(ev.categoria)}</span>
                </div>
                <div className="user-info">
                  <div className="user-name" style={{ fontSize:13 }}>{ev.titulo}</div>
                  <div className="user-sub">{ev.fecha} · {ev.horaInicio}–{ev.horaFin}</div>
                </div>
                <span className={`badge ${estadoBadge(ev.estado)}`} style={{ fontSize:11 }}>{ev.estado}</span>
              </div>
            ))
          )}
        </div>

        {/* Actividades activas */}
        <div className="card">
          <div style={{ padding:'18px 20px 12px', borderBottom:'1px solid var(--border)' }}>
            <h3 style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700 }}>Actividades en Curso</h3>
            <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>Inscrito y activas</p>
          </div>
          {actsActivas.length === 0 ? (
            <div className="empty-state" style={{ padding:'32px 20px' }}>
              <span className="material-icons-round">local_activity</span>
              <p style={{ fontSize:13 }}>Sin actividades activas</p>
            </div>
          ) : (
            actsActivas.map(a => (
              <div key={a.id} className="user-row" onClick={() => navigate('detalle_actividad', { actividad:a })}>
                <div className="event-icon-wrap" style={{ color:'var(--blue-accent)' }}>
                  <span className="material-icons-round">{actividadIcon(a.categoria)}</span>
                </div>
                <div className="user-info">
                  <div className="user-name" style={{ fontSize:13 }}>{a.titulo}</div>
                  <div className="user-sub">{a.fecha} · {a.categoria}</div>
                </div>
                <span className={`badge ${estadoBadge(a.estado)}`} style={{ fontSize:11 }}>{a.estado}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Historial de eventos */}
      <div className="card">
        <div style={{ padding:'18px 20px 12px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div>
            <h3 style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700 }}>Historial de Participaciones</h3>
            <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>Todos los eventos en que participó</p>
          </div>
          <span className="badge amber">{eventosHist.length}</span>
        </div>
        {eventosHist.length === 0 ? (
          <div className="empty-state">
            <span className="material-icons-round">history</span>
            <p style={{ fontSize:13 }}>Sin historial</p>
          </div>
        ) : (
          eventosHist.map(ev => (
            <div key={ev.id} className="user-row" onClick={() => navigate('detalle_evento', { evento:ev })}>
              <div className="event-icon-wrap">
                <span className="material-icons-round" style={{ color:'var(--text-muted)' }}>{categoryIcon(ev.categoria)}</span>
              </div>
              <div className="user-info">
                <div className="user-name" style={{ fontSize:13 }}>{ev.titulo}</div>
                <div className="user-sub">{ev.fecha} · {ev.categoria}</div>
              </div>
              <span className={`badge ${estadoBadge(ev.estado)}`} style={{ fontSize:11 }}>{ev.estado}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
