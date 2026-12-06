import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTheme } from '../../hooks/useTheme';

const destinations = [
  { to: '/overview', label: 'Overview', icon: '◫' },
  { to: '/', label: 'Scanner', icon: '⊙' },
  { to: '/investigation', label: 'Investigation', icon: '◈' },
  { to: '/history', label: 'Casebook', icon: '▤' },
  { to: '/analytics', label: 'Analytics', icon: '◩' },
  { to: '/about', label: 'Learn & Safety', icon: '◇' },
  { to: '/settings', label: 'Settings', icon: '⚙︎' },
];

export function Header(): JSX.Element {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [expandedAt, setExpandedAt] = useState<string | null>(null);
  const expanded = expandedAt === location.key;
  const title = destinations.find(({ to }) => to === location.pathname)?.label ?? 'Workspace';
  return (
    <>
      <aside className="app-sidebar">
        <NavLink className="wordmark" to="/overview" onClick={() => setExpandedAt(null)}>
          <span className="brand-mark" aria-hidden="true"><span /></span>
          <span>ScamLens<small>Clarity before trust.</small></span>
        </NavLink>
        <button type="button" className="mobile-menu secondary-button" aria-expanded={expanded} aria-controls="workspace-nav"
          onClick={() => setExpandedAt(expanded ? null : location.key)}>Menu</button>
        <nav className={`workspace-nav ${expanded ? 'is-open' : ''}`} id="workspace-nav" aria-label="Main navigation">
          {destinations.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} end onClick={() => setExpandedAt(null)}>
              <span aria-hidden="true" className="nav-icon">{icon}</span>{label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer"><span className="local-dot" aria-hidden="true" /> On-device analysis</div>
      </aside>
      <header className="app-topbar">
        <span className="workspace-location">Workspace <span aria-hidden="true">/</span> <strong>{title}</strong></span>
        <div className="topbar-utilities">
          <span className="local-status"><span className="local-dot" aria-hidden="true" /> Local processing</span>
          <button className="theme-button" type="button" onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
            <span aria-hidden="true">{theme === 'dark' ? '☀︎' : '☾'}</span>
          </button>
        </div>
      </header>
    </>
  );
}
