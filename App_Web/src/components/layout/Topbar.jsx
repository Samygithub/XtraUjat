import { useApp } from '../../hooks/useApp.jsx';

const PAGE_META = {
  inicio:            { section: null,             title: 'Panel Administrativo' },
  eventos:           { section: null,             title: 'Gestión de Eventos' },
  crear_evento:      { section: 'eventos',        title: 'Crear Nuevo Evento' },
  editar_evento:     { section: 'eventos',        title: 'Editar Evento' },
  detalle_evento:    { section: 'eventos',        title: 'Detalle del Evento' },
  actividades:       { section: null,             title: 'Gestión de Actividades' },
  crear_actividad:   { section: 'actividades',    title: 'Crear Nueva Actividad' },
  editar_actividad:  { section: 'actividades',    title: 'Editar Actividad' },
  detalle_actividad: { section: 'actividades',    title: 'Detalle de Actividad' },
  usuarios:          { section: null,             title: 'Usuarios Registrados' },
  detalle_usuario:   { section: 'usuarios',       title: 'Perfil de Usuario' },
  notificaciones:    { section: null,             title: 'Notificaciones' },
  crear_notif:       { section: 'notificaciones', title: 'Nueva Notificación' },
  editar_notif:      { section: 'notificaciones', title: 'Editar Notificación' },
  detalle_notif:     { section: 'notificaciones', title: 'Detalle de Notificación' },
  configuracion:     { section: null,             title: 'Configuración' },
};

export default function Topbar() {
  const { page, navigate, adminProfile } = useApp();
  const meta = PAGE_META[page] || { section: null, title: page };

  const initials = adminProfile
    ? `${adminProfile.nombre[0]}${adminProfile.apellidoPaterno[0]}`
    : 'AU';

  return (
    <header className="topbar">
      <div style={{ flex: 1 }}>
        <div className="breadcrumb">
          <span>XtraUJAT</span>
          <span className="sep material-icons-round" style={{ fontSize: 14 }}>chevron_right</span>
          {meta.section && (
            <>
              <span style={{ cursor: 'pointer' }} onClick={() => navigate(meta.section)}>
                {PAGE_META[meta.section]?.title || meta.section}
              </span>
              <span className="sep material-icons-round" style={{ fontSize: 14 }}>chevron_right</span>
            </>
          )}
          <span className="current">{meta.title}</span>
        </div>
        <div className="topbar-title" style={{ marginTop: 1 }}>{meta.title}</div>
      </div>

      <div className="topbar-actions">
        <div
          onClick={() => navigate('notificaciones')}
          style={{ width:36, height:36, borderRadius:10, background:'var(--bg-elevated)', border:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'var(--text-secondary)' }}
        >
          <span className="material-icons-round" style={{ fontSize:20 }}>notifications_none</span>
        </div>
        <div
          className="topbar-avatar"
          onClick={() => navigate('configuracion')}
          title="Configuración"
          style={{ cursor:'pointer' }}
        >
          {initials}
        </div>
      </div>
    </header>
  );
}
