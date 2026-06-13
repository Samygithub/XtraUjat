import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'services/hive_service.dart';
import 'home_screen.dart';
import 'login_screen.dart';

// ── Clave para SharedPreferences ──────────────────────────────
const _kUidKey    = 'session_uid';
const _kRolKey    = 'session_rol';
const _kActivoKey = 'session_activo';

class AuthGate extends StatefulWidget {
  const AuthGate({super.key});

  @override
  State<AuthGate> createState() => _AuthGateState();
}

class _AuthGateState extends State<AuthGate> {
  // ── Estado de sesión guardada localmente ──────────────────────
  String? _cachedUid;
  bool    _cacheChecked = false;   // ya revisamos SharedPreferences
  bool    _sessionValid = false;   // sesión local válida mientras Firebase carga

  @override
  void initState() {
    super.initState();
    _checkLocalSession();
  }

  // ✅ Leer UID guardado en SharedPreferences al abrir la app
  Future<void> _checkLocalSession() async {
    final prefs = await SharedPreferences.getInstance();
    final uid   = prefs.getString(_kUidKey);
    final rol   = prefs.getString(_kRolKey) ?? 'usuario';
    final activo = prefs.getBool(_kActivoKey) ?? true;

    if (mounted) {
      setState(() {
        _cachedUid    = uid;
        _sessionValid = uid != null && rol == 'usuario' && activo;
        _cacheChecked = true;
      });
    }
  }

  // ✅ Guardar sesión en SharedPreferences al verificar rol exitosamente
  static Future<void> saveSession(String uid, String rol, bool activo) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kUidKey,    uid);
    await prefs.setString(_kRolKey,    rol);
    await prefs.setBool(_kActivoKey,   activo);
  }

  // ✅ Borrar sesión de SharedPreferences al hacer logout
  static Future<void> clearSession() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_kUidKey);
    await prefs.remove(_kRolKey);
    await prefs.remove(_kActivoKey);
  }

  @override
  Widget build(BuildContext context) {
    // Mientras revisamos SharedPreferences → splash
    if (!_cacheChecked) {
      return const _SplashCargando();
    }

    return StreamBuilder<User?>(
      stream: FirebaseAuth.instance.authStateChanges(),
      builder: (context, snapshot) {

        // ── Firebase aún está cargando ─────────────────────────
        if (snapshot.connectionState == ConnectionState.waiting) {
          // ✅ Si tenemos sesión guardada localmente → ir directo al home
          // Evita el parpadeo al Login mientras Firebase restaura la sesión
          if (_sessionValid) {
            return const HomeScreen();
          }
          return const _SplashCargando();
        }

        // ── Firebase confirmó: no hay sesión ──────────────────
        if (!snapshot.hasData || snapshot.data == null) {
          // Limpiar caché local por si acaso
          if (_cachedUid != null) {
            _cachedUid = null;
            _sessionValid = false;
            clearSession();
          }
          return const LoginScreen();
        }

        // ── Firebase confirmó: hay sesión ──────────────────────
        final user = snapshot.data!;

        // Si ya tenemos sesión en caché válida para este mismo UID → home directo
        if (_sessionValid && _cachedUid == user.uid) {
          return const HomeScreen();
        }

        // Primera vez o UID diferente → verificar rol en Firestore
        return FutureBuilder<DocumentSnapshot>(
          key: ValueKey(user.uid),
          future: FirebaseFirestore.instance
              .collection('usuarios')
              .doc(user.uid)
              .get(),
          builder: (context, userSnapshot) {

            if (userSnapshot.connectionState == ConnectionState.waiting) {
              return const _SplashCargando();
            }

            if (userSnapshot.hasError ||
                !userSnapshot.hasData ||
                !userSnapshot.data!.exists) {
              WidgetsBinding.instance.addPostFrameCallback((_) {
                clearSession();
                FirebaseAuth.instance.signOut();
              });
              return const LoginScreen();
            }

            final data   = userSnapshot.data!.data() as Map<String, dynamic>?;
            final rol    = data?['rol']    ?? 'usuario';
            final activo = data?['activo'] ?? true;

            if (rol == 'usuario' && activo != false) {
              // ✅ Guardar sesión en SharedPreferences para próximas aperturas
              saveSession(user.uid, rol, activo as bool);
              return const HomeScreen();
            } else {
              WidgetsBinding.instance.addPostFrameCallback((_) {
                clearSession();
                FirebaseAuth.instance.signOut();
              });
              return const LoginScreen();
            }
          },
        );
      },
    );
  }
}

// ── Pantalla de carga ─────────────────────────────────────────
class _SplashCargando extends StatelessWidget {
  const _SplashCargando();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        width: double.infinity,
        height: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xFF00E649), Color(0xFF046709)],
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
          ),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Image.asset(
              'assets/images/xtraujat.png',
              height: 140,
              errorBuilder: (_, __, ___) => const Icon(
                Icons.school, size: 80, color: Colors.white,
              ),
            ),
            const SizedBox(height: 40),
            const CircularProgressIndicator(color: Colors.white, strokeWidth: 3),
            const SizedBox(height: 16),
            const Text(
              'Cargando...',
              style: TextStyle(color: Colors.white, fontSize: 15,
                  fontWeight: FontWeight.w500),
            ),
          ],
        ),
      ),
    );
  }
}
