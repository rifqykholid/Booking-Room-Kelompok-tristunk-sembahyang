import { useState } from 'react';
import { api } from '../api/client.js';

const DEMO_STUDENT_PASSWORD = import.meta.env.VITE_DEMO_STUDENT_PASSWORD;
const DEMO_ADMIN_PASSWORD = import.meta.env.VITE_DEMO_ADMIN_PASSWORD;

export default function LoginView({ onAuthenticated, onOpenTeamProfile }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register(name, email, password);
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function quickLogin(demoEmail, demoPassword) {
    setError('');
    setLoading(true);
    try {
      const result = await api.login(demoEmail, demoPassword);
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <div className="brand" style={{ marginBottom: '1rem' }}>
          <div className="brand-mark">RB</div>
          <div>
            <h1 className="brand-title">Booking Ruang Belajar</h1>
            <p className="brand-sub">Sistem Pemesanan Ruangan Kampus</p>
          </div>
        </div>

        <div className="tabs" style={{ marginBottom: '0.75rem' }}>
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Masuk
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Daftar Mahasiswa
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form className="login-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="field">
              <label htmlFor="name">Nama Lengkap</label>
              <input
                id="name"
                className="input"
                type="text"
                placeholder="Contoh: Budi Santoso"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              className="input"
              type="email"
              placeholder="nama@kampus.ac.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Kata Sandi</label>
            <input
              id="password"
              className="input"
              type="password"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading
              ? 'Memproses...'
              : mode === 'login'
                ? 'Masuk ke Sistem'
                : 'Daftar & Masuk'}
          </button>
        </form>

        {DEMO_STUDENT_PASSWORD && DEMO_ADMIN_PASSWORD && (
          <div className="demo-box">
            <p className="demo-title">Masuk cepat dengan akun demo:</p>
            <div className="demo-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={loading}
                onClick={() => quickLogin('budi@mahasiswa.ac.id', DEMO_STUDENT_PASSWORD)}
              >
                Demo Mahasiswa
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={loading}
                onClick={() => quickLogin('admin@kampus.ac.id', DEMO_ADMIN_PASSWORD)}
              >
                Demo Admin
              </button>
            </div>
          </div>
        )}

        <div className="demo-box" style={{ marginTop: '0.9rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%' }}
            onClick={onOpenTeamProfile}
          >
            Lihat Profil Anggota Kelompok
          </button>
        </div>
      </div>
    </div>
  );
}
