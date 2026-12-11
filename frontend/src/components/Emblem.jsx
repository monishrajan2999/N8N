import { useId } from 'react';

// Hand-drawn 32x32 glyphs, one per department. Strokes only, so they sit on any tile colour.
const GLYPHS = {
  education: (
    <>
      <path d="M16 7 3.5 13 16 19l12.5-6z" />
      <path d="M9 16.2v4.6c0 1.6 3.1 3.2 7 3.2s7-1.6 7-3.2v-4.6" />
      <path d="M28.5 13v6" />
    </>
  ),
  healthcare: (
    <>
      <path d="M16 27C7 20.5 4 16.5 4 12.2A6.2 6.2 0 0 1 16 10a6.2 6.2 0 0 1 12 2.2C28 16.5 25 20.5 16 27z" />
      <path d="M7 16h5l2-4 3.5 8 2.2-4H25" />
    </>
  ),
  manufacturing: (
    <>
      <circle cx="16" cy="16" r="4.2" />
      <path d="M16 4v4M16 24v4M4 16h4M24 16h4M7.5 7.5l2.8 2.8M21.7 21.7l2.8 2.8M24.5 7.5l-2.8 2.8M10.3 21.7l-2.8 2.8" />
    </>
  ),
  revenue: (
    <>
      <rect x="3.5" y="9" width="25" height="14" rx="2.5" />
      <circle cx="16" cy="16" r="3.4" />
      <path d="M8 13v6M24 13v6" />
    </>
  ),
  transport: (
    <>
      <rect x="4.5" y="8" width="23" height="14" rx="3" />
      <path d="M4.5 15h23M10 8v7M22 8v7" />
      <circle cx="10.5" cy="25" r="2" />
      <circle cx="21.5" cy="25" r="2" />
    </>
  ),
  agriculture: (
    <>
      <path d="M16 28V13" />
      <path d="M16 17c0-5-3.5-8-9-8 0 5 3.5 8 9 8z" />
      <path d="M16 13c0-4 2.8-6.5 8.5-6.5 0 4.2-3 6.5-8.5 6.5z" />
    </>
  ),
  welfare: (
    <>
      <circle cx="11" cy="11" r="3.6" />
      <circle cx="22.5" cy="12.5" r="2.8" />
      <path d="M4 25c.6-4.6 3.4-7 7-7s6.4 2.4 7 7M19 20.6c.9-1.2 2.1-1.8 3.6-1.8 2.8 0 4.7 1.9 5.4 5.2" />
    </>
  ),
};
// Service-level glyphs for the manufacturing cards.
GLYPHS.defect = (
  <>
    <path d="M16 5 3.5 26h25z" />
    <path d="M16 13v6M16 22.6h.01" />
  </>
);
GLYPHS.stock = (
  <>
    <path d="M16 4 4.5 9.5v13L16 28l11.5-5.5v-13z" />
    <path d="M4.5 9.5 16 15l11.5-5.5M16 15v13M10.2 6.8l11.6 5.5" />
  </>
);
GLYPHS.repeat = (
  <>
    <path d="M5 14a9 9 0 0 1 15-6l3 3M23 5v6h-6" />
    <path d="M27 18a9 9 0 0 1-15 6l-3-3M9 27v-6h6" />
  </>
);
GLYPHS.followup = (
  <>
    <path d="M10 6h12v4H10z" />
    <path d="M10 8H8a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-2" />
    <path d="m11 19 3.5 3.5L21 15.5" />
  </>
);
GLYPHS.stockcheck = (
  <>
    <path d="m4 8 2 2 3-3.5M4 16l2 2 3-3.5M4 24l2 2 3-3.5" />
    <path d="M13 8.5h14M13 16.5h14M13 24.5h14" />
  </>
);
GLYPHS.downtime = (
  <>
    <circle cx="16" cy="17" r="10" />
    <path d="M16 11v6l4 2.5M12 4h8" />
    <path d="M7 27 25 7" />
  </>
);

// Healthcare services
GLYPHS.blooddonor = (
  <>
    <path d="M16 4S7 14 7 20a9 9 0 0 0 18 0c0-6-9-16-9-16z" />
    <path d="M16 17v6M13 20h6" />
  </>
);
GLYPHS.bloodrequest = (
  <>
    <path d="M16 4S7 14 7 20a9 9 0 0 0 18 0c0-6-9-16-9-16z" />
    <path d="M16 16v5M16 24h.01" />
  </>
);
GLYPHS.appointment = (
  <>
    <path d="M5 8h22v19H5zM5 14h22M11 5v6M21 5v6" />
    <path d="m12 21 3 3 6-6" />
  </>
);
GLYPHS.syringe = (
  <>
    <path d="m21 5 6 6M24 8 10 22l-1 5 5-1 14-14M14 18l4 4M5 27l4-4" />
  </>
);
GLYPHS.shield = (
  <>
    <path d="m16 4 10 4v8c0 6-4 10-10 12C10 26 6 22 6 16V8z" />
    <path d="m11.5 16 3.5 3.5 6-6.5" />
  </>
);
GLYPHS.badge = (
  <>
    <path d="M6 8h20v19H6zM12 5h8v5h-8z" />
    <circle cx="16" cy="17" r="3" />
    <path d="M10.5 24c1-3 3-4 5.5-4s4.500 1 5.500 4" />
  </>
);
GLYPHS.clock = (
  <>
    <circle cx="16" cy="16" r="11" />
    <path d="M16 10v6l4 3" />
  </>
);
// Education services
GLYPHS.fee = (
  <>
    <path d="M4 9h22a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4zM4 9l16-4v4M22 18h4" />
  </>
);
GLYPHS.attendance = (
  <>
    <path d="M10 5h12v4H10z" />
    <path d="M10 7H7v21h18V7h-3M11 16l2.500 2.500L18 14M11 23h10" />
  </>
);
GLYPHS.script = (
  <>
    <path d="M8 4h12l6 6v18H8zM20 4v6h6" />
    <path d="m12 19 3 3 6-6.500" />
  </>
);
GLYPHS.briefcase = (
  <>
    <path d="M5 10h22v16H5zM12 10V6h8v4M5 17h22M14 17v3h4v-3" />
  </>
);
GLYPHS.ticket = (
  <>
    <path d="M4 9h24v5a3 3 0 0 0 0 6v5H4v-5a3 3 0 0 0 0-6z" />
    <path d="M20 9v3M20 15v2M20 20v5" />
  </>
);

GLYPHS.megaphone = (
  <>
    <path d="M5 13v6h4l10 6V7L9 13zM9 19l2 7h3l-1.500-6.200M24 12a5 5 0 0 1 0 8" />
  </>
);
GLYPHS.trash = (
  <>
    <path d="M6 9h20M12 9V5h8v4M8 9l1.500 18h13L24 9M13 14v8M19 14v8" />
  </>
);
GLYPHS.bulb = (
  <>
    <path d="M16 4a8 8 0 0 0-5 14.200c1.200 1 2 2.300 2 3.800h6c0-1.500.800-2.800 2-3.800A8 8 0 0 0 16 4zM13 26h6M14 29h4" />
  </>
);
GLYPHS.drop = (
  <>
    <path d="M16 4s-9 10-9 16a9 9 0 0 0 18 0c0-6-9-16-9-16zM12 21a4 4 0 0 0 4 4" />
  </>
);

/** The bare symbol in the current text colour, for use on any background. */
export function Glyph({ id, size = 34, stroke = 2 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {GLYPHS[id] || FALLBACK}
    </svg>
  );
}

const FALLBACK = (
  <>
    <path d="M7 11h8a3 3 0 0 1 3 3v4a3 3 0 0 0 3 3h4" />
    <circle cx="7" cy="11" r="2.2" />
    <circle cx="25" cy="21" r="2.2" />
  </>
);

/** Gradient tile with the department's symbol. `accent` is the department colour. */
export default function Emblem({ id, glyph, accent = '#7c3aed', size = 44 }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className="emblem" role="img" aria-label={`${id} symbol`}>
      <defs>
        <linearGradient id={`${uid}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={accent} />
          <stop offset="1" stopColor={accent} stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${uid}g)`} />
      <rect width="32" height="32" rx="9" fill="none" stroke="#fff" strokeOpacity="0.25" />
      <g transform="translate(4 4) scale(0.75)" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {GLYPHS[glyph] || GLYPHS[id] || FALLBACK}
      </g>
    </svg>
  );
}
