import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';
import { DOMAINS, bySystemDomain, useSystems } from '../systemsContext.jsx';
import { currentTheme, saveTheme } from '../theme.js';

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

        <NavLink to="/settings" className="nav-item" onClick={onNavigate} title="Settings">
          <Icon name="settings" />
          <span className="nav-label">Settings</span>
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
              <Icon name={domain === 'Education' ? 'book' : 'form'} />
              <span className="nav-label">{domain}</span>
              <span className="nav-count">{systems ? bySystemDomain(systems)[domain].length : ''}</span>
            </Link>
          ))}
        </div>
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
    <div className={`shell ${collapsed ? 'is-collapsed' : ''}`}>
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
          <Breadcrumbs />
          <div className="topbar-actions">
            <button className="icon-btn" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title="Switch theme">
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
            {authEnabled && user && (
              <div className="user-chip">
                <Link to="/settings" className="user-link" title="Profile and settings">
                  <span className="avatar" aria-hidden="true">
                    {user.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="user-name">{user}</span>
                </Link>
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
