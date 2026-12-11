import { Link } from 'react-router-dom';
import { CountUp, Reveal } from './Motion.jsx';

const POINTS = ['Pick a department', 'Fill in one short form', 'Let the workflow run', 'Read the result here'];

/** Dark editorial block: big headline, numbered list, stat strip, closing line and footer links. */
export default function Editorial({ liveDepts, services, stats }) {
  const cells = [
    [liveDepts.length, 'Live departments'],
    [services, 'Online services'],
    [stats?.executed ?? 0, 'Runs today'],
    [stats?.completed ?? 0, 'Finished today'],
  ];
  return (
    <div className="ed">
      <Reveal as="section" className="ed-block">
        <p className="ed-label">02 / The process</p>
        <h2 className="ed-title">
          <span>Real work.</span>
          <span>Zero paperwork.</span>
        </h2>
        <div className="ed-split">
          <p className="ed-lead">
            You don’t need a stack of forms. You need a request, a few details and a workflow that does the rest. Each service checks what you send, saves the record and
            emails the right people, then shows you the result.
          </p>
          <ol className="ed-list">
            {POINTS.map((p, i) => (
              <li key={p}>
                0{i + 1} — {p}
              </li>
            ))}
          </ol>
        </div>
      </Reveal>

      <Reveal className="ed-stats">
        {cells.map(([n, label]) => (
          <div key={label}>
            <strong>
              <CountUp value={n} />
            </strong>
            <span>{label}</span>
          </div>
        ))}
      </Reveal>

      <Reveal as="section" className="ed-block">
        <p className="ed-label">Your next request</p>
        <h2 className="ed-title">
          <span>Get in on</span>
          <span>
            the flow<i className="ed-dot">.</i>
          </span>
        </h2>
        <p className="ed-mono">Same services. One simple portal.</p>
        <p className="ed-mono">Just better tools for every department.</p>
      </Reveal>

      <footer className="ed-foot">
        <div>
          <p className="ed-label">The portal</p>
          <p className="ed-tag">
            Less paperwork.
            <br />
            More done.
          </p>
        </div>
        <nav aria-label="Explore">
          <p className="ed-label">Explore</p>
          {liveDepts.map((d) => (
            <Link key={d.id} to={`/departments/${d.id}`}>
              {d.name}
            </Link>
          ))}
        </nav>
        <nav aria-label="Members">
          <p className="ed-label">Members</p>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/history">Run history</Link>
          <Link to="/account">My account</Link>
        </nav>
        <nav aria-label="Good to know">
          <p className="ed-label">Good to know</p>
          <Link to="/help">Help</Link>
          <Link to="/settings">Settings</Link>
        </nav>
      </footer>
    </div>
  );
}
