import { useMemo } from 'react';

const WORD = { started: 'started', completed: 'finished', failed: 'failed' };

/**
 * Scrolling headline strip. Items are real: announcements set by the admin (APP_NEWS) plus the
 * latest workflow activity from the server. Nothing here is invented.
 */
export default function NewsTicker({ news = [], recent = [] }) {
  const items = useMemo(() => {
    const live = recent.slice(0, 8).map((e) => `${e.systemName} ${WORD[e.status] ?? e.status} at ${new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    const all = [...news, ...live];
    return all.length ? all : ['Welcome. Pick a department to get started.'];
  }, [news, recent]);
  // Repeat the list so the loop is seamless.
  const loop = [...items, ...items];
  const seconds = Math.max(20, items.join('').length / 6);
  return (
    <div className="ticker" role="marquee" aria-label="Latest updates">
      <span className="ticker-tag"><i className="ticker-dot" aria-hidden="true" />Live news</span>
      <div className="ticker-view">
        <div className="ticker-track" style={{ animationDuration: `${seconds}s` }}>
          {loop.map((t, i) => (
            <span key={i} className="ticker-item">
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
