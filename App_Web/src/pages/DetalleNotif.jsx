import { useApp } from '../hooks/useApp.jsx';
import { estadoBadge, notifDestinatarioIcon } from '../data/mockData.js';

export default function DetalleNotif() {
  const { selectedNotif: n, navigate } = useApp();

  if (!n) return (
    <div className="empty-state">
      <span className="material-icons-round">notifications_off</span>
      <p>No se seleccionó ninguna notificación.</p>
    </div>
  );

  const isProgramada = n.estado === 'PROGRAMADA';

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('notificaciones')}>
          <span className="material-icons-round">arrow_back</span>
        </button>
        <h1 style={{ flex:1 }} className="truncate">{n.titulo}</h1>
        <button className="btn-primary" onClick={() => navigate('editar_notif', { notif:n, edit:true })}>
          <span className="material-icons-round">edit</span>
          Editar
        </button>
      </div>

      {/* Status hero card */}
      <div className="card" style={{ padding:28, marginBottom:20, display:'flex', alignItems:'center', gap:24, flexWrap:'wrap' }}>
        <div style={{
          width:72, height:72, borderRadius:20,
          background: isProgramada ? 'rgba(77,168,245,0.15)' : 'rgba(45,211,111,0.15)',
          display:'flex', alignItems:'center', justifyContent:'center',
          flexShrink:0,
        }}>
          <span className="material-icons-round" style={{ fontSize:36, color: isProgramada ? 'var(--blue-accent)' : 'var(--green-primary)' }}>
            {isProgramada ? 'schedule_send' : 'mark_email_read'}
          </span>
        </div>
        <div style={{ flex:1, minWidth:200 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:6, flexWrap:'wrap' }}>
            <h2 style={{ fontFamily:'var(--font-display)', fontSize:22, fontWeight:700 }}>{n.titulo}</h2>
            <span className={`badge ${estadoBadge(n.estado)}`} style={{ fontSize:13, padding:'4px 12px' }}>{n.estado}</span>
          </div>
          <p style={{ fontSize:13, color:'var(--text-muted)' }}>Registrada el {n.fecha}</p>
        </div>
      </div>

      {/* Info grid */}
      <div className="detail-grid" style={{ marginBottom:20 }}>
        <div className="detail-info-item">
          <span className="material-icons-round">{notifDestinatarioIcon(n.destinatario)}</span>
          <div>
            <div className="info-label">Destinatario</div>
            <div className="info-value">{n.destinatario}</div>
          </div>
        </div>
        <div className="detail-info-item">
          <span className="material-icons-round">{n.programacion === 'Inmediatamente' ? 'flash_on' : 'schedule'}</span>
          <div>
            <div className="info-label">Programación</div>
            <div className="info-value">{n.programacion}</div>
          </div>
        </div>
        <div className="detail-info-item">
          <span className="material-icons-round">calendar_today</span>
          <div>
            <div className="info-label">Fecha de registro</div>
            <div className="info-value">{n.fecha}</div>
          </div>
        </div>
        <div className="detail-info-item">
          <span className="material-icons-round">flag</span>
          <div>
            <div className="info-label">Estado</div>
            <div className="info-value">
              <span className={`badge ${estadoBadge(n.estado)}`}>{n.estado}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Message */}
      <div className="card" style={{ padding:28 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}>
          <span className="material-icons-round" style={{ color:'var(--green-primary)' }}>message</span>
          <h3 style={{ fontFamily:'var(--font-display)', fontSize:16, fontWeight:700 }}>Contenido del Mensaje</h3>
        </div>
        <div style={{
          background:'var(--bg-elevated)',
          border:'1px solid var(--border)',
          borderRadius:'var(--radius-md)',
          padding:'20px 24px',
          lineHeight:1.8,
          color:'var(--text-primary)',
          fontSize:14,
          fontStyle:'normal',
          position:'relative',
        }}>
          <span className="material-icons-round" style={{ position:'absolute', top:16, right:16, color:'var(--text-muted)', fontSize:20 }}>format_quote</span>
          {n.mensaje}
        </div>

        <div style={{ display:'flex', gap:12, marginTop:24, flexWrap:'wrap' }}>
          <button className="btn-primary" onClick={() => navigate('editar_notif', { notif:n, edit:true })}>
            <span className="material-icons-round">edit</span>
            Editar Notificación
          </button>
          {isProgramada && (
            <button className="btn-secondary">
              <span className="material-icons-round">send</span>
              Enviar Ahora
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
