import { useState } from 'react';
import { useApp } from '../hooks/useApp.jsx';
import { CATEGORIAS_ACTIVIDAD, ESTADOS } from '../data/mockData.js';

// ── Helpers ───────────────────────────────────────────────────
const esURLValida = (url) => {
  if (!url || url.trim() === '') return true;
  try { new URL(url); return true; } catch { return false; }
};

// Genera opciones de horas HH:MM cada 15 minutos
const HORAS = [];
for (let h = 0; h < 24; h++) {
  for (let m = 0; m < 60; m += 15) {
    HORAS.push(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`);
  }
}

export default function ActividadForm() {
  const { navigate, crearActividad, editarActividad, eliminarActividad, selectedActividad, editMode } = useApp();

  const isEdit = editMode && selectedActividad;
  const ac     = selectedActividad || {};

  // ── Tipo de fecha: 'unica' | 'rango' ─────────────────────────
  const [tipoFecha, setTipoFecha] = useState(
    ac.fechaFin ? 'rango' : 'unica'
  );

  const [form, setForm] = useState({
    titulo:         ac.titulo         || '',
    descripcion:    ac.descripcion    || '',
    ubicacion:      ac.ubicacion      || '',
    categoria:      ac.categoria      || '',
    estado:         ac.estado         || 'EN_CURSO',
    fechaActividad: ac.fechaActividad || ac.fecha || '',
    fechaFin:       ac.fechaFin       || '',
    horaInicio:     ac.horaInicio     || '',
    horaFin:        ac.horaFin        || '',
    imagenURL:      ac.imagenURL      || ac.foto || '',
    cupos:          ac.cupos          || 0,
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
    const ahora    = new Date();
    const horaActual = `${String(ahora.getHours()).padStart(2,'0')}:${String(ahora.getMinutes()).padStart(2,'0')}`;

    if (!form.titulo.trim())         e.titulo         = 'Campo requerido';
    if (!form.descripcion.trim())    e.descripcion    = 'Campo requerido';
    if (!form.ubicacion.trim())      e.ubicacion      = 'Campo requerido';
    if (!form.categoria)             e.categoria      = 'Selecciona una categoría';
    if (!form.fechaActividad)        e.fechaActividad = 'Selecciona la fecha de inicio';
    // No permitir fechas pasadas en modo crear
    if (!isEdit && form.fechaActividad && form.fechaActividad < hoy)
                                     e.fechaActividad = 'La fecha no puede ser anterior a hoy';
    if (tipoFecha === 'rango' && !form.fechaFin)
                                     e.fechaFin       = 'Selecciona la fecha de finalización';
    if (tipoFecha === 'rango' && form.fechaFin && form.fechaFin < form.fechaActividad)
                                     e.fechaFin       = 'La fecha final debe ser posterior a la de inicio';
    if (!form.horaInicio)            e.horaInicio     = 'Selecciona la hora de inicio';
    if (!form.horaFin)               e.horaFin        = 'Selecciona la hora de finalización';
    // ✅ Si la actividad es HOY, la hora de inicio debe ser mayor a la hora actual
    if (!isEdit && form.fechaActividad === hoy && form.horaInicio && form.horaInicio <= horaActual)
                                     e.horaInicio     = `La hora de inicio debe ser mayor a la hora actual (${horaActual})`;
    if (form.horaInicio && form.horaFin && form.horaFin <= form.horaInicio && tipoFecha === 'unica')
                                     e.horaFin        = 'La hora de fin debe ser posterior a la de inicio';
    if (form.imagenURL && !esURLValida(form.imagenURL))
                                     e.imagenURL      = 'Ingresa una URL válida (ej: https://...)';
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
          fechaFin: tipoFecha === 'rango' ? form.fechaFin : '',
          tipoFecha,
        }).filter(([_, v]) => v !== undefined && v !== null)
      );
      if (isEdit) {
        await editarActividad(selectedActividad.id, data);
      } else {
        await crearActividad(data);
      }
    } catch (err) {
      console.error('Error al guardar actividad:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('¿Eliminar esta actividad? Esta acción no se puede deshacer.')) {
      setLoading(true);
      try { await eliminarActividad(selectedActividad.id); }
      finally { setLoading(false); }
    }
  };

  const err = (k) => errors[k] && (
    <span style={{ color:'var(--red-accent)', fontSize:12, marginTop:2 }}>{errors[k]}</span>
  );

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
        <button className="back-btn" onClick={() => navigate(isEdit ? 'detalle_actividad' : 'actividades', isEdit ? { actividad: selectedActividad } : {})}>
          <span className="material-icons-round">arrow_back</span>
        </button>
        <h1>{isEdit ? 'Editar Actividad' : 'Crear Nueva Actividad'}</h1>
      </div>

      <div className="card form-card">
        <div style={{ display:'flex', alignItems:'center', gap:10, paddingBottom:24, borderBottom:'1px solid var(--border)', marginBottom:24 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:'var(--green-muted)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <span className="material-icons-round" style={{ color:'var(--green-primary)', fontSize:22 }}>local_activity</span>
          </div>
          <div>
            <p style={{ fontFamily:'var(--font-display)', fontSize:16, fontWeight:700 }}>
              {isEdit ? 'Modificar actividad existente' : 'Registrar nueva actividad'}
            </p>
            <p style={{ fontSize:12, color:'var(--text-muted)' }}>Los campos marcados con * son obligatorios</p>
          </div>
        </div>

        <div className="form-grid">
          {/* Título */}
          <div className="field span-2">
            <label>Título de la Actividad *</label>
            <input placeholder="Ej: Taller de Programación Web" value={form.titulo} onChange={e => set('titulo', e.target.value)} />
            {err('titulo')}
          </div>

          {/* Descripción */}
          <div className="field span-2">
            <label>Descripción *</label>
            <textarea placeholder="Describe la actividad detalladamente..." value={form.descripcion} onChange={e => set('descripcion', e.target.value)} />
            {err('descripcion')}
          </div>

          {/* Ubicación */}
          <div className="field span-2">
            <label>Ubicación *</label>
            <input placeholder="Ej: Lab de Cómputo A" value={form.ubicacion} onChange={e => set('ubicacion', e.target.value)} />
            {err('ubicacion')}
          </div>

          {/* Categoría */}
          <div className="field">
            <label>Categoría *</label>
            <select value={form.categoria} onChange={e => set('categoria', e.target.value)}>
              <option value="">Seleccionar categoría</option>
              {CATEGORIAS_ACTIVIDAD.map(c => <option key={c} value={c}>{c}</option>)}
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
              {btnTipoFecha('unica', 'Fecha única (1 día)',           'today')}
              {btnTipoFecha('rango', 'Rango de fechas (varios días)', 'date_range')}
            </div>
          </div>

          {/* ✅ Fecha inicio */}
          <div className="field">
            <label>{tipoFecha === 'rango' ? 'Fecha de Inicio *' : 'Fecha de la Actividad *'}</label>
            <input type="date" value={form.fechaActividad}
              min={!isEdit ? new Date().toISOString().split('T')[0] : undefined}
              onChange={e => set('fechaActividad', e.target.value)} />
            {err('fechaActividad')}
          </div>

          {/* ✅ Fecha fin o cupos */}
          {tipoFecha === 'rango' ? (
            <div className="field">
              <label>Fecha de Finalización *</label>
              <input type="date" value={form.fechaFin} min={form.fechaActividad || ''} onChange={e => set('fechaFin', e.target.value)} />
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

          {/* ✅ Hora inicio — select */}
          <div className="field">
            <label>Hora de Inicio *</label>
            <select value={form.horaInicio} onChange={e => set('horaInicio', e.target.value)}>
              <option value="">-- Seleccionar hora --</option>
              {HORAS.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
            {err('horaInicio')}
          </div>

          {/* ✅ Hora fin — select */}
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
            {loading ? 'Guardando...' : isEdit ? 'Actualizar Actividad' : 'Crear Actividad'}
          </button>
          <button className="btn-secondary" onClick={() => navigate(isEdit ? 'detalle_actividad' : 'actividades', isEdit ? { actividad: selectedActividad } : {})} disabled={loading}>
            Cancelar
          </button>
          {isEdit && (
            <button className="btn-danger" onClick={handleDelete} disabled={loading} style={{ marginLeft:'auto' }}>
              <span className="material-icons-round">delete</span>
              Eliminar Actividad
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
