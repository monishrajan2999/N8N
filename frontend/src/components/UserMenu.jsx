import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';

/** Avatar button; click opens a menu with the name, profile link and sign out. */
export default function UserMenu({ user, name, profile, onLogout }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const off = (e) => !box.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', off);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="tt-more tt-user" ref={box}>
      <button type="button" className="tt-avatar" onClick={() => setOpen(!open)} aria-label="Account menu" aria-expanded={open}>
        <Avatar user={user} name={name} profile={profile} size={36} />
      </button>
      {open && (
        <div className="tt-pop tt-menu">
          <div className="tt-who"><Avatar user={user} name={name} profile={profile} size={40} /><b>{name}</b></div>
          <Link to="/account" className="tt-row" onClick={() => setOpen(false)}><Icon name="user" size={16} /> My profile</Link>
          <button type="button" className="tt-row" onClick={onLogout}><Icon name="logout" size={16} /> Sign out</button>
        </div>
      )}
    </div>
  );
}
