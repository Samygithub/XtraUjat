import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:table_calendar/table_calendar.dart';
import 'package:intl/intl.dart';
import 'evento_detalle_screen.dart';
import 'actividad_detalle_screen.dart';

// ── Modelo unificado ──────────────────────────────────────────
class _ItemCalendario {
  final String id;
  final String tipo;       // 'evento' | 'actividad'
  final String tipoFecha;  // 'unica' | 'rango'
  final Map<String, dynamic> data;

  _ItemCalendario({
    required this.id,
    required this.tipo,
    required this.tipoFecha,
    required this.data,
  });

  String get titulo     => data['titulo']    ?? data['nombre']     ?? '';
  String get categoria  => data['categoria'] ?? '';
  String get ubicacion  => data['ubicacion'] ?? '';
  String get horaInicio => data['horaInicio'] ?? data['hora_inicio'] ?? '';
  String get horaFin    => data['horaFin']    ?? data['hora_fin']    ?? '';
  String get estado     => data['estado']    ?? '';
  String get descripcion => data['descripcion'] ?? '';
  bool get esRango => tipoFecha == 'rango';
}

class CalendarioScreen extends StatefulWidget {
  const CalendarioScreen({super.key});

  @override
  State<CalendarioScreen> createState() => _CalendarioScreenState();
}

class _CalendarioScreenState extends State<CalendarioScreen> {
  DateTime _focusedDay  = DateTime.now();
  DateTime? _selectedDay;
  Map<DateTime, List<_ItemCalendario>> _itemsPorDia = {};

  @override
  void initState() {
    super.initState();
    _selectedDay = _focusedDay;
    _cargarTodo();
  }

  Future<void> _cargarTodo() async {
    final results = await Future.wait([
      FirebaseFirestore.instance.collection('eventos').get(),
      FirebaseFirestore.instance.collection('actividades').get(),
    ]);

    final Map<DateTime, List<_ItemCalendario>> itemsTemp = {};

    // ── Eventos ──────────────────────────────────────────────
    for (var doc in results[0].docs) {
      final data      = doc.data();
      final tipoFecha = data['tipoFecha'] ?? 'unica';
      final fechaInicio = _parseFecha(data['fechaEvento'] ?? data['fecha']);
      final fechaFin    = tipoFecha == 'rango'
          ? _parseFecha(data['fechaFin'])
          : null;

      if (fechaInicio == null) continue;

      // ✅ Si es rango, marcar TODOS los días del rango
      final dias = _diasDelRango(fechaInicio, fechaFin);
      for (final dia in dias) {
        itemsTemp.putIfAbsent(dia, () => []);
        itemsTemp[dia]!.add(_ItemCalendario(
          id: doc.id,
          tipo: 'evento',
          tipoFecha: tipoFecha,
          data: {...data, 'id': doc.id},
        ));
      }
    }

    // ── Actividades ───────────────────────────────────────────
    for (var doc in results[1].docs) {
      final data      = doc.data();
      final tipoFecha = data['tipoFecha'] ?? 'unica';
      final fechaInicio = _parseFecha(
          data['fechaActividad'] ?? data['fecha_inicio'] ?? data['fecha']);
      final fechaFin = tipoFecha == 'rango'
          ? _parseFecha(data['fechaFin'])
          : null;

      if (fechaInicio == null) continue;

      final dias = _diasDelRango(fechaInicio, fechaFin);
      for (final dia in dias) {
        itemsTemp.putIfAbsent(dia, () => []);
        itemsTemp[dia]!.add(_ItemCalendario(
          id: doc.id,
          tipo: 'actividad',
          tipoFecha: tipoFecha,
          data: {...data, 'id': doc.id},
        ));
      }
    }

    if (mounted) setState(() => _itemsPorDia = itemsTemp);
  }

  // ✅ Devuelve lista de días entre fechaInicio y fechaFin (inclusive)
  List<DateTime> _diasDelRango(DateTime inicio, DateTime? fin) {
    final end  = fin ?? inicio;
    final dias = <DateTime>[];
    var actual = DateTime(inicio.year, inicio.month, inicio.day);
    final last = DateTime(end.year, end.month, end.day);

    while (!actual.isAfter(last)) {
      dias.add(actual);
      actual = actual.add(const Duration(days: 1));
    }
    return dias;
  }

  DateTime? _parseFecha(dynamic valor) {
    if (valor == null) return null;
    if (valor is Timestamp) return valor.toDate();
    if (valor is String && valor.isNotEmpty) {
      try { return DateTime.parse(valor); } catch (_) { return null; }
    }
    return null;
  }

  List<_ItemCalendario> _getItemsDelDia(DateTime dia) {
    final key = DateTime(dia.year, dia.month, dia.day);
    return _itemsPorDia[key] ?? [];
  }

  // ── Estado visual ─────────────────────────────────────────
  bool _yaFinalizo(_ItemCalendario item) {
    final ahora = DateTime.now();
    final fechaRaw = item.tipo == 'evento'
        ? (item.data['fechaEvento'] ?? item.data['fecha'])
        : (item.data['fechaActividad'] ?? item.data['fecha_inicio'] ?? item.data['fecha']);

    final fechaBase = _parseFecha(fechaRaw);
    if (fechaBase == null) return false;

    // Para rangos usar fechaFin si existe
    DateTime fechaFin = fechaBase;
    final fechaFinRaw = item.data['fechaFin'];
    if (item.esRango && fechaFinRaw != null) {
      final ff = _parseFecha(fechaFinRaw);
      if (ff != null) fechaFin = ff;
    }

    final horaFin = item.horaFin;
    if (horaFin.isNotEmpty) {
      try {
        final partes = horaFin.split(':');
        if (partes.length >= 2) {
          fechaFin = DateTime(
            fechaFin.year, fechaFin.month, fechaFin.day,
            int.parse(partes[0]), int.parse(partes[1]),
          );
        }
      } catch (_) {}
    }
    return ahora.isAfter(fechaFin);
  }

  Color _colorEstado(_ItemCalendario item) {
    final estado = item.estado.toUpperCase();
    if (estado == 'CANCELADO') return Colors.red.shade700;
    if (estado == 'FINALIZADO' || _yaFinalizo(item)) return Colors.grey.shade600;
    return Colors.green.shade700;
  }

  String _textoEstado(_ItemCalendario item) {
    final estado = item.estado.toUpperCase();
    if (estado == 'CANCELADO') return 'CANCELADO';
    if (estado == 'FINALIZADO' || _yaFinalizo(item)) return 'FINALIZADO';
    if (estado == 'EN_CURSO') return 'EN CURSO';
    return 'PRÓXIMAMENTE';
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
    return Column(
      children: [
        TableCalendar<_ItemCalendario>(
          firstDay: DateTime.utc(2020, 1, 1),
          lastDay:  DateTime.utc(2030, 12, 31),
          focusedDay: _focusedDay,
          selectedDayPredicate: (day) => isSameDay(_selectedDay, day),
          calendarFormat: CalendarFormat.month,
          eventLoader: (day) => _getItemsDelDia(day),
          onDaySelected: (selectedDay, focusedDay) {
            setState(() {
              _selectedDay  = selectedDay;
              _focusedDay   = focusedDay;
            });
          },
          headerStyle: HeaderStyle(
            formatButtonVisible: false,
            titleCentered: true,
            titleTextFormatter: (date, locale) {
              final f = DateFormat.yMMMM('es_ES').format(date);
              return f[0].toUpperCase() + f.substring(1);
            },
          ),
          calendarStyle: CalendarStyle(
            selectedDecoration: BoxDecoration(
              color: Colors.green.shade700, shape: BoxShape.circle),
            todayDecoration: BoxDecoration(
              color: Colors.green.shade200, shape: BoxShape.circle),
            markersMaxCount: 0, // usamos builder propio
          ),
          calendarBuilders: CalendarBuilders(
            markerBuilder: (context, date, events) {
              if (events.isEmpty) return const SizedBox.shrink();

              // Agrupar por tipo
              final evUnica   = events.where((e) => e.tipo == 'evento'    && !e.esRango).length;
              final evRango   = events.where((e) => e.tipo == 'evento'    &&  e.esRango).length;
              final actUnica  = events.where((e) => e.tipo == 'actividad' && !e.esRango).length;
              final actRango  = events.where((e) => e.tipo == 'actividad' &&  e.esRango).length;

              final isSelected = isSameDay(date, _selectedDay);

              return Align(
                alignment: Alignment.bottomCenter,
                child: Padding(
                  padding: const EdgeInsets.only(bottom: 2),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      // 🔵 Evento fecha única
                      if (evUnica > 0)
                        _PuntoBadge(
                          color: isSelected ? Colors.white : Colors.blue.shade600,
                          count: evUnica,
                          relleno: true,
                        ),
                      // 🔵◦ Evento rango
                      if (evRango > 0)
                        _PuntoBadge(
                          color: isSelected ? Colors.white : Colors.blue.shade600,
                          count: evRango,
                          relleno: false,
                        ),
                      // 🟠 Actividad fecha única
                      if (actUnica > 0)
                        _PuntoBadge(
                          color: isSelected ? Colors.white70 : Colors.orange.shade600,
                          count: actUnica,
                          relleno: true,
                        ),
                      // 🟠◦ Actividad rango
                      if (actRango > 0)
                        _PuntoBadge(
                          color: isSelected ? Colors.white70 : Colors.orange.shade600,
                          count: actRango,
                          relleno: false,
                        ),
                    ],
                  ),
                ),
              );
            },
            selectedBuilder: (context, date, _) => Container(
              margin: const EdgeInsets.all(6),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                  color: Colors.green.shade700, shape: BoxShape.circle),
              child: Text('${date.day}',
                  style: const TextStyle(color: Colors.white)),
            ),
            todayBuilder: (context, date, _) => Container(
              margin: const EdgeInsets.all(6),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                  color: Colors.green.shade200, shape: BoxShape.circle),
              child: Text('${date.day}',
                  style: const TextStyle(color: Colors.black87)),
            ),
          ),
          locale: 'es_ES',
        ),

        // ── Leyenda ───────────────────────────────────────────
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
          child: Wrap(
            spacing: 14, runSpacing: 4,
            children: [
              _LeyendaItem(color: Colors.blue.shade600,   relleno: true,  label: 'Evento (1 día)'),
              _LeyendaItem(color: Colors.blue.shade600,   relleno: false, label: 'Evento (rango)'),
              _LeyendaItem(color: Colors.orange.shade600, relleno: true,  label: 'Actividad (1 día)'),
              _LeyendaItem(color: Colors.orange.shade600, relleno: false, label: 'Actividad (rango)'),
              Row(mainAxisSize: MainAxisSize.min, children: [
                Container(
                  width: 14, height: 14,
                  decoration: BoxDecoration(
                    color: Colors.grey.shade300,
                    shape: BoxShape.circle,
                  ),
                  child: Center(
                    child: Text('2', style: TextStyle(fontSize: 8,
                        fontWeight: FontWeight.bold, color: Colors.grey.shade700)),
                  ),
                ),
                const SizedBox(width: 4),
                const Text('= múltiples', style: TextStyle(fontSize: 11, color: Colors.grey)),
              ]),
            ],
          ),
        ),

        const Divider(height: 1),

        Expanded(
          child: _selectedDay == null
              ? const Center(child: Text('Selecciona un día.'))
              : _buildLista(),
        ),
      ],
    );
  }

  Widget _buildLista() {
    final items = _getItemsDelDia(_selectedDay!);

    if (items.isEmpty) {
      return const Center(
        child: Text('No hay eventos ni actividades para este día.'),
      );
    }

    // Ordenar por horaInicio
    items.sort((a, b) => a.horaInicio.compareTo(b.horaInicio));

    return ListView.builder(
      itemCount: items.length,
      itemBuilder: (context, index) {
        final item       = items[index];
        final colorEstado = _colorEstado(item);
        final textoEstado = _textoEstado(item);
        final yaFinalizo  = _yaFinalizo(item);
        final estadoUp    = item.estado.toUpperCase();
        final esFinalizado = yaFinalizo ||
            estadoUp == 'FINALIZADO' || estadoUp == 'CANCELADO';

        return GestureDetector(
          onTap: () {
            if (item.tipo == 'evento') {
              Navigator.push(context, MaterialPageRoute(
                builder: (_) => EventoDetalleScreen(
                  evento: {
                    ...item.data,
                    'estado': esFinalizado && estadoUp != 'CANCELADO'
                        ? 'FINALIZADO' : item.data['estado'] ?? '',
                  },
                  desdeHistorial: false,
                ),
              ));
            } else {
              Navigator.push(context, MaterialPageRoute(
                builder: (_) => ActividadDetalleScreen(
                  actividadData: {
                    ...item.data,
                    'estado': esFinalizado && estadoUp != 'CANCELADO'
                        ? 'FINALIZADO' : item.data['estado'] ?? '',
                  },
                  actividadId: item.id,
                  desdeHistorial: false,
                ),
              ));
            }
          },
          child: Card(
            margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15)),
            elevation: 0,
            child: Padding(
              padding: const EdgeInsets.all(12.0),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // ── Indicador tipo + esRango ──────────────
                  Column(
                    children: [
                      CircleAvatar(
                        backgroundColor: item.tipo == 'evento'
                            ? Colors.blue.shade50 : Colors.orange.shade50,
                        radius: 25,
                        child: Icon(
                          _iconoCategoria(item.categoria),
                          color: item.tipo == 'evento'
                              ? Colors.blue.shade700 : Colors.orange.shade700,
                        ),
                      ),
                      const SizedBox(height: 4),
                      // Tipo badge
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: item.tipo == 'evento'
                              ? Colors.blue.shade50 : Colors.orange.shade50,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          item.tipo == 'evento' ? 'Evento' : 'Actividad',
                          style: TextStyle(
                            fontSize: 9, fontWeight: FontWeight.bold,
                            color: item.tipo == 'evento'
                                ? Colors.blue.shade700 : Colors.orange.shade700,
                          ),
                        ),
                      ),
                      const SizedBox(height: 2),
                      // ✅ Badge de rango
                      if (item.esRango)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
                          decoration: BoxDecoration(
                            color: Colors.grey.shade100,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.date_range, size: 9,
                                  color: Colors.grey.shade600),
                              const SizedBox(width: 2),
                              Text('Rango',
                                style: TextStyle(fontSize: 8,
                                    color: Colors.grey.shade600)),
                            ],
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(item.titulo,
                            style: const TextStyle(
                                fontWeight: FontWeight.bold, fontSize: 16)),
                        const SizedBox(height: 4),
                        if (item.descripcion.isNotEmpty)
                          Text(item.descripcion, maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                  color: Colors.black54, fontSize: 13)),
                        const SizedBox(height: 6),
                        Row(children: [
                          const Icon(Icons.access_time, size: 14),
                          const SizedBox(width: 4),
                          Text('${item.horaInicio} - ${item.horaFin}',
                              style: const TextStyle(fontSize: 13)),
                        ]),
                        Row(children: [
                          const Icon(Icons.location_on, size: 14),
                          const SizedBox(width: 4),
                          Expanded(
                            child: Text(item.ubicacion,
                                style: const TextStyle(fontSize: 13),
                                overflow: TextOverflow.ellipsis),
                          ),
                        ]),
                        const SizedBox(height: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: colorEstado,
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(textoEstado,
                              style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 12)),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

// ── Punto con badge de cantidad ───────────────────────────────
class _PuntoBadge extends StatelessWidget {
  final Color color;
  final int count;
  final bool relleno;

  const _PuntoBadge({
    required this.color,
    required this.count,
    required this.relleno,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 1.5),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // ── Punto ────────────────────────────────────────
          Container(
            width: 7, height: 7,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: relleno ? color : Colors.transparent,
              border: Border.all(color: color, width: 1.5),
            ),
          ),
          // ✅ Número al lado del punto (no encima)
          // Evita recorte del overflow de table_calendar
          if (count > 1) ...[
            const SizedBox(width: 1),
            Container(
              width: 9, height: 9,
              decoration: BoxDecoration(
                color: color,
                shape: BoxShape.circle,
              ),
              child: Center(
                child: Text(
                  '$count',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 5.5,
                    fontWeight: FontWeight.bold,
                    height: 1,
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

// ── Item de leyenda ───────────────────────────────────────────
class _LeyendaItem extends StatelessWidget {
  final Color color;
  final bool relleno;
  final String label;

  const _LeyendaItem({
    required this.color,
    required this.relleno,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 10, height: 10,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: relleno ? color : Colors.transparent,
            border: Border.all(color: color, width: 1.5),
          ),
        ),
        const SizedBox(width: 4),
        Text(label, style: const TextStyle(fontSize: 11, color: Colors.grey)),
      ],
    );
  }
}
