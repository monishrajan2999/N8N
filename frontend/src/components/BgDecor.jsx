/** Purely decorative background layer for the landing page. Sits behind content and ignores the pointer. */
export default function BgDecor() {
  return (
    <div className="bgd" aria-hidden="true">
      <span className="bgd-circle bgd-c1" />
      <span className="bgd-circle bgd-c2" />
      <span className="bgd-circle bgd-c3" />
      <span className="bgd-blob bgd-b1" />
      <span className="bgd-blob bgd-b2" />
      <span className="bgd-blob bgd-b3" />
      <span className="bgd-dots bgd-d1" />
      <span className="bgd-dots bgd-d2" />
      <span className="bgd-dots bgd-d3" />
      <span className="bgd-shape bgd-s1" />
      <span className="bgd-shape bgd-s2" />
      <span className="bgd-ring bgd-r1" />
      <svg className="bgd-lines bgd-l1" viewBox="0 0 600 400" fill="none">
        <path d="M0 320C120 220 220 380 340 260S520 120 600 160" stroke="currentColor" strokeWidth="1.5" />
        <path d="M0 360C140 260 240 400 360 300S540 170 600 200" stroke="currentColor" strokeWidth="1" />
      </svg>
      <svg className="bgd-lines bgd-l2" viewBox="0 0 600 400" fill="none">
        <path d="M600 60C480 160 380 20 260 140S80 300 0 260" stroke="currentColor" strokeWidth="1.5" />
        <path d="M600 100C470 200 370 60 250 180S70 330 0 300" stroke="currentColor" strokeWidth="1" />
      </svg>
    </div>
  );
}
