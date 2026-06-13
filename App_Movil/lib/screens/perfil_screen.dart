import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'actividad_detalle_screen.dart';
import 'evento_detalle_screen.dart';
import 'editar_perfil_screen.dart';

class PerfilScreen extends StatefulWidget {
  final VoidCallback? onProfileUpdated;
  const PerfilScreen({super.key, this.onProfileUpdated});

  @override
  State<PerfilScreen> createState() => _PerfilScreenState();
}

class _PerfilScreenState extends State<PerfilScreen> {
  Map<String, dynamic>? userData;

  // ✅ Eventos y actividades inscritos (activos)
  List<Map<String, dynamic>> eventosInscritos    = [];
  List<Map<String, dynamic>> actividadesInscritas = [];

  // ✅ Historial (finalizados/completados)
  List<Map<String, dynamic>> historialEventos     = [];
  List<Map<String, dynamic>> historialActividades = [];

  bool _cargando = true;

  @override
  void initState() {
    super.initState();
    _cargarDatos();
  }

  // ── Helpers fecha para historial ─────────────────────────────
  DateTime? _parseFechaHistorial(dynamic valor) {
    if (valor == null) return null;
    if (valor is Timestamp) return valor.toDate();
    if (valor is String && valor.isNotEmpty) {
      try { return DateTime.parse(valor); } catch (_) { return null; }
    }
    return null;
  }

  // ✅ Determina si un evento/actividad ya concluyó según fecha + horaFin
  bool _yaConcluyoPorFechaHora(DateTime? fecha, String horaFin, DateTime ahora) {
    if (fecha == null) return false;
    DateTime fechaFin = fecha;

    // Combinar fecha con horaFin si está disponible
    if (horaFin.isNotEmpty) {
      try {
        final partes = horaFin.split(':');
        if (partes.length >= 2) {
          fechaFin = DateTime(
            fecha.year, fecha.month, fecha.day,
            int.parse(partes[0]), int.parse(partes[1]),
          );
        }
      } catch (_) {}
    }

    return ahora.isAfter(fechaFin);
  }

  Future<void> _cargarDatos() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;

    try {
      // 1. Datos del usuario — ✅ colección 'usuarios'
      final userDoc = await FirebaseFirestore.instance
          .collection('usuarios')
          .doc(user.uid)
          .get();
      final data = userDoc.data() ?? {};

      // 2. Inscripciones a eventos — todas para filtrar en cliente
      final inscEventos = await FirebaseFirestore.instance
          .collection('inscripciones_eventos')
          .where('usuarioId', isEqualTo: user.uid)
          .get();

      // 3. Inscripciones a actividades — todas para filtrar en cliente
      final inscActividades = await FirebaseFirestore.instance
          .collection('inscripciones_actividades')
          .where('usuarioId', isEqualTo: user.uid)
          .get();

      // Cargar datos de cada evento inscrito
      final List<Map<String, dynamic>> evInscritos = [];
      final List<Map<String, dynamic>> evHistorial = [];

      final ahora = DateTime.now();

      for (var insc in inscEventos.docs) {
        final inscData = insc.data();
        final eventoId = inscData['eventoId'] ?? '';
        final estadoInsc = (inscData['estado'] ?? 'activa').toString().toLowerCase();

        // ✅ Solo mostrar inscritos activos (no cancelados)
        if (estadoInsc != 'activa') continue;
        if (eventoId.isEmpty) continue;

        final eventoDoc = await FirebaseFirestore.instance
            .collection('eventos')
            .doc(eventoId)
            .get();

        if (!eventoDoc.exists) continue;

        final evData = {
          ...eventoDoc.data()!,
          'id': eventoId,
          'estadoInscripcion': estadoInsc,
          'asistio': inscData['asistio'] ?? false,
        };

        // ✅ Historial: solo si el evento ya concluyó por fecha y hora
        final fechaEvento = _parseFechaHistorial(
            eventoDoc.data()!['fechaEvento'] ?? eventoDoc.data()!['fecha']);
        final horaFin = eventoDoc.data()!['horaFin'] ?? '';
        final concluyo = _yaConcluyoPorFechaHora(fechaEvento, horaFin, ahora);

        if (concluyo) {
          evHistorial.add(evData);
        } else {
          evInscritos.add(evData);
        }
      }

      final List<Map<String, dynamic>> actInscritas = [];
      final List<Map<String, dynamic>> actHistorial = [];

      for (var insc in inscActividades.docs) {
        final inscData = insc.data();
        final actId    = inscData['actividadId'] ?? '';
        final estadoInsc = (inscData['estado'] ?? 'activa').toString().toLowerCase();

        // ✅ Solo mostrar inscritos activos (no cancelados)
        if (estadoInsc != 'activa') continue;
        if (actId.isEmpty) continue;

        final actDoc = await FirebaseFirestore.instance
            .collection('actividades')
            .doc(actId)
            .get();

        if (!actDoc.exists) continue;

        final actData = {
          ...actDoc.data()!,
          'id': actId,
          'estadoInscripcion': estadoInsc,
          'asistio': inscData['asistio'] ?? false,
        };

        // ✅ Historial: solo si la actividad ya concluyó por fecha y hora
        final fechaAct = _parseFechaHistorial(
            actDoc.data()!['fechaActividad'] ??
            actDoc.data()!['fecha_inicio'] ??
            actDoc.data()!['fecha']);
        final horaFin = actDoc.data()!['horaFin'] ?? actDoc.data()!['hora_fin'] ?? '';
        final concluyo = _yaConcluyoPorFechaHora(fechaAct, horaFin, ahora);

        if (concluyo) {
          actHistorial.add(actData);
        } else {
          actInscritas.add(actData);
        }
      }

      if (mounted) {
        setState(() {
          userData              = data;
          eventosInscritos      = evInscritos;
          actividadesInscritas  = actInscritas;
          historialEventos      = evHistorial;
          historialActividades  = actHistorial;
          _cargando             = false;
        });
      }
    } catch (e) {
      debugPrint('Error al cargar perfil: $e');
      if (mounted) setState(() => _cargando = false);
    }
  }

  IconData _iconoCategoria(String cat) {
    switch (cat) {
      case 'Académico':         return Icons.school;
      case 'Deportivo':         return Icons.sports_soccer;
      case 'Social':            return Icons.people;
      case 'Cultural':          return Icons.brush;
      case 'Taller':            return Icons.construction;
      case 'Conferencia':       return Icons.record_voice_over;
      case 'Curso':             return Icons.menu_book;
      case 'Asesorías':         return Icons.support_agent;
      case 'Verano científico': return Icons.science;
      default:                  return Icons.event;
    }
  }

  Widget _buildItemEvento(Map<String, dynamic> ev, {bool historial = false}) {
    final titulo = ev['titulo'] ?? '';
    final cat    = ev['categoria'] ?? '';
    final hora   = ev['horaInicio'] ?? '';
    final ubi    = ev['ubicacion'] ?? '';

    return GestureDetector(
      onTap: () => Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => EventoDetalleScreen(
            evento: ev,
            // ✅ Pasar flag para ocultar botones inscripción en historial
            desdeHistorial: historial,
          ),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            Icons.event,
            color: historial ? Colors.grey : Colors.blue.shade700,
            size: 34,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  titulo,
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.bold,
                    color: historial ? Colors.grey.shade700 : Colors.black,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
                if (hora.isNotEmpty)
                  Text(hora,
                      style: TextStyle(
                          color: Colors.grey.shade600, fontSize: 12)),
                if (ubi.isNotEmpty)
                  Text(ubi,
                      style: TextStyle(
                          color: Colors.grey.shade600, fontSize: 12),
                      overflow: TextOverflow.ellipsis),
                if (cat.isNotEmpty)
                  Text(cat,
                      style: TextStyle(
                          color: Colors.blue.shade600, fontSize: 12)),
              ],
            ),
          ),
          Container(
            padding:
                const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: historial
                  ? Colors.grey.shade300
                  : Colors.blue.shade700,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              historial ? 'FINALIZADO' : 'INSCRITO',
              style: TextStyle(
                color: historial ? Colors.grey.shade800 : Colors.white,
                fontSize: 11,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildItemActividad(Map<String, dynamic> act,
      {bool historial = false}) {
    final titulo = act['titulo'] ?? act['nombre'] ?? '';
    final cat    = act['categoria'] ?? '';
    final hora   = act['horaInicio'] ?? act['hora_inicio'] ?? '';
    final ubi    = act['ubicacion'] ?? '';

    return GestureDetector(
      onTap: () => Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => ActividadDetalleScreen(
            actividadData: act,
            actividadId: act['id'],
            // ✅ Pasar flag para ocultar botones inscripción en historial
            desdeHistorial: historial,
          ),
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            Icons.local_activity,
            color: historial ? Colors.grey : Colors.green.shade700,
            size: 34,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  titulo,
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.bold,
                    color: historial ? Colors.grey.shade700 : Colors.black,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
                if (hora.isNotEmpty)
                  Text(hora,
                      style: TextStyle(
                          color: Colors.grey.shade600, fontSize: 12)),
                if (ubi.isNotEmpty)
                  Text(ubi,
                      style: TextStyle(
                          color: Colors.grey.shade600, fontSize: 12),
                      overflow: TextOverflow.ellipsis),
                if (cat.isNotEmpty)
                  Text(cat,
                      style: TextStyle(
                          color: Colors.green.shade600, fontSize: 12)),
              ],
            ),
          ),
          Container(
            padding:
                const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: historial
                  ? Colors.grey.shade300
                  : Colors.green.shade700,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              historial ? 'TERMINADO' : 'EN CURSO',
              style: TextStyle(
                color:
                    historial ? Colors.grey.shade800 : Colors.white,
                fontSize: 11,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_cargando) {
      return const Center(
          child: CircularProgressIndicator(color: Colors.green));
    }

    if (userData == null) {
      return const Center(child: Text('No se pudo cargar el perfil.'));
    }

    // ✅ Campos nuevos: nombre, apellidoPaterno, apellidoMaterno, correo, matricula
    final nombre = userData!['nombre'] ?? '';
    final apP    = userData!['apellidoPaterno'] ?? userData!['apellido_paterno'] ?? '';
    final apM    = userData!['apellidoMaterno'] ?? userData!['apellido_materno'] ?? '';
    final correo = userData!['correo'] ?? userData!['email'] ?? '';
    final mat    = userData!['matricula'] ?? '';
    final inicial = nombre.isNotEmpty ? nombre[0].toUpperCase() : '?';

    final totalInscritos =
        eventosInscritos.length + actividadesInscritas.length;
    final totalHistorial =
        historialEventos.length + historialActividades.length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16.0),
      child: Column(
        children: [
          // Avatar
          CircleAvatar(
            radius: 50,
            backgroundColor: Colors.green.shade100,
            child: Text(
              inicial,
              style: TextStyle(
                fontSize: 40,
                fontWeight: FontWeight.bold,
                color: Colors.green.shade700,
              ),
            ),
          ),
          const SizedBox(height: 14),

          // Nombre
          Text(
            '$nombre $apP $apM'.trim(),
            style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
                color: Colors.black),
          ),
          const SizedBox(height: 4),
          Text('Matrícula: $mat',
              style: TextStyle(fontSize: 14, color: Colors.grey.shade700)),
          const SizedBox(height: 2),
          Text(correo,
              style: TextStyle(fontSize: 14, color: Colors.grey.shade700)),

          const SizedBox(height: 12),

          // Stats rápidos
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              _statBadge('$totalInscritos', 'Inscritos'),
              const SizedBox(width: 24),
              _statBadge('$totalHistorial', 'Historial'),
            ],
          ),

          const SizedBox(height: 16),

          // Botón editar perfil
          ElevatedButton(
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => EditarPerfilScreen(userData: userData!),
                ),
              ).then((actualizado) {
                if (actualizado == true) {
                  _cargarDatos();
                  widget.onProfileUpdated?.call();
                }
              });
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.green.shade700,
              padding:
                  const EdgeInsets.symmetric(horizontal: 32, vertical: 12),
            ),
            child: const Text('Editar perfil',
                style: TextStyle(color: Colors.white)),
          ),
          const SizedBox(height: 32),

          // ✅ "Eventos y Actividades inscritas"
          const Align(
            alignment: Alignment.centerLeft,
            child: Text(
              'Eventos y Actividades inscritas',
              style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.bold,
                  color: Colors.black),
            ),
          ),
          const SizedBox(height: 12),

          if (eventosInscritos.isEmpty && actividadesInscritas.isEmpty)
            const Text('No estás inscrito en ningún evento o actividad.',
                style: TextStyle(color: Colors.black54))
          else ...[
            // Eventos inscritos
            ...eventosInscritos.map((ev) => Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: _buildItemEvento(ev),
                )),
            // Actividades inscritas
            ...actividadesInscritas.map((act) => Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: _buildItemActividad(act),
                )),
          ],

          const SizedBox(height: 24),

          // ✅ Historial de participaciones (eventos + actividades)
          const Align(
            alignment: Alignment.centerLeft,
            child: Text(
              'Historial de participación',
              style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.bold,
                  color: Colors.black),
            ),
          ),
          const SizedBox(height: 12),

          if (historialEventos.isEmpty && historialActividades.isEmpty)
            const Text('No tienes historial de participación.',
                style: TextStyle(color: Colors.black54))
          else ...[
            // Historial eventos
            ...historialEventos.map((ev) => Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: _buildItemEvento(ev, historial: true),
                )),
            // Historial actividades
            ...historialActividades.map((act) => Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: _buildItemActividad(act, historial: true),
                )),
          ],

          const SizedBox(height: 20),
        ],
      ),
    );
  }

  Widget _statBadge(String valor, String label) {
    return Column(
      children: [
        Text(valor,
            style: TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.bold,
                color: Colors.green.shade700)),
        Text(label,
            style:
                const TextStyle(fontSize: 12, color: Colors.black54)),
      ],
    );
  }
}
