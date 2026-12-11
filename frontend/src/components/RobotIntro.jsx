import { useEffect, useRef, useState } from 'react';
import { loadSettings, subscribeSettings } from '../settings.js';

const SRC = '/videos/login-robot.mp4';
const SLOW = 1 / 0.55; // the clip file is already slowed and interpolated to 60 fps
const RATIO = 2; // clip is 2:1
// x position of the fingertips (fraction of the clip width) at each second of the original speed.
const TIP = [[0, 0.3], [0.5, 0.48], [1, 0.63], [1.5, 0.68], [2, 0.7], [2.5, 0.7], [3, 0.72], [3.6, 0.72]];

function tipAt(clipTime) {
  const t = clipTime / SLOW;
  if (t <= TIP[0][0]) return TIP[0][1];
  for (let i = 1; i < TIP.length; i += 1) {
    if (t <= TIP[i][0]) {
      const [t0, x0] = TIP[i - 1];
      const [t1, x1] = TIP[i];
      const p = (t - t0) / (t1 - t0);
      return x0 + (x1 - x0) * (p * p * (3 - 2 * p));
    }
  }
  return TIP[TIP.length - 1][1];
}

/**
 * Sign-in intro: a robotic hand carries the login card in from the left and keeps holding it.
 * `state` is 'off' (no clip, background off or reduced motion: card shows at once),
 * 'wait' (clip loading: card hidden), 'pull' (playing) or 'done' (hand rests on the card).
 */
export function useRobotIntro() {
  const [s, setS] = useState(loadSettings);
  const [clip, setClip] = useState(null); // null checking, true found, false none
  const [state, setState] = useState('wait');
  useEffect(() => subscribeSettings(() => setS(loadSettings())), []);
  const allowed = s.background !== 'off' && !s.reduceMotion;
  useEffect(() => {
    if (!allowed) return undefined;
    let live = true;
    fetch(SRC, { method: 'HEAD' })
      .then((r) => live && setClip(r.ok && (r.headers.get('content-type') || '').startsWith('video/')))
      .catch(() => live && setClip(false));
    return () => {
      live = false;
    };
  }, [allowed]);
  const active = allowed && clip !== false;
  // Safety net: never leave the card hidden if the clip cannot start.
  useEffect(() => {
    if (!active) return undefined;
    const t = setTimeout(() => setState((v) => (v === 'wait' ? 'done' : v)), 4000);
    return () => clearTimeout(t);
  }, [active]);
  return { active, clip: allowed && clip === true, state: active ? state : 'off', setState };
}

/** Plays the clip and moves the card so it always sits at the robot's fingertips. */
export function RobotBackdrop({ setState, cardRef }) {
  const vref = useRef(null);
  useEffect(() => {
    const v = vref.current;
    const box = v?.parentElement;
    const card = cardRef.current;
    if (!v || !card) return undefined;
    v.play().catch(() => setState('done'));

    // Layout is measured only when the size changes, never per frame.
    let vw = 0;
    let end = 0;
    const layout = () => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const vh = Math.max(H, W / RATIO);
      vw = vh * RATIO;
      end = tipAt(99);
      // The box carries the clip plus a seamless colour fill to its right, so no seam shows.
      box.style.width = `${vw * 3}px`;
      box.style.height = `${vh}px`;
      box.style.left = `${card.offsetLeft + 8 - end * vw}px`; // fingers tuck just under the card edge
      box.style.top = `${(H - vh) / 2}px`;
      v.style.width = `${vw}px`;
      v.style.height = `${vh}px`;
    };
    layout();
    window.addEventListener('resize', layout);
    const ro = new ResizeObserver(layout);
    ro.observe(card);

    // The video clock only ticks per video frame, so extend it with the wall clock for smooth motion.
    let raf = 0;
    let lastCt = -1;
    let lastWall = 0;
    let last = null;
    const frame = (now) => {
      let t;
      if (v.ended) t = 99;
      else {
        if (v.currentTime !== lastCt) {
          lastCt = v.currentTime;
          lastWall = now;
        }
        t = v.paused ? lastCt : lastCt + Math.min(0.05, (now - lastWall) / 1000);
      }
      const tx = Math.round((tipAt(t) - end) * vw * 10) / 10;
      if (tx !== last) {
        last = tx;
        card.style.transform = `translate3d(${tx}px,0,0)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', layout);
      ro.disconnect();
      card.style.transform = '';
    };
  }, [setState, cardRef]);
  return (
    <div className="bg-layer robot-layer" aria-hidden="true">
      <div className="robot-box">
      <video
        ref={vref}
        className="robot-video"
        src={SRC}
        muted
        playsInline
        preload="auto"
        onPlaying={() => setState((v) => (v === 'wait' ? 'pull' : v))}
        onEnded={() => setState('done')}
      />
      </div>
    </div>
  );
}
