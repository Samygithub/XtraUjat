import { useState, useMemo } from 'react';
import { useApp } from '../hooks/useApp.jsx';
import { formatFecha } from '../data/mockData.js';

// ── Helpers ───────────────────────────────────────────────────
const MESES = [
  'Enero','Febrero','Marzo','Abril','Mayo','Junio',
  'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'
];

const hoy = new Date();

function parseFecha(valor) {
  if (!valor) return null;
  if (valor?.seconds) return new Date(valor.seconds * 1000);
  if (typeof valor === 'string') return new Date(valor);
  return null;
}

function nombreMes(fecha) {
  const d = parseFecha(fecha);
  return d ? MESES[d.getMonth()] : '—';
}

function semanaDelMes(fecha) {
  const d = parseFecha(fecha);
  if (!d) return '—';
  return `Semana ${Math.ceil(d.getDate() / 7)}`;
}

// Genera los años disponibles (año actual y 2 anteriores)
const ANIOS = [hoy.getFullYear(), hoy.getFullYear() - 1, hoy.getFullYear() - 2];

export default function Reportes() {
  const { eventos = [], actividades = [], users = [] } = useApp();

  // ── Filtros ──────────────────────────────────────────────
  const [periodo,   setPeriodo]   = useState('mensual');  // anual | mensual | semanal
  const [anio,      setAnio]      = useState(hoy.getFullYear());
  const [mes,       setMes]       = useState(hoy.getMonth());     // 0-11
  const [semana,    setSemana]    = useState(Math.ceil(hoy.getDate() / 7)); // 1-5
  const [tipo,      setTipo]      = useState('todos');    // todos | eventos | actividades
  const [generando, setGenerando] = useState(false);

  // ── Filtrar items según periodo ───────────────────────────
  const itemsFiltrados = useMemo(() => {
    const pool = [];

    if (tipo !== 'actividades') {
      eventos.forEach(ev => {
        const f = parseFecha(ev.fechaEvento || ev.fecha);
        if (f) pool.push({ ...ev, _tipo: 'Evento', _fecha: f });
      });
    }
    if (tipo !== 'eventos') {
      actividades.forEach(ac => {
        const f = parseFecha(ac.fechaActividad || ac.fecha);
        if (f) pool.push({ ...ac, _tipo: 'Actividad', _fecha: f });
      });
    }

    return pool.filter(item => {
      const f = item._fecha;
      if (f.getFullYear() !== anio) return false;
      if (periodo === 'anual')   return true;
      if (periodo === 'mensual') return f.getMonth() === mes;
      if (periodo === 'semanal') {
        return f.getMonth() === mes &&
               Math.ceil(f.getDate() / 7) === semana;
      }
      return true;
    }).sort((a, b) => a._fecha - b._fecha);
  }, [eventos, actividades, tipo, periodo, anio, mes, semana]);

  // ── Estadísticas del reporte ─────────────────────────────
  const stats = useMemo(() => {
    const totalEventos     = itemsFiltrados.filter(i => i._tipo === 'Evento').length;
    const totalActividades = itemsFiltrados.filter(i => i._tipo === 'Actividad').length;
    const totalInscritos   = itemsFiltrados.reduce((s, i) => s + (i.inscritosCount || 0), 0);
    const finalizados      = itemsFiltrados.filter(i =>
      (i.estado || '').toUpperCase() === 'FINALIZADO').length;
    return { totalEventos, totalActividades, totalInscritos, finalizados };
  }, [itemsFiltrados]);

  // ── Texto descriptivo del periodo ────────────────────────
  const textoPeriodo = periodo === 'anual'
    ? `Año ${anio}`
    : periodo === 'mensual'
    ? `${MESES[mes]} ${anio}`
    : `Semana ${semana} de ${MESES[mes]} ${anio}`;

  // ── Generar PDF ──────────────────────────────────────────
  const generarPDF = async () => {
    setGenerando(true);
    try {
      // Importar jsPDF dinámicamente
      const { jsPDF }     = await import('jspdf');
      const { default: autoTable } = await import('jspdf-autotable');

      const doc  = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pW   = doc.internal.pageSize.getWidth();
      const pH   = doc.internal.pageSize.getHeight();
      const now  = new Date();

      // ── Fondo oscuro header ────────────────────────────
      doc.setFillColor(11, 37, 48);   // --bg-base
      doc.rect(0, 0, pW, 36, 'F');

      // Logo placeholder
      doc.setFillColor(45, 211, 111); // --green-primary
      doc.roundedRect(10, 7, 22, 22, 4, 4, 'F');
      doc.setTextColor(11, 37, 48);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('X', 21, 22, { align: 'center' });

      // Título
      doc.setTextColor(45, 211, 111);
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text('XtraUJAT — Reporte de Actividades', 38, 16);

      doc.setTextColor(200, 220, 210);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Periodo: ${textoPeriodo}  |  Generado: ${now.toLocaleDateString('es-MX')} ${now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}`, 38, 25);

      // ── Tarjetas de estadísticas ──────────────────────
      const tarjetas = [
        { label: 'Total Eventos',     valor: stats.totalEventos,     color: [77, 168, 245] },
        { label: 'Total Actividades', valor: stats.totalActividades, color: [255, 168, 77] },
        { label: 'Total Inscritos',   valor: stats.totalInscritos,   color: [45, 211, 111] },
        { label: 'Finalizados',       valor: stats.finalizados,      color: [160, 140, 220] },
      ];

      const cardW = (pW - 20) / tarjetas.length - 3;
      tarjetas.forEach((t, i) => {
        const x = 10 + i * (cardW + 3);
        doc.setFillColor(20, 55, 70);
        doc.roundedRect(x, 42, cardW, 22, 3, 3, 'F');
        doc.setFillColor(...t.color);
        doc.rect(x, 42, 3, 22, 'F');
        doc.setTextColor(...t.color);
        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        doc.text(`${t.valor}`, x + cardW / 2 + 2, 54, { align: 'center' });
        doc.setTextColor(180, 200, 195);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(t.label, x + cardW / 2 + 2, 60, { align: 'center' });
      });

      // ── Tabla principal ───────────────────────────────
      if (itemsFiltrados.length === 0) {
        doc.setTextColor(150, 170, 165);
        doc.setFontSize(12);
        doc.text('No hay eventos ni actividades en el periodo seleccionado.',
          pW / 2, 90, { align: 'center' });
      } else {
        autoTable(doc, {
          startY: 70,
          head: [['Tipo', 'Título', 'Categoría', 'Fecha', 'Horario', 'Ubicación', 'Estado', 'Inscritos']],
          body: itemsFiltrados.map(item => [
            item._tipo,
            item.titulo || item.nombre || '—',
            item.categoria || '—',
            item._fecha.toLocaleDateString('es-MX'),
            `${item.horaInicio || '—'} - ${item.horaFin || '—'}`,
            item.ubicacion || '—',
            item.estado   || '—',
            item.inscritosCount || 0,
          ]),
          headStyles: {
            fillColor: [11, 37, 48],
            textColor: [45, 211, 111],
            fontStyle: 'bold',
            fontSize: 9,
            lineColor: [45, 211, 111],
            lineWidth: 0.3,
          },
          bodyStyles: {
            fillColor: [16, 50, 65],
            textColor: [200, 220, 215],
            fontSize: 8,
            lineColor: [30, 70, 90],
            lineWidth: 0.2,
          },
          alternateRowStyles: {
            fillColor: [20, 60, 78],
          },
          columnStyles: {
            0: { cellWidth: 20,  fontStyle: 'bold' },
            1: { cellWidth: 55 },
            2: { cellWidth: 28 },
            3: { cellWidth: 25 },
            4: { cellWidth: 28 },
            5: { cellWidth: 45 },
            6: { cellWidth: 22 },
            7: { cellWidth: 18, halign: 'center' },
          },
          didParseCell: (data) => {
            // Colorear columna Estado
            if (data.section === 'body' && data.column.index === 6) {
              const estado = (data.cell.raw || '').toUpperCase();
              if (estado === 'FINALIZADO') data.cell.styles.textColor = [150, 160, 155];
              if (estado === 'EN_CURSO')   data.cell.styles.textColor = [45, 211, 111];
              if (estado === 'CANCELADO')  data.cell.styles.textColor = [255, 100, 100];
            }
            // Colorear columna Tipo
            if (data.section === 'body' && data.column.index === 0) {
              const tipo = (data.cell.raw || '');
              data.cell.styles.textColor = tipo === 'Evento'
                ? [77, 168, 245] : [255, 168, 77];
            }
          },
          margin: { left: 10, right: 10 },
        });
      }

      // ── Pie de página ─────────────────────────────────
      const totalPags = doc.internal.getNumberOfPages();
      for (let p = 1; p <= totalPags; p++) {
        doc.setPage(p);
        doc.setFillColor(11, 37, 48);
        doc.rect(0, pH - 10, pW, 10, 'F');
        doc.setTextColor(80, 110, 100);
        doc.setFontSize(7);
        doc.text(`XtraUJAT — Sistema de Gestión de Eventos UJAT  |  Página ${p} de ${totalPags}`,
          pW / 2, pH - 3.5, { align: 'center' });
      }

      // ── Descargar ─────────────────────────────────────
      const nombreArchivo = `XtraUJAT_Reporte_${textoPeriodo.replace(/\s+/g, '_')}.pdf`;
      doc.save(nombreArchivo);

    } catch (err) {
      alert('Error al generar PDF. Verifica que jspdf y jspdf-autotable estén instalados.\n\n' + err.message);
      console.error(err);
    } finally {
      setGenerando(false);
    }
  };

  // ── Render ────────────────────────────────────────────────
  const btnFiltro = (val, actual, setter, label, icon) => (
    <div
      onClick={() => setter(val)}
      style={{
        display:'flex', alignItems:'center', gap:7,
        padding:'9px 18px', borderRadius:'var(--radius-md)', cursor:'pointer',
        border:`1px solid ${actual === val ? 'var(--green-primary)' : 'var(--border)'}`,
        background: actual === val ? 'var(--green-muted)' : 'var(--bg-elevated)',
        color: actual === val ? 'var(--green-primary)' : 'var(--text-secondary)',
        fontSize:13, fontWeight:500, transition:'all .2s',
        userSelect:'none',
      }}
    >
      <span className="material-icons-round" style={{ fontSize:17 }}>{icon}</span>
      {label}
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="page-header" style={{ marginBottom:24 }}>
        <div>
          <h1 style={{ fontFamily:'var(--font-display)', fontSize:26, fontWeight:700 }}>
            Reportes
          </h1>
          <p style={{ color:'var(--text-muted)', fontSize:13, marginTop:4 }}>
            Genera e imprime reportes de eventos y actividades en PDF
          </p>
        </div>
        <button
          className="btn-primary"
          onClick={generarPDF}
          disabled={generando}
          style={{ gap:8, padding:'10px 24px', fontSize:14 }}
        >
          <span className="material-icons-round">
            {generando ? 'hourglass_empty' : 'picture_as_pdf'}
          </span>
          {generando ? 'Generando...' : 'Descargar PDF'}
        </button>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'320px 1fr', gap:20, alignItems:'start' }}>

        {/* ── Panel de filtros ─────────────────────────── */}
        <div className="card" style={{ padding:24, display:'flex', flexDirection:'column', gap:20 }}>
          <h3 style={{ fontFamily:'var(--font-display)', fontSize:16, fontWeight:700 }}>
            Configurar Reporte
          </h3>

          {/* Tipo de contenido */}
          <div>
            <label style={{ fontSize:12, color:'var(--text-muted)', fontWeight:600,
                textTransform:'uppercase', letterSpacing:1, display:'block', marginBottom:8 }}>
              Incluir
            </label>
            <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
              {btnFiltro('todos',       tipo, setTipo, 'Eventos y Actividades', 'apps')}
              {btnFiltro('eventos',     tipo, setTipo, 'Solo Eventos',          'event')}
              {btnFiltro('actividades', tipo, setTipo, 'Solo Actividades',      'local_activity')}
            </div>
          </div>

          {/* Periodo */}
          <div>
            <label style={{ fontSize:12, color:'var(--text-muted)', fontWeight:600,
                textTransform:'uppercase', letterSpacing:1, display:'block', marginBottom:8 }}>
              Periodo
            </label>
            <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
              {btnFiltro('anual',    periodo, setPeriodo, 'Anual',   'calendar_today')}
              {btnFiltro('mensual',  periodo, setPeriodo, 'Mensual', 'date_range')}
              {btnFiltro('semanal',  periodo, setPeriodo, 'Semanal', 'view_week')}
            </div>
          </div>

          {/* Año */}
          <div>
            <label style={{ fontSize:12, color:'var(--text-muted)', fontWeight:600,
                textTransform:'uppercase', letterSpacing:1, display:'block', marginBottom:8 }}>
              Año
            </label>
            <select
              value={anio}
              onChange={e => setAnio(Number(e.target.value))}
              style={{ width:'100%' }}
            >
              {ANIOS.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>

          {/* Mes (si no es anual) */}
          {periodo !== 'anual' && (
            <div>
              <label style={{ fontSize:12, color:'var(--text-muted)', fontWeight:600,
                  textTransform:'uppercase', letterSpacing:1, display:'block', marginBottom:8 }}>
                Mes
              </label>
              <select value={mes} onChange={e => setMes(Number(e.target.value))} style={{ width:'100%' }}>
                {MESES.map((m, i) => <option key={i} value={i}>{m}</option>)}
              </select>
            </div>
          )}

          {/* Semana (solo si semanal) */}
          {periodo === 'semanal' && (
            <div>
              <label style={{ fontSize:12, color:'var(--text-muted)', fontWeight:600,
                  textTransform:'uppercase', letterSpacing:1, display:'block', marginBottom:8 }}>
                Semana del mes
              </label>
              <select value={semana} onChange={e => setSemana(Number(e.target.value))} style={{ width:'100%' }}>
                {[1,2,3,4,5].map(s => (
                  <option key={s} value={s}>Semana {s}</option>
                ))}
              </select>
            </div>
          )}

          {/* Resumen de selección */}
          <div style={{
            padding:'12px 14px', background:'rgba(45,211,111,0.07)',
            borderRadius:'var(--radius-sm)', border:'1px solid rgba(45,211,111,0.15)',
          }}>
            <p style={{ fontSize:12, color:'var(--text-muted)', marginBottom:4 }}>
              Periodo seleccionado:
            </p>
            <p style={{ fontSize:14, fontWeight:700, color:'var(--green-primary)' }}>
              {textoPeriodo}
            </p>
            <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:4 }}>
              {itemsFiltrados.length} registro{itemsFiltrados.length !== 1 ? 's' : ''} encontrado{itemsFiltrados.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {/* ── Vista previa ─────────────────────────────── */}
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

          {/* Tarjetas de stats */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
            {[
              { label:'Eventos',     val: stats.totalEventos,     icon:'event',         color:'var(--blue-accent)' },
              { label:'Actividades', val: stats.totalActividades, icon:'local_activity', color:'var(--amber)' },
              { label:'Inscritos',   val: stats.totalInscritos,   icon:'group',          color:'var(--green-primary)' },
              { label:'Finalizados', val: stats.finalizados,      icon:'check_circle',   color:'#b57bee' },
            ].map(s => (
              <div key={s.label} className="card" style={{ padding:16, textAlign:'center' }}>
                <span className="material-icons-round" style={{ color:s.color, fontSize:28 }}>{s.icon}</span>
                <p style={{ fontSize:28, fontWeight:800, color:s.color, lineHeight:1.1, marginTop:4 }}>{s.val}</p>
                <p style={{ fontSize:12, color:'var(--text-muted)', marginTop:4 }}>{s.label}</p>
              </div>
            ))}
          </div>

          {/* Tabla de vista previa */}
          <div className="card" style={{ overflow:'hidden' }}>
            <div style={{ padding:'16px 20px 12px', borderBottom:'1px solid var(--border)',
                display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <h3 style={{ fontFamily:'var(--font-display)', fontSize:17, fontWeight:700 }}>
                Vista Previa — {textoPeriodo}
              </h3>
              <span className="badge green">{itemsFiltrados.length}</span>
            </div>

            {itemsFiltrados.length === 0 ? (
              <div className="empty-state">
                <span className="material-icons-round">event_busy</span>
                <p>No hay registros para el periodo seleccionado.</p>
              </div>
            ) : (
              <div style={{ overflowX:'auto' }}>
                <table className="event-table">
                  <thead>
                    <tr>
                      <th>Tipo</th>
                      <th>Título</th>
                      <th>Categoría</th>
                      <th>Fecha</th>
                      <th>Horario</th>
                      <th>Ubicación</th>
                      <th style={{ textAlign:'center' }}>Estado</th>
                      <th style={{ textAlign:'center' }}>Inscritos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itemsFiltrados.map((item, i) => {
                      const estado = (item.estado || '').toUpperCase();
                      const estadoColor = estado === 'EN_CURSO'   ? 'var(--green-primary)'
                                        : estado === 'CANCELADO'  ? 'var(--red-accent)'
                                        : estado === 'FINALIZADO' ? 'var(--text-muted)'
                                        : 'var(--text-secondary)';
                      return (
                        <tr key={i}>
                          <td>
                            <span style={{
                              padding:'3px 8px', borderRadius:6, fontSize:11, fontWeight:700,
                              background: item._tipo === 'Evento'
                                ? 'rgba(77,168,245,0.12)' : 'rgba(255,168,77,0.12)',
                              color: item._tipo === 'Evento'
                                ? 'var(--blue-accent)' : 'var(--amber)',
                            }}>
                              {item._tipo}
                            </span>
                          </td>
                          <td style={{ fontWeight:500 }}>{item.titulo || item.nombre}</td>
                          <td style={{ color:'var(--text-secondary)', fontSize:13 }}>{item.categoria || '—'}</td>
                          <td style={{ color:'var(--text-secondary)', fontSize:13 }}>
                            {item._fecha.toLocaleDateString('es-MX')}
                          </td>
                          <td style={{ color:'var(--text-secondary)', fontSize:13 }}>
                            {item.horaInicio || '—'} - {item.horaFin || '—'}
                          </td>
                          <td style={{ color:'var(--text-secondary)', fontSize:13 }}>
                            {item.ubicacion || '—'}
                          </td>
                          <td style={{ textAlign:'center' }}>
                            <span style={{ fontSize:12, fontWeight:600, color: estadoColor }}>
                              {item.estado || '—'}
                            </span>
                          </td>
                          <td style={{ textAlign:'center', fontWeight:700, color:'var(--green-primary)' }}>
                            {item.inscritosCount || 0}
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
      </div>
    </div>
  );
}
