import { useState } from 'react';
import { useApp } from '../hooks/useApp.jsx';
import { estadoBadge, notifDestinatarioIcon, formatFecha, formatFechaHora } from '../data/mockData.js';
import { eliminarNotificacion } from '../services/notificacionesService.js';

const FILTERS_NOTIF = ['Todos','Todos estudiantes','Participantes de eventos','Organizadores','Usuario específico','Otro'];

const filterIcon = (f) => ({
  'Todos':                    'apps',
  'Todos estudiantes':        'groups',
  'Participantes de eventos': 'event_seat',
  'Organizadores':            'manage_accounts',
  'Usuario específico':       'person',
  'Otro':                     'more_horiz',
}[f] || 'apps');

export default function Notificaciones() {
  const { notifs, navigate } = useApp();
  const [search, setSearch]  = useState('');
  const [filter, setFilter]  = useState('Todos');

  const filtered = notifs.filter(n => {
    const matchF = filter === 'Todos' || n.destinatario === filter;
    const q      = search.toLowerCase();
    const matchS = !q || n.titulo.toLowerCase().includes(q) || n.mensaje.toLowerCase().includes(q) || n.destinatario.toLowerCase().includes(q);
    return matchF && matchS;
  });

  return (
    <div>
      <div style={{ display:'flex', gap:12, marginBottom:0 }}>
        <div className="search-bar">
          <span className="material-icons-round">search</span>
          <input
            placeholder="Buscar notificaciones..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="btn-primary" onClick={() => navigate('crear_notif')}>
          <span className="material-icons-round">add</span>
          Nueva Notificación
        </button>
      </div>

      {/* Filter Chips */}
      <div className="filter-chips">
        {FILTERS_NOTIF.map(f => (
          <div key={f} className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            <span className="material-icons-round">{filterIcon(f)}</span>
            {f}
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="card" style={{ overflow:'hidden' }}>
        <div style={{ padding:'18px 20px 12px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <h2 style={{ fontFamily:'var(--font-display)', fontSize:18, fontWeight:700 }}>Gestión de Notificaciones</h2>
          <span style={{ fontSize:13, color:'var(--text-muted)' }}>{filtered.length} notificación{filtered.length !== 1 ? 'es' : ''}</span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <span className="material-icons-round">notifications_off</span>
            <p>No se encontraron notificaciones</p>
          </div>
        ) : (
          <div className="table-wrapper">
          <table className="event-table">
            <colgroup>
              <col className="col-icon" />
              <col className="col-title" />
              <col style={{ width:'22%' }} />
              <col className="col-estado" />
              <col style={{ width:'130px' }} />
              <col className="col-fecha" />
              <col className="col-actions" />
            </colgroup>
            <thead>
              <tr>
                <th></th>
                <th>Título</th>
                <th>Destinatario</th>
                <th>Estado</th>
                <th>Programación</th>
                <th>Fecha</th>
                <th style={{ textAlign:'center' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(n => (
                <tr key={n.id}>
                  <td>
                    <div className="event-icon-wrap" style={{ color:'var(--blue-accent)' }}>
                      <span className="material-icons-round">{notifDestinatarioIcon(n.destinatario)}</span>
                    </div>
                  </td>
                  <td style={{ fontWeight:500 }}>{n.titulo}</td>
                  <td>
                    <span className="badge blue" style={{ gap:4, fontSize:12 }}>
                      <span className="material-icons-round" style={{ fontSize:12 }}>{notifDestinatarioIcon(n.destinatario)}</span>
                      {n.destinatario}
                    </span>
                  </td>
                  <td><span className={`badge ${estadoBadge(n.estado)}`}>{n.estado}</span></td>
                  <td style={{ color:'var(--text-secondary)', fontSize:13 }}>
                    {n.programacion === 'Inmediatamente'
                      ? <span style={{ display:'flex', alignItems:'center', gap:4 }}><span className="material-icons-round" style={{ fontSize:14 }}>flash_on</span>Inmediato</span>
                      : formatFechaHora(n.fechaProgramada || n.programacion)
                    }
                  </td>
                  <td style={{ color:'var(--text-secondary)' }}>{formatFecha(n.fechaCreacion || n.fecha)}</td>
                  <td className="td-actions">
                    <div style={{ display:'flex', gap:6, justifyContent:'center' }}>
                      <button className="action-btn" title="Editar" onClick={() => navigate('editar_notif', { notif:n, edit:true })}>
                        <span className="material-icons-round">edit</span>
                      </button>
                      <button className="action-btn" title="Ver detalle" onClick={() => navigate('detalle_notif', { notif:n })}>
                        <span className="material-icons-round">visibility</span>
                      </button>
                      {/* ✅ Botón eliminar notificación */}
                      <button
                        className="action-btn danger"
                        title="Eliminar notificación"
                        onClick={async () => {
                          if (window.confirm('¿Eliminar esta notificación?')) {
                            await eliminarNotificacion(n.id);
                          }
                        }}
                      >
                        <span className="material-icons-round">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>

      {/* Stats strip */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12, marginTop:20 }}>
        {[
          { label:'Total enviadas',    val: notifs.filter(n=>n.estado==='ENVIADA').length,     icon:'send',              col:'green' },
          { label:'Programadas',       val: notifs.filter(n=>n.estado==='PROGRAMADA').length,  icon:'schedule_send',     col:'blue'  },
          { label:'Total registradas', val: notifs.length,                                      icon:'notifications',     col:'amber' },
        ].map(s => (
          <div key={s.label} className="card stat-card" style={{ padding:'16px 20px' }}>
            <div className="stat-info">
              <div className="stat-label">{s.label}</div>
              <div className="stat-value" style={{ fontSize:32 }}>{s.val}</div>
            </div>
            <div className={`stat-icon ${s.col}`}>
              <span className="material-icons-round">{s.icon}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
