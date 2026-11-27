import { NavLink, Outlet } from 'react-router-dom';
import { useMembership, useSession } from '../lib/session';
import { Icon } from './ui';

function initials(s: string) {
  return s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

export function TrainerLayout({ theme, toggleTheme }: { theme: string; toggleTheme: () => void }) {
  const m = useMembership();
  const { signOut } = useSession();
  const links = [
    { to: '/bibliothek', label: 'Bibliothek', icon: 'library' as const },
    { to: '/programme', label: 'Programme', icon: 'list' as const },
    { to: '/zuweisen', label: 'Zuweisen', icon: 'send' as const },
    { to: '/team', label: 'Team', icon: 'people' as const }
  ];
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-badge">{initials(m.teams.club_name)}</div>
          <div><strong style={{ fontSize: 14 }}>{m.teams.club_name}</strong><small>{m.teams.team_name}</small></div>
        </div>
        <nav className="nav" aria-label="Hauptmenü">
          {links.map((l) => <NavLink key={l.to} to={l.to}>{l.label}</NavLink>)}
        </nav>
        <div className="sidebar-foot">
          <button className="btn btn-secondary" onClick={toggleTheme}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />{theme === 'dark' ? 'Hell' : 'Dunkel'}
          </button>
          <button className="btn btn-danger" onClick={signOut}>Abmelden</button>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
      <nav className="tabbar" aria-label="Navigation">
        {links.map((l) => <NavLink key={l.to} to={l.to}><Icon name={l.icon} size={24} />{l.label}</NavLink>)}
      </nav>
    </div>
  );
}

export function PlayerLayout() {
  return (
    <div className="player-shell">
      <main className="main"><Outlet /></main>
      <nav className="tabbar" aria-label="Navigation">
        <NavLink to="/heute"><Icon name="today" size={24} />Heute</NavLink>
        <NavLink to="/profil"><Icon name="user" size={24} />Profil</NavLink>
      </nav>
    </div>
  );
}
