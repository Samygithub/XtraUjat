import 'package:hive_flutter/hive_flutter.dart';

/// ── HiveService ─────────────────────────────────────────────
/// Base de datos local NoSQL usando Hive.
/// Guarda eventos, actividades y notificaciones localmente
/// para que la app funcione sin conexión a internet.
///
/// Estructura de boxes (colecciones):
///   📦 eventos        → Map<String, dynamic> por id
///   📦 actividades    → Map<String, dynamic> por id
///   📦 notificaciones → Map<String, dynamic> por id
///   📦 perfil         → datos del usuario logueado
///   📦 config         → preferencias y metadata

class HiveService {
  // ── Nombres de boxes ────────────────────────────────────────
  static const String _boxEventos        = 'eventos';
  static const String _boxActividades    = 'actividades';
  static const String _boxNotificaciones = 'notificaciones';
  static const String _boxPerfil         = 'perfil';
  static const String _boxConfig         = 'config';

  // ── Inicializar Hive ────────────────────────────────────────
  /// Llamar una sola vez en main() antes de runApp()
  static Future<void> init() async {
    await Hive.initFlutter();
    await Future.wait([
      Hive.openBox<Map>(_boxEventos),
      Hive.openBox<Map>(_boxActividades),
      Hive.openBox<Map>(_boxNotificaciones),
      Hive.openBox<Map>(_boxPerfil),
      Hive.openBox(_boxConfig),
    ]);
  }

  // ── Cerrar todos los boxes ──────────────────────────────────
  static Future<void> close() async {
    await Hive.close();
  }

  // ─────────────────────────────────────────────────────────────
  // EVENTOS
  // ─────────────────────────────────────────────────────────────

  static Box<Map> get _eventos => Hive.box<Map>(_boxEventos);

  /// Guarda o actualiza un evento en local
  static Future<void> guardarEvento(String id, Map<String, dynamic> data) async {
    await _eventos.put(id, _sanitizar(data));
  }

  /// Guarda una lista completa de eventos (reemplaza todo)
  static Future<void> guardarEventos(List<Map<String, dynamic>> lista) async {
    await _eventos.clear();
    for (final e in lista) {
      final id = e['id']?.toString() ?? '';
      if (id.isNotEmpty) await _eventos.put(id, _sanitizar(e));
    }
  }

  /// Obtiene todos los eventos guardados localmente
  static List<Map<String, dynamic>> obtenerEventos() {
    return _eventos.values
        .map((e) => Map<String, dynamic>.from(e))
        .toList();
  }

  /// Obtiene un evento por ID
  static Map<String, dynamic>? obtenerEvento(String id) {
    final e = _eventos.get(id);
    return e != null ? Map<String, dynamic>.from(e) : null;
  }

  /// Elimina un evento local
  static Future<void> eliminarEvento(String id) async {
    await _eventos.delete(id);
  }

  /// Total de eventos guardados
  static int get totalEventos => _eventos.length;

  // ─────────────────────────────────────────────────────────────
  // ACTIVIDADES
  // ─────────────────────────────────────────────────────────────

  static Box<Map> get _actividades => Hive.box<Map>(_boxActividades);

  static Future<void> guardarActividad(String id, Map<String, dynamic> data) async {
    await _actividades.put(id, _sanitizar(data));
  }

  static Future<void> guardarActividades(List<Map<String, dynamic>> lista) async {
    await _actividades.clear();
    for (final a in lista) {
      final id = a['id']?.toString() ?? '';
      if (id.isNotEmpty) await _actividades.put(id, _sanitizar(a));
    }
  }

  static List<Map<String, dynamic>> obtenerActividades() {
    return _actividades.values
        .map((a) => Map<String, dynamic>.from(a))
        .toList();
  }

  static Map<String, dynamic>? obtenerActividad(String id) {
    final a = _actividades.get(id);
    return a != null ? Map<String, dynamic>.from(a) : null;
  }

  static Future<void> eliminarActividad(String id) async {
    await _actividades.delete(id);
  }

  static int get totalActividades => _actividades.length;

  // ─────────────────────────────────────────────────────────────
  // NOTIFICACIONES
  // ─────────────────────────────────────────────────────────────

  static Box<Map> get _notificaciones => Hive.box<Map>(_boxNotificaciones);

  static Future<void> guardarNotificacion(String id, Map<String, dynamic> data) async {
    await _notificaciones.put(id, _sanitizar(data));
  }

  static Future<void> guardarNotificaciones(List<Map<String, dynamic>> lista) async {
    await _notificaciones.clear();
    for (final n in lista) {
      final id = n['id']?.toString() ?? '';
      if (id.isNotEmpty) await _notificaciones.put(id, _sanitizar(n));
    }
  }

  static List<Map<String, dynamic>> obtenerNotificaciones() {
    return _notificaciones.values
        .map((n) => Map<String, dynamic>.from(n))
        .toList()
      ..sort((a, b) {
        // Ordenar por fechaCreacion desc
        final ta = a['fechaCreacionLocal'] as int? ?? 0;
        final tb = b['fechaCreacionLocal'] as int? ?? 0;
        return tb.compareTo(ta);
      });
  }

  static int get totalNotificaciones => _notificaciones.length;

  // ─────────────────────────────────────────────────────────────
  // PERFIL DE USUARIO
  // ─────────────────────────────────────────────────────────────

  static Box<Map> get _perfilBox => Hive.box<Map>(_boxPerfil);

  /// Guarda el perfil del usuario logueado
  static Future<void> guardarPerfil(String uid, Map<String, dynamic> data) async {
    await _perfilBox.put(uid, _sanitizar(data));
  }

  /// Obtiene el perfil guardado localmente
  static Map<String, dynamic>? obtenerPerfil(String uid) {
    final p = _perfilBox.get(uid);
    return p != null ? Map<String, dynamic>.from(p) : null;
  }

  /// Limpia el perfil al hacer logout
  static Future<void> limpiarPerfil() async {
    await _perfilBox.clear();
  }

  // ─────────────────────────────────────────────────────────────
  // CONFIGURACIÓN / METADATA
  // ─────────────────────────────────────────────────────────────

  static Box get _configBox => Hive.box(_boxConfig);

  /// Guarda la última fecha de sincronización con Firestore
  static Future<void> guardarUltimaSincronizacion() async {
    await _configBox.put('ultima_sync', DateTime.now().millisecondsSinceEpoch);
  }

  /// Obtiene la última fecha de sincronización
  static DateTime? get ultimaSincronizacion {
    final ms = _configBox.get('ultima_sync') as int?;
    return ms != null ? DateTime.fromMillisecondsSinceEpoch(ms) : null;
  }

  /// Indica si los datos locales están desactualizados (más de 30 min)
  static bool get necesitaSincronizar {
    final ultima = ultimaSincronizacion;
    if (ultima == null) return true;
    return DateTime.now().difference(ultima).inMinutes > 30;
  }

  /// Guarda si hay conexión disponible
  static Future<void> setModoOffline(bool offline) async {
    await _configBox.put('modo_offline', offline);
  }

  static bool get esModoOffline => _configBox.get('modo_offline') ?? false;

  // ─────────────────────────────────────────────────────────────
  // UTILIDADES
  // ─────────────────────────────────────────────────────────────

  /// Limpia todos los datos locales (al hacer logout)
  static Future<void> limpiarTodo() async {
    await Future.wait([
      _eventos.clear(),
      _actividades.clear(),
      _notificaciones.clear(),
      _perfilBox.clear(),
    ]);
  }

  /// Resumen del estado de la base de datos local
  static Map<String, dynamic> get resumen => {
    'eventos':        totalEventos,
    'actividades':    totalActividades,
    'notificaciones': totalNotificaciones,
    'ultimaSync':     ultimaSincronizacion?.toString() ?? 'Nunca',
    'modoOffline':    esModoOffline,
  };

  /// Sanitiza un Map para que Hive pueda guardarlo.
  /// Convierte Timestamps de Firestore a String ISO y elimina nulos.
  static Map<String, dynamic> _sanitizar(Map<String, dynamic> data) {
    final result = <String, dynamic>{};
    data.forEach((key, value) {
      if (value == null) {
        result[key] = '';
      } else if (value.runtimeType.toString().contains('Timestamp')) {
        // Convertir Timestamp de Firestore a String ISO
        try {
          final ts = value as dynamic;
          final dt = DateTime.fromMillisecondsSinceEpoch(
              (ts.seconds as int) * 1000);
          result[key] = dt.toIso8601String();
        } catch (_) {
          result[key] = value.toString();
        }
      } else if (value is Map) {
        result[key] = Map<String, dynamic>.from(value);
      } else if (value is List) {
        result[key] = value.map((e) => e is Map
            ? Map<String, dynamic>.from(e)
            : e).toList();
      } else {
        result[key] = value;
      }
    });
    // Guardar timestamp local para ordenamiento
    if (!result.containsKey('fechaCreacionLocal')) {
      result['fechaCreacionLocal'] = DateTime.now().millisecondsSinceEpoch;
    }
    return result;
  }
}
