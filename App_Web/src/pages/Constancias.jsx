import { useState, useEffect, useMemo } from 'react';
import { useApp } from '../hooks/useApp.jsx';
import {
  suscribirConfigConstancias,
  guardarConfigConstancias,
  suscribirConstancias,
  eliminarConstancia,
  toggleConstanciaItem,
  generarConstanciaPDF,
} from '../services/constanciasService.js';

const esURL = (url) => {
  if (!url?.trim()) return true;
  try { new URL(url); return true; } catch { return false; }
};

function yaFinalizo(item) {
  const estado = (item.estado || '').toUpperCase();
  if (estado === 'CANCELADO' || estado === 'FINALIZADO') return true;
  const fechaFinStr = (item.fechaFin && item.fechaFin.trim())
    ? item.fechaFin
    : (item.fechaEvento || item.fechaActividad || item.fecha || '');
  if (!fechaFinStr) return false;
  try {
    const [a, m, d] = fechaFinStr.split('-').map(Number);
    const hf = (item.horaFin || '23:59').split(':').map(Number);
    return new Date() > new Date(a, m - 1, d, hf[0], hf[1]);
  } catch { return false; }
}

const TABS = ['Gestión de Constancias', 'Registro de Constancias', 'Configuración'];
const TAB_ICONS = ['workspace_premium', 'list_alt', 'settings'];

export default function Constancias() {
  const { eventos = [], actividades = [] } = useApp();
  const [tab, setTab] = useState(0);
  const [config, setConfig] = useState({
    urlFormato: '', urlFirma: '',
    nombreResponsable: '', cargoResponsable: '', direccion: '',
  });
  const [guardando,     setGuardando]     = useState(false);
  const [guardadoOk,    setGuardadoOk]    = useState(false);
  const [errores,       setErrores]       = useState({});
  const [constancias,   setConstancias]   = useState([]);
  const [busqueda,      setBusqueda]      = useState('');
  const [loadingToggle, setLoadingToggle] = useState({});
  const [generandoPDF,  setGenerandoPDF]  = useState({});
  const [errPDF,        setErrPDF]        = useState('');

  useEffect(() => {
    const unsub = suscribirConfigConstancias(setConfig);
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = suscribirConstancias(setConstancias);
    return () => unsub();
  }, []);

  const set = (k, v) => {
    setConfig(p => ({ ...p, [k]: v }));
    setErrores(e => ({ ...e, [k]: undefined }));
    setGuardadoOk(false);
  };

  const validar = () => {
    const e = {};
    if (config.urlFormato && !esURL(config.urlFormato)) e.urlFormato = 'URL inválida';
    if (config.urlFirma   && !esURL(config.urlFirma))   e.urlFirma   = 'URL inválida';
    setErrores(e);
    return !Object.keys(e).length;
  };

  const handleGuardar = async () => {
    if (!validar()) return;
    setGuardando(true);
    try {
      await guardarConfigConstancias(config);
      setGuardadoOk(true);
      setTimeout(() => setGuardadoOk(false), 3000);
    } catch (err) { alert('Error: ' + err.message); }
    finally { setGuardando(false); }
  };

  const handleToggle = async (tipo, item) => {
    const col    = tipo === 'evento' ? 'eventos' : 'actividades';
    const actual = item.constanciaHabilitada === true;
    setLoadingToggle(p => ({ ...p, [item.id]: true }));
    try { await toggleConstanciaItem(col, item.id, !actual); }
    catch (err) { alert('Error: ' + err.message); }
    finally { setLoadingToggle(p => ({ ...p, [item.id]: false })); }
  };

  const handleGenerarPDF = async (c) => {
    setGenerandoPDF(p => ({ ...p, [c.id]: true }));
    setErrPDF('');
    try {
      await generarConstanciaPDF({
        nombreAlumno: c.nombreAlumno  || '',
        matricula:    c.matricula     || '',
        carrera:      c.carrera       || '',
        folio:        c.folio         || '',
        nombreEvento: c.tituloItem    || '',
        fechaInicio:  c.fechaInicio   || '',
        fechaFin:     c.fechaFin      || '',
        totalHoras:   c.duracionHoras || '',
      }, config);
    } catch (err) {
      setErrPDF(err.message);
      setTimeout(() => setErrPDF(''), 6000);
    } finally {
      setGenerandoPDF(p => ({ ...p, [c.id]: false }));
    }
  };

  const todosItems = useMemo(() => {
    const evs  = eventos.filter(e => yaFinalizo(e)).map(e => ({ ...e, _tipo: 'evento' }));
    const acts = actividades.filter(a => yaFinalizo(a)).map(a => ({ ...a, _tipo: 'actividad' }));
    return [...evs, ...acts].sort((a, b) => {
      const fa = a.fechaFin || a.fechaEvento || a.fechaActividad || a.fecha || '';
      const fb = b.fechaFin || b.fechaEvento || b.fechaActividad || b.fecha || '';
      return fb.localeCompare(fa);
    });
  }, [eventos, actividades]);

  const constanciasFiltradas = useMemo(() => {
    const q = busqueda.toLowerCase();
    return constancias.filter(c =>
      !q ||
      (c.folio        || '').toLowerCase().includes(q) ||
      (c.matricula    || '').toLowerCase().includes(q) ||
      (c.nombreAlumno || '').toLowerCase().includes(q)
    );
  }, [constancias, busqueda]);

  const errField = (k) => errores[k]
    ? <span style={{ color: 'var(--red-accent)', fontSize: 11, marginTop: 2 }}>{errores[k]}</span>
    : null;

  const tabStyle = (i) => ({
    padding: '9px 20px', borderRadius: 'var(--radius-md)', cursor: 'pointer',
    border: `1px solid ${tab === i ? 'var(--green-primary)' : 'var(--border)'}`,
    background: tab === i ? 'var(--green-muted)' : 'var(--bg-elevated)',
    color: tab === i ? 'var(--green-primary)' : 'var(--text-secondary)',
    fontSize: 13, fontWeight: 600, transition: 'all .2s', userSelect: 'none',
    display: 'flex', alignItems: 'center', gap: 6,
  });

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700 }}>
            Constancias
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
            Gestiona y genera constancias de participación
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {TABS.map((t, i) => (
          <div key={i} style={tabStyle(i)} onClick={() => setTab(i)}>
            <span className="material-icons-round" style={{ fontSize: 16 }}>{TAB_ICONS[i]}</span>
            {t}
          </div>
        ))}
      </div>

      {tab === 0 && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '18px 20px 12px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700 }}>
              Habilitar Constancias por Evento / Actividad
            </h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              Solo aparecen eventos y actividades finalizados, del más reciente al más antiguo.
            </p>
          </div>
          {todosItems.length === 0 ? (
            <div className="empty-state">
              <span className="material-icons-round">event_busy</span>
              <p>No hay eventos ni actividades finalizados aún</p>
            </div>
          ) : (
            <table className="event-table">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Título</th>
                  <th>Categoría</th>
                  <th>Fecha finalización</th>
                  <th style={{ textAlign: 'center' }}>Constancia</th>
                </tr>
              </thead>
              <tbody>
                {todosItems.map(item => {
                  const habilitada = item.constanciaHabilitada === true;
                  const loading    = loadingToggle[item.id];
                  const fecha      = item.fechaFin || item.fechaEvento || item.fechaActividad || item.fecha || '';
                  return (
                    <tr key={item._tipo + '-' + item.id}>
                      <td>
                        <span style={{
                          padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700,
                          background: item._tipo === 'evento' ? 'rgba(77,168,245,0.12)' : 'rgba(255,168,77,0.12)',
                          color: item._tipo === 'evento' ? 'var(--blue-accent)' : 'var(--amber)',
                        }}>
                          {item._tipo === 'evento' ? 'Evento' : 'Actividad'}
                        </span>
                      </td>
                      <td style={{ fontWeight: 500 }}>{item.titulo || '—'}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{item.categoria || '—'}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                        {fecha ? new Date(fecha + 'T00:00:00').toLocaleDateString('es-MX') : '—'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                          <div
                            onClick={() => !loading && handleToggle(item._tipo, item)}
                            style={{
                              width: 44, height: 24, borderRadius: 12,
                              cursor: loading ? 'default' : 'pointer',
                              background: habilitada ? 'var(--green-primary)' : 'var(--bg-elevated)',
                              border: '1px solid var(--border-strong)',
                              position: 'relative', transition: 'background .3s',
                              opacity: loading ? 0.6 : 1,
                            }}
                          >
                            <div style={{
                              width: 18, height: 18, borderRadius: '50%', background: 'white',
                              position: 'absolute', top: 2,
                              left: habilitada ? 22 : 2, transition: 'left .3s',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                            }} />
                          </div>
                          <span style={{
                            fontSize: 11, fontWeight: 600, minWidth: 70,
                            color: habilitada ? 'var(--green-primary)' : 'var(--text-muted)',
                          }}>
                            {loading ? '...' : habilitada ? 'Habilitado' : 'Deshabilitado'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === 1 && (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div style={{
            padding: '18px 20px 12px', borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700 }}>
                Registro de Constancias Generadas
              </h3>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Historial de todas las constancias descargadas
              </p>
            </div>
            <span className="badge green">{constanciasFiltradas.length}</span>
          </div>

          {errPDF && (
            <div style={{
              margin: '12px 20px 0', padding: '10px 14px',
              background: 'rgba(255,80,80,0.08)', border: '1px solid rgba(255,80,80,0.25)',
              borderRadius: 'var(--radius-sm)', color: 'var(--red-accent)',
              fontSize: 13, display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <span className="material-icons-round" style={{ fontSize: 16 }}>error</span>
              {errPDF}
            </div>
          )}

          <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
            <div className="search-bar">
              <span className="material-icons-round">search</span>
              <input
                placeholder="Buscar por folio, matrícula o nombre..."
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
              />
              {busqueda && (
                <span
                  className="material-icons-round"
                  style={{ cursor: 'pointer', fontSize: 18 }}
                  onClick={() => setBusqueda('')}
                >close</span>
              )}
            </div>
          </div>

          {constanciasFiltradas.length === 0 ? (
            <div className="empty-state">
              <span className="material-icons-round">workspace_premium</span>
              <p>{busqueda ? 'Sin resultados' : 'Aún no se han generado constancias'}</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="event-table">
                <thead>
                  <tr>
                    <th>Folio</th>
                    <th>Alumno</th>
                    <th>Matrícula</th>
                    <th>Evento / Actividad</th>
                    <th>Categoría</th>
                    <th>Fecha emisión</th>
                    <th style={{ textAlign: 'center' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {constanciasFiltradas.map(c => {
                    const fechaEmision = c.fechaEmision?.seconds
                      ? new Date(c.fechaEmision.seconds * 1000).toLocaleDateString('es-MX')
                      : '—';
                    return (
                      <tr key={c.id}>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--green-primary)', fontWeight: 700 }}>
                            {c.folio}
                          </span>
                        </td>
                        <td style={{ fontWeight: 500 }}>{c.nombreAlumno || '—'}</td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{c.matricula || '—'}</td>
                        <td style={{ fontSize: 13 }}>
                          <div>{c.tituloItem || '—'}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {c.tipoItem === 'evento' ? 'Evento' : 'Actividad'}
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{c.categoria || '—'}</td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{fechaEmision}</td>
                        <td className="td-actions">
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                            <button
                              className="action-btn"
                              title="Generar constancia PDF"
                              disabled={generandoPDF[c.id]}
                              onClick={() => handleGenerarPDF(c)}
                              style={{ color: 'var(--green-primary)' }}
                            >
                              <span className="material-icons-round">
                                {generandoPDF[c.id] ? 'hourglass_empty' : 'print'}
                              </span>
                            </button>
                            <button
                              className="action-btn danger"
                              title="Eliminar registro"
                              onClick={() => { if (window.confirm('¿Eliminar este registro?')) eliminarConstancia(c.id); }}
                            >
                              <span className="material-icons-round">delete</span>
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
      )}

      {tab === 2 && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>

            <div className="card" style={{ padding: 22 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(77,168,245,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="material-icons-round" style={{ color: 'var(--blue-accent)', fontSize: 20 }}>web</span>
                </div>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 14 }}>Formato de Constancia</p>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>URL de la plantilla HTML</p>
                </div>
              </div>
              <div className="field">
                <label>URL de la plantilla HTML</label>
                <input
                  placeholder="https://samygithub.github.io/xtraujat-constancia/constancia.html"
                  value={config.urlFormato}
                  onChange={e => set('urlFormato', e.target.value)}
                />
                {errField('urlFormato')}
                <span style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4, display: 'block' }}>
                  URL de GitHub Pages donde está tu constancia.html
                </span>
              </div>
            </div>

            <div className="card" style={{ padding: 22 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,168,77,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="material-icons-round" style={{ color: 'var(--amber)', fontSize: 20 }}>draw</span>
                </div>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 14 }}>Firma del Responsable</p>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Imagen PNG con fondo transparente</p>
                </div>
              </div>
              <div className="field" style={{ marginBottom: 8 }}>
                <label>URL de la firma</label>
                <input
                  placeholder="https://i.imgur.com/..."
                  value={config.urlFirma}
                  onChange={e => set('urlFirma', e.target.value)}
                />
                {errField('urlFirma')}
              </div>
              {config.urlFirma && esURL(config.urlFirma) && (
                <div style={{ background: 'white', padding: 8, borderRadius: 8, border: '1px solid var(--border)', textAlign: 'center' }}>
                  <img
                    src={config.urlFirma}
                    alt="Firma"
                    style={{ maxHeight: 70, maxWidth: '100%', objectFit: 'contain' }}
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 22 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(45,211,111,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="material-icons-round" style={{ color: 'var(--green-primary)', fontSize: 20 }}>badge</span>
                </div>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 14 }}>Datos del Responsable</p>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Aparecen al pie de la constancia</p>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="field">
                  <label>Nombre completo</label>
                  <input placeholder="Dr. Juan Pérez García" value={config.nombreResponsable} onChange={e => set('nombreResponsable', e.target.value)} />
                </div>
                <div className="field">
                  <label>Cargo</label>
                  <input placeholder="Coordinador de Extensión" value={config.cargoResponsable} onChange={e => set('cargoResponsable', e.target.value)} />
                </div>
                <div className="field">
                  <label>Dirección o Dependencia</label>
                  <input placeholder="División Académica de Ciencias Básicas" value={config.direccion} onChange={e => set('direccion', e.target.value)} />
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <button className="btn-primary" onClick={handleGuardar} disabled={guardando} style={{ padding: '10px 32px' }}>
              <span className="material-icons-round">{guardando ? 'hourglass_empty' : 'save'}</span>
              {guardando ? 'Guardando...' : 'Guardar Configuración'}
            </button>
            {guardadoOk && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--green-primary)', fontSize: 13 }}>
                <span className="material-icons-round" style={{ fontSize: 18 }}>check_circle</span>
                Configuración guardada
              </div>
            )}
          </div>

          {config.urlFormato && esURL(config.urlFormato) && (
            <div className="card" style={{ padding: 22 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(160,140,220,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span className="material-icons-round" style={{ color: '#b57bee', fontSize: 20 }}>preview</span>
                  </div>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 14 }}>Vista Previa del Formato</p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Así se verá la constancia con los datos del alumno</p>
                  </div>
                </div>
                <button
                  onClick={() => window.open(config.urlFormato, '_blank')}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12 }}
                >
                  <span className="material-icons-round" style={{ fontSize: 16 }}>open_in_new</span>
                  Abrir plantilla
                </button>
              </div>
              <div style={{ width: '100%', height: '430px', borderRadius: 10, border: '1px solid var(--border)', overflow: 'hidden', background: '#e8e8e8', position: 'relative' }}>
                <iframe
                  src={config.urlFormato}
                  title="Vista previa"
                  style={{ width: '1056px', height: '816px', border: 'none', transformOrigin: 'top left', transform: 'scale(0.52)', pointerEvents: 'none', position: 'absolute', top: 0, left: 0 }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
