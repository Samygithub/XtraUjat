import { useState, useEffect } from 'react';
import { useApp } from '../hooks/useApp.jsx';
import { categoryIcon, categoryColor, estadoBadge, formatFecha } from '../data/mockData.js';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase.js';

// ✅ Calcula el estado real basado en fecha+hora — versión corregida
function calcularEstado(ev) {
  const estadoOriginal = (ev.estado || '').toUpperCase();

  // Respetar siempre estos estados del admin
  if (estadoOriginal === 'CANCELADO')  return 'CANCELADO';
  if (estadoOriginal === 'FINALIZADO') return 'FINALIZADO';

  const now = new Date();

  // Fecha de fin: si es rango usar fechaFin, si no usar fechaEvento
  const fechaFinStr = (ev.fechaFin && ev.fechaFin.trim())
    ? ev.fechaFin.trim()
    : ((ev.fechaEvento || ev.fecha || '').trim());

  if (!fechaFinStr) return estadoOriginal || 'EN_CURSO';

  // ✅ Parsear la fecha como LOCAL (no UTC) usando año/mes/día separados
  // new Date('2025-05-27') → UTC, new Date(2025, 4, 27) → local
  const [anio, mes, dia] = fechaFinStr.split('-').map(Number);
  const horaFin = (ev.horaFin || '23:59').trim();
  const [hh, mm] = horaFin.split(':').map(Number);

  // Construir fecha de fin en hora LOCAL del navegador
  const fechaFinLocal = new Date(anio, mes - 1, dia, hh, mm, 0, 0);

  // ✅ Lógica correcta:
  // Si ya pasó la fecha+horaFin → FINALIZADO
  if (now > fechaFinLocal) return 'FINALIZADO';

  // ✅ Si hoy es el día de fin pero AÚN no ha llegado la horaFin → EN_CURSO
  // (cubre el caso: "termina hoy pero todavía no es la hora")
  return estadoOriginal || 'EN_CURSO';
}

// ✅ Actualiza el estado en Firestore si ya finalizó
async function sincronizarEstadoFirestore(ev) {
  const estadoReal = calcularEstado(ev);
  const estadoActual = (ev.estado || '').toUpperCase();

  // Solo actualizar si cambió a FINALIZADO y no estaba ya así
  if (estadoReal === 'FINALIZADO' && estadoActual !== 'FINALIZADO') {
    try {
      await updateDoc(doc(db, 'eventos', ev.id), { estado: 'FINALIZADO' });
    } catch (_) {}
  }
}

const FILTERS = ['Todos', 'Académico', 'Deportivo', 'Social', 'Cultural', 'Otro'];

const filterIcon = (f) => ({
  Todos:'apps', Académico:'school', Deportivo:'sports_soccer',
  Social:'people', Cultural:'palette', Otro:'category',
}[f]);

const COL_VAR = { green:'var(--green-primary)', blue:'var(--blue-accent)', amber:'var(--amber)', teal:'#4db8d4', '':'var(--text-muted)' };

export default function Eventos() {
  const { eventos, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Todos');

  // ✅ Sincronizar estado a Firestore cuando un evento haya finalizado
  useEffect(() => {
    if (!eventos?.length) return;
    eventos.forEach(ev => sincronizarEstadoFirestore(ev));
  }, [eventos]);

  const filtered = eventos.filter(ev => {
    const matchF = filter === 'Todos' || ev.categoria === filter;
    const q      = search.toLowerCase();
    const matchS = !q || (ev.titulo||'').toLowerCase().includes(q) ||
                         (ev.ubicacion||'').toLowerCase().includes(q) ||
                         (ev.categoria||'').toLowerCase().includes(q);
    return matchF && matchS;
  });

  return (
    <div>
      <div style={{ display:'flex', gap:12, marginBottom:0 }}>
        <div className="search-bar">
          <span className="material-icons-round">search</span>
          <input placeholder="Buscar eventos próximos..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button className="btn-primary" onClick={() => navigate('crear_evento')}>
          <span className="material-icons-round">add</span>Nuevo Evento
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
          <h2 style={{ fontFamily:'var(--font-display)', fontSize:18, fontWeight:700 }}>Gestión de Eventos</h2>
          <span style={{ fontSize:13, color:'var(--text-muted)' }}>{filtered.length} evento{filtered.length !== 1 ? 's' : ''}</span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <span className="material-icons-round">event_busy</span>
            <p>No se encontraron eventos</p>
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
                {filtered.map(ev => {
                  const col = categoryColor(ev.categoria);
                  // ✅ Estado calculado en tiempo real por fecha+hora
                  const estadoReal = calcularEstado(ev);
                  return (
                    <tr key={ev.id}>
                      <td>
                        <div className="event-icon-wrap" style={{ color: COL_VAR[col] }}>
                          <span className="material-icons-round">{categoryIcon(ev.categoria)}</span>
                        </div>
                      </td>
                      <td style={{ fontWeight:500 }}>{ev.titulo}</td>
                      <td><span className={`badge ${col}`}>{ev.categoria}</span></td>
                      <td><span className={`badge ${estadoBadge(estadoReal)}`}>{estadoReal}</span></td>
                      <td style={{ color:'var(--text-secondary)' }}>{formatFecha(ev.fechaEvento || ev.fecha)}</td>
                      <td style={{ color:'var(--text-secondary)' }}>{ev.horaInicio} – {ev.horaFin}</td>
                      <td style={{ color:'var(--text-secondary)' }}>{ev.ubicacion}</td>
                      <td style={{ color:'var(--text-secondary)', textAlign:'center' }}>{ev.inscritosCount ?? 0}</td>
                      <td className="td-actions">
                        <div style={{ display:'flex', gap:6, justifyContent:'center' }}>
                          <button className="action-btn" title="Editar" onClick={() => navigate('editar_evento', { evento:ev, edit:true })}>
                            <span className="material-icons-round">edit</span>
                          </button>
                          <button className="action-btn" title="Ver detalle" onClick={() => navigate('detalle_evento', { evento:ev })}>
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
