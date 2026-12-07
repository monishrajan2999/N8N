import { useEffect, useState } from 'react';
import Logo from './Logo.jsx';

/** Section links. `ids` are the page sections that count as "in" each link (first one is the scroll target). */
const LINKS = [
  { label: 'Domains', ids: ['solutions', 'domains'] },
  { label: 'How it works', ids: ['how'] },
  { label: 'FAQ', ids: ['faq'] },
];

/** Tracks which section sits in the middle band of the viewport. */
function useActiveSection() {
  const [active, setActive] = useState(null);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined;
    const els = LINKS.flatMap((l) => l.ids).map((id) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(e.target.id);
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    els.forEach((el) => io.observe(el));
    // Above the first section (hero) nothing is active.
    const onTop = () => window.scrollY < 200 && setActive(null);
    window.addEventListener('scroll', onTop, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onTop);
    };
  }, []);
  return active;
}

/** Sticky landing navbar: glass effect once scrolled, active-section underline, hamburger menu on mobile. */
export default function LandingNav({ appName, onSignIn }) {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const active = useActiveSection();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menu) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu]);

  const links = LINKS.map((l) => (
    <a
      key={l.label}
      href={`#${l.ids[0]}`}
      className={l.ids.includes(active) ? 'on' : undefined}
      aria-current={l.ids.includes(active) ? 'location' : undefined}
      onClick={() => setMenu(false)}
    >
      {l.label}
    </a>
  ));

  const signIn = (
    <button
      type="button"
      className="ln-signin"
      onClick={() => {
        setMenu(false);
        onSignIn();
      }}
    >
      Sign in
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  );

  return (
    <header className={`ln ${scrolled ? 'scrolled' : ''} ${menu ? 'menu-open' : ''}`}>
      <div className="ln-inner">
        <a href="#top" className="ln-brand" onClick={() => setMenu(false)}>
          <Logo size={30} /> {appName}
        </a>
        <nav className="ln-links" aria-label="Sections">
          {links}
        </nav>
        <div className="ln-cta">{signIn}</div>
        <button
          type="button"
          className="ln-burger"
          aria-label={menu ? 'Close menu' : 'Open menu'}
          aria-expanded={menu}
          aria-controls="ln-menu"
          onClick={() => setMenu(!menu)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
      <div id="ln-menu" className="ln-menu" hidden={!menu}>
        <nav aria-label="Sections">{links}</nav>
        {signIn}
      </div>
    </header>
  );
}
