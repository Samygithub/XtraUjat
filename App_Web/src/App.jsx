import { useApp } from './hooks/useApp.jsx';
import Sidebar          from './components/layout/Sidebar.jsx';
import Topbar           from './components/layout/Topbar.jsx';
import Login            from './pages/Login.jsx';
import Inicio           from './pages/Inicio.jsx';
import Eventos          from './pages/Eventos.jsx';
import EventoForm       from './pages/EventoForm.jsx';
import DetalleEvento    from './pages/DetalleEvento.jsx';
import Actividades      from './pages/Actividades.jsx';
import ActividadForm    from './pages/ActividadForm.jsx';
import DetalleActividad from './pages/DetalleActividad.jsx';
import Usuarios         from './pages/Usuarios.jsx';
import DetalleUsuario   from './pages/DetalleUsuario.jsx';
import Notificaciones   from './pages/Notificaciones.jsx';
import NotifForm        from './pages/NotifForm.jsx';
import DetalleNotif     from './pages/DetalleNotif.jsx';
import Configuracion    from './pages/Configuracion.jsx';
import Reportes         from './pages/Reportes.jsx';
import Constancias      from './pages/Constancias.jsx';

function PageRouter() {
  const { page } = useApp();
  switch (page) {
    case 'inicio':            return <Inicio />;
    case 'eventos':           return <Eventos />;
    case 'crear_evento':      return <EventoForm />;
    case 'editar_evento':     return <EventoForm />;
    case 'detalle_evento':    return <DetalleEvento />;
    case 'actividades':       return <Actividades />;
    case 'crear_actividad':   return <ActividadForm />;
    case 'editar_actividad':  return <ActividadForm />;
    case 'detalle_actividad': return <DetalleActividad />;
    case 'usuarios':          return <Usuarios />;
    case 'detalle_usuario':   return <DetalleUsuario />;
    case 'notificaciones':    return <Notificaciones />;
    case 'crear_notif':       return <NotifForm />;
    case 'editar_notif':      return <NotifForm />;
    case 'detalle_notif':     return <DetalleNotif />;
    case 'reportes':          return <Reportes />;
    case 'constancias':       return <Constancias />;
    case 'configuracion':     return <Configuracion />;
    default:                  return <Inicio />;
  }
}

// Pantalla de carga mientras Firebase verifica la sesión
function LoadingScreen() {
  return (
    <div style={{
      minHeight:'100vh',
      display:'flex',
      flexDirection:'column',
      alignItems:'center',
      justifyContent:'center',
      background:'var(--bg-base)',
      gap:16,
    }}>
      <div style={{
        width:56, height:56,
        borderRadius:16,
        background:'var(--green-primary)',
        display:'flex', alignItems:'center', justifyContent:'center',
        boxShadow:'0 0 32px rgba(45,211,111,0.35)',
        animation:'pulse 1.5s ease-in-out infinite',
      }}>
        <span style={{ fontSize:30, color:'var(--bg-base)', fontWeight:900 }}>X</span>
      </div>
      <p style={{ color:'var(--text-muted)', fontSize:14 }}>Verificando sesión...</p>
      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1);    box-shadow: 0 0 32px rgba(45,211,111,0.35); }
          50%       { transform: scale(1.08); box-shadow: 0 0 48px rgba(45,211,111,0.55); }
        }
      `}</style>
    </div>
  );
}

export default function App() {
  const { authed, authLoading } = useApp();

  // Espera a que Firebase confirme si hay sesión activa
  if (authLoading) return <LoadingScreen />;

  if (!authed) return <Login />;

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-area">
        <Topbar />
        <div className="page-content">
          <PageRouter />
        </div>
      </div>
    </div>
  );
}
