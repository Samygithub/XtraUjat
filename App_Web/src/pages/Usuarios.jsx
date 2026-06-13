import { useState } from 'react';
import { useApp } from '../hooks/useApp.jsx';
import { desactivarUsuario, reactivarUsuario, eliminarUsuario } from '../services/usuariosService.js';
import { db } from '../firebase.js';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { getApp, getApps, initializeApp } from 'firebase/app';

// ✅ Segunda app de Firebase para crear usuarios SIN cerrar la sesión del admin
// Se usa una instancia separada para que Auth del admin no se vea afectada

function getSecondaryAuth() {
  const SECONDARY_APP_NAME = 'SecondaryApp';
  const secondaryApp = getApps().find(a => a.name === SECONDARY_APP_NAME)
    || initializeApp(getApp().options, SECONDARY_APP_NAME);
  return getAuth(secondaryApp);
}

// ── Roles disponibles según el rol del admin logueado ────
const ROLES_POR_ADMIN = {
  superadmin: ['superadmin', 'admin', 'usuario'],
  admin:      ['usuario'],
};

const LABEL_ROL = {
  superadmin: 'Super Administrador',
  admin:      'Administrador',
  usuario:    'Usuario',
};

const COLOR_ROL = {
  superadmin: 'purple',
  admin:      'blue',
  usuario:    'green',
};

export default function Usuarios() {
  const { users, navigate, adminProfile } = useApp();
  const [search,      setSearch]      = useState('');
  const [loadingIds,  setLoadingIds]  = useState({});
  const [showCrear,   setShowCrear]   = useState(false);
  // ✅ Tab filter: 'usuarios' | 'admins'
  const [tabFiltro,   setTabFiltro]   = useState('usuarios');
  // ✅ Panel editar usuario
  const [editUser,    setEditUser]    = useState(null);
  const [formEdit,    setFormEdit]    = useState({});
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [errEdit,     setErrEdit]     = useState({});

  // Rol del admin logueado
  const rolAdmin = adminProfile?.rol || 'admin';
  const uidLogueado = adminProfile?.uid || '';
  const rolesPermitidos = ROLES_POR_ADMIN[rolAdmin] || ['usuario'];

  // ── Formulario crear usuario ──────────────────────────────
  const [nuevoUser, setNuevoUser] = useState({
    nombre: '', apellidoPaterno: '', apellidoMaterno: '',
    matricula: '', correo: '', password: '',
    rol: 'usuario',  // ✅ Campo de rol
  });
  const [erroresNuevo, setErroresNuevo] = useState({});
  const [loadingCrear, setLoadingCrear] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');

  const setNU = (k, v) => {
    setNuevoUser(p => ({ ...p, [k]: v }));
    setErroresNuevo(e => ({ ...e, [k]: undefined }));
    setMensajeExito('');
  };

  const validarNuevo = () => {
    const e = {};
    if (!nuevoUser.nombre.trim())          e.nombre          = 'Requerido';
    if (!nuevoUser.apellidoPaterno.trim()) e.apellidoPaterno = 'Requerido';
    if (!nuevoUser.matricula.trim())       e.matricula       = 'Requerido';
    if (!nuevoUser.correo.trim())          e.correo          = 'Requerido';
    if (!nuevoUser.correo.includes('@'))   e.correo          = 'Correo inválido';
    if (!nuevoUser.password.trim())        e.password        = 'Requerido';
    if (nuevoUser.password.length < 6)    e.password        = 'Mínimo 6 caracteres';
    if (!nuevoUser.rol)                    e.rol             = 'Selecciona un rol';
    setErroresNuevo(e);
    return Object.keys(e).length === 0;
  };

  const handleCrearUsuario = async () => {
    if (!validarNuevo()) return;
    setLoadingCrear(true);
    try {
      // ✅ Usar segunda instancia de Auth para NO cerrar sesión del admin
      const secondaryAuth = getSecondaryAuth();
      const cred = await createUserWithEmailAndPassword(
        secondaryAuth,
        nuevoUser.correo.trim(),
        nuevoUser.password.trim()
      );
      const uid = cred.user.uid;

      // ✅ Cerrar sesión en la instancia secundaria (no afecta al admin)
      await secondaryAuth.signOut();

      // Crear documento en Firestore con el UID correcto
      await setDoc(doc(db, 'usuarios', uid), {
        nombre:            nuevoUser.nombre.trim(),
        apellidoPaterno:   nuevoUser.apellidoPaterno.trim(),
        apellidoMaterno:   nuevoUser.apellidoMaterno.trim(),
        matricula:         nuevoUser.matricula.trim(),
        correo:            nuevoUser.correo.trim(),
        // ✅ Guardar el rol seleccionado
        rol:               nuevoUser.rol,
        activo:            true,
        fechaRegistro:     serverTimestamp(),
        ultimoAcceso:      serverTimestamp(),
        fotoPerfil:        '',
        tokenNotificacion: '',
        provider:          'email',
      });

      // Limpiar formulario
      setNuevoUser({
        nombre:'', apellidoPaterno:'', apellidoMaterno:'',
        matricula:'', correo:'', password:'', rol:'usuario',
      });
      setMensajeExito(`✓ ${LABEL_ROL[nuevoUser.rol]} creado correctamente`);
      setTimeout(() => setMensajeExito(''), 3000);

    } catch (err) {
      let msg = 'Error al crear usuario';
      if (err.code === 'auth/email-already-in-use') msg = 'Este correo ya está registrado';
      if (err.code === 'auth/weak-password')        msg = 'Contraseña muy débil';
      if (err.code === 'auth/invalid-email')        msg = 'Correo inválido';
      setErroresNuevo({ correo: msg });
    } finally {
      setLoadingCrear(false);
    }
  };

  // ── Lista filtrada — muestra todos excepto superadmin ─────
  // (los superadmin solo se gestionan entre ellos)
  const filtered = users.filter(u => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      (u.nombre    || '').toLowerCase().includes(q) ||
      (u.matricula || '').toLowerCase().includes(q) ||
      (u.correo    || u.email || '').toLowerCase().includes(q);

    // ✅ Excluir al usuario logueado del listado
    if (u.id === uidLogueado) return false;

    // ✅ Filtro por tab
    const rolUser = u.rol || 'usuario';
    let matchTab = false;
    if (tabFiltro === 'usuarios') {
      matchTab = rolUser === 'usuario';
    } else {
      // Tab "Super Admin y Admin" — solo visible para superadmin
      matchTab = rolUser === 'admin' || rolUser === 'superadmin';
    }

    return matchSearch && matchTab;
  });

  const handleToggleActivo = async (u) => {
    setLoadingIds(p => ({ ...p, [u.id]: true }));
    try {
      u.activo === false ? await reactivarUsuario(u.id) : await desactivarUsuario(u.id);
    } finally {
      setLoadingIds(p => ({ ...p, [u.id]: false }));
    }
  };

  const handleEliminar = async (u) => {
    const nombre = `${u.nombre || ''} ${u.apellidoPaterno || ''}`.trim();
    if (!window.confirm(`¿Eliminar permanentemente a "${nombre}"?\nEsta acción no se puede deshacer.`)) return;
    setLoadingIds(p => ({ ...p, [u.id]: true }));
    try { await eliminarUsuario(u.id); }
    finally { setLoadingIds(p => ({ ...p, [u.id]: false })); }
  };

  // ✅ Abrir panel editar
  const handleAbrirEditar = (u) => {
    setEditUser(u);
    setFormEdit({
      nombre:          u.nombre          || '',
      apellidoPaterno: u.apellidoPaterno || '',
      apellidoMaterno: u.apellidoMaterno || '',
      matricula:       u.matricula       || '',
      correo:          u.correo || u.email || '',
      rol:             u.rol             || 'usuario',
    });
    setErrEdit({});
  };

  const handleGuardarEditar = async () => {
    const e = {};
    if (!formEdit.nombre?.trim())          e.nombre          = 'Requerido';
    if (!formEdit.apellidoPaterno?.trim()) e.apellidoPaterno = 'Requerido';
    if (!formEdit.matricula?.trim())       e.matricula       = 'Requerido';
    if (!formEdit.correo?.trim())          e.correo          = 'Requerido';
    if (Object.keys(e).length > 0) { setErrEdit(e); return; }

    setLoadingEdit(true);
    try {
      const { actualizarPerfil } = await import('../services/usuariosService.js');
      await actualizarPerfil(editUser.id, {
        nombre:          formEdit.nombre.trim(),
        apellidoPaterno: formEdit.apellidoPaterno.trim(),
        apellidoMaterno: formEdit.apellidoMaterno.trim(),
        matricula:       formEdit.matricula.trim(),
        correo:          formEdit.correo.trim(),
        rol:             formEdit.rol,
      });
      setEditUser(null);
    } catch (err) {
      setErrEdit({ correo: 'Error al guardar: ' + err.message });
    } finally {
      setLoadingEdit(false);
    }
  };

  const errNU = (k) => erroresNuevo[k] && (
    <span style={{ color:'var(--red-accent)', fontSize:11, marginTop:2 }}>{erroresNuevo[k]}</span>
  );

  return (
    <div>
      {/* ✅ Panel editar usuario (modal inline) */}
      {editUser && (
        <div style={{
          position:'fixed', inset:0, background:'rgba(0,0,0,0.5)',
          zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center',
          padding:16,
        }}>
          <div className="card" style={{ width:'100%', maxWidth:560, padding:28, position:'relative' }}>
            <button
              onClick={() => setEditUser(null)}
              style={{ position:'absolute', top:16, right:16, background:'none', border:'none', cursor:'pointer' }}
            >
              <span className="material-icons-round" style={{ color:'var(--text-muted)' }}>close</span>
            </button>

            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20 }}>
              <div style={{ width:38, height:38, borderRadius:10, background:'var(--green-muted)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <span className="material-icons-round" style={{ color:'var(--green-primary)' }}>edit</span>
              </div>
              <div>
                <p style={{ fontFamily:'var(--font-display)', fontSize:16, fontWeight:700 }}>Editar Usuario</p>
                <p style={{ fontSize:12, color:'var(--text-muted)' }}>{editUser.correo || editUser.email}</p>
              </div>
            </div>

            <div className="form-grid">
              {[
                { k:'nombre',          label:'Nombre *' },
                { k:'apellidoPaterno', label:'Apellido Paterno *' },
                { k:'apellidoMaterno', label:'Apellido Materno' },
                { k:'matricula',       label:'Matrícula *' },
                { k:'correo',          label:'Correo *' },
              ].map(({ k, label }) => (
                <div className="field" key={k}>
                  <label>{label}</label>
                  <input
                    value={formEdit[k] || ''}
                    onChange={e => setFormEdit(p => ({ ...p, [k]: e.target.value }))}
                  />
                  {errEdit[k] && <span style={{ color:'var(--red-accent)', fontSize:11 }}>{errEdit[k]}</span>}
                </div>
              ))}

              {/* Rol — solo editable por superadmin */}
              {rolAdmin === 'superadmin' && (
                <div className="field">
                  <label>Rol</label>
                  <select value={formEdit.rol || 'usuario'} onChange={e => setFormEdit(p => ({ ...p, rol: e.target.value }))}>
                    <option value="usuario">Usuario</option>
                    <option value="admin">Administrador</option>
                    <option value="superadmin">Super Administrador</option>
                  </select>
                </div>
              )}
            </div>

            <div style={{ display:'flex', gap:10, marginTop:20 }}>
              <button className="btn-primary" onClick={handleGuardarEditar} disabled={loadingEdit}>
                <span className="material-icons-round">save</span>
                {loadingEdit ? 'Guardando...' : 'Guardar cambios'}
              </button>
              <button className="btn-secondary" onClick={() => setEditUser(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* Buscador + botón crear */}
      <div style={{ display:'flex', gap:12, marginBottom:20 }}>
        <div className="search-bar">
          <span className="material-icons-round">search</span>
          <input
            placeholder="Buscar por nombre, matrícula o correo..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button className="btn-primary" onClick={() => setShowCrear(v => !v)}>
          <span className="material-icons-round">{showCrear ? 'close' : 'person_add'}</span>
          {showCrear ? 'Cancelar' : 'Nuevo Usuario'}
        </button>
      </div>

      {/* ✅ Tabs de filtro — solo superadmin ve ambas tabs */}
      {rolAdmin === 'superadmin' && (
        <div style={{ display:'flex', gap:8, marginBottom:16 }}>
          {[
            { id:'usuarios', label:'Usuarios', icon:'person' },
            { id:'admins',   label:'Super Admin y Admin', icon:'shield' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setTabFiltro(tab.id)}
              style={{
                display:'flex', alignItems:'center', gap:6,
                padding:'8px 18px', borderRadius:'var(--radius-md)', cursor:'pointer',
                border:`1px solid ${tabFiltro === tab.id ? 'var(--green-primary)' : 'var(--border)'}`,
                background: tabFiltro === tab.id ? 'var(--green-muted)' : 'var(--bg-elevated)',
                color: tabFiltro === tab.id ? 'var(--green-primary)' : 'var(--text-secondary)',
                fontSize:13, fontWeight:600, transition:'all var(--transition)',
              }}
            >
              <span className="material-icons-round" style={{ fontSize:16 }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* ✅ Panel crear usuario */}
      {showCrear && (
        <div className="card" style={{ padding:24, marginBottom:20, border:'1px solid var(--border-strong)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20, paddingBottom:16, borderBottom:'1px solid var(--border)' }}>
            <div style={{ width:38, height:38, borderRadius:10, background:'var(--green-muted)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <span className="material-icons-round" style={{ color:'var(--green-primary)' }}>person_add</span>
            </div>
            <div>
              <p style={{ fontFamily:'var(--font-display)', fontSize:16, fontWeight:700 }}>Crear Nuevo Usuario</p>
              <p style={{ fontSize:12, color:'var(--text-muted)' }}>
                Como <strong>{LABEL_ROL[rolAdmin]}</strong> puedes crear:{' '}
                {rolesPermitidos.map(r => LABEL_ROL[r]).join(', ')}
              </p>
            </div>
          </div>

          {mensajeExito && (
            <div style={{
              padding:'10px 14px', background:'rgba(45,211,111,0.1)',
              border:'1px solid rgba(45,211,111,0.3)', borderRadius:'var(--radius-sm)',
              color:'var(--green-primary)', fontSize:13, marginBottom:16,
              display:'flex', alignItems:'center', gap:8,
            }}>
              <span className="material-icons-round" style={{ fontSize:18 }}>check_circle</span>
              {mensajeExito}
            </div>
          )}

          <div className="form-grid">
            <div className="field">
              <label>Nombre *</label>
              <input placeholder="Nombre" value={nuevoUser.nombre} onChange={e => setNU('nombre', e.target.value)} />
              {errNU('nombre')}
            </div>
            <div className="field">
              <label>Apellido Paterno *</label>
              <input placeholder="Apellido paterno" value={nuevoUser.apellidoPaterno} onChange={e => setNU('apellidoPaterno', e.target.value)} />
              {errNU('apellidoPaterno')}
            </div>
            <div className="field">
              <label>Apellido Materno</label>
              <input placeholder="Apellido materno" value={nuevoUser.apellidoMaterno} onChange={e => setNU('apellidoMaterno', e.target.value)} />
            </div>
            <div className="field">
              <label>Matrícula *</label>
              <input placeholder="Ej: 212147325" value={nuevoUser.matricula} onChange={e => setNU('matricula', e.target.value)} />
              {errNU('matricula')}
            </div>
            <div className="field">
              <label>Correo electrónico *</label>
              <input type="email" placeholder="correo@ejemplo.com" value={nuevoUser.correo} onChange={e => setNU('correo', e.target.value)} />
              {errNU('correo')}
            </div>
            <div className="field">
              <label>Contraseña *</label>
              <input type="password" placeholder="Mínimo 6 caracteres" value={nuevoUser.password} onChange={e => setNU('password', e.target.value)} />
              {errNU('password')}
            </div>

            {/* ✅ Menú de rol según permisos */}
            <div className="field span-2">
              <label>Rol *</label>
              <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginTop:4 }}>
                {rolesPermitidos.map(r => (
                  <div
                    key={r}
                    onClick={() => setNU('rol', r)}
                    style={{
                      display:'flex', alignItems:'center', gap:8,
                      padding:'10px 18px', borderRadius:'var(--radius-md)', cursor:'pointer',
                      border:`1px solid ${nuevoUser.rol === r ? 'var(--green-primary)' : 'var(--border)'}`,
                      background: nuevoUser.rol === r ? 'var(--green-muted)' : 'var(--bg-elevated)',
                      color: nuevoUser.rol === r ? 'var(--green-primary)' : 'var(--text-secondary)',
                      fontSize:13, fontWeight:500, transition:'all var(--transition)',
                    }}
                  >
                    <span className="material-icons-round" style={{ fontSize:18 }}>
                      {r === 'superadmin' ? 'shield' : r === 'admin' ? 'manage_accounts' : 'person'}
                    </span>
                    {LABEL_ROL[r]}
                  </div>
                ))}
              </div>
              {errNU('rol')}

              {/* Descripción del rol seleccionado */}
              <div style={{
                marginTop:10, padding:'10px 14px',
                background:'rgba(77,168,245,0.07)', borderRadius:'var(--radius-sm)',
                border:'1px solid rgba(77,168,245,0.15)', fontSize:12,
                color:'var(--text-secondary)',
              }}>
                {nuevoUser.rol === 'superadmin' && '👑 Super Administrador: acceso total al sistema, puede crear admins y superadmins.'}
                {nuevoUser.rol === 'admin'      && '🔧 Administrador: gestiona eventos, actividades, notificaciones y usuarios.'}
                {nuevoUser.rol === 'usuario'    && '📱 Usuario: acceso a la app móvil para inscribirse en eventos y actividades.'}
              </div>
            </div>
          </div>

          <div style={{ display:'flex', gap:10, marginTop:20 }}>
            <button className="btn-primary" onClick={handleCrearUsuario} disabled={loadingCrear}>
              <span className="material-icons-round">person_add</span>
              {loadingCrear ? 'Creando...' : 'Crear Usuario'}
            </button>
            <button className="btn-secondary" onClick={() => { setShowCrear(false); setMensajeExito(''); }}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Tabla de usuarios */}
      <div className="card" style={{ overflow:'hidden' }}>
        <div style={{ padding:'18px 20px 12px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div>
            <h2 style={{ fontFamily:'var(--font-display)', fontSize:18, fontWeight:700 }}>Usuarios Registrados</h2>
            <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>
              {tabFiltro === 'admins' ? 'Rol: "admin" y "superadmin"' : 'Rol: "usuario"'}
            </p>
          </div>
          <span className="badge green" style={{ fontSize:14, padding:'5px 14px' }}>{filtered.length}</span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <span className="material-icons-round">person_search</span>
            <p>No se encontraron usuarios</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="event-table">
              <colgroup>
                <col style={{ width:44 }} />
                <col style={{ width:'22%' }} />
                <col style={{ width:'13%' }} />
                <col style={{ width:'22%' }} />
                <col style={{ width:110 }} />
                <col style={{ width:90 }} />
                <col style={{ width:90 }} />
              </colgroup>
              <thead>
                <tr>
                  <th></th>
                  <th>Nombre</th>
                  <th>Matrícula</th>
                  <th>Correo</th>
                  <th style={{ textAlign:'center' }}>Rol</th>
                  <th style={{ textAlign:'center' }}>Estado</th>
                  <th style={{ textAlign:'center' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => {
                  const correo  = u.correo || u.email || '—';
                  const nombre  = `${u.nombre || ''} ${u.apellidoPaterno || ''} ${u.apellidoMaterno || ''}`.trim() || '—';
                  const activo  = u.activo !== false;
                  const loading = loadingIds[u.id];
                  const rolUser = u.rol || 'usuario';

                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="user-avatar" style={{ width:34, height:34, fontSize:14 }}>
                          {nombre[0]?.toUpperCase() || '?'}
                        </div>
                      </td>
                      <td style={{ fontWeight:500 }}>{nombre}</td>
                      <td style={{ color:'var(--text-secondary)', fontSize:13 }}>{u.matricula || '—'}</td>
                      <td style={{ color:'var(--text-secondary)', fontSize:13 }}>{correo}</td>
                      <td style={{ textAlign:'center' }}>
                        {/* ✅ Badge de rol con color */}
                        <span className={`badge ${COLOR_ROL[rolUser] || 'green'}`}>
                          <span className="material-icons-round" style={{ fontSize:12 }}>
                            {rolUser === 'superadmin' ? 'shield' : rolUser === 'admin' ? 'manage_accounts' : 'person'}
                          </span>
                          {LABEL_ROL[rolUser] || rolUser}
                        </span>
                      </td>
                      <td style={{ textAlign:'center' }}>
                        <span className={`badge ${activo ? 'green' : 'red'}`}>
                          {activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="td-actions">
                        <div style={{ display:'flex', gap:6, justifyContent:'center' }}>
                          {/* ✅ Editar usuario */}
                          <button
                            className="action-btn"
                            title="Editar usuario"
                            onClick={() => handleAbrirEditar(u)}
                          >
                            <span className="material-icons-round">edit</span>
                          </button>
                          {/* Activar / Desactivar */}
                          <button
                            className="action-btn"
                            title={activo ? 'Desactivar cuenta' : 'Reactivar cuenta'}
                            disabled={loading}
                            onClick={() => handleToggleActivo(u)}
                            style={{ color: activo ? 'var(--amber)' : 'var(--green-primary)' }}
                          >
                            <span className="material-icons-round">
                              {activo ? 'person_off' : 'person'}
                            </span>
                          </button>
                          {/* Eliminar */}
                          <button
                            className="action-btn danger"
                            title="Eliminar usuario permanentemente"
                            disabled={loading}
                            onClick={() => handleEliminar(u)}
                          >
                            <span className="material-icons-round">delete_forever</span>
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
