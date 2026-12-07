import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';
import { LoginForm } from '../pages/Login.jsx';

/** Large automation illustration: a node graph with flowing connections. Decorative only. */
function AutomationGraph() {
  return (
    <svg className="eg-graph" viewBox="0 0 560 620" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="eg-node" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a2f5c" />
          <stop offset="1" stopColor="#2a2245" />
        </linearGradient>
        <linearGradient id="eg-core" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9b87e0" />
          <stop offset="1" stopColor="#7c6bb0" />
        </linearGradient>
      </defs>
      <g className="eg-wires">
        <path d="M150 120 C 230 120, 220 300, 280 300" />
        <path d="M120 300 C 190 300, 210 300, 280 300" />
        <path d="M150 480 C 230 480, 220 300, 280 300" />
        <path d="M370 300 C 410 300, 400 170, 430 170" />
        <path d="M370 300 C 410 300, 410 430, 430 430" />
      </g>
      <g className="eg-pulses">
        <circle r="5" className="eg-p1" />
        <circle r="5" className="eg-p2" />
        <circle r="5" className="eg-p3" />
        <circle r="5" className="eg-p4" />
      </g>
      {[
        { x: 40, y: 90, t: 'Form', s: 'Patient intake' },
        { x: 10, y: 270, t: 'Form', s: 'Attendance' },
        { x: 40, y: 450, t: 'Form', s: 'Defect report' },
      ].map((n) => (
        <g key={n.s} transform={`translate(${n.x} ${n.y})`}>
          <rect width="120" height="60" rx="14" fill="url(#eg-node)" stroke="rgba(196,181,253,.22)" />
          <text x="16" y="25" className="eg-k">{n.t}</text>
          <text x="16" y="44" className="eg-s">{n.s}</text>
        </g>
      ))}
      <g transform="translate(270 245)">
        <rect width="110" height="110" rx="26" fill="url(#eg-core)" className="eg-core" />
        <text x="55" y="62" textAnchor="middle" className="eg-core-t">n8n</text>
      </g>
      {[
        { x: 430, y: 140, s: 'Email sent' },
        { x: 430, y: 400, s: 'Record saved' },
      ].map((n) => (
        <g key={n.s} transform={`translate(${n.x} ${n.y})`}>
          <rect width="118" height="60" rx="14" fill="#f4f1fb" />
          <circle cx="20" cy="30" r="8" fill="#22c55e" opacity=".9" />
          <text x="36" y="25" className="eg-k eg-k-dark">Result</text>
          <text x="36" y="43" className="eg-s eg-s-dark">{n.s}</text>
        </g>
      ))}
    </svg>
  );
}

/** Editorial split login: large automation illustration left, bold type + minimal form right. */
export default function LoginScreen({ appName, onLoggedIn, onBack }) {
  const usernameRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    usernameRef.current?.focus();
    if (!onBack) return undefined;
    const onKey = (e) => e.key === 'Escape' && onBack();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  return (
    <main className="el">
      <section className="el-art" aria-hidden="true">
        <div className="el-art-top">
          <Logo size={30} />
          <span>{appName}</span>
        </div>
        <AutomationGraph />
        <p className="el-caption">
          <span>Form</span>
          <i />
          <span>n8n</span>
          <i />
          <span>Result</span>
        </p>
      </section>

      <section className="el-side">
        <div className="el-top">
          {onBack ? (
            <button type="button" className="el-back" onClick={onBack}>
              <Icon name="arrowLeft" size={15} /> Back
            </button>
          ) : (
            <span />
          )}
          <span className="el-tag">Sign in · {appName}</span>
        </div>

        <div className="el-content">
          <h1 className="el-title">
            Automate.
            <br />
            Simplify.
            <br />
            <em>Scale.</em>
          </h1>
          <p className="el-lede">One workspace for every n8n workflow across healthcare, education and manufacturing.</p>
          <div className="el-form">
            <LoginForm onLoggedIn={onLoggedIn} usernameRef={usernameRef} />
          </div>
        </div>

        <p className="el-foot">Session-protected · Your data stays in your n8n</p>
      </section>
    </main>
  );
}
