import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../services/hive_service.dart';

class NotificacionesScreen extends StatefulWidget {
  const NotificacionesScreen({super.key});

  @override
  State<NotificacionesScreen> createState() => _NotificacionesScreenState();
}

class _NotificacionesScreenState extends State<NotificacionesScreen> {
  // Cache de inscripciones del usuario para filtrar notificaciones por participantes
  Set<String> _eventosInscritos     = {};
  Set<String> _actividadesInscritas = {};
  bool _inscripcionesCargadas = false;

  @override
  void initState() {
    super.initState();
    _cargarInscripciones();
  }

  // ✅ Cargar inscripciones activas del usuario para filtrar notificaciones
  Future<void> _cargarInscripciones() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;

    try {
      final results = await Future.wait([
        FirebaseFirestore.instance
            .collection('inscripciones_eventos')
            .where('usuarioId', isEqualTo: user.uid)
            .where('estado', isEqualTo: 'activa')
            .get(),
        FirebaseFirestore.instance
            .collection('inscripciones_actividades')
            .where('usuarioId', isEqualTo: user.uid)
            .where('estado', isEqualTo: 'activa')
            .get(),
      ]);

      final eventos     = results[0].docs
          .map((d) => d.data()['eventoId'] as String? ?? '').toSet();
      final actividades = results[1].docs
          .map((d) => d.data()['actividadId'] as String? ?? '').toSet();

      if (mounted) {
        setState(() {
          _eventosInscritos     = eventos;
          _actividadesInscritas = actividades;
          _inscripcionesCargadas = true;
        });
      }
    } catch (e) {
      if (mounted) setState(() => _inscripcionesCargadas = true);
    }
  }

  // ── Helper fecha ──────────────────────────────────────────
  String _fechaStr(dynamic valor) {
    if (valor == null) return '';
    if (valor is Timestamp) {
      return DateFormat('dd/MM/yyyy HH:mm').format(valor.toDate());
    }
    if (valor is String && valor.isNotEmpty) {
      try {
        return DateFormat('dd/MM/yyyy HH:mm').format(DateTime.parse(valor));
      } catch (_) { return valor; }
    }
    return '';
  }

  // ✅ Obtener DateTime de fechaRegistro del usuario desde Hive o usar epoch
  DateTime _fechaRegistroUsuario() {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return DateTime(2000);

    final perfil = HiveService.obtenerPerfil(user.uid);
    if (perfil == null) return DateTime(2000);

    final fr = perfil['fechaRegistro'];
    if (fr is String && fr.isNotEmpty) {
      try { return DateTime.parse(fr); } catch (_) {}
    }
    return DateTime(2000);
  }

  // ✅ Obtener DateTime de la notificación
  DateTime _fechaNotificacion(Map<String, dynamic> n) {
    final valor = n['fechaCreacion'];
    if (valor is Timestamp) return valor.toDate();
    if (valor is String && valor.isNotEmpty) {
      try { return DateTime.parse(valor); } catch (_) {}
    }
    return DateTime(2000);
  }

  // ✅ Determinar si la notificación es visible para este usuario
  bool _esVisible(Map<String, dynamic> n, String uid) {
    // No mostrar si el usuario la borró
    final borradas = List<String>.from(n['usuariosBorrados'] ?? []);
    if (borradas.contains(uid)) return false;

    // ✅ No mostrar notificaciones creadas ANTES que el usuario se registró
    final fechaNotif  = _fechaNotificacion(n);
    final fechaRegistro = _fechaRegistroUsuario();
    if (fechaNotif.isBefore(fechaRegistro)) return false;

    final destinatario = (n['destinatario'] ?? '').toString();

    // ✅ Todos los estudiantes → siempre visible
    if (destinatario == 'Todos estudiantes') return true;

    // ✅ Usuario específico → solo si coincide el uid
    if (destinatario == 'Usuario específico') {
      return n['usuarioId'] == uid;
    }

    // ✅ Participantes de evento y actividad → solo si está inscrito
    if (destinatario == 'Participantes de evento y actividad') {
      final referenciaId  = n['referenciaId'] ?? '';
      final tipoRef       = (n['tipoReferencia'] ?? '').toString().toLowerCase();

      if (tipoRef == 'evento') {
        return _eventosInscritos.contains(referenciaId);
      } else if (tipoRef == 'actividad') {
        return _actividadesInscritas.contains(referenciaId);
      }
      return false;
    }

    // Organizadores → nunca mostrar en app móvil
    if (destinatario == 'Organizadores') return false;

    // Otros destinatarios → mostrar
    return true;
  }

  IconData _iconoNotificacion(String? tipo) {
    switch (tipo) {
      case 'evento':    return Icons.event;
      case 'actividad': return Icons.local_activity;
      default:          return Icons.campaign;
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) {
      return const Center(child: Text('No hay usuario logueado'));
    }

    // Esperar a que carguen las inscripciones antes de filtrar
    if (!_inscripcionesCargadas) {
      return const Center(
        child: CircularProgressIndicator(color: Colors.green),
      );
    }

    return StreamBuilder<QuerySnapshot>(
      stream: FirebaseFirestore.instance
          .collection('notificaciones')
          .orderBy('fechaCreacion', descending: true)
          .snapshots(),
      builder: (context, snapshot) {

        List<Map<String, dynamic>> notificaciones;
        bool cargandoRemoto = false;

        if (!snapshot.hasData) {
          notificaciones = HiveService.obtenerNotificaciones();
          cargandoRemoto = true;
        } else {
          final docs = snapshot.data!.docs;
          notificaciones = docs.map((doc) {
            final data = doc.data() as Map<String, dynamic>;
            data['id'] = doc.id;
            return data;
          }).toList();

          // Sincronizar con Hive en background
          HiveService.guardarNotificaciones(notificaciones);
        }

        // ✅ Filtro correcto según destinatario
        final visibles = notificaciones
            .where((n) => _esVisible(n, user.uid))
            .toList();

        return Stack(
          children: [
            Padding(
              padding: const EdgeInsets.only(bottom: 70),
              child: Column(
                children: [
                  // Indicador offline
                  if (cargandoRemoto)
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 16, vertical: 6),
                      color: Colors.orange.shade50,
                      child: Row(
                        children: [
                          const Icon(Icons.storage,
                              size: 14, color: Colors.orange),
                          const SizedBox(width: 6),
                          Text(
                            'Datos guardados localmente (${visibles.length})',
                            style: const TextStyle(
                                fontSize: 12, color: Colors.orange),
                          ),
                          const Spacer(),
                          const SizedBox(
                            width: 12, height: 12,
                            child: CircularProgressIndicator(
                                strokeWidth: 1.5, color: Colors.orange),
                          ),
                        ],
                      ),
                    ),

                  Expanded(
                    child: visibles.isEmpty
                        ? const Center(
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(Icons.notifications_none,
                                    size: 64, color: Colors.grey),
                                SizedBox(height: 12),
                                Text('No hay notificaciones',
                                    style: TextStyle(
                                        fontSize: 16, color: Colors.grey)),
                              ],
                            ),
                          )
                        : ListView.builder(
                            padding: const EdgeInsets.all(16),
                            itemCount: visibles.length + 1,
                            itemBuilder: (context, index) {
                              if (index == 0) {
                                return Padding(
                                  padding: const EdgeInsets.only(bottom: 12),
                                  child: Row(
                                    children: [
                                      const Text('Notificaciones',
                                          style: TextStyle(
                                              fontSize: 18,
                                              fontWeight: FontWeight.bold)),
                                      const Spacer(),
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                            horizontal: 8, vertical: 2),
                                        decoration: BoxDecoration(
                                          color: Colors.green.shade50,
                                          borderRadius: BorderRadius.circular(12),
                                        ),
                                        child: Text(
                                          '${visibles.length}',
                                          style: TextStyle(
                                              fontSize: 12,
                                              color: Colors.green.shade700,
                                              fontWeight: FontWeight.bold),
                                        ),
                                      ),
                                    ],
                                  ),
                                );
                              }
                              return _notificacionCard(visibles[index - 1]);
                            },
                          ),
                  ),
                ],
              ),
            ),

            if (visibles.isNotEmpty)
              Positioned(
                bottom: 16, left: 16, right: 16,
                child: ElevatedButton(
                  onPressed: () => _limpiarTodas(visibles, user.uid),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.green.shade800,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8)),
                  ),
                  child: const Text('Limpiar todas',
                      style:
                          TextStyle(color: Colors.white, fontSize: 16)),
                ),
              ),
          ],
        );
      },
    );
  }

  Widget _notificacionCard(Map<String, dynamic> n) {
    final tipo    = n['tipo'] ?? 'general';
    final fechaRaw = n['fechaCreacion'] ?? n['fechaProgramada'];
    final fechaStr = _fechaStr(fechaRaw);

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.grey.shade100,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 44, height: 44,
            decoration: BoxDecoration(
                color: Colors.green.shade50, shape: BoxShape.circle),
            child: Icon(_iconoNotificacion(tipo),
                color: Colors.green.shade700, size: 26),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(n['titulo'] ?? '',
                    style: const TextStyle(
                        fontWeight: FontWeight.bold, fontSize: 15)),
                const SizedBox(height: 4),
                Text(n['mensaje'] ?? n['descripcion'] ?? '',
                    style: const TextStyle(
                        color: Colors.black87, fontSize: 13)),
                const SizedBox(height: 8),
                Row(
                  children: [
                    if ((n['destinatario'] ?? '').isNotEmpty)
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: Colors.green.shade100,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(n['destinatario'],
                            style: const TextStyle(
                                fontSize: 11, color: Colors.green)),
                      ),
                    const SizedBox(width: 8),
                    if (fechaStr.isNotEmpty)
                      Text(fechaStr,
                          style: const TextStyle(
                              fontSize: 11, color: Colors.grey)),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _limpiarTodas(
      List<Map<String, dynamic>> visibles, String uid) async {
    final batch = FirebaseFirestore.instance.batch();
    for (var notif in visibles) {
      final docRef = FirebaseFirestore.instance
          .collection('notificaciones')
          .doc(notif['id']);
      batch.update(docRef, {
        'usuariosBorrados': FieldValue.arrayUnion([uid])
      });
    }
    await batch.commit();
  }
}
