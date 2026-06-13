import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:flutter_inappwebview/flutter_inappwebview.dart';

class ActividadDetalleScreen extends StatefulWidget {
  final Map<String, dynamic> actividadData;
  final String actividadId;
  // ✅ true cuando viene del historial del perfil
  final bool desdeHistorial;

  const ActividadDetalleScreen({
    super.key,
    required this.actividadData,
    required this.actividadId,
    this.desdeHistorial = false,
  });

  @override
  State<ActividadDetalleScreen> createState() => _ActividadDetalleScreenState();
}

class _ActividadDetalleScreenState extends State<ActividadDetalleScreen> {
  final user = FirebaseAuth.instance.currentUser;
  bool _loading = false;

  DateTime? _parseFecha(dynamic valor) {
    if (valor == null) return null;
    if (valor is Timestamp) return valor.toDate();
    if (valor is String && valor.isNotEmpty) {
      try { return DateTime.parse(valor); } catch (_) { return null; }
    }
    return null;
  }

  String _fechaFormateada(dynamic valor) {
    final f = _parseFecha(valor);
    if (f == null) return '';
    return DateFormat('d MMMM yyyy', 'es_ES').format(f);
  }

  Future<void> _inscribirse() async {
    if (user == null) return;
    setState(() => _loading = true);
    try {
      final existing = await FirebaseFirestore.instance
          .collection('inscripciones_actividades')
          .where('usuarioId', isEqualTo: user!.uid)
          .where('actividadId', isEqualTo: widget.actividadId)
          .where('estado', isEqualTo: 'activa')
          .get();

      if (existing.docs.isNotEmpty) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Ya estás inscrito en esta actividad.'), backgroundColor: Colors.orange),
          );
        }
        return;
      }

      await FirebaseFirestore.instance.collection('inscripciones_actividades').add({
        'usuarioId':     user!.uid,
        'actividadId':   widget.actividadId,
        'fechaRegistro': Timestamp.now(),
        'estado':        'activa',
        'asistio':       false,
      });

      await FirebaseFirestore.instance
          .collection('actividades')
          .doc(widget.actividadId)
          .update({'inscritosCount': FieldValue.increment(1)});

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('¡Inscripción realizada con éxito! 🎉'), backgroundColor: Colors.green),
        );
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

  IconData _iconoCategoria(String cat) {
    switch (cat) {
      case 'Académico':         return Icons.school;
      case 'Deportivo':         return Icons.sports_soccer;
      case 'Social':            return Icons.people;
      case 'Cultural':          return Icons.palette;
      case 'Taller':            return Icons.construction;
      case 'Conferencia':       return Icons.record_voice_over;
      case 'Curso':             return Icons.menu_book;
      case 'Asesorías':         return Icons.support_agent;
      case 'Verano científico': return Icons.science;
      default:                  return Icons.local_activity;
    }
  }

  @override
  Widget build(BuildContext context) {
    final data        = widget.actividadData;
    final actividadId = widget.actividadId;
    final titulo      = data['titulo']    ?? data['nombre']     ?? '';
    final categoria   = data['categoria'] ?? '';
    final ubicacion   = data['ubicacion'] ?? '';
    final descripcion = data['descripcion'] ?? '';
    final horaInicio  = data['horaInicio'] ?? data['hora_inicio'] ?? '';
    final horaFin     = data['horaFin']    ?? data['hora_fin']    ?? '';
    final foto        = data['imagenURL']  ?? data['foto']        ?? '';

    // ✅ Estado para bloquear inscripción
    final estado = (data['estado'] ?? '').toString().toUpperCase();
    final estaFinalizado = estado == 'FINALIZADO' || estado == 'CANCELADO';

    final fechaStr = _fechaFormateada(
        data['fechaActividad'] ?? data['fecha_inicio'] ?? data['fecha']);

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Colors.green),
          onPressed: () => Navigator.pop(context),
        ),
        title: const Text('Detalles de la actividad',
            style: TextStyle(color: Colors.black, fontWeight: FontWeight.bold)),
        centerTitle: true,
      ),
      body: Column(
        children: [
          Expanded(
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (foto.isNotEmpty)
                    Image.network(foto, width: double.infinity, height: 200, fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => const SizedBox.shrink()),

                  Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(titulo, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                        const SizedBox(height: 8),

                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(color: Colors.green.shade100, borderRadius: BorderRadius.circular(8)),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(_iconoCategoria(categoria), size: 16, color: Colors.green.shade800),
                              const SizedBox(width: 4),
                              Text(categoria, style: TextStyle(color: Colors.green.shade800, fontSize: 14)),
                            ],
                          ),
                        ),
                        const SizedBox(height: 10),

                        if (fechaStr.isNotEmpty)
                          Row(children: [
                            const Icon(Icons.calendar_today, size: 16, color: Colors.green),
                            const SizedBox(width: 6),
                            Text(fechaStr, style: const TextStyle(fontSize: 14)),
                          ]),
                        const SizedBox(height: 4),

                        if (horaInicio.isNotEmpty)
                          Row(children: [
                            const Icon(Icons.access_time, size: 16, color: Colors.grey),
                            const SizedBox(width: 6),
                            Text('$horaInicio - $horaFin',
                                style: const TextStyle(color: Colors.grey, fontSize: 14)),
                          ]),
                        const SizedBox(height: 4),

                        if (ubicacion.isNotEmpty)
                          Row(children: [
                            const Icon(Icons.location_on, size: 16, color: Colors.grey),
                            const SizedBox(width: 6),
                            Expanded(child: Text(ubicacion,
                                style: const TextStyle(color: Colors.grey, fontSize: 14))),
                          ]),
                        const SizedBox(height: 12),

                        if (descripcion.isNotEmpty)
                          Text(descripcion, style: const TextStyle(fontSize: 15, color: Colors.black87)),
                        const SizedBox(height: 24),

                        const Text('Alumnos inscritos',
                            style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                        const SizedBox(height: 8),

                        actividadId.isNotEmpty
                            ? _buildInscritos(actividadId)
                            : const Text('No disponible', style: TextStyle(color: Colors.grey)),

                        const SizedBox(height: 80),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),

          // ── Botón inferior ────────────────────────────────────
          // Desde historial: mostrar botón constancia
          if (widget.desdeHistorial && user != null && actividadId.isNotEmpty)
            _BotonConstanciaActividad(
              actividadId: actividadId,
              userId: user!.uid,
              actividadData: widget.actividadData,
            )
          // Actividad finalizada/cancelada: mensaje informativo
          else if (estaFinalizado)
            Container(
              margin: const EdgeInsets.all(16),
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                color: Colors.grey.shade100,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.grey.shade300),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    estado == 'CANCELADO' ? Icons.cancel : Icons.event_busy,
                    color: Colors.grey, size: 20,
                  ),
                  const SizedBox(width: 8),
                  Text(
                    estado == 'CANCELADO'
                        ? 'Esta actividad fue cancelada'
                        : 'Esta actividad ya finalizó',
                    style: const TextStyle(color: Colors.grey,
                        fontWeight: FontWeight.w500, fontSize: 14),
                  ),
                ],
              ),
            )
          // Normal: botón inscribirse
          else if (user != null && actividadId.isNotEmpty)
            _BotonInscripcionActividad(
              actividadId: actividadId,
              userId: user!.uid,
              onInscribirse: _inscribirse,
              loading: _loading,
            ),
        ],
      ),
    );
  }

  Widget _buildInscritos(String actividadId) {
    return StreamBuilder<QuerySnapshot>(
      stream: FirebaseFirestore.instance
          .collection('inscripciones_actividades')
          .where('actividadId', isEqualTo: actividadId)
          .where('estado', isEqualTo: 'activa')
          .snapshots(),
      builder: (context, snap) {
        if (snap.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator(color: Colors.green));
        }
        if (!snap.hasData || snap.data!.docs.isEmpty) {
          return const Text('Sin alumnos inscritos aún.', style: TextStyle(color: Colors.grey));
        }

        return ListView.separated(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: snap.data!.docs.length,
          separatorBuilder: (_, __) => const Divider(),
          itemBuilder: (context, index) {
            final insc = snap.data!.docs[index].data() as Map<String, dynamic>;
            final usuarioId = insc['usuarioId'] ?? '';

            return FutureBuilder<DocumentSnapshot>(
              future: FirebaseFirestore.instance.collection('usuarios').doc(usuarioId).get(),
              builder: (context, userSnap) {
                String nombre = 'Cargando...';
                String matricula = '';

                if (userSnap.hasData && userSnap.data!.exists) {
                  final u = userSnap.data!.data() as Map<String, dynamic>;
                  nombre = '${u['nombre'] ?? ''} ${u['apellidoPaterno'] ?? u['apellido_paterno'] ?? ''} ${u['apellidoMaterno'] ?? u['apellido_materno'] ?? ''}'.trim();
                  matricula = u['matricula'] ?? '';
                } else if (userSnap.hasError || (userSnap.hasData && !userSnap.data!.exists)) {
                  nombre = 'Usuario no encontrado';
                }

                return Row(
                  children: [
                    CircleAvatar(
                      radius: 20,
                      backgroundColor: Colors.green.shade100,
                      child: Text(
                        nombre.isNotEmpty && nombre != 'Cargando...' ? nombre[0].toUpperCase() : '?',
                        style: TextStyle(color: Colors.green.shade700, fontWeight: FontWeight.bold),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(nombre, style: const TextStyle(fontWeight: FontWeight.bold)),
                          if (matricula.isNotEmpty)
                            Text('Matrícula: $matricula', style: const TextStyle(color: Colors.grey, fontSize: 12)),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(color: Colors.green.shade700, borderRadius: BorderRadius.circular(12)),
                      child: const Text('Inscrito', style: TextStyle(color: Colors.white, fontSize: 12)),
                    ),
                  ],
                );
              },
            );
          },
        );
      },
    );
  }
}

class _BotonInscripcionActividad extends StatelessWidget {
  final String actividadId, userId;
  final VoidCallback onInscribirse;
  final bool loading;

  const _BotonInscripcionActividad({
    required this.actividadId, required this.userId,
    required this.onInscribirse, required this.loading,
  });

  Future<void> _cancelarInscripcion(BuildContext context, String docId) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Text('Cancelar inscripción'),
        content: const Text('¿Deseas cancelar tu inscripción a esta actividad?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false),
              child: const Text('No', style: TextStyle(color: Colors.grey))),
          TextButton(onPressed: () => Navigator.pop(context, true),
              child: const Text('Sí, cancelar',
                  style: TextStyle(color: Colors.red, fontWeight: FontWeight.bold))),
        ],
      ),
    );
    if (confirm != true) return;
    try {
      await FirebaseFirestore.instance
          .collection('inscripciones_actividades').doc(docId)
          .update({'estado': 'cancelada'});
      await FirebaseFirestore.instance
          .collection('actividades').doc(actividadId)
          .update({'inscritosCount': FieldValue.increment(-1)});
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Inscripción cancelada.'), backgroundColor: Colors.orange),
        );
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error: $e'), backgroundColor: Colors.red),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<QuerySnapshot>(
      stream: FirebaseFirestore.instance
          .collection('inscripciones_actividades')
          .where('usuarioId', isEqualTo: userId)
          .where('actividadId', isEqualTo: actividadId)
          .where('estado', isEqualTo: 'activa')
          .snapshots(),
      builder: (ctx, snap) {
        final inscrito = snap.hasData && snap.data!.docs.isNotEmpty;
        final docId    = inscrito ? snap.data!.docs.first.id : '';

        return Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          color: Colors.white,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (!inscrito)
                SizedBox(
                  width: double.infinity, height: 50,
                  child: ElevatedButton(
                    onPressed: loading ? null : onInscribirse,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.green,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    child: loading
                        ? const SizedBox(width: 22, height: 22,
                            child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                        : const Text('Inscribirse', style: TextStyle(fontSize: 16, color: Colors.white)),
                  ),
                ),
              if (inscrito) ...[
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  decoration: BoxDecoration(
                    color: Colors.green.shade50, borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: Colors.green.shade200),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.check_circle, color: Colors.green.shade700, size: 20),
                      const SizedBox(width: 8),
                      Text('Ya estás inscrito',
                          style: TextStyle(color: Colors.green.shade700,
                              fontWeight: FontWeight.bold, fontSize: 15)),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                SizedBox(
                  width: double.infinity, height: 44,
                  child: OutlinedButton.icon(
                    onPressed: () => _cancelarInscripcion(ctx, docId),
                    style: OutlinedButton.styleFrom(
                      side: const BorderSide(color: Colors.red),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    ),
                    icon: const Icon(Icons.cancel_outlined, color: Colors.red, size: 18),
                    label: const Text('Cancelar inscripción',
                        style: TextStyle(color: Colors.red, fontSize: 14)),
                  ),
                ),
              ],
            ],
          ),
        );
      },
    );
  }
}

// ── Botón Descargar Constancia (historial actividad) ──────────

// ── Botón Descargar Constancia (historial actividad) ──────────
class _BotonConstanciaActividad extends StatefulWidget {
  final String actividadId, userId;
  final Map<String, dynamic> actividadData;

  const _BotonConstanciaActividad({
    required this.actividadId,
    required this.userId,
    required this.actividadData,
  });

  @override
  State<_BotonConstanciaActividad> createState() => _BotonConstanciaActividadState();
}

class _BotonConstanciaActividadState extends State<_BotonConstanciaActividad> {
  bool _descargando = false;

  Future<Map<String, dynamic>?> _getConfig() async {
    try {
      final configDoc = await FirebaseFirestore.instance
          .collection('constancias_config').doc('global').get();
      if (!configDoc.exists) return null;

      final actDoc = await FirebaseFirestore.instance
          .collection('actividades').doc(widget.actividadId).get();

      final config = configDoc.data()!;
      config['constanciaHabilitada'] = actDoc.exists
          ? (actDoc.data()?['constanciaHabilitada'] ?? false)
          : false;
      return config;
    } catch (_) { return null; }
  }

  Future<String> _obtenerFolio(Map<String, dynamic> config,
      Map<String, dynamic> alumno) async {
    final q = await FirebaseFirestore.instance
        .collection('constancias')
        .where('usuarioId', isEqualTo: widget.userId)
        .where('itemId',    isEqualTo: widget.actividadId)
        .get();

    if (q.docs.isNotEmpty) return q.docs.first.data()['folio'] ?? '';

    final anio   = DateTime.now().year;
    final random = 10000 + (DateTime.now().millisecondsSinceEpoch % 90000);
    final folio  = 'XU-$anio-$random';
    final a = widget.actividadData;
    final fechaIniRaw = (a['fechaActividad'] ?? a['fecha'] ?? '').toString();
    final fechaFinRaw = (a['fechaFin'] ?? a['fechaActividad'] ?? a['fecha'] ?? '').toString();

    await FirebaseFirestore.instance.collection('constancias').add({
      'folio':             folio,
      'usuarioId':         widget.userId,
      'itemId':            widget.actividadId,
      'tipoItem':          'actividad',
      'nombreAlumno':      alumno['nombreCompleto'] ?? '',
      'matricula':         alumno['matricula']      ?? '',
      'carrera':           alumno['carrera']        ?? '',
      'tituloItem':        a['titulo'] ?? a['nombre'] ?? '',
      'categoria':         a['categoria']           ?? '',
      'fechaInicio':       fechaIniRaw,
      'fechaFin':          fechaFinRaw,
      'duracionHoras':     _calcularHoras(a['horaInicio'], a['horaFin'],
                               fechaIni: fechaIniRaw, fechaFin: fechaFinRaw),
      'nombreResponsable': config['nombreResponsable'] ?? '',
      'cargoResponsable':  config['cargoResponsable']  ?? '',
      'direccion':         config['direccion']          ?? '',
      'fechaEmision':      FieldValue.serverTimestamp(),
      'creadoEn':          FieldValue.serverTimestamp(),
    });
    return folio;
  }

  String _calcularHoras(dynamic inicio, dynamic fin,
      {String fechaIni = '', String fechaFin = ''}) {
    try {
      if (inicio == null || fin == null) return '—';
      final p1 = inicio.toString().split(':');
      final p2 = fin.toString().split(':');
      final h1 = int.parse(p1[0]) * 60 + int.parse(p1[1]);
      final h2 = int.parse(p2[0]) * 60 + int.parse(p2[1]);
      final minPorDia = h2 - h1;
      if (minPorDia <= 0) return '—';

      int dias = 1;
      if (fechaIni.isNotEmpty && fechaFin.isNotEmpty && fechaIni != fechaFin) {
        try {
          final d1 = DateTime.parse(fechaIni);
          final d2 = DateTime.parse(fechaFin);
          final diff = d2.difference(d1).inDays;
          if (diff > 0) dias = diff + 1;
        } catch (_) {}
      }

      final totalMin = minPorDia * dias;
      final horas = totalMin / 60;
      return horas == horas.truncateToDouble()
          ? horas.toInt().toString()
          : horas.toStringAsFixed(1);
    } catch (_) { return '—'; }
  }

  Future<void> _descargar(bool asistio) async {
    if (!asistio || _descargando) return;
    setState(() => _descargando = true);

    try {
      final config = await _getConfig();
      if (config == null) throw Exception('Sin configuración');

      if (config['constanciaHabilitada'] != true) {
        if (mounted) {
          showDialog(
            context: context,
            builder: (_) => AlertDialog(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              title: Row(children: [
                Icon(Icons.info_outline, color: Colors.orange.shade700),
                const SizedBox(width: 10),
                const Expanded(child: Text('Constancia no disponible')),
              ]),
              content: const Text(
                'La constancia estará disponible próximamente. '
                'El administrador está verificando los datos antes de habilitarla.',
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(context),
                  child: Text('Entendido',
                      style: TextStyle(color: Colors.green.shade700,
                          fontWeight: FontWeight.bold)),
                ),
              ],
            ),
          );
        }
        return;
      }

      final userDoc = await FirebaseFirestore.instance
          .collection('usuarios').doc(widget.userId).get();
      final u = userDoc.data() ?? {};
      final nombre = '${u['nombre'] ?? ''} ${u['apellidoPaterno'] ?? ''} ${u['apellidoMaterno'] ?? ''}'.trim();
      final alumno = {
        'nombreCompleto': nombre,
        'matricula': (u['matricula'] ?? '').toString(),
        'carrera':   (u['carrera']  ?? '').toString(),
      };

      final folio = await _obtenerFolio(config, alumno);

      final urlFormato = (config['urlFormato'] ?? '').toString();
      if (urlFormato.isEmpty) throw Exception('URL del formato no configurada');

      final htmlResp = await http.get(Uri.parse(urlFormato),
          headers: {'Cache-Control': 'no-cache'});
      if (htmlResp.statusCode != 200) throw Exception('No se pudo descargar la plantilla HTML');
      String html = htmlResp.body;

      // Inyectar CSS externo inline
      final baseUrl = urlFormato.substring(0, urlFormato.lastIndexOf('/') + 1);
      final linkTagRegex = RegExp(
        r'<link[^>]+href=([^>]+)[^>]*/?>',
        caseSensitive: false,
      );
      for (final match in linkTagRegex.allMatches(html).toList()) {
        final href = match.group(1)!.replaceAll('"', '').replaceAll("'", '');
        final cssUrl = href.startsWith('http') ? href : baseUrl + href;
        try {
          final cssResp = await http.get(Uri.parse(cssUrl));
          if (cssResp.statusCode == 200) {
            html = html.replaceFirst(match.group(0)!, '<style>${cssResp.body}</style>');
          }
        } catch (_) {}
      }

      // Firma a base64
      String firmaBase64 = '';
      final urlFirma = (config['urlFirma'] ?? '').toString();
      if (urlFirma.isNotEmpty) {
        try {
          final firmaResp = await http.get(Uri.parse(urlFirma));
          if (firmaResp.statusCode == 200) {
            firmaBase64 = 'data:image/png;base64,${base64Encode(firmaResp.bodyBytes)}';
          }
        } catch (_) {}
      }

      // Imágenes a base64
      final imgSrcRegex = RegExp(r'src="(https?://[^"]+)"');
      final imageUrls = imgSrcRegex.allMatches(html).map((m) => m.group(1)!).toSet();
      final b64map = <String, String>{};
      await Future.wait(imageUrls.map((url) async {
        try {
          final r = await http.get(Uri.parse(url));
          if (r.statusCode == 200) {
            final mime = url.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
            b64map[url] = 'data:$mime;base64,${base64Encode(r.bodyBytes)}';
          }
        } catch (_) {}
      }));
      for (final entry in b64map.entries) {
        html = html.replaceAll('src="${entry.key}"', 'src="${entry.value}"');
      }

      // Reemplazar variables
      final a = widget.actividadData;
      final fechaIniRaw = (a['fechaActividad'] ?? a['fecha'] ?? '').toString();
      final fechaFinRaw = (a['fechaFin'] ?? a['fechaActividad'] ?? a['fecha'] ?? '').toString();
      final esDiaUnico  = fechaIniRaw == fechaFinRaw || fechaFinRaw.isEmpty;
      final horas = _calcularHoras(a['horaInicio'], a['horaFin'],
          fechaIni: fechaIniRaw, fechaFin: fechaFinRaw);

      const verde = '#075C0C';
      final varsParrafo = {
        'nombreEvento': (a['titulo'] ?? a['nombre'] ?? '').toString(),
        'fechaInicio':  fechaIniRaw,
        'fechaFin':     fechaFinRaw,
        'totalHoras':   horas,
      };
      for (final e in varsParrafo.entries) {
        html = html.replaceAll('{{${e.key}}}',
            '<span style="color:$verde">${e.value}</span>');
      }

      final varsTexto = {
        'nombreAlumno':      alumno['nombreCompleto']!,
        'matricula':         alumno['matricula']!,
        'carrera':           alumno['carrera']!,
        'folio':             folio,
        'nombreResponsable': (config['nombreResponsable'] ?? '').toString(),
        'cargoResponsable':  (config['cargoResponsable']  ?? '').toString(),
        'dependencia':       (config['direccion']          ?? '').toString(),
        'urlFirma':          firmaBase64,
      };
      for (final e in varsTexto.entries) {
        html = html.replaceAll('{{${e.key}}}', e.value);
      }

      if (esDiaUnico) {
        html = html.replaceAll(
          'celebrado del <span style="color:$verde">$fechaIniRaw</span> al <span style="color:$verde">$fechaFinRaw</span>',
          'celebrado el <span style="color:$verde">$fechaIniRaw</span>',
        );
      }

      if (firmaBase64.isNotEmpty) {
        html = html.replaceAll(
          '<div class="firma-espacio"></div>',
          '<img src="$firmaBase64" class="firma-img" alt="Firma" />',
        );
      }

      const cssOverride = '''<style id="__pdf_override__">
        *, *::before, *::after { box-sizing: border-box !important; }
        html, body {
          width: 1056px !important; height: 816px !important;
          margin: 0 !important; padding: 0 !important;
          background: #fff !important; overflow: hidden !important;
        }
        .cert {
          width: 1056px !important; height: 816px !important;
          transform: none !important; margin: 0 !important;
          box-shadow: none !important; overflow: hidden !important;
        }
      </style>''';
      html = html.replaceFirst('</head>', '$cssOverride</head>');

      if (!mounted) return;
      final screenshot = await _capturarHtml(html);
      if (screenshot == null) throw Exception('No se pudo capturar la constancia');

      final pdfDoc = pw.Document();
      final img    = pw.MemoryImage(screenshot);
      pdfDoc.addPage(pw.Page(
        pageFormat: const PdfPageFormat(
          279 * PdfPageFormat.mm,
          216 * PdfPageFormat.mm,
          marginAll: 0,
        ),
        build: (_) => pw.Image(img, fit: pw.BoxFit.fill),
      ));

      if (mounted) {
        final bytes = await pdfDoc.save();
        await Printing.sharePdf(
          bytes: bytes,
          filename: 'Constancia_$folio.pdf',
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error al generar constancia: $e'),
              backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) setState(() => _descargando = false);
    }
  }

  Future<Uint8List?> _capturarHtml(String html) async {
    if (!mounted) return null;
    final completer = Completer<Uint8List?>();

    showDialog(
      context: context,
      barrierColor: Colors.transparent,
      barrierDismissible: false,
      builder: (_) => _WebViewCaptureActividad(
        html: html,
        onCapture: (bytes) {
          if (!completer.isCompleted) completer.complete(bytes);
          Navigator.of(context, rootNavigator: true).pop();
        },
      ),
    );

    return completer.future.timeout(
      const Duration(seconds: 25),
      onTimeout: () => null,
    );
  }

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<QuerySnapshot>(
      stream: FirebaseFirestore.instance
          .collection('inscripciones_actividades')
          .where('usuarioId',   isEqualTo: widget.userId)
          .where('actividadId', isEqualTo: widget.actividadId)
          .snapshots(),
      builder: (ctx, snap) {
        bool asistio = false;
        if (snap.hasData && snap.data!.docs.isNotEmpty) {
          final data = snap.data!.docs.first.data() as Map<String, dynamic>;
          asistio = data['asistio'] == true;
        }

        return Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          color: Colors.white,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                decoration: BoxDecoration(
                  color: asistio ? Colors.green.shade50 : Colors.grey.shade100,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                      color: asistio ? Colors.green.shade200 : Colors.grey.shade300),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(
                      asistio ? Icons.check_circle : Icons.pending,
                      color: asistio ? Colors.green.shade700 : Colors.grey,
                      size: 18,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      asistio ? 'Asistencia confirmada' : 'Pendiente de confirmación',
                      style: TextStyle(
                        color: asistio ? Colors.green.shade700 : Colors.grey,
                        fontWeight: FontWeight.w500,
                        fontSize: 13,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 8),
              SizedBox(
                width: double.infinity,
                height: 48,
                child: ElevatedButton.icon(
                  onPressed: asistio && !_descargando
                      ? () => _descargar(asistio)
                      : null,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.green.shade700,
                    disabledBackgroundColor: Colors.grey.shade300,
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12)),
                  ),
                  icon: _descargando
                      ? const SizedBox(
                          width: 18, height: 18,
                          child: CircularProgressIndicator(
                              color: Colors.white, strokeWidth: 2))
                      : Icon(Icons.download,
                          color: asistio ? Colors.white : Colors.grey,
                          size: 20),
                  label: Text(
                    _descargando ? 'Generando...' : 'Descargar constancia',
                    style: TextStyle(
                      color: asistio ? Colors.white : Colors.grey,
                      fontSize: 15,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

// ── WebView offscreen para capturar HTML como PNG ─────────────
class _WebViewCaptureActividad extends StatefulWidget {
  final String html;
  final void Function(Uint8List?) onCapture;
  const _WebViewCaptureActividad({required this.html, required this.onCapture});

  @override
  State<_WebViewCaptureActividad> createState() => _WebViewCaptureActividadState();
}

class _WebViewCaptureActividadState extends State<_WebViewCaptureActividad> {
  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 1056,
      height: 816,
      child: InAppWebView(
        initialSettings: InAppWebViewSettings(
          javaScriptEnabled: true,
          transparentBackground: false,
          disableVerticalScroll: true,
          disableHorizontalScroll: true,
          supportZoom: false,
        ),
        onWebViewCreated: (ctrl) {
          ctrl.loadData(
            data: widget.html,
            mimeType: 'text/html',
            encoding: 'utf-8',
          );
        },
        onLoadStop: (ctrl, url) async {
          await Future.delayed(const Duration(milliseconds: 2500));
          try {
            final screenshot = await ctrl.takeScreenshot(
              screenshotConfiguration: ScreenshotConfiguration(
                snapshotWidth: 2112,
              ),
            );
            widget.onCapture(screenshot);
          } catch (e) {
            widget.onCapture(null);
          }
        },
      ),
    );
  }
}
