import { useState, useEffect } from 'react';
import { useApp } from '../hooks/useApp.jsx';

// ✅ Destinatarios actualizados
const DESTINATARIOS = [
  'Todos estudiantes',
  'Participantes de evento y actividad',  // renombrado
  'Organizadores',
  'Usuario específico',
  'Categoría determinada',
  'Otro',
];

export default function NotifForm() {
  const { navigate, crearNotif, editarNotif, eliminarNotif,
          selectedNotif, editMode, eventos, actividades, users } = useApp();

  const isEdit = editMode && selectedNotif;

  const [form, setForm] = useState({
    titulo:       isEdit ? selectedNotif.titulo       : '',
    mensaje:      isEdit ? selectedNotif.mensaje      : '',
    destinatario: isEdit ? selectedNotif.destinatario : '',
    programacion: isEdit ? selectedNotif.programacion : 'Inmediatamente',
    fechaProg:    '',
  });

  // ── Estado para sub-selecciones ────────────────────────
  const [tipoRef,      setTipoRef]      = useState('evento'); // 'evento' | 'actividad'
  const [referenciaId, setReferenciaId] = useState('');       // ID del evento/actividad
  const [usuarioId,    setUsuarioId]    = useState('');       // ID del usuario específico
  const [busquedaUser, setBusquedaUser] = useState('');       // buscador de usuarios

  const [errors, setErrors] = useState({});

  const set = (k, v) => {
    setForm(p => ({ ...p, [k]: v }));
    setErrors(e => ({ ...e, [k]: undefined }));
    // Limpiar sub-selecciones al cambiar destinatario
    if (k === 'destinatario') {
      setReferenciaId('');
      setUsuarioId('');
      setBusquedaUser('');
    }
  };

  // ── Usuarios filtrados por búsqueda ────────────────────
  const usuariosFiltrados = (users || []).filter(u => {
    const q = busquedaUser.toLowerCase();
    if (!q) return true;
    const nombre = `${u.nombre || ''} ${u.apellidoPaterno || ''}`.toLowerCase();
    return nombre.includes(q) ||
           (u.matricula || '').toLowerCase().includes(q) ||
           (u.correo    || '').toLowerCase().includes(q);
  });

  // ── Lista de eventos/actividades según tipoRef ─────────
  const itemsRef = tipoRef === 'evento' ? (eventos || []) : (actividades || []);

  const validate = () => {
    const e = {};
    if (!form.titulo.trim())  e.titulo       = 'Campo requerido';
    if (!form.mensaje.trim()) e.mensaje      = 'Campo requerido';
    if (!form.destinatario)   e.destinatario = 'Selecciona un destinatario';
    if (form.destinatario === 'Participantes de evento y actividad' && !referenciaId)
                              e.referenciaId = 'Selecciona un evento o actividad';
    if (form.destinatario === 'Usuario específico' && !usuarioId)
                              e.usuarioId    = 'Selecciona un usuario';
    if (form.programacion === 'Fecha y hora' && !form.fechaProg)
                              e.fechaProg    = 'Selecciona fecha y hora';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    const data = {
      ...form,
      programacion:  form.programacion === 'Fecha y hora' ? form.fechaProg : 'Inmediatamente',
      // ✅ Guardar referencia y usuarioId según destinatario
      referenciaId:  form.destinatario === 'Participantes de evento y actividad' ? referenciaId : null,
      tipoReferencia: form.destinatario === 'Participantes de evento y actividad' ? tipoRef : null,
      usuarioId:     form.destinatario === 'Usuario específico' ? usuarioId : null,
    };

    if (isEdit) {
      editarNotif(selectedNotif.id, data);
      navigate('detalle_notif', { notif: { ...selectedNotif, ...data } });
    } else {
      crearNotif(data);
      navigate('notificaciones');
    }
  };

  const handleDelete = () => {
    if (window.confirm('¿Eliminar esta notificación?')) {
      eliminarNotif(selectedNotif.id);
    }
  };

  const err = (k) => errors[k] && (
    <span style={{ color:'var(--red-accent)', fontSize:12, marginTop:2 }}>{errors[k]}</span>
  );

  // Nombre legible del usuario seleccionado
  const usuarioSeleccionado = (users || []).find(u => u.id === usuarioId);
  const nombreUsuario = usuarioSeleccionado
    ? `${usuarioSeleccionado.nombre || ''} ${usuarioSeleccionado.apellidoPaterno || ''}`.trim()
    : '';

  // Nombre del evento/actividad seleccionado
  const itemSeleccionado = itemsRef.find(i => i.id === referenciaId);
  const nombreItem = itemSeleccionado?.titulo || '';

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate(isEdit ? 'detalle_notif' : 'notificaciones', isEdit ? { notif: selectedNotif } : {})}>
          <span className="material-icons-round">arrow_back</span>
        </button>
        <h1>{isEdit ? 'Editar Notificación' : 'Nueva Notificación'}</h1>
      </div>

      <div className="card form-card" style={{ maxWidth:700 }}>
        {/* Header strip */}
        <div style={{ display:'flex', alignItems:'center', gap:10, paddingBottom:24, borderBottom:'1px solid var(--border)', marginBottom:24 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:'rgba(77,168,245,0.15)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <span className="material-icons-round" style={{ color:'var(--blue-accent)', fontSize:22 }}>campaign</span>
          </div>
          <div>
            <p style={{ fontFamily:'var(--font-display)', fontSize:16, fontWeight:700 }}>
              {isEdit ? 'Modificar notificación' : 'Redactar nueva notificación'}
            </p>
            <p style={{ fontSize:12, color:'var(--text-muted)' }}>Los campos marcados con * son obligatorios</p>
          </div>
        </div>

        <div className="form-grid">
          {/* Título */}
          <div className="field span-2">
            <label>Título de la Notificación *</label>
            <input
              placeholder="Ej: Recordatorio de actividad próxima"
              value={form.titulo}
              onChange={e => set('titulo', e.target.value)}
            />
            {err('titulo')}
          </div>

          {/* Mensaje */}
          <div className="field span-2">
            <label>Mensaje *</label>
            <textarea
              placeholder="Escribe el contenido del mensaje..."
              value={form.mensaje}
              onChange={e => set('mensaje', e.target.value)}
              style={{ minHeight:130 }}
            />
            {err('mensaje')}
            <span style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>
              {form.mensaje.length} / 500 caracteres
            </span>
          </div>

          {/* Destinatario */}
          <div className="field span-2">
            <label>Destinatario *</label>
            <select value={form.destinatario} onChange={e => set('destinatario', e.target.value)}>
              <option value="">Seleccionar destinatario</option>
              {DESTINATARIOS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            {err('destinatario')}
          </div>

          {/* ✅ Sub-panel: Participantes de evento y actividad */}
          {form.destinatario === 'Participantes de evento y actividad' && (
            <div className="field span-2">
              <div style={{
                padding:16, background:'var(--bg-elevated)',
                borderRadius:'var(--radius-md)', border:'1px solid var(--border-strong)',
                display:'flex', flexDirection:'column', gap:12,
              }}>
                <p style={{ fontSize:13, color:'var(--text-secondary)', fontWeight:600 }}>
                  Selecciona el tipo y el elemento:
                </p>

                {/* Selector Evento / Actividad */}
                <div style={{ display:'flex', gap:10 }}>
                  {['evento', 'actividad'].map(t => (
                    <div
                      key={t}
                      onClick={() => { setTipoRef(t); setReferenciaId(''); }}
                      style={{
                        padding:'8px 18px', borderRadius:'var(--radius-md)', cursor:'pointer',
                        border:`1px solid ${tipoRef === t ? 'var(--green-primary)' : 'var(--border)'}`,
                        background: tipoRef === t ? 'var(--green-muted)' : 'var(--bg-card)',
                        color: tipoRef === t ? 'var(--green-primary)' : 'var(--text-secondary)',
                        fontSize:13, fontWeight:600, textTransform:'capitalize',
                        transition:'all var(--transition)',
                      }}
                    >
                      <span className="material-icons-round" style={{ fontSize:15, verticalAlign:'middle', marginRight:4 }}>
                        {t === 'evento' ? 'event' : 'local_activity'}
                      </span>
                      {t === 'evento' ? 'Evento' : 'Actividad'}
                    </div>
                  ))}
                </div>

                {/* Desplegable de eventos o actividades */}
                <div className="field" style={{ marginBottom:0 }}>
                  <label>Seleccionar {tipoRef === 'evento' ? 'Evento' : 'Actividad'} *</label>
                  <select
                    value={referenciaId}
                    onChange={e => setReferenciaId(e.target.value)}
                  >
                    <option value="">— Selecciona un {tipoRef} —</option>
                    {itemsRef.map(i => (
                      <option key={i.id} value={i.id}>{i.titulo}</option>
                    ))}
                  </select>
                  {err('referenciaId')}
                </div>

                {/* Preview del item seleccionado */}
                {nombreItem && (
                  <div style={{
                    display:'flex', alignItems:'center', gap:8,
                    padding:'8px 12px', background:'rgba(45,211,111,0.08)',
                    borderRadius:'var(--radius-sm)', border:'1px solid rgba(45,211,111,0.2)',
                  }}>
                    <span className="material-icons-round" style={{ color:'var(--green-primary)', fontSize:16 }}>check_circle</span>
                    <span style={{ fontSize:13, color:'var(--text-primary)' }}>
                      Notificación para participantes de: <strong>{nombreItem}</strong>
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ✅ Sub-panel: Usuario específico */}
          {form.destinatario === 'Usuario específico' && (
            <div className="field span-2">
              <div style={{
                padding:16, background:'var(--bg-elevated)',
                borderRadius:'var(--radius-md)', border:'1px solid var(--border-strong)',
                display:'flex', flexDirection:'column', gap:12,
              }}>
                <p style={{ fontSize:13, color:'var(--text-secondary)', fontWeight:600 }}>
                  Busca y selecciona el usuario:
                </p>

                {/* Buscador */}
                <div style={{ position:'relative' }}>
                  <span className="material-icons-round" style={{
                    position:'absolute', left:12, top:'50%', transform:'translateY(-50%)',
                    color:'var(--text-muted)', fontSize:18, pointerEvents:'none',
                  }}>search</span>
                  <input
                    placeholder="Buscar por nombre, matrícula o correo..."
                    value={busquedaUser}
                    onChange={e => setBusquedaUser(e.target.value)}
                    style={{
                      width:'100%', background:'var(--bg-card)',
                      border:'1px solid var(--border)', borderRadius:'var(--radius-sm)',
                      padding:'9px 12px 9px 40px', color:'var(--text-primary)',
                      fontFamily:'var(--font-body)', fontSize:13, outline:'none',
                    }}
                  />
                </div>

                {/* Lista de usuarios */}
                <div style={{
                  maxHeight:220, overflowY:'auto',
                  border:'1px solid var(--border)', borderRadius:'var(--radius-sm)',
                  background:'var(--bg-card)',
                }}>
                  {usuariosFiltrados.length === 0 ? (
                    <div style={{ padding:16, textAlign:'center', color:'var(--text-muted)', fontSize:13 }}>
                      No se encontraron usuarios
                    </div>
                  ) : (
                    usuariosFiltrados.map(u => {
                      const nombre  = `${u.nombre || ''} ${u.apellidoPaterno || ''}`.trim();
                      const correo  = u.correo || u.email || '';
                      const selected = usuarioId === u.id;
                      return (
                        <div
                          key={u.id}
                          onClick={() => setUsuarioId(u.id)}
                          style={{
                            display:'flex', alignItems:'center', gap:12,
                            padding:'10px 14px', cursor:'pointer',
                            borderBottom:'1px solid var(--border)',
                            background: selected ? 'var(--green-muted)' : 'transparent',
                            transition:'background var(--transition)',
                          }}
                        >
                          <div className="user-avatar" style={{
                            width:32, height:32, fontSize:13, flexShrink:0,
                            background: selected ? 'var(--green-primary)' : 'var(--green-muted)',
                            color: selected ? 'var(--bg-base)' : 'var(--green-primary)',
                          }}>
                            {nombre[0]?.toUpperCase() || '?'}
                          </div>
                          <div style={{ flex:1, minWidth:0 }}>
                            <div style={{
                              fontSize:13, fontWeight:600,
                              color: selected ? 'var(--green-primary)' : 'var(--text-primary)',
                            }}>{nombre}</div>
                            <div style={{ fontSize:11, color:'var(--text-muted)' }}>
                              {u.matricula} · {correo}
                            </div>
                          </div>
                          {selected && (
                            <span className="material-icons-round" style={{ color:'var(--green-primary)', fontSize:18 }}>
                              check_circle
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
                {err('usuarioId')}

                {/* Preview del usuario seleccionado */}
                {nombreUsuario && (
                  <div style={{
                    display:'flex', alignItems:'center', gap:8,
                    padding:'8px 12px', background:'rgba(45,211,111,0.08)',
                    borderRadius:'var(--radius-sm)', border:'1px solid rgba(45,211,111,0.2)',
                  }}>
                    <span className="material-icons-round" style={{ color:'var(--green-primary)', fontSize:16 }}>person</span>
                    <span style={{ fontSize:13, color:'var(--text-primary)' }}>
                      Enviando a: <strong>{nombreUsuario}</strong>
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Preview destinatario (para los demás) */}
          {form.destinatario &&
           form.destinatario !== 'Participantes de evento y actividad' &&
           form.destinatario !== 'Usuario específico' && (
            <div className="field span-2">
              <div style={{
                padding:'12px 16px', background:'rgba(77,168,245,0.08)',
                borderRadius:'var(--radius-sm)', border:'1px solid rgba(77,168,245,0.2)',
                display:'flex', alignItems:'center', gap:10,
              }}>
                <span className="material-icons-round" style={{ color:'var(--blue-accent)' }}>info</span>
                <p style={{ fontSize:13, color:'var(--text-secondary)' }}>
                  La notificación será enviada a:{' '}
                  <strong style={{ color:'var(--text-primary)' }}>{form.destinatario}</strong>
                </p>
              </div>
            </div>
          )}

          {/* Programación */}
          <div className="field span-2">
            <label>Programar Notificación</label>
            <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
              {['Inmediatamente', 'Fecha y hora'].map(opt => (
                <div
                  key={opt}
                  onClick={() => set('programacion', opt)}
                  style={{
                    display:'flex', alignItems:'center', gap:8,
                    padding:'10px 16px', borderRadius:'var(--radius-md)',
                    border:`1px solid ${form.programacion === opt ? 'var(--green-primary)' : 'var(--border)'}`,
                    background: form.programacion === opt ? 'var(--green-muted)' : 'var(--bg-elevated)',
                    color: form.programacion === opt ? 'var(--green-primary)' : 'var(--text-secondary)',
                    cursor:'pointer', transition:'all var(--transition)',
                    fontSize:14, fontWeight:500,
                  }}
                >
                  <span className="material-icons-round" style={{ fontSize:18 }}>
                    {opt === 'Inmediatamente' ? 'flash_on' : 'schedule'}
                  </span>
                  {opt}
                </div>
              ))}
            </div>
          </div>

          {form.programacion === 'Fecha y hora' && (
            <div className="field span-2">
              <label>Fecha y Hora de Envío *</label>
              <input
                type="datetime-local"
                value={form.fechaProg}
                onChange={e => set('fechaProg', e.target.value)}
              />
              {err('fechaProg')}
            </div>
          )}
        </div>

        <div className="form-actions">
          <button className="btn-primary" onClick={handleSubmit}>
            <span className="material-icons-round">{isEdit ? 'save' : 'send'}</span>
            {isEdit ? 'Actualizar Notificación' : 'Enviar Notificación'}
          </button>
          <button className="btn-secondary" onClick={() => navigate(isEdit ? 'detalle_notif' : 'notificaciones', isEdit ? { notif: selectedNotif } : {})}>
            Cancelar
          </button>
          {isEdit && (
            <button className="btn-danger" onClick={handleDelete} style={{ marginLeft:'auto' }}>
              <span className="material-icons-round">delete</span>
              Eliminar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
