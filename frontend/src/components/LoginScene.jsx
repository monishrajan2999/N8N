import { useId } from 'react';

const FRONDS = [-70, -35, 0, 35, 70, 105, 145, 180, 215];

/** Day / night illustration: sun and moon swap, the sky and palm change colour, the house lights up. */
export function LoginScene({ night }) {
  const id = useId().replace(/:/g, '');
  return (
    <div className={`hz-scene${night ? ' night' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 280 420" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f9dcc0" />
            <stop offset="1" stopColor="#bfe7f6" />
          </linearGradient>
          <linearGradient id={`${id}n`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a2a78" />
            <stop offset="1" stopColor="#3f86d6" />
          </linearGradient>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f7be0" />
            <stop offset="1" stopColor="#0b4fa3" />
          </linearGradient>
          <mask id={`${id}m`}>
            <rect width="280" height="420" fill="#fff" />
            <circle cx="214" cy="88" r="22" fill="#000" />
          </mask>
        </defs>
        <rect width="280" height="420" fill={`url(#${id}d)`} />
        <rect className="hz-nightsky" width="280" height="420" fill={`url(#${id}n)`} />
        <g className="hz-stars" fill="#fff">
          {[[40, 50, 1.6], [90, 30, 1.2], [150, 62, 1.4], [240, 40, 1.3], [60, 110, 1.1], [235, 140, 1.5], [120, 100, 1]].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} style={{ animationDelay: `${i * 0.35}s` }} />
          ))}
        </g>
        <circle className="hz-sun" cx="196" cy="118" r="27" fill="#e5483a" />
        <circle className="hz-moon" cx="196" cy="92" r="26" fill="#fff" mask={`url(#${id}m)`} />

        <g className="hz-palm">
          <path d="M62 300 C58 240 60 190 66 150" fill="none" strokeWidth="5" strokeLinecap="round" className="hz-trunk" />
          <g transform="translate(66 150)" className="hz-fronds">
            {FRONDS.map((a) => (
              <path key={a} d="M0 0 C10 -18 34 -22 52 -8 C34 -10 14 -4 0 0z" transform={`rotate(${a})`} />
            ))}
          </g>
        </g>

        <g className="hz-house">
          <polygon points="196,214 236,238 236,300 196,300" className="hz-side" />
          <rect x="112" y="238" width="84" height="62" className="hz-front" />
          <polygon points="104,240 154,206 204,240" className="hz-roof" />
          <rect x="176" y="208" width="9" height="20" className="hz-roof" />
          <rect x="128" y="256" width="15" height="15" className="hz-win" />
          <rect x="160" y="256" width="15" height="15" className="hz-win" />
        </g>

        <rect y="298" width="280" height="122" fill={`url(#${id}s)`} />
        <g className="hz-waves" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round">
          <path d="M-40 335 q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" />
          <path d="M-50 372 q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" />
        </g>

        <g className="hz-day-only">
        <g className="hz-boat">
          <g className="hz-bob">
            <path d="M0 0 L48 0 L40 11 L8 11 Z" fill="#e8453c" />
            <rect x="23" y="-34" width="2" height="34" fill="#fff" />
            <path d="M26 -33 L26 -4 L45 -4 Z" fill="#fff" />
            <path d="M21 -28 L21 -4 L6 -4 Z" fill="#ffd9b0" />
            <g><circle cx="12" cy="-7" r="2.4" fill="#f1c27d" /><rect x="9.6" y="-4.6" width="4.8" height="4.6" rx="1.6" fill="#3b82f6" /></g>
            <g><circle cx="30" cy="-7" r="2.4" fill="#8d5524" /><rect x="27.6" y="-4.6" width="4.8" height="4.6" rx="1.6" fill="#ec4899" /></g>
            <g><circle cx="38" cy="-7" r="2.4" fill="#e0ac69" /><rect x="35.6" y="-4.6" width="4.8" height="4.6" rx="1.6" fill="#10b981" /></g>
          </g>
        </g>
        <g className="hz-boat b2">
          <g className="hz-bob">
            <path d="M0 0 L30 0 L25 7 L5 7 Z" fill="#ffb43a" />
            <rect x="14" y="-20" width="1.6" height="20" fill="#fff" />
            <path d="M16 -19 L16 -3 L27 -3 Z" fill="#fff" />
            <g><circle cx="8" cy="-7" r="2.4" fill="#f1c27d" /><rect x="5.6" y="-4.6" width="4.8" height="4.6" rx="1.6" fill="#8b5cf6" /></g>
            <g><circle cx="22" cy="-7" r="2.4" fill="#8d5524" /><rect x="19.6" y="-4.6" width="4.8" height="4.6" rx="1.6" fill="#f97316" /></g>
          </g>
        </g>
        <g className="hz-fish f1"><ellipse cx="0" cy="0" rx="9" ry="4.5" fill="#ffb347" /><path d="M-8 0 L-16 -5 L-16 5 Z" fill="#ff8a3c" /><circle cx="4.5" cy="-1" r="1" fill="#10224a" /></g>
        <g className="hz-fish f2"><ellipse cx="0" cy="0" rx="7" ry="3.6" fill="#7de3d2" /><path d="M-6 0 L-13 -4 L-13 4 Z" fill="#3fc6b4" /><circle cx="3.5" cy="-0.8" r="0.9" fill="#10224a" /></g>
        <g className="hz-fish f3"><ellipse cx="0" cy="0" rx="10" ry="5" fill="#ff7a8a" /><path d="M-9 0 L-18 -6 L-18 6 Z" fill="#e5566a" /><circle cx="5" cy="-1" r="1.1" fill="#10224a" /></g>
        <g className="hz-fish f4"><ellipse cx="0" cy="0" rx="6" ry="3" fill="#ffe27a" /><path d="M-5 0 L-11 -3.5 L-11 3.5 Z" fill="#f4c542" /><circle cx="3" cy="-0.7" r="0.8" fill="#10224a" /></g>
        </g>
        <g className="hz-night-only">
          {[['d1', 1], ['d2', 0.75], ['d3', 0.9]].map(([c, k]) => (
            <g key={c} className={`hz-dolphin ${c}`}>
              <g className="hz-swim">
                <g transform={`scale(${-k} ${k})`}>
                  <path d="M0 0 C6 -10 22 -12 34 -5 L43 -11 L41 -1 L47 3 L38 3 C28 10 8 9 0 0 Z" fill="#8fb4dc" />
                  <path d="M5 3 C14 8 28 8 37 3 C28 5 14 5 5 3 Z" fill="#dcebfa" />
                  <path d="M16 -9 L22 -17 L25 -8 Z" fill="#6f98c6" />
                  <path d="M1 0 L-8 -1 L-4 2 Z" fill="#8fb4dc" />
                  <circle cx="7" cy="-2" r="1.2" fill="#10224a" />
                  <path d="M2 2 Q5 4 8 3" fill="none" stroke="#10224a" strokeWidth="0.7" strokeLinecap="round" />
                </g>
              </g>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

export function DayNightToggle({ night, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={night} aria-label="Night mode" className={`hz-toggle${night ? ' night' : ''}`} onClick={() => onChange(!night)}>
      <span className="hz-ico sun" aria-hidden="true">☀</span>
      <span className="hz-ico moon" aria-hidden="true">☾</span>
      <span className="hz-thumb" aria-hidden="true" />
    </button>
  );
}
