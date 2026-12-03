import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';
import { groupSystems, useSystems } from '../systemsContext.jsx';
import { currentTheme, saveTheme } from '../theme.js';

function Sidebar({ appName, open, onNavigate }) {
  const { systems } = useSystems();
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
      <Link to="/" className="sidebar-brand" onClick={onNavigate}>
        <Logo size={30} />
        <span>
          <strong>{appName}</strong>
          <small>n8n services</small>
        </span>
      </Link>

      <nav className="sidebar-nav">
        <NavLink to="/" end className="nav-item" onClick={onNavigate}>
          <Icon name="overview" />
          <span>Overview</span>
        </NavLink>

        {!systems && <div className="nav-skeleton" aria-hidden="true" />}
        {groupSystems(systems).map(([group, list]) => (
          <div key={group} className="nav-group">
            <p className="nav-group-title">{group}</p>
            {list.map((s) => (
              <NavLink key={s.id} to={`/systems/${s.id}`} className="nav-item" onClick={onNavigate} style={{ '--accent': s.accent }}>
                <Icon name={s.icon} />
                <span className="nav-label">{s.name}</span>
                <span
                  className={`nav-dot ${s.ready ? 'ok' : 'warn'}`}
                  title={s.ready ? 'Ready' : `Setup needed: ${s.issues[0] ?? ''}`}
                  aria-label={s.ready ? 'Ready' : 'Setup needed'}
                />
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <p className="sidebar-foot">Runs go to your n8n workflows. Nothing is stored here permanently.</p>
    </aside>
  );
}

function Breadcrumbs() {
  const { pathname } = useLocation();
  const { systems } = useSystems();
  const id = /^\/systems\/([^/]+)/.exec(pathname)?.[1];
  const sys = id ? systems?.find((s) => s.id === id) : null;
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <Link to="/">Overview</Link>
      {sys?.group && (
        <>
          <Icon name="chevron" size={14} />
          <span>{sys.group}</span>
        </>
      )}
      {sys && (
        <>
          <Icon name="chevron" size={14} />
          <span aria-current="page" className="crumb-current">
            {sys.name}
          </span>
        </>
      )}
    </nav>
  );
}

export default function Shell({ appName, user, authEnabled, onLogout, children }) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(currentTheme);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    saveTheme(next);
    setTheme(next);
  };

  return (
    <div className="shell">
      <Sidebar appName={appName} open={open} onNavigate={() => setOpen(false)} />
      {open && <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />}

      <div className="shell-main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open navigation">
            <Icon name="menu" size={20} />
          </button>
          <Breadcrumbs />
          <div className="topbar-actions">
            <button className="icon-btn" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title="Switch theme">
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
            {authEnabled && user && (
              <div className="user-chip">
                <span className="avatar" aria-hidden="true">
                  {user.slice(0, 1).toUpperCase()}
                </span>
                <span className="user-name">{user}</span>
                <button className="icon-btn" onClick={onLogout} aria-label="Sign out" title="Sign out">
                  <Icon name="logout" />
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
