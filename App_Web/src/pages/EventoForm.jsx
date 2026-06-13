import { useState } from 'react';
import { useApp } from '../hooks/useApp.jsx';
import { CATEGORIAS, ESTADOS } from '../data/mockData.js';

// ── Helpers ───────────────────────────────────────────────────
const esURLValida = (url) => {
  if (!url || url.trim() === '') return true; // opcional
  try { new URL(url); return true; } catch { return false; }
};

const esHoraValida = (h) => /^([01]\d|2[0-3]):([0-5]\d)$/.test(h);

// Genera opciones de horas HH:MM cada 15 minutos
const HORAS = [];
for (let h = 0; h < 24; h++) {
  for (let m = 0; m < 60; m += 15) {
    HORAS.push(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`);
  }
}

export default function EventoForm() {
  const { navigate, crearEvento, editarEvento, eliminarEvento, selectedEvento, editMode } = useApp();

  const isEdit = editMode && selectedEvento;
  const ev     = selectedEvento || {};

  // ── Tipo de fecha: 'unica' | 'rango' ─────────────────────────
  const [tipoFecha, setTipoFecha] = useState(
    ev.fechaFin ? 'rango' : 'unica'
  );

  const [form, setForm] = useState({
    titulo:      ev.titulo      || '',
    descripcion: ev.descripcion || '',
    ubicacion:   ev.ubicacion   || '',
    categoria:   ev.categoria   || '',
    estado:      ev.estado      || 'EN_CURSO',
    fechaEvento: ev.fechaEvento || ev.fecha || '',
    fechaFin:    ev.fechaFin    || '',
    horaInicio:  ev.horaInicio  || '',
    horaFin:     ev.horaFin     || '',
    imagenURL:   ev.imagenURL   || ev.foto || '',
    cupos:       ev.cupos       || 0,
  });

  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k, v) => {
    setForm(p => ({ ...p, [k]: v }));
    setErrors(e => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const e = {};
    const hoy      = new Date().toISOString().split('T')[0];
    // Hora actual en formato HH:MM
    const ahora    = new Date();
    const horaActual = `${String(ahora.getHours()).padStart(2,'0')}:${String(ahora.getMinutes()).padStart(2,'0')}`;

    if (!form.titulo.trim())      e.titulo      = 'Campo requerido';
    if (!form.descripcion.trim()) e.descripcion = 'Campo requerido';
    if (!form.ubicacion.trim())   e.ubicacion   = 'Campo requerido';
    if (!form.categoria)          e.categoria   = 'Selecciona una categoría';
    if (!form.fechaEvento)        e.fechaEvento = 'Selecciona la fecha de inicio';
    // No permitir fechas pasadas (solo en modo crear)
    if (!isEdit && form.fechaEvento && form.fechaEvento < hoy)
                                  e.fechaEvento = 'La fecha no puede ser anterior a hoy';
    if (tipoFecha === 'rango' && !form.fechaFin)
                                  e.fechaFin    = 'Selecciona la fecha de finalización';
    if (tipoFecha === 'rango' && form.fechaFin && form.fechaFin < form.fechaEvento)
                                  e.fechaFin    = 'La fecha final debe ser posterior a la de inicio';
    if (!form.horaInicio)         e.horaInicio  = 'Selecciona la hora de inicio';
    if (!form.horaFin)            e.horaFin     = 'Selecciona la hora de finalización';
    // ✅ Si el evento es HOY, la hora de inicio debe ser mayor a la hora actual
    if (!isEdit && form.fechaEvento === hoy && form.horaInicio && form.horaInicio <= horaActual)
                                  e.horaInicio  = `La hora de inicio debe ser mayor a la hora actual (${horaActual})`;
    if (form.horaInicio && form.horaFin && form.horaFin <= form.horaInicio && tipoFecha === 'unica')
                                  e.horaFin     = 'La hora de fin debe ser posterior a la de inicio';
    if (form.imagenURL && !esURLValida(form.imagenURL))
                                  e.imagenURL   = 'Ingresa una URL válida (ej: https://...)';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const data = Object.fromEntries(
        Object.entries({
          ...form,
          // Si es fecha única limpiar fechaFin
          fechaFin: tipoFecha === 'rango' ? form.fechaFin : '',
          tipoFecha,
        }).filter(([_, v]) => v !== undefined && v !== null)
      );
      if (isEdit) {
        await editarEvento(selectedEvento.id, data);
      } else {
        await crearEvento(data);
      }
    } catch (err) {
      console.error('Error al guardar evento:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('¿Eliminar este evento? Esta acción no se puede deshacer.')) {
      setLoading(true);
      try { await eliminarEvento(selectedEvento.id); }
      finally { setLoading(false); }
    }
  };

  const err = (k) => errors[k] && (
    <span style={{ color:'var(--red-accent)', fontSize:12, marginTop:2 }}>{errors[k]}</span>
  );

  // Estilos para selector tipo fecha
  const btnTipoFecha = (tipo, label, icon) => (
    <div
      onClick={() => { setTipoFecha(tipo); set('fechaFin', ''); }}
      style={{
        display:'flex', alignItems:'center', gap:8,
        padding:'10px 16px', borderRadius:'var(--radius-md)', cursor:'pointer',
        border:`1px solid ${tipoFecha === tipo ? 'var(--green-primary)' : 'var(--border)'}`,
        background: tipoFecha === tipo ? 'var(--green-muted)' : 'var(--bg-elevated)',
        color: tipoFecha === tipo ? 'var(--green-primary)' : 'var(--text-secondary)',
        fontSize:13, fontWeight:500, transition:'all var(--transition)',
      }}
    >
      <span className="material-icons-round" style={{ fontSize:18 }}>{icon}</span>
      {label}
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate(isEdit ? 'detalle_evento' : 'eventos', isEdit ? { evento: selectedEvento } : {})}>
          <span className="material-icons-round">arrow_back</span>
        </button>
        <h1>{isEdit ? 'Editar Evento' : 'Crear Nuevo Evento'}</h1>
      </div>

      <div className="card form-card">
        <div style={{ display:'flex', alignItems:'center', gap:10, paddingBottom:24, borderBottom:'1px solid var(--border)', marginBottom:24 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:'var(--green-muted)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <span className="material-icons-round" style={{ color:'var(--green-primary)', fontSize:22 }}>event</span>
          </div>
          <div>
            <p style={{ fontFamily:'var(--font-display)', fontSize:16, fontWeight:700 }}>
              {isEdit ? 'Modificar evento existente' : 'Registrar nuevo evento'}
            </p>
            <p style={{ fontSize:12, color:'var(--text-muted)' }}>Los campos marcados con * son obligatorios</p>
          </div>
        </div>

        <div className="form-grid">
          {/* Título */}
          <div className="field span-2">
            <label>Título del Evento *</label>
            <input placeholder="Ej: Torneo de Fútbol UJAT 2025" value={form.titulo} onChange={e => set('titulo', e.target.value)} />
            {err('titulo')}
          </div>

          {/* Descripción */}
          <div className="field span-2">
            <label>Descripción *</label>
            <textarea placeholder="Describe el evento detalladamente..." value={form.descripcion} onChange={e => set('descripcion', e.target.value)} />
            {err('descripcion')}
          </div>

          {/* Ubicación */}
          <div className="field span-2">
            <label>Ubicación *</label>
            <input placeholder="Ej: Auditorio Central UJAT" value={form.ubicacion} onChange={e => set('ubicacion', e.target.value)} />
            {err('ubicacion')}
          </div>

          {/* Categoría */}
          <div className="field">
            <label>Categoría *</label>
            <select value={form.categoria} onChange={e => set('categoria', e.target.value)}>
              <option value="">Seleccionar categoría</option>
              {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            {err('categoria')}
          </div>

          {/* Estado */}
          <div className="field">
            <label>Estado</label>
            <select value={form.estado} onChange={e => set('estado', e.target.value)}>
              {ESTADOS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* ✅ Tipo de fecha */}
          <div className="field span-2">
            <label>Tipo de Fecha *</label>
            <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginTop:4 }}>
              {btnTipoFecha('unica', 'Fecha única (1 día)',        'today')}
              {btnTipoFecha('rango', 'Rango de fechas (varios días)', 'date_range')}
            </div>
          </div>

          {/* ✅ Fecha inicio */}
          <div className="field">
            <label>{tipoFecha === 'rango' ? 'Fecha de Inicio *' : 'Fecha del Evento *'}</label>
            <input type="date" value={form.fechaEvento}
              min={!isEdit ? new Date().toISOString().split('T')[0] : undefined}
              onChange={e => set('fechaEvento', e.target.value)} />
            {err('fechaEvento')}
          </div>

          {/* ✅ Fecha fin (solo si rango) */}
          {tipoFecha === 'rango' ? (
            <div className="field">
              <label>Fecha de Finalización *</label>
              <input type="date" value={form.fechaFin} min={form.fechaEvento || ''} onChange={e => set('fechaFin', e.target.value)} />
              {err('fechaFin')}
            </div>
          ) : (
            <div className="field">
              <label>Cupos (0 = sin límite)</label>
              <input type="number" min="0" value={form.cupos} onChange={e => set('cupos', parseInt(e.target.value) || 0)} />
            </div>
          )}

          {tipoFecha === 'rango' && (
            <div className="field">
              <label>Cupos (0 = sin límite)</label>
              <input type="number" min="0" value={form.cupos} onChange={e => set('cupos', parseInt(e.target.value) || 0)} />
            </div>
          )}

          {/* ✅ Hora inicio — select desplegable */}
          <div className="field">
            <label>Hora de Inicio *</label>
            <select value={form.horaInicio} onChange={e => set('horaInicio', e.target.value)}>
              <option value="">-- Seleccionar hora --</option>
              {HORAS.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
            {err('horaInicio')}
          </div>

          {/* ✅ Hora fin — select desplegable */}
          <div className="field">
            <label>Hora de Finalización *</label>
            <select value={form.horaFin} onChange={e => set('horaFin', e.target.value)}>
              <option value="">-- Seleccionar hora --</option>
              {HORAS.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
            {err('horaFin')}
          </div>

          {/* ✅ URL imagen con validación */}
          <div className="field span-2">
            <label>URL de Imagen (Opcional)</label>
            <input
              placeholder="https://ejemplo.com/imagen.jpg"
              value={form.imagenURL}
              onChange={e => set('imagenURL', e.target.value)}
              style={{ borderColor: form.imagenURL && !esURLValida(form.imagenURL) ? 'var(--red-accent)' : undefined }}
            />
            {err('imagenURL')}
            {/* Preview si la URL es válida */}
            {form.imagenURL && esURLValida(form.imagenURL) && (
              <div style={{ marginTop:8, display:'flex', alignItems:'center', gap:8 }}>
                <img
                  src={form.imagenURL}
                  alt="preview"
                  style={{ width:60, height:40, objectFit:'cover', borderRadius:6, border:'1px solid var(--border)' }}
                  onError={e => { e.target.style.display = 'none'; }}
                />
                <span style={{ fontSize:11, color:'var(--green-primary)' }}>✓ URL válida</span>
              </div>
            )}
          </div>
        </div>

        <div className="form-actions">
          <button className="btn-primary" onClick={handleSubmit} disabled={loading}>
            <span className="material-icons-round">{isEdit ? 'save' : 'add_circle'}</span>
            {loading ? 'Guardando...' : isEdit ? 'Actualizar Evento' : 'Crear Evento'}
          </button>
          <button className="btn-secondary" onClick={() => navigate(isEdit ? 'detalle_evento' : 'eventos', isEdit ? { evento: selectedEvento } : {})} disabled={loading}>
            Cancelar
          </button>
          {isEdit && (
            <button className="btn-danger" onClick={handleDelete} disabled={loading} style={{ marginLeft:'auto' }}>
              <span className="material-icons-round">delete</span>
              Eliminar Evento
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
