import { useState } from 'react';
import { useApp } from '../hooks/useApp.jsx';

export default function Configuracion() {
  const { adminProfile, guardarAdmin } = useApp();

  const [form, setForm] = useState({
    nombre:           adminProfile.nombre,
    apellidoPaterno:  adminProfile.apellidoPaterno,
    apellidoMaterno:  adminProfile.apellidoMaterno,
    matricula:        adminProfile.matricula,
    cargo:            adminProfile.cargo,
    correo:           adminProfile.correo,
    contrasena:       '',
    confirmar:        '',
  });

  const [saved,   setSaved]   = useState(false);
  const [errors,  setErrors]  = useState({});
  const [passVis, setPassVis] = useState(false);

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(e => ({ ...e, [k]: undefined })); setSaved(false); };

  const validate = () => {
    const e = {};
    if (!form.nombre.trim())          e.nombre          = 'Campo requerido';
    if (!form.apellidoPaterno.trim()) e.apellidoPaterno = 'Campo requerido';
    if (!form.correo.trim())          e.correo          = 'Campo requerido';
    if (form.contrasena && form.contrasena !== form.confirmar)
                                      e.confirmar       = 'Las contraseñas no coinciden';
    if (form.contrasena && form.contrasena.length < 6)
                                      e.contrasena      = 'Mínimo 6 caracteres';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    guardarAdmin({
      nombre:          form.nombre,
      apellidoPaterno: form.apellidoPaterno,
      apellidoMaterno: form.apellidoMaterno,
      matricula:       form.matricula,
      cargo:           form.cargo,
      correo:          form.correo,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleCancel = () => {
    setForm({
      nombre:          adminProfile.nombre,
      apellidoPaterno: adminProfile.apellidoPaterno,
      apellidoMaterno: adminProfile.apellidoMaterno,
      matricula:       adminProfile.matricula,
      cargo:           adminProfile.cargo,
      correo:          adminProfile.correo,
      contrasena:      '',
      confirmar:       '',
    });
    setErrors({});
    setSaved(false);
  };

  const err = (k) => errors[k] && (
    <span style={{ color:'var(--red-accent)', fontSize:12, marginTop:2 }}>{errors[k]}</span>
  );

  const initials = `${form.nombre[0] || 'A'}${form.apellidoPaterno[0] || 'U'}`.toUpperCase();

  return (
    <div style={{ maxWidth:860, margin:'0 auto' }}>
      {/* Profile Hero */}
      <div className="card" style={{ padding:'28px 32px', marginBottom:20, display:'flex', alignItems:'center', gap:24, flexWrap:'wrap' }}>
        <div style={{
          width:88, height:88, borderRadius:'50%',
          background:'var(--green-muted)',
          display:'flex', alignItems:'center', justifyContent:'center',
          fontFamily:'var(--font-display)', fontSize:36, fontWeight:700,
          color:'var(--green-primary)',
          border:'3px solid rgba(45,211,111,0.35)',
          boxShadow:'0 0 28px rgba(45,211,111,0.2)',
          flexShrink:0, position:'relative',
        }}>
          {initials}
          <div style={{
            position:'absolute', bottom:0, right:0,
            width:26, height:26, borderRadius:'50%',
            background:'var(--green-primary)', display:'flex', alignItems:'center', justifyContent:'center',
            border:'2px solid var(--bg-card)',
          }}>
            <span className="material-icons-round" style={{ fontSize:13, color:'var(--bg-base)' }}>edit</span>
          </div>
        </div>

        <div style={{ flex:1 }}>
          <h2 style={{ fontFamily:'var(--font-display)', fontSize:22, fontWeight:700, marginBottom:4 }}>
            {form.nombre} {form.apellidoPaterno}
          </h2>
          <p style={{ fontSize:13, color:'var(--text-secondary)', marginBottom:6 }}>{form.cargo}</p>
          <p style={{ fontSize:13, color:'var(--text-muted)' }}>
            <span className="material-icons-round" style={{ fontSize:13, verticalAlign:'middle', marginRight:4 }}>mail</span>
            {form.correo}
          </p>
        </div>

        <div>
          <span className="badge green" style={{ fontSize:13, padding:'6px 16px' }}>
            <span className="material-icons-round" style={{ fontSize:14 }}>verified</span>
            Administrador
          </span>
        </div>
      </div>

      {/* Saved banner */}
      {saved && (
        <div style={{
          display:'flex', alignItems:'center', gap:10,
          padding:'12px 20px', marginBottom:16,
          background:'rgba(45,211,111,0.12)', border:'1px solid rgba(45,211,111,0.3)',
          borderRadius:'var(--radius-md)', color:'var(--green-primary)', fontSize:14,
        }}>
          <span className="material-icons-round">check_circle</span>
          Los cambios han sido guardados correctamente.
        </div>
      )}

      {/* Personal Info */}
      <div className="card" style={{ padding:28, marginBottom:20 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:22, paddingBottom:16, borderBottom:'1px solid var(--border)' }}>
          <span className="material-icons-round" style={{ color:'var(--green-primary)' }}>person</span>
          <h3 style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700 }}>Información Personal</h3>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>Nombre *</label>
            <input placeholder="Tu nombre" value={form.nombre} onChange={e => set('nombre', e.target.value)} />
            {err('nombre')}
          </div>

          <div className="field">
            <label>Apellido Paterno *</label>
            <input placeholder="Apellido paterno" value={form.apellidoPaterno} onChange={e => set('apellidoPaterno', e.target.value)} />
            {err('apellidoPaterno')}
          </div>

          <div className="field">
            <label>Apellido Materno</label>
            <input placeholder="Apellido materno" value={form.apellidoMaterno} onChange={e => set('apellidoMaterno', e.target.value)} />
          </div>

          <div className="field">
            <label>Matrícula</label>
            <input placeholder="Ej: ADM2024001" value={form.matricula} onChange={e => set('matricula', e.target.value)} />
          </div>

          <div className="field span-2">
            <label>Cargo o Rol</label>
            <input placeholder="Ej: Administrador del Sistema" value={form.cargo} onChange={e => set('cargo', e.target.value)} />
          </div>
        </div>
      </div>

      {/* Account Info */}
      <div className="card" style={{ padding:28, marginBottom:20 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:22, paddingBottom:16, borderBottom:'1px solid var(--border)' }}>
          <span className="material-icons-round" style={{ color:'var(--blue-accent)' }}>manage_accounts</span>
          <h3 style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700 }}>Cuenta y Acceso</h3>
        </div>

        <div className="form-grid">
          <div className="field span-2">
            <label>Correo Electrónico *</label>
            <input type="email" placeholder="admin@ujat.mx" value={form.correo} onChange={e => set('correo', e.target.value)} />
            {err('correo')}
          </div>

          <div className="field">
            <label>Nueva Contraseña</label>
            <div style={{ position:'relative' }}>
              <input
                type={passVis ? 'text' : 'password'}
                placeholder="Dejar vacío para no cambiar"
                value={form.contrasena}
                onChange={e => set('contrasena', e.target.value)}
                style={{ paddingRight:44 }}
              />
              <button
                onClick={() => setPassVis(v => !v)}
                style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', display:'flex', alignItems:'center' }}
              >
                <span className="material-icons-round" style={{ fontSize:18 }}>{passVis ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
            {err('contrasena')}
            <span style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>Mínimo 6 caracteres</span>
          </div>

          <div className="field">
            <label>Confirmar Contraseña</label>
            <input
              type={passVis ? 'text' : 'password'}
              placeholder="Repetir nueva contraseña"
              value={form.confirmar}
              onChange={e => set('confirmar', e.target.value)}
            />
            {err('confirmar')}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display:'flex', gap:12, justifyContent:'flex-end', paddingBottom:32 }}>
        <button className="btn-secondary" onClick={handleCancel}>
          <span className="material-icons-round">undo</span>
          Cancelar Cambios
        </button>
        <button className="btn-primary" onClick={handleSave}>
          <span className="material-icons-round">save</span>
          Guardar Cambios
        </button>
      </div>
    </div>
  );
}
