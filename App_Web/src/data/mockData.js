// ── Mock Data ─────────────────────────────────────────────

// ── Helper: convierte Timestamp de Firestore, Date, o string a string legible ──
export function formatFecha(valor) {
  if (!valor) return '—';
  // Firestore Timestamp: tiene .seconds y .nanoseconds
  if (valor && typeof valor === 'object' && 'seconds' in valor) {
    return new Date(valor.seconds * 1000).toLocaleDateString('es-MX');
  }
  // Date nativo
  if (valor instanceof Date) {
    return valor.toLocaleDateString('es-MX');
  }
  // String normal (ej: '2025-12-10')
  return String(valor);
}

// ── Helper: convierte Timestamp a string de fecha y hora ──
export function formatFechaHora(valor) {
  if (!valor) return '—';
  if (valor && typeof valor === 'object' && 'seconds' in valor) {
    return new Date(valor.seconds * 1000).toLocaleString('es-MX');
  }
  if (valor instanceof Date) return valor.toLocaleString('es-MX');
  return String(valor);
}

export const mockUsers = [
  { id: 1, nombre: 'Samu Rodríguez Jimenez',    matricula: '212h17162', email: 'one765464@gmail.com',    rol: 'usuario' },
  { id: 2, nombre: 'Santiago Juarez Perez',      matricula: '212147325', email: 'santiagojuaper@gmail.com', rol: 'usuario' },
  { id: 3, nombre: 'Amauri Hernandez Galvez',    matricula: '212170005', email: 'mauhgalvez@gmail.com',    rol: 'usuario' },
  { id: 4, nombre: 'Raquel Dolores Magaña Gar.', matricula: '221117021', email: 'mgraquel936@gmail.com',   rol: 'usuario' },
  { id: 5, nombre: 'Carlos Menéndez Torres',     matricula: '219045123', email: 'cmenendez@gmail.com',     rol: 'usuario' },
  { id: 6, nombre: 'Fernanda López Ruiz',        matricula: '220089067', email: 'flopez22@gmail.com',      rol: 'usuario' },
  { id: 7, nombre: 'jddndn jsnsb ndnddn',        matricula: '444444444', email: 'aaa@gmail.com',           rol: 'usuario' },
];

export const mockEventos = [
  { id: 1, titulo: 'Torneo de Fútbol UJAT 2025', descripcion: 'Torneo interfacultades de fútbol varonil y femenil.', ubicacion: 'Cancha Principal DAEA', categoria: 'Deportivo', estado: 'EN_CURSO', fecha: '2025-12-10', horaInicio: '10:00', horaFin: '12:00', foto: '', inscritos: [1,2,4] },
  { id: 2, titulo: 'Conferencia de Inteligencia Artificial', descripcion: 'Ponentes internacionales presentarán los avances más recientes en IA.', ubicacion: 'Auditorio Central UJAT', categoria: 'Académico', estado: 'PENDIENTE', fecha: '2025-12-15', horaInicio: '09:00', horaFin: '14:00', foto: 'https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=800&q=80', inscritos: [1,3,5,6] },
  { id: 3, titulo: 'Festival Cultural de Tabasco', descripcion: 'Celebración de la riqueza cultural tabasqueña con danza, música y gastronomía.', ubicacion: 'Plaza Central UJAT', categoria: 'Cultural', estado: 'PENDIENTE', fecha: '2025-12-20', horaInicio: '16:00', horaFin: '21:00', foto: '', inscritos: [2,3,6,7] },
  { id: 4, titulo: 'Jornada de Integración Social', descripcion: 'Actividades de convivencia y networking entre estudiantes.', ubicacion: 'Área Verde Campus', categoria: 'Social', estado: 'FINALIZADO', fecha: '2025-11-30', horaInicio: '11:00', horaFin: '15:00', foto: '', inscritos: [1,4,5] },
  { id: 5, titulo: 'Taller de Emprendimiento', descripcion: 'Aprende las bases para crear tu startup: modelo de negocio, pitch y financiamiento.', ubicacion: 'Sala de Conferencias B', categoria: 'Académico', estado: 'EN_CURSO', fecha: '2025-12-08', horaInicio: '08:00', horaFin: '13:00', foto: '', inscritos: [2,5,6,7] },
  { id: 6, titulo: 'Exposición de Arte Universitario', descripcion: 'Muestra de obras de estudiantes de Diseño, Arquitectura y Artes Visuales.', ubicacion: 'Galería UJAT Norte', categoria: 'Cultural', estado: 'CANCELADO', fecha: '2025-12-05', horaInicio: '10:00', horaFin: '18:00', foto: '', inscritos: [3] },
];

export const mockActividades = [
  { id: 1, titulo: 'Taller de Programación Web', descripcion: 'Aprende HTML, CSS y JavaScript desde cero con ejercicios prácticos.', ubicacion: 'Lab de Cómputo A', categoria: 'Taller', estado: 'EN_CURSO', fecha: '2025-12-12', horaInicio: '09:00', horaFin: '13:00', foto: '', inscritos: [1,2,5] },
  { id: 2, titulo: 'Conferencia: Cambio Climático', descripcion: 'Expertos internacionales abordan el impacto del cambio climático en México.', ubicacion: 'Auditorio DAIA', categoria: 'Conferencia', estado: 'PENDIENTE', fecha: '2025-12-18', horaInicio: '10:00', horaFin: '13:00', foto: '', inscritos: [3,4,6] },
  { id: 3, titulo: 'Curso de Inglés B2', descripcion: 'Preparación para el nivel B2 del Marco Común Europeo de Referencia.', ubicacion: 'Aula 204 DAEA', categoria: 'Curso', estado: 'EN_CURSO', fecha: '2025-12-10', horaInicio: '16:00', horaFin: '18:00', foto: '', inscritos: [2,5,7] },
  { id: 4, titulo: 'Asesorías de Cálculo Diferencial', descripcion: 'Sesiones de apoyo académico para estudiantes de primer semestre.', ubicacion: 'Sala de Tutorías 3', categoria: 'Asesorías', estado: 'EN_CURSO', fecha: '2025-12-09', horaInicio: '07:00', horaFin: '09:00', foto: '', inscritos: [1,3] },
  { id: 5, titulo: 'Verano Científico UJAT 2025', descripcion: 'Programa intensivo de investigación para estudiantes sobresalientes.', ubicacion: 'Centro de Investigación', categoria: 'Verano científico', estado: 'PENDIENTE', fecha: '2026-06-15', horaInicio: '08:00', horaFin: '17:00', foto: '', inscritos: [4,6] },
  { id: 6, titulo: 'Taller de Fotografía Digital', descripcion: 'Técnicas avanzadas de composición y edición fotográfica.', ubicacion: 'Estudio Creativo UJAT', categoria: 'Taller', estado: 'CANCELADO', fecha: '2025-12-03', horaInicio: '14:00', horaFin: '17:00', foto: '', inscritos: [] },
];

export const mockNotificaciones = [
  { id: 1, titulo: 'Recordatorio: Torneo de Fútbol', mensaje: 'El Torneo de Fútbol UJAT 2025 comienza mañana a las 10:00. ¡Prepárate!', destinatario: 'Participantes de eventos', programacion: 'Inmediatamente', estado: 'ENVIADA', fecha: '2025-12-09' },
  { id: 2, titulo: 'Nueva actividad disponible', mensaje: 'Se ha publicado el Taller de Programación Web. ¡Inscríbete ahora!', destinatario: 'Todos estudiantes', programacion: '2025-12-08 08:00', estado: 'ENVIADA', fecha: '2025-12-08' },
  { id: 3, titulo: 'Cancelación: Taller de Fotografía', mensaje: 'Lamentamos informar que el Taller de Fotografía Digital ha sido cancelado.', destinatario: 'Participantes de eventos', programacion: 'Inmediatamente', estado: 'ENVIADA', fecha: '2025-12-03' },
  { id: 4, titulo: 'Convocatoria Verano Científico', mensaje: 'Abre la convocatoria para el Verano Científico UJAT 2025. ¡Postúlate!', destinatario: 'Todos estudiantes', programacion: '2025-12-15 09:00', estado: 'PROGRAMADA', fecha: '2025-12-15' },
  { id: 5, titulo: 'Mantenimiento del sistema', mensaje: 'El sistema estará en mantenimiento el domingo de 02:00 a 04:00 hrs.', destinatario: 'Organizadores', programacion: '2025-12-14 20:00', estado: 'PROGRAMADA', fecha: '2025-12-14' },
];

export const mockAdmin = {
  nombre: 'Admin',
  apellidoPaterno: 'Universitario',
  apellidoMaterno: 'UJAT',
  matricula: 'ADM2024001',
  cargo: 'Administrador del Sistema',
  correo: 'admin@ujat.mx',
};

// ── Actividades ────────────────────────────────────────────
export const CATEGORIAS_ACTIVIDAD = ['Taller','Conferencia','Curso','Asesorías','Verano científico','Otro'];
export const ESTADOS = ['EN_CURSO','CANCELADO','FINALIZADO','PENDIENTE'];
export const CATEGORIAS = ['Académico','Deportivo','Social','Cultural','Otro'];
export const DESTINATARIOS = ['Todos estudiantes','Participantes de eventos','Organizadores','Usuario específico','Categoría determinada','Otro'];

// ── Icon/color helpers ─────────────────────────────────────
export const actividadIcon = (cat) => ({
  Taller:             'construction',
  Conferencia:        'record_voice_over',
  Curso:              'menu_book',
  Asesorías:          'support_agent',
  'Verano científico':'science',
  Otro:               'category',
}[cat] || 'local_activity');

export const actividadColor = (cat) => ({
  Taller:             'green',
  Conferencia:        'blue',
  Curso:              'amber',
  Asesorías:          'teal',
  'Verano científico':'purple',
  Otro:               '',
}[cat] || '');

export const categoryIcon = (cat) => ({
  Académico: 'school',
  Deportivo: 'sports_soccer',
  Social:    'people',
  Cultural:  'palette',
  Otro:      'category',
}[cat] || 'event');

export const categoryColor = (cat) => ({
  Académico: 'blue',
  Deportivo: 'green',
  Social:    'amber',
  Cultural:  'teal',
  Otro:      '',
}[cat] || '');

export const estadoBadge = (est) => ({
  EN_CURSO:    'green',
  PENDIENTE:   'blue',
  FINALIZADO:  'amber',
  CANCELADO:   'red',
  ENVIADA:     'green',
  PROGRAMADA:  'blue',
}[est] || '');

export const notifDestinatarioIcon = (d) => ({
  'Todos estudiantes':        'groups',
  'Participantes de eventos': 'event_seat',
  'Organizadores':            'manage_accounts',
  'Usuario específico':       'person',
  'Categoría determinada':    'label',
  'Otro':                     'more_horiz',
}[d] || 'notifications');
