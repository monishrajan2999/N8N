import { useId } from 'react';

/** Portal mark: a blue civic building (pediment, columns, base) on a soft tile, tilted slightly. */
export default function Logo({ size = 32 }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="logo">
      <defs>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d9e6fa" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#62a8ff" />
          <stop offset="1" stopColor="#2f78e0" />
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width="39" height="39" rx="10" fill={`url(#${id}t)`} stroke="#c7d8f2" />
      <g transform="translate(20 20) scale(1.1) translate(-20 -20.5)">
        <polygon points="5.5,15.5 20,6 34.5,15.5" fill={`url(#${id}b)`} />
        <polygon points="9.5,15 20,8.2 30.5,15" fill="#7ab8ff" opacity="0.55" />
        <rect x="7" y="15.5" width="26" height="3.2" rx="1" fill="#2f78e0" />
        {[10, 18, 26].map((x) => (
          <g key={x}>
            <rect x={x} y="19.5" width="4.6" height="10" rx="1.4" fill={`url(#${id}b)`} />
            <rect x={x + 0.9} y="19.5" width="1.2" height="10" rx="0.6" fill="#a9d1ff" opacity="0.7" />
            <rect x={x - 0.6} y="28.6" width="5.8" height="1.8" rx="0.6" fill="#2f78e0" />
          </g>
        ))}
        <rect x="5" y="30.8" width="30" height="3.4" rx="1" fill="#2f78e0" />
        <rect x="3.5" y="34" width="33" height="2.2" rx="0.8" fill="#4a90ec" />
      </g>
    </svg>
  );
}
