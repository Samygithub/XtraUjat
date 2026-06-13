import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useApp } from '../hooks/useApp.jsx';
import { estadoBadge, actividadIcon, formatFecha, formatFechaHora } from '../data/mockData.js';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'var(--bg-elevated)', border:'1px solid var(--border)', borderRadius:10, padding:'10px 14px', fontSize:13 }}>
      <p style={{ color:'var(--text-secondary)', marginBottom:6 }}>{label}</p>
      {payload.map(p => <p key={p.name} style={{ color:p.fill, fontWeight:600 }}>{p.name}: {p.value}</p>)}
    </div>
  );
};

const PIE_COLORS = ['#2dd36f','#4da8f5','#f5a623','#e05c5c'];

export default function Inicio() {
  const { eventos, users, actividades, notifs, navigate } = useApp();

  const proxEventos = eventos.filter(e => e.estado !== 'FINALIZADO' && e.estado !== 'CANCELADO').length;
  const proxActs    = actividades.filter(a => a.estado === 'EN_CURSO' || a.estado === 'PENDIENTE').length;
  const notifsPend  = notifs.filter(n => n.estado === 'PROGRAMADA').length;

  const barData = [
    { name:'Académico',     Eventos: eventos.filter(e=>e.categoria==='Académico').length,          Actividades: 0 },
    { name:'Deportivo',     Eventos: eventos.filter(e=>e.categoria==='Deportivo').length,          Actividades: 0 },
    { name:'Cultural',      Eventos: eventos.filter(e=>e.categoria==='Cultural').length,           Actividades: 0 },
    { name:'Taller',        Eventos: 0, Actividades: actividades.filter(a=>a.categoria==='Taller').length },
    { name:'Conferencia',   Eventos: 0, Actividades: actividades.filter(a=>a.categoria==='Conferencia').length },
    { name:'Curso',         Eventos: 0, Actividades: actividades.filter(a=>a.categoria==='Curso').length },
    { name:'Verano Cient.', Eventos: 0, Actividades: actividades.filter(a=>a.categoria==='Verano científico').length },
  ].filter(d => d.Eventos + d.Actividades > 0);

  const pieData = [
    { name:'En Curso',   value: eventos.filter(e=>e.estado==='EN_CURSO').length   + actividades.filter(a=>a.estado==='EN_CURSO').length },
    { name:'Pendiente',  value: eventos.filter(e=>e.estado==='PENDIENTE').length  + actividades.filter(a=>a.estado==='PENDIENTE').length },
    { name:'Finalizado', value: eventos.filter(e=>e.estado==='FINALIZADO').length + actividades.filter(a=>a.estado==='FINALIZADO').length },
    { name:'Cancelado',  value: eventos.filter(e=>e.estado==='CANCELADO').length  + actividades.filter(a=>a.estado==='CANCELADO').length },
  ].filter(d => d.value > 0);

  const recentEvs  = [...eventos].slice(0, 4);
  const recentActs = [...actividades].slice(0, 3);

  return (
    <div>
      {/* Stats */}
      <div className="stat-grid" style={{ gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))' }}>
        {[
          { label:'Usuarios Registrados',      val: users.filter(u => u.rol === 'usuario').length,   icon:'group',         col:'green', page:'usuarios' },
          { label:'Eventos Próximos',           val:proxEventos,    icon:'event',         col:'blue',  page:'eventos' },
          { label:'Actividades Próximas',       val:proxActs,       icon:'local_activity',col:'amber', page:'actividades' },
          { label:'Notificaciones Programadas', val:notifsPend,     icon:'schedule_send', col:'green', page:'notificaciones' },
        ].map(s => (
          <div key={s.label} className="card stat-card" style={{ cursor:'pointer' }} onClick={() => navigate(s.page)}>
            <div className="stat-info">
              <div className="stat-label">{s.label}</div>
              <div className="stat-value">{s.val}</div>
            </div>
            <div className={`stat-icon ${s.col}`}>
              <span className="material-icons-round">{s.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:16, marginBottom:20 }}>
        <div className="card chart-card" style={{ marginBottom:0 }}>
          <h3>Comparativa: Eventos vs. Actividades por Categoría</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={barData} margin={{ top:4, right:10, left:-10, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill:'var(--text-secondary)', fontSize:11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill:'var(--text-muted)', fontSize:11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill:'rgba(255,255,255,0.04)' }} />
              <Legend wrapperStyle={{ fontSize:12, color:'var(--text-secondary)', paddingTop:10 }} />
              <Bar dataKey="Eventos"     fill="#4da8f5" radius={[5,5,0,0]} />
              <Bar dataKey="Actividades" fill="#f5a623" radius={[5,5,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card chart-card" style={{ marginBottom:0 }}>
          <h3>Estado General</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v,n) => [v,n]} contentStyle={{ background:'var(--bg-elevated)', border:'1px solid var(--border)', borderRadius:10, fontSize:13 }} />
              <Legend wrapperStyle={{ fontSize:12, color:'var(--text-secondary)', paddingTop:8 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tables */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
        <div className="card">
          <div style={{ padding:'16px 20px 10px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <h2 style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700 }}>Eventos Recientes</h2>
            <button onClick={() => navigate('eventos')} style={{ background:'none', border:'none', color:'var(--green-primary)', cursor:'pointer', fontSize:12, fontWeight:500, display:'flex', alignItems:'center', gap:4 }}>
              Ver todos <span className="material-icons-round" style={{ fontSize:14 }}>arrow_forward</span>
            </button>
          </div>
          {recentEvs.length === 0 ? (
            <div className="empty-state" style={{ padding:'32px 20px' }}>
              <span className="material-icons-round">event_busy</span>
              <p style={{ fontSize:13 }}>Sin eventos registrados</p>
            </div>
          ) : (
            <table className="event-table">
              <thead><tr><th>Evento</th><th>Estado</th><th>Fecha</th></tr></thead>
              <tbody>
                {recentEvs.map(ev => (
                  <tr key={ev.id} style={{ cursor:'pointer' }} onClick={() => navigate('detalle_evento', { evento:ev })}>
                    <td style={{ fontWeight:500, fontSize:13 }}>{ev.titulo}</td>
                    <td><span className={`badge ${estadoBadge(ev.estado)}`} style={{ fontSize:11 }}>{ev.estado}</span></td>
                    <td style={{ color:'var(--text-secondary)', fontSize:12, whiteSpace:'nowrap' }}>
                      {formatFecha(ev.fechaEvento || ev.fecha)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <div style={{ padding:'16px 20px 10px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <h2 style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700 }}>Actividades Recientes</h2>
            <button onClick={() => navigate('actividades')} style={{ background:'none', border:'none', color:'var(--green-primary)', cursor:'pointer', fontSize:12, fontWeight:500, display:'flex', alignItems:'center', gap:4 }}>
              Ver todas <span className="material-icons-round" style={{ fontSize:14 }}>arrow_forward</span>
            </button>
          </div>
          {recentActs.length === 0 ? (
            <div className="empty-state" style={{ padding:'32px 20px' }}>
              <span className="material-icons-round">local_activity</span>
              <p style={{ fontSize:13 }}>Sin actividades registradas</p>
            </div>
          ) : (
            recentActs.map(a => (
              <div key={a.id} className="user-row" style={{ cursor:'pointer' }} onClick={() => navigate('detalle_actividad', { actividad:a })}>
                <div className="event-icon-wrap" style={{ color:'var(--amber)' }}>
                  <span className="material-icons-round">{actividadIcon(a.categoria)}</span>
                </div>
                <div className="user-info">
                  <div className="user-name" style={{ fontSize:13 }}>{a.titulo}</div>
                  <div className="user-sub">{a.categoria} · {formatFecha(a.fechaActividad || a.fecha)}</div>
                </div>
                <span className={`badge ${estadoBadge(a.estado)}`} style={{ fontSize:11 }}>{a.estado}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
