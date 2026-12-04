/** Flat illustrations for the two domains. Pure SVG: no image files, works offline. */
const Y = '#facc15';
const Y2 = '#fde047';
const INK = '#1f2937';
const SOFT = '#f3f4f6';

function Healthcare() {
  return (
    <svg viewBox="0 0 320 200" role="img" aria-label="Hospital building with a heartbeat line" className="domain-art">
      <rect x="0" y="0" width="320" height="200" fill="#fffbe6" />
      <circle cx="262" cy="46" r="26" fill={Y2} opacity="0.7" />
      <rect x="70" y="58" width="130" height="122" rx="6" fill="#fff" stroke={INK} strokeWidth="3" />
      <rect x="40" y="96" width="40" height="84" rx="4" fill={SOFT} stroke={INK} strokeWidth="3" />
      <rect x="190" y="96" width="50" height="84" rx="4" fill={SOFT} stroke={INK} strokeWidth="3" />
      <rect x="115" y="130" width="40" height="50" rx="3" fill={Y} stroke={INK} strokeWidth="3" />
      <rect x="112" y="72" width="46" height="46" rx="8" fill={Y} stroke={INK} strokeWidth="3" />
      <path d="M135 80v30M120 95h30" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <g fill={SOFT} stroke={INK} strokeWidth="2.5">
        <rect x="50" y="108" width="14" height="14" rx="2" />
        <rect x="50" y="132" width="14" height="14" rx="2" />
        <rect x="205" y="108" width="14" height="14" rx="2" />
        <rect x="205" y="132" width="14" height="14" rx="2" />
        <rect x="80" y="72" width="22" height="14" rx="2" />
        <rect x="170" y="72" width="22" height="14" rx="2" />
      </g>
      <path d="M0 180h320" stroke={INK} strokeWidth="3" />
      <path d="M232 62h20l8-14 12 32 10-18h22" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Education() {
  return (
    <svg viewBox="0 0 320 200" role="img" aria-label="Graduation cap on a stack of books" className="domain-art">
      <rect x="0" y="0" width="320" height="200" fill="#fffbe6" />
      <circle cx="58" cy="48" r="26" fill={Y2} opacity="0.7" />
      <rect x="70" y="140" width="180" height="26" rx="4" fill="#fff" stroke={INK} strokeWidth="3" />
      <rect x="82" y="114" width="156" height="26" rx="4" fill={Y} stroke={INK} strokeWidth="3" />
      <rect x="94" y="88" width="132" height="26" rx="4" fill="#fff" stroke={INK} strokeWidth="3" />
      <path d="M96 153h32M108 127h32M120 101h32" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M160 28 88 58l72 30 72-30z" fill={INK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M118 74v22c0 8 18 16 42 16s42-8 42-16V74l-42 17z" fill="#374151" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M232 58v34" stroke={Y} strokeWidth="4" strokeLinecap="round" />
      <circle cx="232" cy="98" r="6" fill={Y} stroke={INK} strokeWidth="2.5" />
      <path d="M0 166h320" stroke={INK} strokeWidth="3" />
      <path d="M262 70l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill={Y} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export default function DomainArt({ domain }) {
  return domain === 'Education' ? <Education /> : <Healthcare />;
}
