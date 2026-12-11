import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from './Icon.jsx';
import { loadSettings, saveSettings } from '../settings.js';
import { getLang, setLang } from '../translator.js';
import { useSystems } from '../systemsContext.jsx';
import { useStats } from '../useStats.js';

/** Quick search over every service. Press Ctrl+K anywhere to jump to it. */
export function TopSearch() {
  const { systems } = useSystems();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    const k = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return (systems || []).filter((s) => `${s.name} ${s.description ?? ''} ${s.group ?? ''}`.toLowerCase().includes(t)).slice(0, 6);
  }, [systems, q]);
  const go = (s) => {
    nav(`/systems/${s.id}`);
    setQ('');
    setOpen(false);
    ref.current?.blur();
  };
  return (
    <div className="tt-search">
      <Icon name="search" size={16} />
      <input
        ref={ref}
        type="search"
        value={q}
        placeholder="Search services"
        aria-label="Search services"
        onChange={(e) => { setQ(e.target.value); setI(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setI((v) => Math.min(v + 1, hits.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setI((v) => Math.max(v - 1, 0)); }
          else if (e.key === 'Enter' && hits[i]) go(hits[i]);
          else if (e.key === 'Escape') { setQ(''); e.currentTarget.blur(); }
        }}
      />
      {open && q.trim() && (
        <ul className="tt-pop tt-results" role="listbox">
          {hits.length === 0 && <li className="tt-empty">No service matches “{q}”.</li>}
          {hits.map((s, n) => (
            <li key={s.id} role="option" aria-selected={n === i}>
              <button type="button" className={n === i ? 'on' : ''} onMouseDown={(e) => { e.preventDefault(); go(s); }}>
                <strong>{s.name}</strong>
                <span>{s.group}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const SEEN = 'portal-notif-seen';
const WORD = { started: 'started', finished: 'finished', completed: 'finished', failed: 'failed', waiting: 'waiting for you' };

/** Bell with the latest workflow runs. The badge counts runs since you last opened it. */
export function TopBell() {
  const { stats } = useStats();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() => Number(localStorage.getItem(SEEN) || 0));
  const box = useRef(null);
  const list = (stats?.recent || []).slice(0, 8);
  const fresh = list.filter((e) => Date.parse(e.at) > seen).length;
  useEffect(() => {
    if (!open) return undefined;
    const off = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, [open]);
  const toggle = () => {
    if (!open) {
      const now = Date.now();
      localStorage.setItem(SEEN, String(now));
      setSeen(now);
    }
    setOpen(!open);
  };
  return (
    <div className="tt-bell" ref={box}>
      <button type="button" className="tt-btn" onClick={toggle} aria-label="Recent workflow activity" title="Recent activity">
        <Icon name="bell" size={18} />
        {fresh > 0 && !open && <b>{fresh > 9 ? '9+' : fresh}</b>}
      </button>
      {open && (
        <div className="tt-pop tt-notes">
          <header>Recent activity</header>
          {list.length === 0 && <p className="tt-empty">Nothing has run yet today.</p>}
          <ul>
            {list.map((e, n) => (
              <li key={`${e.id}${e.status}${n}`} className={`s-${e.status}`}>
                <i />
                <span><strong>{e.systemName}</strong> {WORD[e.status] || e.status}</span>
                <time>{new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
              </li>
            ))}
          </ul>
          <Link to="/history" onClick={() => setOpen(false)}>View run history</Link>
        </div>
      )}
    </div>
  );
}

/** Full-screen toggle, handy for dashboards on a wall display. */
export function TopFullscreen() {
  const [on, setOn] = useState(Boolean(document.fullscreenElement));
  useEffect(() => {
    const f = () => setOn(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  return (
    <button type="button" className="tt-btn" aria-label={on ? 'Exit full screen' : 'Full screen'} title={on ? 'Exit full screen' : 'Full screen'} onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())}>
      <Icon name={on ? 'minimize' : 'maximize'} size={18} />
    </button>
  );
}

export const ACCENTS = [
  ['crimson', 'Crimson', '#e5566a', '#a8203a'],
  ['navy', 'Navy', '#3b6fd4', '#1e3a8a'],
  ['teal', 'Teal', '#2cb5a8', '#0f766e'],
  ['indigo', 'Indigo', '#7c7ce8', '#3730a3'],
  ['forest', 'Forest', '#52b97b', '#166534'],
  ['graphite', 'Graphite', '#94a3b8', '#334155'],
  ['sapphire', 'Sapphire', '#5a8ff0', '#1e4fb8'],
  ['emerald', 'Emerald', '#34b98a', '#047857'],
  ['plum', 'Plum', '#b86fb3', '#7a3577'],
  ['bronze', 'Bronze', '#d69a3f', '#8f5b13'],
  ['steel', 'Steel blue', '#6e9cbf', '#33627f'],
  ['wine', 'Wine', '#b04e69', '#6f1f37'],
];

/** Colour picker: changes the accent colour of the whole portal. */
export function TopPalette() {
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState(() => loadSettings().accent);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const off = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', off);
    return () => document.removeEventListener('mousedown', off);
  }, [open]);
  const pick = (id) => {
    saveSettings({ accent: id });
    setCur(id);
  };
  return (
    <div className="tt-palette" ref={box}>
      <button type="button" className="tt-btn" onClick={() => setOpen(!open)} aria-label="Colour theme" title="Colour theme">
        <Icon name="palette" size={18} />
      </button>
      {open && (
        <div className="tt-pop tt-swatches">
          <header>Colour theme</header>
          <ul>
            {ACCENTS.map(([id, name, c1, c2]) => (
              <li key={id}>
                <button type="button" className={cur === id ? 'on' : ''} onClick={() => pick(id)} aria-pressed={cur === id}>
                  <i style={{ '--c1': c1, '--c2': c2 }} />
                  {name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const LANGS = [['en', 'English'], ['ta', 'தமிழ்'], ['hi', 'हिन्दी'], ['te', 'తెలుగు'], ['ml', 'മലയാളം']];

/** One "More" menu holding help, theme, language and colour choices. */
export function TopMenu({ theme, onToggleTheme }) {
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState(() => loadSettings().accent);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const off = (e) => !box.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', off);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="tt-more" ref={box}>
      <button type="button" className={'tt-btn' + (open ? ' on' : '')} onClick={() => setOpen(!open)} aria-label="More options" aria-expanded={open} title="Help, theme, language, colours">
        <Icon name="sliders" size={18} />
      </button>
      {open && (
        <div className="tt-pop tt-menu">
          <Link to="/help" className="tt-row" onClick={() => setOpen(false)}><Icon name="info" size={16} /> Help</Link>
          <Link to="/settings" className="tt-row" onClick={() => setOpen(false)}><Icon name="settings" size={16} /> Settings</Link>
          <button type="button" className="tt-row" onClick={onToggleTheme}>
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} /> {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <div className="tt-sec">Colour theme</div>
          <div className="tt-dots">
            {ACCENTS.map(([id, name, c1, c2]) => (
              <button key={id} type="button" className={cur === id ? 'on' : ''} title={name} aria-label={name} aria-pressed={cur === id}
                onClick={() => { saveSettings({ accent: id }); setCur(id); }} style={{ '--c1': c1, '--c2': c2 }} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Globe button: opens a list of the portal's languages and translates the page. */
export function TopLang() {
  const [open, setOpen] = useState(false);
  const [lang, setL] = useState(getLang);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const off = (e) => !box.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', off);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="tt-more" ref={box}>
      <button type="button" className={'tt-btn' + (open ? ' on' : '')} onClick={() => setOpen(!open)} aria-label="Language" aria-expanded={open} title="Language">
        <Icon name="globe" size={19} />
      </button>
      {open && (
        <div className="tt-pop tt-langs notranslate" role="listbox" aria-label="Language">
          {LANGS.map(([c, n]) => (
            <button key={c} type="button" role="option" aria-selected={lang === c} className={lang === c ? 'on' : ''} onClick={() => { setL(c); setLang(c); setOpen(false); }}>{n}</button>
          ))}
        </div>
      )}
    </div>
  );
}
