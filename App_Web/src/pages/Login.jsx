import { useState } from 'react';
import { useApp } from '../hooks/useApp.jsx';
import { login } from '../services/authService.js';

export default function Login() {
  const { setAuthed, setAdminProfile } = useApp();
  const [email,   setEmail]   = useState('');
  const [pass,    setPass]    = useState('');
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const [passVis, setPassVis] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !pass.trim()) {
      setError('Por favor completa todos los campos.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const perfil = await login(email.trim(), pass);
      setAdminProfile(perfil);
      setAuthed(true);
    } catch (err) {
      // Mensajes amigables según el error de Firebase
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setError('Correo o contraseña incorrectos.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Demasiados intentos fallidos. Intenta más tarde.');
      } else if (err.code === 'auth/invalid-email') {
        setError('El formato del correo no es válido.');
      } else {
        setError(err.message || 'Error al iniciar sesión.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon"><span>X</span></div>
          <span className="login-logo-text">Xtra<em>UJAT</em></span>
        </div>

        <h1>Panel Administrativo</h1>
        <p>Acceso exclusivo para administradores</p>

        <div className="login-form">
          {/* Email */}
          <div className="field">
            <label>Correo Electrónico</label>
            <input
              type="email"
              placeholder="admin@ujat.mx"
              value={email}
              onChange={e => { setEmail(e.target.value); setError(''); }}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              disabled={loading}
            />
          </div>

          {/* Password */}
          <div className="field">
            <label>Contraseña</label>
            <div style={{ position:'relative' }}>
              <input
                type={passVis ? 'text' : 'password'}
                placeholder="••••••••"
                value={pass}
                onChange={e => { setPass(e.target.value); setError(''); }}
                onKeyDown={e => e.key === 'Enter' && handleLogin()}
                disabled={loading}
                style={{ paddingRight:44 }}
              />
              <button
                onClick={() => setPassVis(v => !v)}
                style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text-muted)', cursor:'pointer', display:'flex', alignItems:'center' }}
              >
                <span className="material-icons-round" style={{ fontSize:18 }}>
                  {passVis ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div style={{
              display:'flex', alignItems:'center', gap:8,
              padding:'10px 14px',
              background:'rgba(224,92,92,0.1)',
              border:'1px solid rgba(224,92,92,0.25)',
              borderRadius:'var(--radius-sm)',
              color:'var(--red-accent)',
              fontSize:13,
            }}>
              <span className="material-icons-round" style={{ fontSize:16, flexShrink:0 }}>error_outline</span>
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            className="btn-primary"
            onClick={handleLogin}
            disabled={loading}
            style={{ justifyContent:'center', padding:'13px', fontSize:15, opacity: loading ? 0.75 : 1 }}
          >
            {loading ? (
              <>
                <span className="material-icons-round" style={{ animation:'spin 1s linear infinite' }}>refresh</span>
                Verificando...
              </>
            ) : (
              <>
                <span className="material-icons-round">login</span>
                Iniciar Sesión
              </>
            )}
          </button>
        </div>

        <p style={{ textAlign:'center', fontSize:12, color:'var(--text-muted)', marginTop:24 }}>
          XtraUJAT · Panel Administrativo
        </p>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
