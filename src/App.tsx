import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { isConfigured } from './lib/supabase';
import { useSession, useTheme } from './lib/session';
import { PlayerLayout, TrainerLayout } from './components/Layout';
import { Loading } from './components/ui';
import Login, { SetPassword } from './pages/Login';
import Onboarding from './pages/Onboarding';
import SharedProgram from './pages/SharedProgram';
import Library from './pages/trainer/Library';
import Programs from './pages/trainer/Programs';
import ProgramEditor from './pages/trainer/ProgramEditor';
import Assign from './pages/trainer/Assign';
import TeamPage from './pages/trainer/Team';
import Today from './pages/player/Today';
import Profile from './pages/player/Profile';

export default function App() {
  const [theme, toggleTheme] = useTheme();
  const { session, loading, current, recovery, finishRecovery } = useSession();
  const { pathname } = useLocation();

  if (!isConfigured) {
    return (
      <div className="center-page"><div className="auth-card">
        <h1 className="page-title" style={{ fontSize: 30 }}>Noch nicht verbunden</h1>
        <p className="sub">Die Umgebungsvariablen <code>VITE_SUPABASE_URL</code> und <code>VITE_SUPABASE_ANON_KEY</code> fehlen. Siehe README.</p>
      </div></div>
    );
  }
  if (pathname.startsWith('/w/')) {
    return <Routes><Route path="/w/:token" element={<SharedProgram />} /></Routes>;
  }
  if (loading) return <div className="center-page"><Loading /></div>;
  if (!session) return <Login />;
  if (recovery) return <SetPassword onDone={finishRecovery} />;
  if (!current) return <Onboarding />;

  if (current.role === 'trainer') {
    return (
      <Routes>
        <Route element={<TrainerLayout theme={theme} toggleTheme={toggleTheme} />}>
          <Route path="/bibliothek" element={<Library />} />
          <Route path="/programme" element={<Programs />} />
          <Route path="/programme/:id" element={<ProgramEditor />} />
          <Route path="/zuweisen" element={<Assign />} />
          <Route path="/team" element={<TeamPage />} />
          <Route path="*" element={<Navigate to="/bibliothek" replace />} />
        </Route>
      </Routes>
    );
  }
  return (
    <Routes>
      <Route element={<PlayerLayout />}>
        <Route path="/heute" element={<Today />} />
        <Route path="/profil" element={<Profile theme={theme} toggleTheme={toggleTheme} />} />
        <Route path="*" element={<Navigate to="/heute" replace />} />
      </Route>
    </Routes>
  );
}
