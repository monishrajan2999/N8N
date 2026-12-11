import { useEffect, useRef, useState } from 'react';

const reduced = () => document.documentElement.dataset.motion === 'reduced' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Types each phrase, pauses, deletes it, then moves to the next. */
export function Typewriter({ phrases, speed = 70, hold = 1600 }) {
  const [text, setText] = useState(() => (reduced() ? phrases[0] : ''));
  useEffect(() => {
    if (reduced()) return undefined;
    let i = 0;
    let n = 0;
    let del = false;
    let t;
    const tick = () => {
      const word = phrases[i % phrases.length];
      n += del ? -1 : 1;
      setText(word.slice(0, n));
      let wait = del ? speed / 2 : speed;
      if (!del && n === word.length) {
        del = true;
        wait = hold;
      } else if (del && n === 0) {
        del = false;
        i += 1;
        wait = 350;
      }
      t = setTimeout(tick, wait);
    };
    t = setTimeout(tick, 400);
    return () => clearTimeout(t);
  }, [phrases, speed, hold]);
  return (
    <span className="typewriter" aria-label={phrases.join(', ')}>
      <span aria-hidden="true">{text}</span>
      <span className="caret" aria-hidden="true" />
    </span>
  );
}

/** Fades and slides children up the first time they scroll into view. */
export function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced() || !('IntersectionObserver' in window)) {
      setShown(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal${shown ? ' in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  );
}

/** Counts up to `value` when scrolled into view. */
export function CountUp({ value, duration = 1400 }) {
  const ref = useRef(null);
  const target = Number(value);
  const valid = Number.isFinite(target);
  const [n, setN] = useState(valid && reduced() ? target : 0);
  useEffect(() => {
    if (!valid) return undefined;
    if (reduced() || !('IntersectionObserver' in window)) {
      setN(target);
      return undefined;
    }
    let raf;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - start) / duration);
        setN(Math.round(target * (1 - (1 - p) ** 3)));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    });
    if (ref.current) io.observe(ref.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [target, valid, duration]);
  return <span ref={ref}>{valid ? n : value}</span>;
}

/** FAQ list: one open at a time, smooth height. */
export function Accordion({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="accordion-list">
      {items.map(([q, a], i) => (
        <div key={q} className={`acc${open === i ? ' open' : ''}`}>
          <button type="button" className="acc-head" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
            {q}
            <span className="acc-plus" aria-hidden="true" />
          </button>
          <div className="acc-body">
            <p>{a}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
