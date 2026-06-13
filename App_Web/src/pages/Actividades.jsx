import { useState, useEffect } from 'react';
import { useApp } from '../hooks/useApp.jsx';
import { actividadIcon, actividadColor, estadoBadge, formatFecha } from '../data/mockData.js';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase.js';

// ✅ Calcula el estado real basado en fecha+hora — versión corregida
function calcularEstado(a) {
  const estadoOriginal = (a.estado || '').toUpperCase();

  if (estadoOriginal === 'CANCELADO')  return 'CANCELADO';
  if (estadoOriginal === 'FINALIZADO') return 'FINALIZADO';

  const now = new Date();

  const fechaFinStr = (a.fechaFin && a.fechaFin.trim())
    ? a.fechaFin.trim()
    : ((a.fechaActividad || a.fecha || '').trim());

  if (!fechaFinStr) return estadoOriginal || 'EN_CURSO';

  // ✅ Parsear como LOCAL (no UTC)
  const [anio, mes, dia] = fechaFinStr.split('-').map(Number);
  const horaFin = (a.horaFin || '23:59').trim();
  const [hh, mm] = horaFin.split(':').map(Number);

  const fechaFinLocal = new Date(anio, mes - 1, dia, hh, mm, 0, 0);

  // Si ya pasó la fecha+horaFin → FINALIZADO
  if (now > fechaFinLocal) return 'FINALIZADO';

  // Si termina hoy pero aún no ha llegado la horaFin → EN_CURSO
  return estadoOriginal || 'EN_CURSO';
}

// ✅ Actualiza el estado en Firestore si ya finalizó
async function sincronizarEstadoFirestore(a) {
  const estadoReal    = calcularEstado(a);
  const estadoActual  = (a.estado || '').toUpperCase();

  if (estadoReal === 'FINALIZADO' && estadoActual !== 'FINALIZADO') {
    try {
      await updateDoc(doc(db, 'actividades', a.id), { estado: 'FINALIZADO' });
    } catch (_) {}
  }
}

const FILTERS = ['Todos','Taller','Conferencia','Curso','Asesorías','Verano científico','Otro'];
const filterIcon = (f) => ({
  Todos:'apps', Taller:'construction', Conferencia:'record_voice_over',
  Curso:'menu_book', Asesorías:'support_agent', 'Verano científico':'science', Otro:'category',
}[f] || 'apps');

const COL_VAR = { green:'var(--green-primary)', blue:'var(--blue-accent)', amber:'var(--amber)', teal:'#4db8d4', purple:'#b57bee', '':'var(--text-muted)' };

export default function Actividades() {
  const { actividades, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Todos');

  // ✅ Sincronizar estado a Firestore cuando una actividad haya finalizado
  useEffect(() => {
    if (!actividades?.length) return;
    actividades.forEach(a => sincronizarEstadoFirestore(a));
  }, [actividades]);

  const filtered = actividades.filter(a => {
    const matchF = filter === 'Todos' || a.categoria === filter;
    const q      = search.toLowerCase();
    const matchS = !q || (a.titulo||'').toLowerCase().includes(q) ||
                         (a.ubicacion||'').toLowerCase().includes(q) ||
                         (a.categoria||'').toLowerCase().includes(q);
    return matchF && matchS;
  });

  return (
    <div>
      <div style={{ display:'flex', gap:12, marginBottom:0 }}>
        <div className="search-bar">
          <span className="material-icons-round">search</span>
          <input placeholder="Buscar actividades próximas..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button className="btn-primary" onClick={() => navigate('crear_actividad')}>
          <span className="material-icons-round">add</span>Nueva Actividad
        </button>
      </div>

      <div className="filter-chips">
        {FILTERS.map(f => (
          <div key={f} className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            <span className="material-icons-round">{filterIcon(f)}</span>{f}
          </div>
        ))}
      </div>

      <div className="card" style={{ overflow:'hidden' }}>
        <div style={{ padding:'18px 20px 12px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <h2 style={{ fontFamily:'var(--font-display)', fontSize:18, fontWeight:700 }}>Gestión de Actividades</h2>
          <span style={{ fontSize:13, color:'var(--text-muted)' }}>{filtered.length} actividad{filtered.length !== 1 ? 'es' : ''}</span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <span className="material-icons-round">event_busy</span>
            <p>No se encontraron actividades</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="event-table">
              <colgroup>
                <col className="col-icon" /><col className="col-title" /><col className="col-cat" />
                <col className="col-estado" /><col className="col-fecha" /><col className="col-horario" />
                <col className="col-ubi" /><col className="col-ins" /><col className="col-actions" />
              </colgroup>
              <thead>
                <tr>
                  <th></th><th>Título</th><th>Categoría</th><th>Estado</th>
                  <th>Fecha</th><th>Horario</th><th>Ubicación</th>
                  <th style={{ textAlign:'center' }}>Insc.</th>
                  <th style={{ textAlign:'center' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(a => {
                  const col = actividadColor(a.categoria);
                  // ✅ Estado calculado en tiempo real por fecha+hora
                  const estadoReal = calcularEstado(a);
                  return (
                    <tr key={a.id}>
                      <td>
                        <div className="event-icon-wrap" style={{ color: COL_VAR[col] }}>
                          <span className="material-icons-round">{actividadIcon(a.categoria)}</span>
                        </div>
                      </td>
                      <td style={{ fontWeight:500 }}>{a.titulo}</td>
                      <td><span className={`badge ${col}`}>{a.categoria}</span></td>
                      <td><span className={`badge ${estadoBadge(estadoReal)}`}>{estadoReal}</span></td>
                      <td style={{ color:'var(--text-secondary)' }}>{formatFecha(a.fechaActividad || a.fecha)}</td>
                      <td style={{ color:'var(--text-secondary)' }}>{a.horaInicio} – {a.horaFin}</td>
                      <td style={{ color:'var(--text-secondary)' }}>{a.ubicacion}</td>
                      <td style={{ color:'var(--text-secondary)', textAlign:'center' }}>{a.inscritosCount ?? 0}</td>
                      <td className="td-actions">
                        <div style={{ display:'flex', gap:6, justifyContent:'center' }}>
                          <button className="action-btn" title="Editar" onClick={() => navigate('editar_actividad', { actividad:a, edit:true })}>
                            <span className="material-icons-round">edit</span>
                          </button>
                          <button className="action-btn" title="Ver detalle" onClick={() => navigate('detalle_actividad', { actividad:a })}>
                            <span className="material-icons-round">visibility</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
