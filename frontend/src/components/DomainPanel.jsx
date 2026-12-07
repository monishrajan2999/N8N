import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import DomainArt from './DomainArt.jsx';

/** Adds .in to the element once it scrolls into view (and keeps it). */
export function useInView(threshold = 0.3) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) {
      el.classList.add('in');
      return undefined;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add('in');
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return ref;
}

/** One scroll-revealed domain panel. `chips` overrides the tag list; `footer` adds an action below it. */
export default function DomainPanel({ d, index, chips, footer }) {
  const ref = useInView(0.3);
  const tags = chips ?? d.items.map((label) => ({ label }));
  return (
    <article ref={ref} id={`domain-${d.name.toLowerCase()}`} data-domain={d.name} className={index % 2 ? 'dpanel flip' : 'dpanel'}>
      <div className="dpanel-art">
        <span className="dpanel-num">{String(index + 1).padStart(2, '0')}</span>
        <DomainArt domain={d.name} />
      </div>
      <div className="dpanel-body">
        <p className="lp-eyebrow">{d.name}</p>
        <h2>{d.text}</h2>
        <p className="dpanel-about">{d.about}</p>
        <dl className="dpanel-meta">
          <div><dt>Used by</dt><dd>{d.users}</dd></div>
          <div><dt>Result</dt><dd>{d.result}</dd></div>
        </dl>
        <ul className="dpanel-chips">
          {tags.map((t, n) => (
            <li key={t.label} style={{ '--n': n }}>{t.to ? <Link to={t.to}>{t.label}</Link> : t.label}</li>
          ))}
        </ul>
        {footer}
      </div>
    </article>
  );
}
