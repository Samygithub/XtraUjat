import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'screens/inicio_screen.dart';
import 'screens/calendario_screen.dart';
import 'screens/notificaciones_screen.dart';
import 'screens/registro_screen.dart';
import 'screens/perfil_screen.dart';
// ✅ ELIMINADO: import 'screens/buscar_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _selectedIndex = 0;
  String? _nombreUsuario;

  int _notificacionesNoLeidas = 0;
  List<Map<String, dynamic>> _notificaciones = [];

  // ✅ Solo 5 tabs (sin Buscar)
  final List<String> _titles = [
    'Inicio',
    'Calendario',
    'Notificaciones',
    'Registro',
    'Perfil',
  ];

  final List<Widget> _pages = [];

  @override
  void initState() {
    super.initState();
    _cargarNombreUsuario();
    _cargarNotificaciones();
  }

  Future<void> _cargarNombreUsuario() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user != null) {
      try {
        // ✅ CAMBIO: colección 'usuarios' y campo 'nombre'
        final doc = await FirebaseFirestore.instance
            .collection('usuarios')
            .doc(user.uid)
            .get();
        if (doc.exists && mounted) {
          setState(() {
            _nombreUsuario = doc.data()?['nombre'] ?? '?';
          });
        }
      } catch (e) {
        if (mounted) setState(() => _nombreUsuario = '?');
      }
    }
  }

  Future<void> _cargarNotificaciones() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;

    try {
      final snapshot = await FirebaseFirestore.instance
          .collection('notificaciones')
          .orderBy('fechaCreacion', descending: true) // ✅ campo actualizado
          .get();

      final notifs = snapshot.docs.map((doc) {
        final data = doc.data();
        data['id'] = doc.id;
        return data;
      }).toList();

      final noLeidas = notifs.where((n) {
        final leidos = List<String>.from(n['usuariosLeidos'] ?? []);
        return !leidos.contains(user.uid);
      }).toList();

      if (mounted) {
        setState(() {
          _notificaciones = notifs;
          _notificacionesNoLeidas = noLeidas.length;
        });
      }
    } catch (e) {
      debugPrint('Error al cargar notificaciones: $e');
    }
  }

  void _recargarNombreUsuario() => _cargarNombreUsuario();

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _pages.clear();
    // ✅ Solo 5 páginas (sin BuscarScreen)
    _pages.addAll([
      InicioScreen(onNavigate: _onItemTapped),
      const CalendarioScreen(),
      const NotificacionesScreen(),
      const RegistroScreen(),
      PerfilScreen(onProfileUpdated: _recargarNombreUsuario),
    ]);
  }

  void _onItemTapped(int index) async {
    setState(() => _selectedIndex = index);
    if (index == 2) await _marcarNotificacionesLeidas();
  }

  Future<void> _marcarNotificacionesLeidas() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return;

    final batch = FirebaseFirestore.instance.batch();
    final noLeidas = _notificaciones.where((n) {
      final leidos = List<String>.from(n['usuariosLeidos'] ?? []);
      return !leidos.contains(user.uid);
    });

    for (var notif in noLeidas) {
      final docRef = FirebaseFirestore.instance
          .collection('notificaciones')
          .doc(notif['id']);
      batch.update(docRef, {
        'usuariosLeidos': FieldValue.arrayUnion([user.uid])
      });
    }

    await batch.commit();
    _cargarNotificaciones();
  }

  Future<void> _logout() async {
    try {
      // Limpiar sesión guardada
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('session_uid');
      await prefs.remove('session_rol');
      await prefs.remove('session_activo');

      await FirebaseAuth.instance.signOut();

      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Sesión cerrada correctamente.'),
            backgroundColor: Colors.green,
          ),
        );
      }
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error al cerrar sesión: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(60),
        child: AppBar(
          automaticallyImplyLeading: false,
          backgroundColor: Colors.white,
          elevation: 0,
          title: Text(
            _titles[_selectedIndex],
            style: const TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.bold,
              color: Colors.black,
            ),
          ),
          centerTitle: true,
          actions: [
            Stack(
              children: [
                IconButton(
                  icon:
                      const Icon(Icons.notifications_none, color: Colors.black),
                  onPressed: () => _onItemTapped(2),
                ),
                if (_notificacionesNoLeidas > 0)
                  Positioned(
                    right: 6,
                    top: 6,
                    child: Container(
                      padding: const EdgeInsets.all(5),
                      decoration: const BoxDecoration(
                        color: Colors.red,
                        shape: BoxShape.circle,
                      ),
                      child: Text(
                        '$_notificacionesNoLeidas',
                        style:
                            const TextStyle(color: Colors.white, fontSize: 12),
                      ),
                    ),
                  ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.only(right: 16.0),
              child: PopupMenuButton<String>(
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12)),
                offset: const Offset(0, 40),
                onSelected: (value) {
                  if (value == 'logout') _logout();
                },
                itemBuilder: (context) => [
                  const PopupMenuItem<String>(
                    value: 'logout',
                    child: Row(
                      children: [
                        Icon(Icons.logout, color: Colors.red),
                        SizedBox(width: 10),
                        Text('Cerrar sesión',
                            style: TextStyle(color: Colors.red)),
                      ],
                    ),
                  ),
                ],
                child: CircleAvatar(
                  radius: 18,
                  backgroundColor: Colors.green.shade100,
                  child: Text(
                    _nombreUsuario != null && _nombreUsuario!.isNotEmpty
                        ? _nombreUsuario![0].toUpperCase()
                        : '?',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: Colors.green.shade700,
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
      body: _pages[_selectedIndex],
      // ✅ Solo 5 ítems en el BottomNavigationBar (sin Buscar)
      bottomNavigationBar: BottomNavigationBar(
        type: BottomNavigationBarType.fixed,
        backgroundColor: Colors.white,
        selectedItemColor: Colors.green[700],
        unselectedItemColor: Colors.grey,
        currentIndex: _selectedIndex,
        onTap: _onItemTapped,
        items: const [
          BottomNavigationBarItem(icon: Icon(Icons.home), label: 'Inicio'),
          BottomNavigationBarItem(
              icon: Icon(Icons.calendar_today), label: 'Calendario'),
          BottomNavigationBarItem(
              icon: Icon(Icons.notifications), label: 'Notificaciones'),
          BottomNavigationBarItem(
              icon: Icon(Icons.edit_note), label: 'Registro'),
          BottomNavigationBarItem(icon: Icon(Icons.person), label: 'Perfil'),
          // ✅ ELIMINADO: Buscar
        ],
      ),
    );
  }
}
