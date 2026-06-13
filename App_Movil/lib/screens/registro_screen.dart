import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:intl/intl.dart';
import 'actividad_detalle_screen.dart';
import 'evento_detalle_screen.dart';

class RegistroScreen extends StatefulWidget {
  const RegistroScreen({super.key});

  @override
  State<RegistroScreen> createState() => _RegistroScreenState();
}

class _RegistroScreenState extends State<RegistroScreen> {
  final _searchController = TextEditingController();
  String _query  = '';
  String _filtro = 'Todos';

  // Cache de items cargados
  List<_Item> _todosItems = [];
  bool _cargando = false;

  @override
  void initState() {
    super.initState();
    _cargarTodo();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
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

  // ✅ Determina si un item ya finalizó por fecha+horaFin (hora local)
  bool _yaFinalizo(Map<String, dynamic> data, String campoFecha) {
    final now    = DateTime.now();
    final estado = (data['estado'] ?? '').toString().toUpperCase();
    if (estado == 'CANCELADO' || estado == 'FINALIZADO') return true;

    final fechaFinStr = (data['fechaFin'] ?? '').toString().trim().isNotEmpty
        ? data['fechaFin'].toString().trim()
        : (data[campoFecha] ?? data['fecha'] ?? '').toString().trim();

    if (fechaFinStr.isEmpty) return false;

    final partes = fechaFinStr.split('-');
    if (partes.length < 3) return false;
    final anio = int.tryParse(partes[0]) ?? 0;
    final mes  = int.tryParse(partes[1]) ?? 0;
    final diaS = partes[2].length >= 2 ? partes[2].substring(0, 2) : partes[2];
    final dia  = int.tryParse(diaS) ?? 0;

    final horaFinStr = (data['horaFin'] ?? data['hora_fin'] ?? '23:59').toString();
    final ph = horaFinStr.split(':');
    final hh = int.tryParse(ph[0]) ?? 23;
    final mm = ph.length > 1 ? (int.tryParse(ph[1]) ?? 59) : 59;

    return now.isAfter(DateTime(anio, mes, dia, hh, mm, 0));
  }

  String _fechaFormateada(dynamic valor) {
    final f = _parseFecha(valor);
    if (f == null) return '';
    return DateFormat('d MMMM yyyy', 'es_ES').format(f);
  }

  IconData _iconoCategoria(String cat) {
    switch (cat) {
      case 'Académico':         return Icons.school;
      case 'Deportivo':         return Icons.sports_soccer;
      case 'Cultural':          return Icons.palette;
      case 'Social':            return Icons.people;
      case 'Taller':            return Icons.construction;
      case 'Conferencia':       return Icons.record_voice_over;
      case 'Curso':             return Icons.menu_book;
      case 'Asesorías':         return Icons.support_agent;
      case 'Verano científico': return Icons.science;
      default:                  return Icons.event;
    }
  }

  // ✅ Carga todos sin filtros en Firestore — filtramos en cliente
  Future<void> _cargarTodo() async {
    if (_cargando) return;
    setState(() => _cargando = true);

    final now = DateTime.now();
    final List<_Item> items = [];

    try {
      // Eventos
      final evSnap = await FirebaseFirestore.instance
          .collection('eventos')
          .get();

      for (var doc in evSnap.docs) {
        final data = doc.data();
        final mapa = {...data, 'id': doc.id};
        // ✅ Mostrar si no ha finalizado (incluye eventos que terminan hoy)
        if (!_yaFinalizo(mapa, 'fechaEvento')) {
          items.add(_Item(id: doc.id, tipo: 'evento', data: mapa));
        }
      }

      // ✅ Actividades — sin filtro por fecha en query
      final actSnap = await FirebaseFirestore.instance
          .collection('actividades')
          .get();

      for (var doc in actSnap.docs) {
        final data = doc.data();
        final mapa = {...data, 'id': doc.id};
        // ✅ Mostrar si no ha finalizado (incluye actividades que terminan hoy)
        if (!_yaFinalizo(mapa, 'fechaActividad')) {
          items.add(_Item(id: doc.id, tipo: 'actividad', data: mapa));
        }
      }

      // Ordenar por fecha
      items.sort((a, b) {
        final fa = _parseFecha(a.fecha) ?? DateTime(2099);
        final fb = _parseFecha(b.fecha) ?? DateTime(2099);
        return fa.compareTo(fb);
      });

      if (mounted) setState(() => _todosItems = items);
    } catch (e) {
      debugPrint('Error cargando registro: $e');
    } finally {
      if (mounted) setState(() => _cargando = false);
    }
  }

  // ── Filtrar en cliente ────────────────────────────────────────
  List<_Item> get _itemsFiltrados {
    List<_Item> items = _todosItems;

    // Filtro por tipo
    if (_filtro == 'Eventos') {
      items = items.where((i) => i.tipo == 'evento').toList();
    } else if (_filtro == 'Actividades') {
      items = items.where((i) => i.tipo == 'actividad').toList();
    }

    // Filtro por búsqueda
    if (_query.isNotEmpty) {
      items = items.where((item) {
        final titulo = (item.data['titulo'] ?? item.data['nombre'] ?? '')
            .toString().toLowerCase();
        final cat = (item.data['categoria'] ?? '').toString().toLowerCase();
        final desc = (item.data['descripcion'] ?? '').toString().toLowerCase();
        return titulo.contains(_query) || cat.contains(_query) || desc.contains(_query);
      }).toList();
    }

    return items;
  }

  @override
  Widget build(BuildContext context) {
    final items = _itemsFiltrados;

    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Eventos y Actividades',
                      style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 4),
                  const Text(
                    'Explora y regístrate en los próximos eventos y actividades.',
                    style: TextStyle(color: Colors.black54, fontSize: 13),
                  ),
                  const SizedBox(height: 14),

                  // ── Buscador ──────────────────────────────────
                  TextField(
                    controller: _searchController,
                    onChanged: (v) => setState(() => _query = v.toLowerCase()),
                    decoration: InputDecoration(
                      hintText: 'Buscar eventos y actividades...',
                      prefixIcon: const Icon(Icons.search, color: Colors.grey),
                      suffixIcon: _query.isNotEmpty
                          ? IconButton(
                              icon: const Icon(Icons.clear, color: Colors.grey),
                              onPressed: () {
                                _searchController.clear();
                                setState(() => _query = '');
                              })
                          : null,
                      filled: true,
                      fillColor: Colors.grey.shade100,
                      contentPadding: const EdgeInsets.symmetric(vertical: 0),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: BorderSide.none,
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),

                  // ── Filtros ────────────────────────────────────
                  Row(
                    children: ['Todos', 'Eventos', 'Actividades'].map((f) {
                      final selected = _filtro == f;
                      return Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: GestureDetector(
                          onTap: () => setState(() => _filtro = f),
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 16, vertical: 8),
                            decoration: BoxDecoration(
                              color: selected
                                  ? Colors.green.shade700
                                  : Colors.grey.shade100,
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(f,
                                style: TextStyle(
                                  color: selected ? Colors.white : Colors.black54,
                                  fontWeight: selected
                                      ? FontWeight.bold
                                      : FontWeight.normal,
                                  fontSize: 13,
                                )),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 10),

                  const Text('Próximos Eventos y Actividades',
                      style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                ],
              ),
            ),

            // ── Lista ──────────────────────────────────────────
            Expanded(
              child: _cargando
                  ? const Center(
                      child: CircularProgressIndicator(color: Colors.green))
                  : items.isEmpty
                      ? Center(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              const Icon(Icons.event_busy,
                                  size: 56, color: Colors.grey),
                              const SizedBox(height: 12),
                              Text(
                                _query.isNotEmpty
                                    ? 'Sin resultados para "$_query"'
                                    : 'No hay ${_filtro == "Todos" ? "eventos ni actividades" : _filtro.toLowerCase()} próximos.',
                                style: const TextStyle(color: Colors.grey),
                                textAlign: TextAlign.center,
                              ),
                              const SizedBox(height: 16),
                              TextButton.icon(
                                onPressed: _cargarTodo,
                                icon: const Icon(Icons.refresh, color: Colors.green),
                                label: const Text('Recargar',
                                    style: TextStyle(color: Colors.green)),
                              ),
                            ],
                          ),
                        )
                      : RefreshIndicator(
                          onRefresh: _cargarTodo,
                          child: ListView.builder(
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            itemCount: items.length,
                            itemBuilder: (ctx, i) => _buildCard(items[i]),
                          ),
                        ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildCard(_Item item) {
    final data      = item.data;
    final titulo    = data['titulo']    ?? data['nombre'] ?? '';
    final cat       = data['categoria'] ?? '';
    final fecha     = _fechaFormateada(item.fecha);
    final horaInicio = data['horaInicio'] ?? data['hora_inicio'] ?? '';
    final horaFin   = data['horaFin']   ?? data['hora_fin']   ?? '';
    final ubicacion = data['ubicacion'] ?? '';
    final desc      = data['descripcion'] ?? '';
    final imgUrl    = data['imagenURL'] ?? data['foto'] ?? '';
    final esEvento  = item.tipo == 'evento';

    return GestureDetector(
      onTap: () {
        if (esEvento) {
          Navigator.push(context, MaterialPageRoute(
            builder: (_) => EventoDetalleScreen(evento: data),
          ));
        } else {
          Navigator.push(context, MaterialPageRoute(
            builder: (_) => ActividadDetalleScreen(
              actividadData: data,
              actividadId: item.id,
            ),
          ));
        }
      },
      child: Card(
        color: Colors.white,
        margin: const EdgeInsets.symmetric(vertical: 8),
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(15),
          side: const BorderSide(color: Colors.black12),
        ),
        child: Padding(
          padding: const EdgeInsets.all(12.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Imagen
              if (imgUrl.isNotEmpty)
                ClipRRect(
                  borderRadius: BorderRadius.circular(12),
                  child: Image.network(
                    imgUrl, height: 150, width: double.infinity,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => const SizedBox.shrink(),
                  ),
                ),
              const SizedBox(height: 10),

              // Badge tipo + título
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: esEvento ? Colors.blue.shade50 : Colors.orange.shade50,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      esEvento ? 'Evento' : 'Actividad',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                        color: esEvento ? Colors.blue.shade700 : Colors.orange.shade700,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(titulo,
                        style: const TextStyle(
                            fontWeight: FontWeight.bold, fontSize: 16),
                        overflow: TextOverflow.ellipsis),
                  ),
                ],
              ),
              const SizedBox(height: 6),

              // Categoría
              Row(children: [
                Icon(_iconoCategoria(cat), size: 16, color: Colors.green),
                const SizedBox(width: 5),
                Text(cat, style: const TextStyle(color: Colors.green, fontSize: 13)),
              ]),
              const SizedBox(height: 4),

              // Fecha
              if (fecha.isNotEmpty)
                Row(children: [
                  const Icon(Icons.calendar_today, size: 14, color: Colors.grey),
                  const SizedBox(width: 5),
                  Text(fecha, style: const TextStyle(color: Colors.grey, fontSize: 13)),
                ]),

              // Hora
              if (horaInicio.isNotEmpty)
                Row(children: [
                  const Icon(Icons.access_time, size: 14, color: Colors.grey),
                  const SizedBox(width: 5),
                  Text('$horaInicio - $horaFin',
                      style: const TextStyle(color: Colors.grey, fontSize: 13)),
                ]),

              // Ubicación
              if (ubicacion.isNotEmpty)
                Row(children: [
                  const Icon(Icons.location_on, size: 14, color: Colors.grey),
                  const SizedBox(width: 5),
                  Expanded(
                    child: Text(ubicacion,
                        style: const TextStyle(color: Colors.grey, fontSize: 13),
                        overflow: TextOverflow.ellipsis),
                  ),
                ]),

              // Descripción
              if (desc.isNotEmpty) ...[
                const SizedBox(height: 6),
                Text(desc,
                    style: const TextStyle(color: Colors.black87),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis),
              ],
              const SizedBox(height: 12),

              // Botón inscribirse
              _BotonInscripcion(item: item),
            ],
          ),
        ),
      ),
    );
  }
}

// ── Modelo interno ────────────────────────────────────────────
class _Item {
  final String id, tipo;
  final Map<String, dynamic> data;
  _Item({required this.id, required this.tipo, required this.data});

  dynamic get fecha =>
      data['fechaEvento'] ?? data['fechaActividad'] ??
      data['fecha_inicio'] ?? data['fecha'];
}

// ── Botón inscripción con estado reactivo ─────────────────────
class _BotonInscripcion extends StatefulWidget {
  final _Item item;
  const _BotonInscripcion({required this.item});

  @override
  State<_BotonInscripcion> createState() => _BotonInscripcionState();
}

class _BotonInscripcionState extends State<_BotonInscripcion> {
  bool _loading = false;

  Future<void> _inscribirse() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
            content: Text('Debes iniciar sesión para inscribirte.'),
            backgroundColor: Colors.red),
      );
      return;
    }

    setState(() => _loading = true);
    try {
      final coleccion = widget.item.tipo == 'evento'
          ? 'inscripciones_eventos'
          : 'inscripciones_actividades';
      final campoId = widget.item.tipo == 'evento' ? 'eventoId' : 'actividadId';

      final existing = await FirebaseFirestore.instance
          .collection(coleccion)
          .where('usuarioId', isEqualTo: user.uid)
          .where(campoId, isEqualTo: widget.item.id)
          .where('estado', isEqualTo: 'activa')
          .get();

      if (existing.docs.isNotEmpty) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
                content: Text('Ya estás inscrito.'),
                backgroundColor: Colors.orange),
          );
        }
        return;
      }

      await FirebaseFirestore.instance.collection(coleccion).add({
        'usuarioId':     user.uid,
        campoId:         widget.item.id,
        'fechaRegistro': Timestamp.now(),
        'estado':        'activa',
        'asistio':       false,
      });

      await FirebaseFirestore.instance
          .collection(widget.item.tipo == 'evento' ? 'eventos' : 'actividades')
          .doc(widget.item.id)
          .update({'inscritosCount': FieldValue.increment(1)});

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text('¡Inscripción realizada con éxito! 🎉'),
              backgroundColor: Colors.green),
        );
        setState(() {});
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error: $e'), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _cancelarInscripcion(String docId) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Cancelar inscripción'),
        content: Text(
            '¿Deseas cancelar tu inscripción a este ${widget.item.tipo}?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('No', style: TextStyle(color: Colors.grey)),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Sí, cancelar',
                style: TextStyle(color: Colors.red, fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );

    if (confirm != true) return;

    try {
      final coleccion = widget.item.tipo == 'evento'
          ? 'inscripciones_eventos'
          : 'inscripciones_actividades';
      final colData = widget.item.tipo == 'evento' ? 'eventos' : 'actividades';

      await FirebaseFirestore.instance
          .collection(coleccion)
          .doc(docId)
          .update({'estado': 'cancelada'});

      await FirebaseFirestore.instance
          .collection(colData)
          .doc(widget.item.id)
          .update({'inscritosCount': FieldValue.increment(-1)});

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text('Inscripción cancelada.'),
              backgroundColor: Colors.orange),
        );
        setState(() {});
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return const SizedBox.shrink();

    final coleccion = widget.item.tipo == 'evento'
        ? 'inscripciones_eventos'
        : 'inscripciones_actividades';
    final campoId =
        widget.item.tipo == 'evento' ? 'eventoId' : 'actividadId';

    return StreamBuilder<QuerySnapshot>(
      stream: FirebaseFirestore.instance
          .collection(coleccion)
          .where('usuarioId', isEqualTo: user.uid)
          .where(campoId, isEqualTo: widget.item.id)
          .where('estado', isEqualTo: 'activa')
          .snapshots(),
      builder: (ctx, snap) {
        final inscrito = snap.hasData && snap.data!.docs.isNotEmpty;
        final docId    = inscrito ? snap.data!.docs.first.id : '';

        return Column(
          children: [
            // Botón inscribirse
            if (!inscrito)
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.green,
                    minimumSize: const Size(double.infinity, 44),
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10)),
                  ),
                  onPressed: _loading ? null : _inscribirse,
                  child: _loading
                      ? const SizedBox(
                          width: 20, height: 20,
                          child: CircularProgressIndicator(
                              color: Colors.white, strokeWidth: 2))
                      : const Text('Inscribirse',
                          style: TextStyle(color: Colors.white, fontSize: 15)),
                ),
              ),

            // ✅ Botón cancelar inscripción
            if (inscrito) ...[
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(
                    horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: Colors.green.shade50,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: Colors.green.shade200),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.check_circle,
                        color: Colors.green.shade700, size: 18),
                    const SizedBox(width: 6),
                    Text('Inscrito',
                        style: TextStyle(
                            color: Colors.green.shade700,
                            fontWeight: FontWeight.bold)),
                  ],
                ),
              ),
              const SizedBox(height: 6),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: () => _cancelarInscripcion(docId),
                  style: OutlinedButton.styleFrom(
                    side: const BorderSide(color: Colors.red),
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10)),
                    minimumSize: const Size(double.infinity, 40),
                  ),
                  icon: const Icon(Icons.cancel_outlined,
                      color: Colors.red, size: 16),
                  label: const Text('Cancelar inscripción',
                      style: TextStyle(color: Colors.red, fontSize: 13)),
                ),
              ),
            ],
          ],
        );
      },
    );
  }
}
