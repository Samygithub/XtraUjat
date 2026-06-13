import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:intl/intl.dart';
import '../services/hive_service.dart';
import 'evento_detalle_screen.dart';
import 'actividad_detalle_screen.dart';

class InicioScreen extends StatefulWidget {
  final Function(int) onNavigate;
  const InicioScreen({super.key, required this.onNavigate});

  @override
  State<InicioScreen> createState() => _InicioScreenState();
}

class _InicioScreenState extends State<InicioScreen> {
  List<Map<String, dynamic>> actividadesDestacadas = [];
  List<Map<String, dynamic>> proximosEventos = [];
  bool _cargandoRemoto = false;

  // ✅ Variables de progreso del alumno
  int _eventosAsistidos    = 0;
  int _actividadesAsistidas = 0;
  int _constanciasObtenidas = 0;
  double _horasAcumuladas  = 0;

  @override
  void initState() {
    super.initState();
    _cargarDatos();
    _cargarProgreso();
  }

  // ✅ Cargar estadísticas de progreso del alumno
  Future<void> _cargarProgreso() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;
    try {
      // Inscripciones a eventos donde asistio = true
      final evSnap = await FirebaseFirestore.instance
          .collection('inscripciones_eventos')
          .where('usuarioId', isEqualTo: user.uid)
          .where('asistio', isEqualTo: true)
          .get();

      // Inscripciones a actividades donde asistio = true
      final actSnap = await FirebaseFirestore.instance
          .collection('inscripciones_actividades')
          .where('usuarioId', isEqualTo: user.uid)
          .where('asistio', isEqualTo: true)
          .get();

      // Constancias generadas
      final constSnap = await FirebaseFirestore.instance
          .collection('constancias')
          .where('usuarioId', isEqualTo: user.uid)
          .get();

      // Calcular horas acumuladas sumando duracionHoras de cada constancia
      double horas = 0;
      for (final doc in constSnap.docs) {
        final dur = doc.data()['duracionHoras'];
        if (dur != null) {
          horas += double.tryParse(dur.toString()) ?? 0;
        }
      }

      if (mounted) {
        setState(() {
          _eventosAsistidos    = evSnap.docs.length;
          _actividadesAsistidas = actSnap.docs.length;
          _constanciasObtenidas = constSnap.docs.length;
          _horasAcumuladas     = horas;
        });
      }
    } catch (e) {
      debugPrint('Error cargando progreso: $e');
    }
  }

  // ── Helper fecha ─────────────────────────────────────────────
  DateTime? _parseFecha(dynamic valor) {
    if (valor == null) return null;
    if (valor is Timestamp) return valor.toDate();
    if (valor is String && valor.isNotEmpty) {
      try { return DateTime.parse(valor); } catch (_) { return null; }
    }
    return null;
  }

  // ✅ Calcula si un item ya finalizó considerando fechaFin+horaFin
  // Retorna true solo si ya PASÓ la hora de fin
  bool _yaFinalizo(Map<String, dynamic> data, String campoFecha) {
    final now = DateTime.now();
    final estado = (data['estado'] ?? '').toString().toUpperCase();
    if (estado == 'CANCELADO' || estado == 'FINALIZADO') return true;

    // Usar fechaFin si es rango, si no la fecha principal
    final fechaFinStr = (data['fechaFin'] ?? '').toString().trim().isNotEmpty
        ? data['fechaFin'].toString().trim()
        : (data[campoFecha] ?? data['fecha'] ?? '').toString().trim();

    if (fechaFinStr.isEmpty) return false;

    // ✅ Parsear como local usando componentes separados
    final partesFecha = fechaFinStr.split('-');
    if (partesFecha.length < 3) return false;
    final anio = int.tryParse(partesFecha[0]) ?? 0;
    final mes  = int.tryParse(partesFecha[1]) ?? 0;
    final dia  = int.tryParse(partesFecha[2].substring(0, 2)) ?? 0;

    final horaFinStr = (data['horaFin'] ?? data['hora_fin'] ?? '23:59').toString();
    final partesHora = horaFinStr.split(':');
    final hh = int.tryParse(partesHora[0]) ?? 23;
    final mm = partesHora.length > 1 ? (int.tryParse(partesHora[1]) ?? 59) : 59;

    final fechaFinLocal = DateTime(anio, mes, dia, hh, mm, 0);
    return now.isAfter(fechaFinLocal);
  }

  String _fechaFormateada(dynamic valor) {
    final f = _parseFecha(valor);
    if (f == null) return '';
    return DateFormat('d MMMM', 'es_ES').format(f);
  }

  // ✅ Estrategia: cargar primero de Hive (instantáneo), luego sincronizar con Firestore
  Future<void> _cargarDatos() async {
    _cargarDesdeHive();       // 1. Mostrar datos locales inmediatamente
    await _sincronizarFirestore(); // 2. Actualizar desde remoto
  }

  // ── Paso 1: Cargar desde Hive (sin esperar red) ──────────────
  void _cargarDesdeHive() {
    final actLocal = HiveService.obtenerActividades();
    Set<String> inscritasLocal = {};

    final List<Map<String, dynamic>> actProximas = [];
    for (final a in actLocal) {
      // ✅ Usar _yaFinalizo para incluir actividades que terminan HOY pero
      // cuya horaFin aún no ha llegado
      if (!_yaFinalizo(a, 'fechaActividad') &&
          !inscritasLocal.contains(a['id'])) {
        actProximas.add(a);
      }
    }
    actProximas.sort((a, b) {
      final fa = _parseFecha(a['fechaActividad'] ?? a['fecha']) ?? DateTime(2099);
      final fb = _parseFecha(b['fechaActividad'] ?? b['fecha']) ?? DateTime(2099);
      return fa.compareTo(fb);
    });

    // Eventos locales
    final evLocal = HiveService.obtenerEventos();
    Set<String> inscritosLocal2 = {};

    final List<Map<String, dynamic>> evProximos = [];
    for (final e in evLocal) {
      // ✅ Usar _yaFinalizo para incluir eventos que terminan HOY
      if (!_yaFinalizo(e, 'fechaEvento') &&
          !inscritosLocal2.contains(e['id'])) {
        evProximos.add(e);
      }
    }
    evProximos.sort((a, b) {
      final fa = _parseFecha(a['fechaEvento'] ?? a['fecha']) ?? DateTime(2099);
      final fb = _parseFecha(b['fechaEvento'] ?? b['fecha']) ?? DateTime(2099);
      return fa.compareTo(fb);
    });

    if (mounted) {
      setState(() {
        actividadesDestacadas = actProximas.take(3).toList();
        proximosEventos       = evProximos.take(4).toList();
      });
    }
  }

  // ── Paso 2: Sincronizar con Firestore y actualizar Hive ──────
  Future<void> _sincronizarFirestore() async {
    if (_cargandoRemoto) return;
    setState(() => _cargandoRemoto = true);

    final now  = DateTime.now();
    final user = FirebaseAuth.instance.currentUser;

    try {
      // ── Actividades desde Firestore ───────────────────────
      final actSnap = await FirebaseFirestore.instance
          .collection('actividades').get();

      Set<String> inscritasIds = {};
      if (user != null) {
        final insc = await FirebaseFirestore.instance
            .collection('inscripciones_actividades')
            .where('usuarioId', isEqualTo: user.uid)
            .where('estado', isEqualTo: 'activa').get();
        inscritasIds = insc.docs
            .map((d) => d.data()['actividadId'] as String? ?? '').toSet();
      }

      final List<Map<String, dynamic>> actProximas = [];
      final List<Map<String, dynamic>> todasActs   = [];

      for (final doc in actSnap.docs) {
        final data  = doc.data();
        final id    = doc.id;
        final mapa  = {...data, 'id': id};
        todasActs.add(mapa);

        // ✅ Usar _yaFinalizo: incluye actividades que terminan HOY pero
        // cuya horaFin no ha llegado aún
        if (!_yaFinalizo(mapa, 'fechaActividad') &&
            !inscritasIds.contains(id)) {
          actProximas.add(mapa);
        }
      }

      // ✅ Guardar en Hive
      await HiveService.guardarActividades(todasActs);

      actProximas.sort((a, b) {
        final fa = _parseFecha(a['fechaActividad'] ?? a['fecha']) ?? DateTime(2099);
        final fb = _parseFecha(b['fechaActividad'] ?? b['fecha']) ?? DateTime(2099);
        return fa.compareTo(fb);
      });

      // ── Eventos desde Firestore ───────────────────────────
      final evSnap = await FirebaseFirestore.instance
          .collection('eventos').get();

      Set<String> inscritosEvIds = {};
      if (user != null) {
        final insc = await FirebaseFirestore.instance
            .collection('inscripciones_eventos')
            .where('usuarioId', isEqualTo: user.uid)
            .where('estado', isEqualTo: 'activa').get();
        inscritosEvIds = insc.docs
            .map((d) => d.data()['eventoId'] as String? ?? '').toSet();
      }

      final List<Map<String, dynamic>> evProximos = [];
      final List<Map<String, dynamic>> todosEvs   = [];

      for (final doc in evSnap.docs) {
        final data = doc.data();
        final id   = doc.id;
        final mapa = {...data, 'id': id};
        todosEvs.add(mapa);

        // ✅ Usar _yaFinalizo: incluye eventos que terminan HOY pero
        // cuya horaFin no ha llegado aún
        if (!_yaFinalizo(mapa, 'fechaEvento') &&
            !inscritosEvIds.contains(id)) {
          evProximos.add(mapa);
        }
      }

      // ✅ Guardar en Hive
      await HiveService.guardarEventos(todosEvs);
      await HiveService.guardarUltimaSincronizacion();

      evProximos.sort((a, b) {
        final fa = _parseFecha(a['fechaEvento'] ?? a['fecha']) ?? DateTime(2099);
        final fb = _parseFecha(b['fechaEvento'] ?? b['fecha']) ?? DateTime(2099);
        return fa.compareTo(fb);
      });

      if (mounted) {
        setState(() {
          actividadesDestacadas = actProximas.take(3).toList();
          proximosEventos       = evProximos.take(4).toList();
        });
      }
    } catch (e) {
      debugPrint('Sin conexión — usando datos locales de Hive: $e');
      // Si falla la red, se mantienen los datos de Hive ya cargados
    } finally {
      if (mounted) setState(() => _cargandoRemoto = false);
    }
  }

  IconData _iconoCategoria(String categoria) {
    switch (categoria) {
      case 'Conferencia':       return Icons.mic;
      case 'Taller':            return Icons.build;
      case 'Deportivo':         return Icons.sports_soccer;
      case 'Social':            return Icons.people;
      case 'Académico':         return Icons.school;
      case 'Cultural':          return Icons.palette;
      case 'Asesorías':         return Icons.support_agent;
      case 'Curso':             return Icons.menu_book;
      case 'Verano científico': return Icons.science;
      default:                  return Icons.event;
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: RefreshIndicator(
        onRefresh: _cargarDatos,
        child: SingleChildScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 10.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SizedBox(height: 10),

              // ── Indicador de datos locales ─────────────────
              if (!_cargandoRemoto && HiveService.ultimaSincronizacion != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Row(
                    children: [
                      const Icon(Icons.storage, size: 13, color: Colors.grey),
                      const SizedBox(width: 4),
                      Text(
                        'Local: ${HiveService.totalEventos} eventos · ${HiveService.totalActividades} actividades',
                        style: const TextStyle(fontSize: 11, color: Colors.grey),
                      ),
                      if (_cargandoRemoto) ...[
                        const SizedBox(width: 8),
                        const SizedBox(width: 10, height: 10,
                            child: CircularProgressIndicator(strokeWidth: 1.5)),
                      ],
                    ],
                  ),
                ),

              // ── Mi Progreso ────────────────────────────────
              const Text('Mi Progreso',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(child: _TarjetaProgreso(
                    icon: Icons.event,
                    color: Colors.blue.shade600,
                    valor: '$_eventosAsistidos',
                    label: 'Eventos\nasistidos',
                  )),
                  const SizedBox(width: 10),
                  Expanded(child: _TarjetaProgreso(
                    icon: Icons.local_activity,
                    color: Colors.orange.shade600,
                    valor: '$_actividadesAsistidas',
                    label: 'Actividades\nasistidas',
                  )),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(child: _TarjetaProgreso(
                    icon: Icons.workspace_premium,
                    color: Colors.amber.shade700,
                    valor: '$_constanciasObtenidas',
                    label: 'Constancias\nobtenidas',
                  )),
                  const SizedBox(width: 10),
                  Expanded(child: _TarjetaProgreso(
                    icon: Icons.access_time_filled,
                    color: Colors.green.shade600,
                    valor: '${_horasAcumuladas.toStringAsFixed(0)}h',
                    label: 'Horas\nacumuladas',
                  )),
                ],
              ),
              const SizedBox(height: 25),

              // ── Próximas actividades ───────────────────────
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('Próximas actividades',
                      style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  GestureDetector(
                    onTap: () => widget.onNavigate(3),
                    child: const Text('Ver todo',
                        style: TextStyle(color: Colors.green, fontWeight: FontWeight.bold)),
                  ),
                ],
              ),
              const SizedBox(height: 10),

              actividadesDestacadas.isEmpty
                  ? Container(
                      padding: const EdgeInsets.symmetric(vertical: 20),
                      child: const Text('No hay actividades próximas.',
                          style: TextStyle(color: Colors.grey)),
                    )
                  : SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: actividadesDestacadas.map((act) {
                          return Padding(
                            padding: const EdgeInsets.only(right: 16.0),
                            child: GestureDetector(
                              onTap: () => Navigator.push(context,
                                  MaterialPageRoute(builder: (_) => ActividadDetalleScreen(
                                    actividadData: act,
                                    actividadId: act['id'] ?? '',
                                  ))),
                              child: _ActividadCard(
                                imageUrl:   act['imagenURL'] ?? act['foto'] ?? '',
                                titulo:     act['titulo']   ?? act['nombre'] ?? '',
                                descripcion: act['descripcion'] ?? '',
                                categoria:  act['categoria'] ?? '',
                                horaInicio: act['horaInicio'] ?? act['hora_inicio'] ?? '',
                                fecha: _fechaFormateada(
                                    act['fechaActividad'] ?? act['fecha_inicio'] ?? act['fecha']),
                              ),
                            ),
                          );
                        }).toList(),
                      ),
                    ),

              const SizedBox(height: 25),

              // ── Próximos eventos ───────────────────────────
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('Próximos eventos',
                      style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  GestureDetector(
                    onTap: () => widget.onNavigate(3),
                    child: const Text('Ver todo',
                        style: TextStyle(color: Colors.green, fontWeight: FontWeight.bold)),
                  ),
                ],
              ),
              const SizedBox(height: 15),

              proximosEventos.isEmpty
                  ? Container(
                      padding: const EdgeInsets.symmetric(vertical: 20),
                      child: const Text('No hay próximos eventos.',
                          style: TextStyle(color: Colors.grey)),
                    )
                  : SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: proximosEventos.map((ev) {
                          return Padding(
                            padding: const EdgeInsets.only(right: 16.0),
                            child: GestureDetector(
                              onTap: () => Navigator.push(context,
                                  MaterialPageRoute(builder: (_) => EventoDetalleScreen(evento: ev))),
                              child: _ActividadCard(
                                imageUrl:    ev['imagenURL'] ?? ev['foto'] ?? '',
                                titulo:      ev['titulo'] ?? '',
                                descripcion: ev['descripcion'] ?? '',
                                categoria:   ev['categoria'] ?? '',
                                horaInicio:  ev['horaInicio'] ?? '',
                                fecha: _fechaFormateada(ev['fechaEvento'] ?? ev['fecha']),
                              ),
                            ),
                          );
                        }).toList(),
                      ),
                    ),

              const SizedBox(height: 20),
            ],
          ),
        ),
      ),
    );
  }

}

// ── Tarjeta de progreso ───────────────────────────────────────
class _TarjetaProgreso extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String valor;
  final String label;

  const _TarjetaProgreso({
    required this.icon,
    required this.color,
    required this.valor,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: const [
          BoxShadow(color: Colors.black12, blurRadius: 6, offset: Offset(0, 3))
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 46, height: 46,
            decoration: BoxDecoration(
              color: color.withOpacity(0.12),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: color, size: 26),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  valor,
                  style: TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                    color: color,
                  ),
                ),
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 11,
                    color: Colors.grey,
                    height: 1.3,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}


// ── Card reutilizable ─────────────────────────────────────────
class _ActividadCard extends StatelessWidget {
  final String imageUrl, titulo, descripcion, categoria, horaInicio, fecha;
  const _ActividadCard({
    required this.imageUrl, required this.titulo, required this.descripcion,
    required this.categoria, required this.horaInicio, required this.fecha,
  });

  @override
  Widget build(BuildContext context) {
    final palabras  = descripcion.split(' ');
    final descCorta = palabras.length > 4 ? '${palabras.take(4).join(' ')}...' : descripcion;

    return Container(
      width: 200,
      decoration: BoxDecoration(
        color: Colors.white, borderRadius: BorderRadius.circular(16),
        boxShadow: const [BoxShadow(color: Colors.black12, blurRadius: 6, offset: Offset(0, 4))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          ClipRRect(
            borderRadius: const BorderRadius.vertical(top: Radius.circular(16)),
            child: imageUrl.isNotEmpty
                ? Image.network(imageUrl, height: 100, width: double.infinity, fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => _placeholder())
                : _placeholder(),
          ),
          Padding(
            padding: const EdgeInsets.all(10.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(titulo,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15),
                    maxLines: 1, overflow: TextOverflow.ellipsis),
                const SizedBox(height: 4),
                if (horaInicio.isNotEmpty)
                  Row(children: [
                    const Icon(Icons.access_time, size: 13, color: Colors.grey),
                    const SizedBox(width: 3),
                    Text(horaInicio, style: const TextStyle(fontSize: 12, color: Colors.grey)),
                  ]),
                if (fecha.isNotEmpty)
                  Row(children: [
                    const Icon(Icons.calendar_today, size: 13, color: Colors.grey),
                    const SizedBox(width: 3),
                    Text(fecha, style: const TextStyle(fontSize: 12, color: Colors.grey)),
                  ]),
                const SizedBox(height: 4),
                if (descCorta.isNotEmpty)
                  Text(descCorta, style: const TextStyle(color: Colors.grey, fontSize: 12)),
                const SizedBox(height: 6),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: Colors.green.shade50, borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(categoria,
                      style: TextStyle(color: Colors.green.shade700,
                          fontWeight: FontWeight.bold, fontSize: 11)),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _placeholder() => Container(
    height: 100, width: double.infinity,
    color: Colors.green.shade50,
    child: const Icon(Icons.local_activity, size: 40, color: Colors.green),
  );
}
