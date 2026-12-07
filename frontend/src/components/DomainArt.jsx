/**
 * Minimal domain illustrations. Pure SVG (no image files, nothing fetched), transparent background.
 * HeroArt stacks both and cross-fades, so switching domain never changes the box size.
 */

function Healthcare() {
  const T = '#8064c8';
  const D = '#8064c8';
  return (
    <svg viewBox="0 0 360 200" role="img" aria-label="Stethoscope, heart and medical cross" className="domain-art">
      <circle cx="238" cy="104" r="88" fill="#f3f0fa" />
      <circle cx="300" cy="40" r="20" fill="#e4dcf5" />
      <circle cx="170" cy="168" r="10" fill="#e4dcf5" />
      {/* medical cross */}
      <rect x="56" y="36" width="46" height="46" rx="12" fill="#fff" stroke="#e4dcf5" strokeWidth="2" />
      <path d="M79 47v24M67 59h24" stroke={T} strokeWidth="6" strokeLinecap="round" />
      {/* heart with pulse */}
      <path d="M238 156c-30-20-52-40-52-62 0-16 12-28 27-28 10 0 19 5 25 14 6-9 15-14 25-14 15 0 27 12 27 28 0 22-22 42-52 62z" fill={T} />
      <path d="M196 102h22l9-18 14 38 11-20h20" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      {/* stethoscope */}
      <path d="M296 70v34a24 24 0 0 1-48 0" fill="none" stroke={D} strokeWidth="5" strokeLinecap="round" />
      <path d="M296 70c0-8 6-12 12-12M296 70c0-8-6-12-12-12" fill="none" stroke={D} strokeWidth="5" strokeLinecap="round" />
      <circle cx="308" cy="58" r="4" fill={D} />
      <circle cx="284" cy="58" r="4" fill={D} />
      <circle cx="248" cy="132" r="9" fill="#fff" stroke={D} strokeWidth="5" />
    </svg>
  );
}

function Education() {
  const B = '#8064c8';
  const D = '#8064c8';
  return (
    <svg viewBox="0 0 360 200" role="img" aria-label="Open book, graduation cap and pencil" className="domain-art">
      <circle cx="238" cy="106" r="88" fill="#F3EEE4" />
      <circle cx="304" cy="44" r="20" fill="#f3f0fa" />
      <circle cx="168" cy="166" r="10" fill="#f3f0fa" />
      {/* open book */}
      <path d="M238 168c-20-12-52-14-80-8V94c28-6 60-4 80 8z" fill="#fff" stroke={B} strokeWidth="4" strokeLinejoin="round" />
      <path d="M238 168c20-12 52-14 80-8V94c-28-6-60-4-80 8z" fill="#f3f0fa" stroke={B} strokeWidth="4" strokeLinejoin="round" />
      <path d="M238 102v66" stroke={B} strokeWidth="4" />
      <path d="M174 112c16-3 34-2 50 4M174 130c16-3 34-2 50 4M252 116c16-6 34-7 50-4M252 134c16-6 34-7 50-4" fill="none" stroke="#ebe5f7" strokeWidth="4" strokeLinecap="round" />
      {/* graduation cap */}
      <path d="M238 34l-56 22 56 22 56-22z" fill={D} stroke={D} strokeWidth="3" strokeLinejoin="round" />
      <path d="M204 68v16c0 6 14 12 34 12s34-6 34-12V68l-34 14z" fill={B} stroke={D} strokeWidth="3" strokeLinejoin="round" />
      <path d="M294 56v26" stroke="#ebe5f7" strokeWidth="4" strokeLinecap="round" />
      <circle cx="294" cy="86" r="5" fill="#ebe5f7" />
      {/* pencil */}
      <g transform="rotate(-38 92 100)">
        <rect x="64" y="86" width="64" height="16" rx="3" fill="#fff" stroke={B} strokeWidth="4" />
        <path d="M64 86l-16 8 16 8z" fill="#ebe5f7" stroke={B} strokeWidth="4" strokeLinejoin="round" />
        <path d="M112 86v16" stroke={B} strokeWidth="4" />
      </g>
    </svg>
  );
}

function Manufacturing() {
  const A = '#8064c8';
  const D = '#8064c8';
  return (
    <svg viewBox="0 0 360 200" role="img" aria-label="Factory with gear and conveyor" className="domain-art">
      <circle cx="238" cy="106" r="88" fill="#F6EFE2" />
      <circle cx="304" cy="42" r="20" fill="#f3f0fa" />
      <circle cx="168" cy="168" r="10" fill="#f3f0fa" />
      {/* factory */}
      <path d="M170 164V100l36 22v-22l36 22v-22l36 22V70h30v94z" fill="#fff" stroke={D} strokeWidth="4" strokeLinejoin="round" />
      <rect x="270" y="46" width="24" height="26" rx="3" fill="#f3f0fa" stroke={D} strokeWidth="4" />
      <path d="M278 36c0-8 8-8 8-16" fill="none" stroke="#ebe5f7" strokeWidth="4" strokeLinecap="round" />
      <path d="M190 140h10M214 140h10M238 140h10M262 140h10M286 140h10" stroke="#ebe5f7" strokeWidth="6" strokeLinecap="round" />
      {/* gear */}
      <g transform="translate(112 86)">
        <circle r="30" fill={A} />
        <circle r="12" fill="#fff" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <rect key={a} x="-7" y="-42" width="14" height="14" rx="3" fill={A} transform={`rotate(${a})`} />
        ))}
      </g>
      {/* conveyor */}
      <rect x="64" y="150" width="130" height="14" rx="7" fill="#fff" stroke={D} strokeWidth="4" />
      <rect x="86" y="130" width="22" height="20" rx="3" fill="#f3f0fa" stroke={D} strokeWidth="3" />
      <rect x="132" y="130" width="22" height="20" rx="3" fill="#f3f0fa" stroke={D} strokeWidth="3" />
    </svg>
  );
}

const ART = { Healthcare, Education, Manufacturing };

/** One illustration. */
export default function DomainArt({ domain }) {
  const Art = ART[domain] ?? Healthcare;
  return <Art />;
}

/** Fixed-size box with both illustrations; the active one fades in. */
export function HeroArt({ domain }) {
  return (
    <div className="hero-art" aria-hidden={false}>
      {Object.keys(ART).map((d) => (
        <div key={d} className={`hero-art-layer ${d === domain ? 'on' : ''}`} aria-hidden={d !== domain}>
          <DomainArt domain={d} />
        </div>
      ))}
    </div>
  );
}
