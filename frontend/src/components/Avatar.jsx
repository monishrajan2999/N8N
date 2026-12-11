import { useEffect, useState } from 'react';

const hue = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

/** Round profile picture. Without a photo it shows the initial on a colour taken from the username, so people look different at a glance. */
export default function Avatar({ user, name, profile, size = 34, className = '' }) {
  const [broken, setBroken] = useState(false);
  const v = profile?.avatarVersion ?? 0;
  useEffect(() => setBroken(false), [v, profile?.hasAvatar]);
  const label = (name || user || '?').trim();
  const h = hue(user || label);
  const style = { width: size, height: size, fontSize: size * 0.42 };
  if (profile?.hasAvatar && !broken) {
    return <img className={`avatar avatar-img ${className}`} style={style} src={`/api/account/avatar?v=${v}`} alt={label} onError={() => setBroken(true)} />;
  }
  return (
    <span className={`avatar ${className}`} style={{ ...style, background: `linear-gradient(135deg, hsl(${h} 70% 48%), hsl(${(h + 50) % 360} 75% 58%))`, color: '#fff' }} aria-hidden="true">
      {label.slice(0, 1).toUpperCase()}
    </span>
  );
}
