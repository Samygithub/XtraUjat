// File generated and updated for project xtraujat-9ed20
// ignore_for_file: type=lint
import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kIsWeb, TargetPlatform;

class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      return web;
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        throw UnsupportedError(
          'iOS no está configurado para este proyecto.',
        );
      case TargetPlatform.macOS:
        throw UnsupportedError(
          'macOS no está configurado para este proyecto.',
        );
      case TargetPlatform.windows:
        return web; // usa misma config que web para windows en desarrollo
      case TargetPlatform.linux:
        throw UnsupportedError(
          'Linux no está configurado para este proyecto.',
        );
      default:
        throw UnsupportedError(
          'Plataforma no soportada.',
        );
    }
  }

  // Web / Windows — mismas credenciales del panel admin
  static const FirebaseOptions web = FirebaseOptions(
    apiKey: 'AIzaSyDlMlMGZ4u3flhW55Gc7o5iPJIsm4poPs8',
    appId: '1:775145747429:web:d5ba80a64875f29748f50c',
    messagingSenderId: '775145747429',
    projectId: 'xtraujat-9ed20',
    authDomain: 'xtraujat-9ed20.firebaseapp.com',
    storageBucket: 'xtraujat-9ed20.firebasestorage.app',
  );

  // Android — credenciales del google-services.json
  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyCG3yOnHDvO31KXg3JB6rzbU0jfOUI9xi4',
    appId: '1:775145747429:android:71fff355cc338eca48f50c',
    messagingSenderId: '775145747429',
    projectId: 'xtraujat-9ed20',
    storageBucket: 'xtraujat-9ed20.firebasestorage.app',
  );
}
