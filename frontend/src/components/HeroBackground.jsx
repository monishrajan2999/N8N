import { useEffect, useRef, useState } from 'react';
import { loadSettings, subscribeSettings } from '../settings.js';

const PLAYLIST_URL = '/videos/playlist.json'; // e.g. ["education.mp4", "healthcare.mp4", "manufacturing.mp4"]
const SINGLE_URL = '/hero.mp4';

function useSettings() {
  const [s, setS] = useState(loadSettings);
  useEffect(() => subscribeSettings(() => setS(loadSettings())), []);
  return s;
}

// Videos are used only if you really added them. The server falls back to index.html for unknown
// paths, so every check looks at the content type. Order of preference: /videos/playlist.json
// (a list of file names inside /videos), then /hero.mp4.
function useVideos(enabled) {
  const [list, setList] = useState([]);
  useEffect(() => {
    if (!enabled) return undefined;
    let live = true;
    (async () => {
      try {
        const r = await fetch(PLAYLIST_URL);
        if ((r.headers.get('content-type') || '').includes('json')) {
          const names = await r.json();
          if (live && Array.isArray(names) && names.length) {
            setList(names.filter((n) => typeof n === 'string' && /^[\w.-]+\.(mp4|webm)$/i.test(n)).map((n) => '/videos/' + n));
            return;
          }
        }
      } catch {
        /* try the single file */
      }
      try {
        const r = await fetch(SINGLE_URL, { method: 'HEAD' });
        if (live && r.ok && (r.headers.get('content-type') || '').startsWith('video/')) setList([SINGLE_URL]);
      } catch {
        /* no video */
      }
    })();
    return () => {
      live = false;
    };
  }, [enabled]);
  return list;
}

function VideoLoop({ sources, animate }) {
  const [i, setI] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    if (v && animate) v.play().catch(() => {});
  }, [i, animate]);
  return (
    <div className="bg-layer" aria-hidden="true">
      <video
        key={sources[i]}
        ref={ref}
        className="bg-video"
        src={sources[i]}
        autoPlay={animate}
        muted
        playsInline
        loop={sources.length === 1}
        onEnded={() => setI((n) => (n + 1) % sources.length)}
        onPause={(e) => {
          // Never let the backdrop freeze: resume unless the tab is hidden or motion is reduced.
          if (animate && !document.hidden && !e.currentTarget.ended) e.currentTarget.play().catch(() => {});
        }}
        preload="auto"
        disablePictureInPicture
      />
      <div className="bg-shade" />
    </div>
  );
}

/** Animated neural-network backdrop: drifting nodes that link up when they come close. */
function NeuralCanvas({ animate }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    let raf = 0;
    let nodes = [];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const r = canvas.parentElement.getBoundingClientRect();
      w = Math.max(1, r.width);
      h = Math.max(1, r.height);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, Math.max(28, (w * h) / 14000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: 1.2 + Math.random() * 1.8,
        hue: 165 + Math.random() * 60,
      }));
    };

    const LINK = 130;
    const draw = (t) => {
      ctx.clearRect(0, 0, w, h);
      for (const n of nodes) {
        if (animate) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            ctx.strokeStyle = `hsla(${(a.hue + b.hue) / 2}, 85%, 70%, ${(1 - d / LINK) * 0.45})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      for (const n of nodes) {
        const pulse = animate ? 0.65 + 0.35 * Math.sin(t / 700 + n.x) : 0.8;
        ctx.fillStyle = `hsla(${n.hue}, 90%, 75%, ${pulse})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (animate) raf = requestAnimationFrame(draw);
    };

    resize();
    draw(0);
    const ro = new ResizeObserver(() => {
      resize();
      if (!animate) draw(0);
    });
    ro.observe(canvas.parentElement);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [animate]);
  return <canvas ref={ref} className="bg-canvas" aria-hidden="true" />;
}

/**
 * Animated backdrop for the home and sign-in pages. Put it as the first child of a
 * position:relative container. Honours Settings: off, style, and reduce motion.
 */
export default function HeroBackground({ src }) {
  const s = useSettings();
  const wantVideo = s.background === 'on' && s.backgroundStyle === 'video';
  const videos = useVideos(wantVideo);
  const animate = !s.reduceMotion;
  if (s.background === 'off') return null;
  // A department can bring its own clip (e.g. students reading for Education).
  if (src) return <VideoLoop sources={[src]} animate={animate} />;

  if (wantVideo && videos.length) return <VideoLoop sources={videos} animate={animate} />;
  return (
    <div className="bg-layer" aria-hidden="true">
      <div className={`bg-aurora ${animate ? 'moving' : ''}`} />
      {s.backgroundStyle !== 'aurora' && <NeuralCanvas animate={animate} />}
    </div>
  );
}
