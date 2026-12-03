export default function Logo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="logo">
      <rect width="32" height="32" rx="8" fill="var(--brand)" />
      <g stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round">
        <path d="M10 11h5.5a3.5 3.5 0 0 1 3.5 3.5V17a3.5 3.5 0 0 0 3.5 3.5" />
        <path d="M10 21h4" />
      </g>
      <g fill="#fff">
        <circle cx="8" cy="11" r="2.6" />
        <circle cx="8" cy="21" r="2.6" />
        <circle cx="24" cy="20.5" r="2.6" />
      </g>
    </svg>
  );
}
