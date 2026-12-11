import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Donut, GroupedBars, LineChart, StackedBars } from '../components/Charts.jsx';
import Icon from '../components/Icon.jsx';
import { Recent } from '../components/LivePanels.jsx';
import { DEPARTMENTS, byDepartment, departmentOf } from '../departments.js';
import { useFavorites } from '../favorites.js';
import { loadHistory, subscribeHistory } from '../history.js';
import { useStats } from '../useStats.js';
import { useSystems } from '../systemsContext.jsx';

const dayLabel = (iso) => new Date(`${iso}T00:00`).toLocaleDateString(undefined, { weekday: 'short' });
const bin2h = (hourly) => Array.from({ length: 12 }, (_, i) => (hourly?.[i * 2] ?? 0) + (hourly?.[i * 2 + 1] ?? 0));

function delta(now, before) {
  if (!before) return now ? 'new today' : 'no runs yet';
  const p = Math.round(((now - before) / before) * 100);
  return `${p >= 0 ? '+' : ''}${p}% vs yesterday`;
}

function Tile({ tone, icon, label, value, note }) {
  return (
    <div className={`d-tile tone-${tone}`}>
      <span className="d-tile-icon">
        <Icon name={icon} size={16} />
      </span>
      <strong>{value}</strong>
      <span className="d-tile-label">{label}</span>
      <small>{note}</small>
    </div>
  );
}

function greeting(h) {
  return h < 5 ? 'Working late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Good night';
}

function Welcome({ name, stats, systems }) {
  const [now, setNow] = useState(() => new Date());
  const [recent, setRecent] = useState(() => loadHistory().slice(0, 3));
  const favIds = useFavorites();
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    const off = subscribeHistory?.(() => setRecent(loadHistory().slice(0, 3)));
    return () => {
      clearInterval(t);
      off?.();
    };
  }, []);
  const favs = (systems || []).filter((s) => favIds.includes(s.id)).slice(0, 4);
  const first = String(name || '').split(' ')[0];
  const date = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <section className="d-welcome">
      <div className="d-welcome-main">
        <p className="d-welcome-date">{date}</p>
        <h1>
          {greeting(now.getHours())}, <em>{name || 'there'}</em>
        </h1>
        <p className="d-welcome-line">
          Your single point of access to government services{systems?.length ? `: ${systems.length} online services across Education, Health & Family Welfare and Manufacturing & Industries` : ''}.
        </p>
      </div>
      {recent.length === 0 && favs.length === 0 && (
        <div className="d-welcome-side">
          <div>
            <h3>How it works</h3>
            <ul className="d-steps">
              <li><b>1.</b> Choose a department and open the service you need.</li>
              <li><b>2.</b> Submit the form once, with no visits or paperwork.</li>
              <li><b>3.</b> Track every request live and review it later in Run history.</li>
            </ul>
          </div>
        </div>
      )}
      {(recent.length > 0 || favs.length > 0) && (
        <div className="d-welcome-side">
          {recent.length > 0 && (
            <div>
              <h3>Pick up where you left off</h3>
              <ul>
                {recent.map((r) => (
                  <li key={r.id}>
                    <Link to={'/systems/' + r.systemId}>
                      <i className={'dot s-' + r.status} /> {r.systemName}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {favs.length > 0 && (
            <div>
              <h3>Your favourites</h3>
              <ul>
                {favs.map((f) => (
                  <li key={f.id}>
                    <Link to={'/systems/' + f.id}>★ {f.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default function LiveDashboard({ name }) {
  const { stats, history, error } = useStats();
  const { systems } = useSystems();
  const liveDepts = DEPARTMENTS.filter((d) => d.groups.length > 0);

  const view = useMemo(() => {
    const days = history ?? [];
    const labels = days.map((d) => dayLabel(d.date));
    const today = days.at(-1);
    const yesterday = days.at(-2);
    const byId = Object.fromEntries((systems || []).map((s) => [s.id, s]));
    const perDept = liveDepts.map((d) => ({
      name: d.name,
      color: d.accent,
      values: days.map((day) =>
        Object.entries(day.bySystem ?? {}).reduce((a, [id, v]) => a + (byId[id] && departmentOf(byId[id])?.id === d.id ? v.executed : 0), 0),
      ),
    }));
    const rows = Object.entries(stats?.bySystem ?? {})
      .map(([id, v]) => ({ id, ...v, name: byId[id]?.name ?? v.name }))
      .sort((a, b) => b.executed - a.executed);
    return { days, labels, today, yesterday, perDept, rows };
  }, [history, systems, stats]); // eslint-disable-line react-hooks/exhaustive-deps

  const ex = stats?.executed ?? 0;
  const done = stats?.completed ?? 0;
  const fail = stats?.failed ?? 0;
  const run = stats?.running ?? 0;
  const finished = done + fail;
  const rate = finished ? Math.round((done / finished) * 100) : 100;
  const top = Math.max(1, ...view.rows.map((r) => r.executed));
  const y = view.yesterday;

  return (
    <div className="page dash">
      <Welcome name={name} stats={stats} systems={systems} />
      <section className="d-launch" aria-label="Services">
        <div className="d-launch-head">
          <h2>Where do you want to go?</h2>
          <p className="muted">Choose a department to see its services.</p>
        </div>
        <div className="d-launch-grid">
          {byDepartment(systems).filter(([dep, l]) => l.length > 0 || dep.showWhenEmpty).map(([d, l]) => (
            <Link key={d.id} to={'/departments/' + d.id} className="d-launch-tile" style={{ '--accent': d.accent }}>
              <span>{d.name}{l.length === 0 && <small className="d-soon">Coming soon</small>}</span>
              <Icon name="arrowRight" size={22} />
            </Link>
          ))}
        </div>
      </section>

      {error && (
        <div className="alert alert-error">
          <Icon name="x" /> {error}
        </div>
      )}

      <div className="d-row r1">
        <section className="dcard">
          <div className="dcard-head">
            <div>
              <h2>Today’s activity</h2>
              <p className="muted small">Summary of all workflow runs</p>
            </div>
          </div>
          <div className="d-tiles">
            <Tile tone="pink" icon="play" label="Executed" value={ex} note={delta(ex, y?.executed)} />
            <Tile tone="orange" icon="check" label="Finished" value={done} note={delta(done, y?.completed)} />
            <Tile tone="green" icon="clock" label="Processing" value={run} note="running right now" />
            <Tile tone="purple" icon="alert" label="Failed" value={fail} note={delta(fail, y?.failed)} />
          </div>
        </section>
        <section className="dcard">
          <div className="dcard-head">
            <h2>Run trends</h2>
            <span className="muted small">Last 7 days</span>
          </div>
          <LineChart
            labels={view.labels}
            series={[
              { name: 'Executed', color: '#a855f7', values: view.days.map((d) => d.executed) },
              { name: 'Finished', color: '#22c55e', values: view.days.map((d) => d.completed) },
              { name: 'Failed', color: '#ef4444', values: view.days.map((d) => d.failed) },
            ]}
          />
        </section>
      </div>

      <div className="d-row r3">
        <section className="dcard">
          <div className="dcard-head">
            <h2>Runs by hour</h2>
            <span className="muted small">Today vs yesterday</span>
          </div>
          <GroupedBars
            labels={Array.from({ length: 12 }, (_, i) => String(i * 2).padStart(2, '0'))}
            series={[
              { name: 'Today', color: '#3b82f6', values: bin2h(stats?.hourly) },
              { name: 'Yesterday', color: '#22c55e', values: bin2h(y?.hourly) },
            ]}
          />
        </section>
        <section className="dcard">
          <div className="dcard-head">
            <h2>Success rate</h2>
            <span className="muted small">Today</span>
          </div>
          <Donut
            center={`${rate}%`}
            parts={[
              { name: 'Finished', color: '#22c55e', value: done },
              { name: 'Processing', color: '#f59e0b', value: run },
              { name: 'Failed', color: '#ef4444', value: fail },
            ]}
          />
        </section>
        <section className="dcard">
          <div className="dcard-head">
            <h2>By department</h2>
            <span className="muted small">Last 7 days</span>
          </div>
          <StackedBars labels={view.labels} series={view.perDept} />
        </section>
      </div>

      <div className="d-row r2">
        <section className="dcard">
          <div className="dcard-head">
            <h2>Top services</h2>
            <span className="muted small">By runs today</span>
          </div>
          {view.rows.length === 0 ? (
            <p className="muted">No service has run today.</p>
          ) : (
            <table className="d-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Service</th>
                  <th>Popularity</th>
                  <th>Runs</th>
                  <th>Success</th>
                </tr>
              </thead>
              <tbody>
                {view.rows.slice(0, 8).map((r, i) => {
                  const fin = r.completed + r.failed;
                  const pct = fin ? Math.round((r.completed / fin) * 100) : null;
                  const hue = ['#3b82f6', '#22c55e', '#a855f7', '#f59e0b'][i % 4];
                  return (
                    <tr key={r.id}>
                      <td className="muted">{String(i + 1).padStart(2, '0')}</td>
                      <td className="strong">
                        <Link to={`/systems/${r.id}`}>{r.name}</Link>
                      </td>
                      <td>
                        <span className="pop">
                          <span style={{ width: `${(r.executed / top) * 100}%`, background: hue }} />
                        </span>
                      </td>
                      <td>{r.executed}</td>
                      <td>
                        <span className="pct" style={{ '--c': hue }}>
                          {pct === null ? '–' : `${pct}%`}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
        <Recent stats={stats} />
      </div>
      <p className="muted small">Daily counts are saved on the server, so trends survive a restart.</p>
    </div>
  );
}
