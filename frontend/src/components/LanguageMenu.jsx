import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { getLang, setLang } from '../translator.js';

const LANGS = [['en', 'English'], ['ta', 'தமிழ்'], ['hi', 'हिन्दी'], ['te', 'తెలుగు'], ['ml', 'മലയാളം']];

/**
 * Language picker: translates the whole page through the portal's own /api/translate.
 * With `icon`, only a globe button shows; clicking it opens the language list.
 */
export default function LanguageMenu({ icon = false }) {
  const [lang, setL] = useState(getLang);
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
  const change = (code) => {
    setL(code);
    setLang(code);
  };
  if (icon) {
    return (
      <div className="tt-more cg-lang" ref={box}>
        <button type="button" className="cg-theme" onClick={() => setOpen(!open)} aria-label="Language" aria-expanded={open} title="Language">
          <Icon name="globe" size={19} />
        </button>
        {open && (
          <div className="tt-pop tt-langs notranslate" role="listbox" aria-label="Language">
            {LANGS.map(([c, n]) => (
              <button key={c} type="button" role="option" aria-selected={lang === c} className={lang === c ? 'on' : ''} onClick={() => { change(c); setOpen(false); }}>{n}</button>
            ))}
          </div>
        )}
      </div>
    );
  }
  return (
    <label className="lang-menu notranslate" title="Language">
      <Icon name="globe" size={16} />
      <select value={lang} onChange={(e) => change(e.target.value)} aria-label="Language">
        {LANGS.map(([c, n]) => (
          <option key={c} value={c}>{n}</option>
        ))}
      </select>
    </label>
  );
}
