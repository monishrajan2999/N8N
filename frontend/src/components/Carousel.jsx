import { useEffect, useRef } from 'react';
import Icon from './Icon.jsx';

/** Horizontal snap carousel with arrow buttons and gentle auto-advance (paused on hover). */
export default function Carousel({ children, label }) {
  const track = useRef(null);
  const paused = useRef(false);

  const go = (dir) => {
    const el = track.current;
    if (!el) return;
    const card = el.firstElementChild;
    const step = (card ? card.getBoundingClientRect().width : 300) + 16;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    if (dir > 0 && end) el.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir < 0 && el.scrollLeft <= 4) el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
    else el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  useEffect(() => {
    if (document.documentElement.dataset.motion === 'reduced') return undefined;
    const t = setInterval(() => {
      if (!paused.current) go(1);
    }, 4500);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="carousel" role="region" aria-label={label} onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)}>
      <button type="button" className="car-btn prev" onClick={() => go(-1)} aria-label="Previous">
        <Icon name="arrowRight" size={18} />
      </button>
      <div className="car-track" ref={track}>
        {children}
      </div>
      <button type="button" className="car-btn next" onClick={() => go(1)} aria-label="Next">
        <Icon name="arrowRight" size={18} />
      </button>
    </div>
  );
}
