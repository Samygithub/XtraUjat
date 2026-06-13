import { useApp } from '../../hooks/useApp.jsx';

const MAIN_NAV = [
  { key: 'inicio',         label: 'Inicio',          icon: 'home' },
  { key: 'eventos',        label: 'Eventos',          icon: 'event' },
  { key: 'actividades',    label: 'Actividades',      icon: 'local_activity' },
  { key: 'usuarios',       label: 'Usuarios',         icon: 'group' },
];

const SYS_NAV = [
  { key: 'reportes',      label: 'Reportes',      icon: 'picture_as_pdf' },
  { key: 'constancias',   label: 'Constancias',   icon: 'workspace_premium' },
  { key: 'notificaciones', label: 'Notificaciones',   icon: 'notifications' },
  { key: 'configuracion',  label: 'Configuración',    icon: 'settings' },
];

const SUB_PAGES = {
  detalle_evento:    'eventos',
  crear_evento:      'eventos',
  editar_evento:     'eventos',
  detalle_actividad: 'actividades',
  crear_actividad:   'actividades',
  editar_actividad:  'actividades',
  detalle_notif:     'notificaciones',
  crear_notif:       'notificaciones',
  editar_notif:      'notificaciones',
  detalle_usuario:   'usuarios',
};

export default function Sidebar() {
  const { page, navigate, logout } = useApp();
  const activeKey = SUB_PAGES[page] || page;

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon"><span>X</span></div>
        <span className="sidebar-logo-text">Xtra<em>UJAT</em></span>
      </div>

      <nav className="sidebar-nav">
        <span className="sidebar-section-label">Menú Principal</span>
        {MAIN_NAV.map(item => (
          <div
            key={item.key}
            className={`nav-item ${activeKey === item.key ? 'active' : ''}`}
            onClick={() => navigate(item.key)}
          >
            <span className="material-icons-round">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </div>
        ))}

        <span className="sidebar-section-label" style={{ marginTop: 12 }}>Sistema</span>
        {SYS_NAV.map(item => (
          <div
            key={item.key}
            className={`nav-item ${activeKey === item.key ? 'active' : ''}`}
            onClick={() => navigate(item.key)}
          >
            <span className="material-icons-round">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="btn-logout" onClick={logout}>
          <span className="material-icons-round" style={{ fontSize: 18 }}>logout</span>
          <span>Cerrar sesión</span>
        </button>
      </div>
    </aside>
  );
}
