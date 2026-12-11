import { useEffect, useState } from 'react';
import HeroBackground from './HeroBackground.jsx';

// The server answers unknown paths with index.html, so a clip only counts if it is really a video.
function useClip(src) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let live = true;
    setOk(false);
    if (!src) return undefined;
    fetch(src, { method: 'HEAD' })
      .then((r) => live && setOk(r.ok && (r.headers.get('content-type') || '').startsWith('video/')))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [src]);
  return ok;
}

/** Background of a department header: its own clip when present, else a moving pattern of its symbols. */
export default function DeptBanner({ dept }) {
  const clip = useClip(dept.video);
  if (clip) return <HeroBackground src={dept.video} />;
  return (
    <div className={`bg-layer dept-art art-${dept.id}`} aria-hidden="true">
      <span className="art-glow a" />
      <span className="art-glow b" />
      <span className="art-pattern" />
    </div>
  );
}
