import { useEffect, useState } from 'react';
import { api, clearSession, getStoredSession, saveSession } from './api/client.js';
import AdminDashboard from './components/AdminDashboard.jsx';
import LoginView from './components/LoginView.jsx';
import StudentDashboard from './components/StudentDashboard.jsx';
import TeamProfileView from './components/TeamProfileView.jsx';

export default function App() {
  const [session, setSession] = useState(() => getStoredSession());
  const [verifying, setVerifying] = useState(() => Boolean(getStoredSession()));
  const [showTeamProfile, setShowTeamProfile] = useState(
    () => window.location.hash === '#profil'
  );

  useEffect(() => {
    function handleHashChange() {
      setShowTeamProfile(window.location.hash === '#profil');
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  function openTeamProfile() {
    window.location.hash = 'profil';
    setShowTeamProfile(true);
  }

  function closeTeamProfile() {
    if (window.location.hash === '#profil') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setShowTeamProfile(false);
  }

  useEffect(() => {
    if (!session?.token) {
      setVerifying(false);
      return;
    }

    let cancelled = false;
    api
      .getMe()
      .then((res) => {
        if (!cancelled && res.user) {
          saveSession(session.token, res.user);
          setSession({ token: session.token, user: res.user });
        }
      })
      .catch((err) => {
        if (!cancelled && err.status === 401) {
          clearSession();
          setSession(null);
        }
      })
      .finally(() => {
        if (!cancelled) setVerifying(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleAuthenticated(token, user) {
    saveSession(token, user);
    setSession({ token, user });
  }

  function handleLogout() {
    clearSession();
    setSession(null);
  }

  if (verifying) {
    return (
      <div className="login-wrapper">
        <div className="card" style={{ textAlign: 'center', minWidth: '280px' }}>
          Memverifikasi sesi...
        </div>
      </div>
    );
  }

  if (showTeamProfile) {
    return (
      <TeamProfileView
        onBack={closeTeamProfile}
        backLabel={session ? 'Kembali ke Dashboard' : 'Kembali ke Login'}
      />
    );
  }

  if (!session) {
    return (
      <LoginView
        onAuthenticated={handleAuthenticated}
        onOpenTeamProfile={openTeamProfile}
      />
    );
  }

  const { user } = session;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">RB</div>
            <div>
              <p className="brand-title">Booking Ruang Belajar</p>
              <p className="brand-sub">
                {user.role === 'admin' ? 'Panel Pengelola Kampus' : 'Portal Mahasiswa'}
              </p>
            </div>
          </div>

          <div className="user-bar">
            <div className="user-meta">
              <div className="user-name">{user.name}</div>
              <span className={`role-pill ${user.role}`}>
                {user.role === 'admin' ? 'Admin' : 'Mahasiswa'}
              </span>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {user.role === 'admin' ? (
          <AdminDashboard currentUser={user} />
        ) : (
          <StudentDashboard currentUser={user} />
        )}
      </main>
    </div>
  );
}
