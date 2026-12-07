import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';
import { DOMAINS, bySystemDomain, useSystems } from '../systemsContext.jsx';
import { currentTheme, saveTheme } from '../theme.js';
import { formatAgo } from '../format.js';
import { loadHistory, subscribeHistory } from '../history.js';

const DOMAIN_ICONS = { Healthcare: 'form', Education: 'book', Manufacturing: 'factory' };

function Sidebar({ appName, open, collapsed, onNavigate }) {
  const { systems } = useSystems();
  const { pathname, search } = useLocation();
  const onWorkflows = pathname === '/workflows' || pathname.startsWith('/systems/');
  const current = pathname.startsWith('/systems/')
    ? systems?.find((x) => x.id === pathname.split('/')[2])?.domain
    : new URLSearchParams(search).get('domain');
  const activeDomain = current || DOMAINS[0];
  return (
    <aside className={`sidebar ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`} aria-label="Main navigation">
      <Link to="/" className="sidebar-brand" onClick={onNavigate}>
        <Logo size={30} />
        <span>
          <strong>{appName}</strong>
          <small>Workflow forms</small>
        </span>
      </Link>

      <nav className="sidebar-nav">
        <NavLink to="/" end className="nav-item" onClick={onNavigate} title="Home">
          <Icon name="overview" />
          <span className="nav-label">Home</span>
        </NavLink>
        <NavLink to="/dashboard" className="nav-item" onClick={onNavigate} title="Dashboard">
          <Icon name="chart" />
          <span className="nav-label">Dashboard</span>
        </NavLink>

        <div className="nav-group">
          <p className="nav-group-title">Domains</p>
          {DOMAINS.map((domain) => (
            <Link
              key={domain}
              to={`/workflows?domain=${domain}`}
              className={`nav-item ${onWorkflows && activeDomain === domain ? 'active' : ''}`}
              onClick={onNavigate}
              title={domain}
            >
              <Icon name={DOMAIN_ICONS[domain] ?? 'form'} />
              <span className="nav-label">{domain}</span>
              <span className="nav-count">{systems ? bySystemDomain(systems)[domain].length : ''}</span>
            </Link>
          ))}
        </div>
      </nav>

      <div className="sidebar-bottom">
        <NavLink to="/settings" className="nav-item" onClick={onNavigate} title="Settings">
          <Icon name="settings" />
          <span className="nav-label">Settings</span>
        </NavLink>
      </div>

      <p className="sidebar-foot">Runs go to your n8n workflows. Nothing is stored here permanently.</p>
    </aside>
  );
}

const DOMAIN_KEY = 'workflow-hub.domain';

/** The domain the current page belongs to; it drives the accent theme. Remembers the last one on pages that have none. */
function useActiveDomain() {
  const { pathname, search } = useLocation();
  const { systems } = useSystems();
  let found = null;
  if (pathname.startsWith('/systems/')) found = systems?.find((x) => x.id === pathname.split('/')[2])?.domain ?? null;
  else if (pathname === '/workflows') found = new URLSearchParams(search).get('domain') || DOMAINS[0];
  if (!DOMAINS.includes(found)) found = null;
  useEffect(() => {
    if (found) localStorage.setItem(DOMAIN_KEY, found);
  }, [found]);
  return found ?? (DOMAINS.includes(localStorage.getItem(DOMAIN_KEY)) ? localStorage.getItem(DOMAIN_KEY) : DOMAINS[0]);
}

function useOutside(ref, onClose) {
  useEffect(() => {
    const down = (e) => ref.current && !ref.current.contains(e.target) && onClose();
    const key = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [ref, onClose]);
}

/** Bell: failed runs from this browser tab's history (real data). */
function Notifications() {
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState(loadHistory);
  const ref = useRef(null);
  useOutside(ref, () => setOpen(false));
  useEffect(() => subscribeHistory(() => setHistory(loadHistory())), []);
  const failed = history.filter((h) => h.status === 'failed').slice(0, 5);
  return (
    <div className="menu-wrap" ref={ref}>
      <button className="icon-btn bell" onClick={() => setOpen((o) => !o)} aria-label="Notifications" aria-expanded={open} aria-haspopup="true">
        <Icon name="bell" />
        {failed.length > 0 && <span className="bell-dot" aria-hidden="true" />}
      </button>
      {open && (
        <div className="menu menu-wide" role="menu">
          <p className="menu-title">Notifications</p>
          {failed.length === 0 ? (
            <p className="menu-empty">No new notifications.</p>
          ) : (
            failed.map((h) => (
              <Link key={h.id} to={`/systems/${h.systemId}?run=${h.id}`} className="menu-item" role="menuitem" onClick={() => setOpen(false)}>
                <span className="menu-item-main">{h.systemName} failed</span>
                <span className="menu-item-sub">{formatAgo(h.createdAt)}</span>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function ProfileMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useOutside(ref, () => setOpen(false));
  return (
    <div className="menu-wrap" ref={ref}>
      <button className="user-chip" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="true">
        <span className="avatar" aria-hidden="true">
          {user.slice(0, 1).toUpperCase()}
        </span>
        <span className="user-name">{user}</span>
        <Icon name="chevronDown" size={14} />
      </button>
      {open && (
        <div className="menu" role="menu">
          <Link to="/settings" className="menu-item" role="menuitem" onClick={() => setOpen(false)}>
            <Icon name="settings" size={16} /> Profile and settings
          </Link>
          <button className="menu-item" role="menuitem" onClick={onLogout}>
            <Icon name="logout" size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function PageTitle() {
  const { pathname } = useLocation();
  const { systems } = useSystems();
  if (pathname.startsWith('/systems/')) return <Breadcrumbs />;
  const titles = { '/': 'Home', '/dashboard': 'Dashboard', '/settings': 'Settings', '/workflows': 'Workflows' };
  return <h2 className="page-title">{titles[pathname] ?? 'Workflow Hub'}</h2>;
}

function Breadcrumbs() {
  const { pathname } = useLocation();
  const { systems } = useSystems();
  const id = /^\/systems\/([^/]+)/.exec(pathname)?.[1];
  const sys = id ? systems?.find((s) => s.id === id) : null;
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <Link to="/">Home</Link>
      {pathname === '/settings' && (
        <>
          <Icon name="chevron" size={14} />
          <span aria-current="page" className="crumb-current">Settings</span>
        </>
      )}
      {sys?.domain && (
        <>
          <Icon name="chevron" size={14} />
          <Link to={`/workflows?domain=${sys.domain}`}>{sys.domain}</Link>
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
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('workflow-hub.sidebar') === 'collapsed');
  const [theme, setTheme] = useState(currentTheme);
  const { pathname } = useLocation();
  const domain = useActiveDomain();

  useEffect(() => setOpen(false), [pathname]);

  const toggleSidebar = () => {
    const next = !collapsed;
    localStorage.setItem('workflow-hub.sidebar', next ? 'collapsed' : 'open');
    setCollapsed(next);
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    saveTheme(next);
    setTheme(next);
  };

  return (
    <div className={`shell ${collapsed ? 'is-collapsed' : ''}`} data-domain={domain}>
      <Sidebar appName={appName} open={open} collapsed={collapsed} onNavigate={() => setOpen(false)} />
      {open && <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />}

      <div className="shell-main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open navigation">
            <Icon name="menu" size={20} />
          </button>
          <button className="icon-btn collapse-btn" onClick={toggleSidebar} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-pressed={collapsed} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <Icon name="menu" size={20} />
          </button>
          <PageTitle />
          <div className="topbar-actions">
            <button className="icon-btn" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title="Switch theme">
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
            <Notifications />
            {authEnabled && user && <ProfileMenu user={user} onLogout={onLogout} />}
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
