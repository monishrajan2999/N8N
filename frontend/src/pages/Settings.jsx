import { useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { useToast } from '../components/Toasts.jsx';
import LanguageMenu from '../components/LanguageMenu.jsx';
import { clearHistory, loadHistory } from '../history.js';
import { toggleFavorite, useFavorites } from '../favorites.js';
import { loadSettings, resetSettings, saveSettings, subscribeSettings } from '../settings.js';
import { useSystems } from '../systemsContext.jsx';

function Choice({ label, hint, value, options, onChange }) {
  return (
    <div className="setting">
      <div className="setting-text">
        <strong>{label}</strong>
        {hint && <p className="muted small">{hint}</p>}
      </div>
      <div className="segmented" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <div className="setting">
      <div className="setting-text">
        <strong>{label}</strong>
        {hint && <p className="muted small">{hint}</p>}
      </div>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`switch ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)}>
        <span />
      </button>
    </div>
  );
}

export default function Settings({ app, user, authEnabled, onLogout }) {
  const toast = useToast();
  const { systems } = useSystems();
  const [s, setS] = useState(loadSettings);
  const [runs, setRuns] = useState(() => loadHistory().length);
  useEffect(() => subscribeSettings(() => setS(loadSettings())), []);

  const set = (patch) => setS(saveSettings(patch));
  const favIds = useFavorites();
  const favs = (systems || []).filter((x) => favIds.includes(x.id));
  const download = (name, type, text) => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    URL.revokeObjectURL(url);
  };
  const exportJson = () => download('run-history.json', 'application/json', JSON.stringify(loadHistory().map(({ output, ...e }) => e), null, 2));
  const exportCsv = () => {
    const rows = loadHistory();
    const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = ['service,status,started,duration_ms', ...rows.map((r) => [r.systemName, r.status, r.createdAt, r.durationMs].map(esc).join(','))].join('\n');
    download('run-history.csv', 'text/csv', csv);
  };
  const ready = systems?.filter((x) => x.ready).length ?? 0;
  const pending = systems?.filter((x) => !x.ready) ?? [];

  return (
    <div className="page settings acct">
      <header className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="muted">Changes apply at once and are saved in this browser.</p>
        </div>
        <button
          className="btn btn-ghost"
          onClick={() => {
            setS(resetSettings());
            toast.info('Settings reset', 'All options are back to their defaults.');
          }}
        >
          Reset to defaults
        </button>
      </header>

      <section className="panel">
        <h2>Appearance</h2>
        <Choice label="Theme" hint="System follows your device setting." value={s.theme} onChange={(v) => set({ theme: v })} options={[['light', 'Light'], ['dark', 'Dark'], ['system', 'System']]} />
        <Choice label="Density" hint="Compact fits more on the screen." value={s.density} onChange={(v) => set({ density: v })} options={[['comfortable', 'Comfortable'], ['compact', 'Compact']]} />
        <Choice label="Text size" value={s.textSize} onChange={(v) => set({ textSize: v })} options={[['small', 'Small'], ['default', 'Default'], ['large', 'Large']]} />
      </section>

      <section className="panel">
        <h2>Preferences</h2>
        <div className="setting">
          <div className="setting-text">
            <strong>Language</strong>
            <p className="muted small">Translates every page, including forms and results.</p>
          </div>
          <LanguageMenu />
        </div>
        <Choice label="After sign-in, open" hint="The first page you see after signing in." value={s.startPage} onChange={(v) => set({ startPage: v })} options={[['dashboard', 'Dashboard'], ['history', 'Run history'], ['account', 'My account']]} />
        <Choice label="Top bar" hint="Auto hides the bar until the pointer reaches the top edge. Fixed keeps it on screen." value={s.topbar} onChange={(v) => set({ topbar: v })} options={[['auto', 'Auto-hide'], ['fixed', 'Always visible']]} />
      </section>

      <section className="panel">
        <h2>Favourite services</h2>
        {favs.length === 0 ? (
          <p className="muted small">No favourites yet. Click the star on a service card to pin it here.</p>
        ) : (
          <ul className="fav-list">
            {favs.map((f) => (
              <li key={f.id}>
                <a href={'/systems/' + f.id}>{f.name}</a>
                <button type="button" className="btn btn-ghost" onClick={() => toggleFavorite(f.id)} aria-label={'Remove ' + f.name}>Remove</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h2>Home and sign-in background</h2>
        <Toggle label="Animated background" hint="The moving backdrop behind the home banner and the sign-in page." checked={s.background === 'on'} onChange={(v) => set({ background: v ? 'on' : 'off' })} />
        <Choice
          label="Background style"
          hint="Video plays the files listed in frontend/public/videos/playlist.json (or frontend/public/hero.mp4). With no video files, the network animation is used."
          value={s.backgroundStyle}
          onChange={(v) => set({ backgroundStyle: v })}
          options={[['neural', 'Neural network'], ['aurora', 'Aurora'], ['video', 'Video']]}
        />
        <Toggle label="Reduce motion" hint="Stops all background movement." checked={s.reduceMotion} onChange={(v) => set({ reduceMotion: v })} />
      </section>

      <section className="panel">
        <h2>Account</h2>
        <div className="setting">
          <div className="setting-text">
            <strong>{authEnabled ? `Signed in as ${user}` : 'Sign-in is turned off'}</strong>
            <p className="muted small">
              {authEnabled ? 'Sessions end after the time set on the server, or when you sign out.' : 'Set AUTH_ENABLED=true in backend/.env to require a username and password.'}
            </p>
          </div>
          {authEnabled && (
            <button className="btn" onClick={onLogout}>
              <Icon name="logout" size={16} /> Sign out
            </button>
          )}
        </div>
      </section>

      <section className="panel">
        <h2>Data on this device</h2>
        <div className="setting">
          <div className="setting-text">
            <strong>Run history</strong>
            <p className="muted small">{runs} run{runs === 1 ? '' : 's'} kept in this tab. Results are never stored on the server.</p>
          </div>
          <button
            className="btn"
            disabled={runs === 0}
            onClick={() => {
              clearHistory();
              setRuns(0);
              toast.info('History cleared', 'Recent runs were removed from this tab.');
            }}
          >
            Clear history
          </button>
        </div>
        <div className="setting">
          <div className="setting-text">
            <strong>Export run history</strong>
            <p className="muted small">Download this tab’s runs to keep a record or share with your team.</p>
          </div>
          <div className="row-gap">
            <button className="btn" disabled={runs === 0} onClick={exportCsv}>CSV</button>
            <button className="btn" disabled={runs === 0} onClick={exportJson}>JSON</button>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>Keyboard shortcuts</h2>
        <dl className="kv">
          <dt><kbd>Ctrl</kbd> + <kbd>K</kbd></dt>
          <dd>Jump to the service search in the top bar</dd>
          <dt><kbd>↑</kbd> <kbd>↓</kbd> <kbd>Enter</kbd></dt>
          <dd>Move through search results and open one</dd>
          <dt><kbd>Esc</kbd></dt>
          <dd>Clear the search</dd>
        </dl>
      </section>

      <section className="panel">
        <h2>System status</h2>
        <dl className="kv">
          <dt>Portal</dt>
          <dd>{app.name}</dd>
          <dt>Services ready</dt>
          <dd>
            {systems ? `${ready} of ${systems.length}` : 'Loading…'}
          </dd>
          <dt>Sign-in</dt>
          <dd>{authEnabled ? 'On' : 'Off'}</dd>
        </dl>
        {pending.length > 0 && (
          <>
            <p className="muted small">Needs setup on the server:</p>
            <ul className="issue-list">
              {pending.map((p) => (
                <li key={p.id}>
                  <strong>{p.name}</strong> <span className="muted small">{p.issues?.[0]}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
