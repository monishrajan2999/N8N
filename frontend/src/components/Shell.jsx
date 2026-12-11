import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import UserMenu from './UserMenu.jsx';
import Icon from './Icon.jsx';
import LanguageMenu from './LanguageMenu.jsx';
import { TopBell, TopFullscreen, TopLang, TopMenu, TopSearch } from './TopTools.jsx';
import Logo from './Logo.jsx';
import Footer from './Footer.jsx';
import { byDepartment, departmentOf } from '../departments.js';
import { groupSystems, useSystems } from '../systemsContext.jsx';
import { subscribeSettings } from '../settings.js';
import { currentTheme, saveTheme } from '../theme.js';

function PortalNav({ onNavigate, user, displayName, authEnabled, onLogout }) {
  const { systems } = useSystems();
  const live = byDepartment(systems).filter(([, l]) => l.length > 0);
  return (
    <>
      <nav className="sidebar-nav">
        <NavLink to="/dashboard" className="nav-item" onClick={onNavigate}>
          <Icon name="chart" />
          <span>Dashboard</span>
        </NavLink>
        <NavLink to="/history" className="nav-item" onClick={onNavigate}>
          <Icon name="history" />
          <span>Run history</span>
        </NavLink>

        <div className="nav-group">
          <p className="nav-group-title">Departments</p>
          {!systems && <div className="nav-skeleton" aria-hidden="true" />}
          {live.map(([d, l]) => (
            <NavLink key={d.id} to={`/departments/${d.id}`} className="nav-item" onClick={onNavigate} style={{ '--accent': d.accent }}>
              <Icon name={d.icon} />
              <span className="nav-label">{d.name}</span>
              <span className="nav-count">{l.length}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="sidebar-bottom">
        <NavLink to="/help" className="nav-item" onClick={onNavigate}>
          <Icon name="info" />
          <span>Help</span>
        </NavLink>
        {authEnabled && (
          <NavLink to="/account" className="nav-item" onClick={onNavigate}>
            <Icon name="user" />
            <span>My account</span>
          </NavLink>
        )}
        <NavLink to="/settings" className="nav-item" onClick={onNavigate}>
          <Icon name="settings" />
          <span>Settings</span>
        </NavLink>
        {authEnabled && (
          <button type="button" className="nav-item nav-button" onClick={onLogout}>
            <Icon name="logout" />
            <span>Sign out{user ? ` (${displayName || user})` : ''}</span>
          </button>
        )}
      </div>
    </>
  );
}

function ClassicNav({ onNavigate }) {
  const { systems } = useSystems();
  return (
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
      <div className="nav-group">
        <p className="nav-group-title">Account</p>
        <NavLink to="/settings" className="nav-item" onClick={onNavigate}>
          <Icon name="settings" />
          <span>Settings</span>
        </NavLink>
      </div>
    </nav>
  );
}

function Sidebar({ appName, app, open, onNavigate, user, displayName, authEnabled, onLogout }) {
  const portal = Boolean(app?.theme);
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
      <Link to="/dashboard" className="sidebar-brand" onClick={onNavigate}>
        <Logo size={34} />
        <span>
          <strong>{appName}</strong>
          <small>{portal ? app.group || 'Education, Health & Industry' : 'n8n services'}</small>
        </span>
      </Link>
      {portal ? <PortalNav onNavigate={onNavigate} user={user} displayName={displayName} authEnabled={authEnabled} onLogout={onLogout} /> : <ClassicNav onNavigate={onNavigate} />}
      {!portal && <p className="sidebar-foot">Runs go to your n8n workflows. Nothing is stored here permanently.</p>}
    </aside>
  );
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="top-clock" title={now.toLocaleString()}>
      <Icon name="clock" size={15} />
      {now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })} · {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
    </span>
  );
}

function Breadcrumbs({ theme }) {
  const { pathname } = useLocation();
  const { systems } = useSystems();
  const id = /^\/systems\/([^/]+)/.exec(pathname)?.[1];
  const page = { "/dashboard": "Dashboard", "/settings": "Settings", "/history": "Run history", "/help": "Help", "/account": "My account" }[pathname];
  const sys = id ? systems?.find((s) => s.id === id) : null;
  const dept = theme && sys ? departmentOf(sys) : null;
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <Link to="/">{theme ? 'Home' : 'Overview'}</Link>
      {page && (
        <>
          <Icon name="chevron" size={14} />
          <span aria-current="page" className="crumb-current">
            {page}
          </span>
        </>
      )}
      {dept && (
        <>
          <Icon name="chevron" size={14} />
          <Link to={`/departments/${dept.id}`}>{dept.name}</Link>
        </>
      )}
      {!dept && sys?.group && (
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

export default function Shell({ appName, app, user, displayName, profile, authEnabled, onLogout, children }) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(currentTheme);
  const { pathname } = useLocation();
  const goBack = useNavigate();
  const canBack = (window.history.state?.idx ?? 0) > 0;

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => subscribeSettings(() => setTheme(currentTheme())), []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    saveTheme(next);
    setTheme(next);
  };

  // The top bar hides until the pointer goes near the top edge.
  const [peek, setPeek] = useState(false);
  useEffect(() => {
    const move = (e) => {
      const bar = document.querySelector('.topbar');
      const a = document.activeElement;
      const typing = bar && a && bar.contains(a) && (a.tagName === 'INPUT' || a.tagName === 'SELECT');
      if (typing && !bar.matches(':hover') && e.clientY > 90 && !a.value) a.blur();
      const inside = bar && (bar.matches(':hover') || (typing && Boolean(document.activeElement.value)));
      setPeek(e.clientY <= 14 || Boolean(inside));
    };
    const leave = () => setPeek(false);
    window.addEventListener('mousemove', move, { passive: true });
    document.addEventListener('mouseleave', leave);
    return () => {
      window.removeEventListener('mousemove', move);
      document.removeEventListener('mouseleave', leave);
    };
  }, []);
  // Every page opens at the very top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <div className={`shell${pathname === '/' ? ' pinned' : ''}`}>

      <div className={`shell-main${peek ? ' bar-open' : ''}`}>
        <header className={`topbar autohide${peek || open ? ' peek' : ''}${open ? ' nav-open' : ''}${scrolled ? ' scrolled' : ''}`}>
          {pathname !== '/dashboard' && (
            <button type="button" className="icon-btn back-btn" onClick={() => (canBack ? goBack(-1) : goBack('/dashboard'))} aria-label="Go back" title="Back to the previous page">
              <Icon name="arrowLeft" size={20} />
            </button>
          )}
          <Link to="/dashboard" className="tt-brand" title={appName}>
            <Logo size={34} />
            <span>{appName}</span>
          </Link>
          <TopSearch />
          <div className="topbar-actions">
            <NavLink to="/history" className={({ isActive }) => 'tt-btn' + (isActive ? ' on' : '')} aria-label="Run history" title="Run history">
              <Icon name="history" size={18} />
            </NavLink>
            <TopBell />
            <TopFullscreen />
            <TopLang />
            <TopMenu theme={theme} onToggleTheme={toggleTheme} />
            {authEnabled && user && (
              <UserMenu user={user} name={displayName || user} profile={profile} onLogout={onLogout} />
            )}
          </div>
        </header>
        <main className="content">{children}</main>
        <Footer appName={appName} />
      </div>
    </div>
  );
}
