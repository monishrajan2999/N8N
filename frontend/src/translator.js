// Page translator for the language menu. Text nodes are sent to /api/translate and swapped in place;
// a MutationObserver translates whatever React renders later. English restores the original text.
const KEY = 'portal-lang';
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT', 'CODE', 'PRE', 'SELECT', 'OPTION']);
const RTL = new Set();
const tracked = new Map(); // text node -> { orig, applied }
const attrs = new Map(); // element -> { orig, applied }
const cache = new Map();
let lang = 'en';
let observer = null;
let timer = 0;
let busy = false;

export const getLang = () => localStorage.getItem(KEY) || 'en';

const worth = (s) => /\p{L}/u.test(s) && s.trim().length > 1;
const skipped = (el) => !el || SKIP.has(el.tagName) || el.closest('.notranslate');

function collect(root, out) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = tracked.get(n);
    if (t && n.data === t.applied) continue;
    if (skipped(n.parentElement) || !worth(n.data)) continue;
    tracked.set(n, { orig: n.data, applied: null });
    out.push(n);
  }
  if (root.querySelectorAll) {
    root.querySelectorAll('[placeholder]').forEach((el) => {
      const v = el.getAttribute('placeholder');
      const t = attrs.get(el);
      if ((t && v === t.applied) || !worth(v) || skipped(el)) return;
      attrs.set(el, { orig: v, applied: null });
      out.push(el);
    });
  }
}

async function ask(texts) {
  const r = await fetch('/api/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'portal' },
    body: JSON.stringify({ lang, texts }),
  });
  if (!r.ok) throw new Error('translate');
  return (await r.json()).texts;
}

async function run() {
  if (busy || lang === 'en') return;
  busy = true;
  try {
    const items = [];
    collect(document.body, items);
    const data = (i) => (i.nodeType === 3 ? tracked.get(i).orig : attrs.get(i).orig);
    const need = [...new Set(items.map((i) => data(i).trim()).filter((s) => !cache.has(lang + '|' + s)))];
    for (let s = 0; s < need.length; s += 60) {
      const part = need.slice(s, s + 60);
      const res = await ask(part);
      part.forEach((p, k) => cache.set(lang + '|' + p, res[k] || p));
    }
    for (const i of items) {
      if (lang === 'en') break;
      const orig = data(i);
      const tr = cache.get(lang + '|' + orig.trim());
      if (!tr) continue;
      const text = orig.replace(orig.trim(), tr);
      if (i.nodeType === 3) {
        if (i.data !== orig) continue; // changed meanwhile
        i.data = text;
        tracked.get(i).applied = text;
      } else {
        i.setAttribute('placeholder', text);
        attrs.get(i).applied = text;
      }
    }
  } catch {
    /* offline: leave the page in English */
  } finally {
    busy = false;
  }
}

const schedule = () => {
  clearTimeout(timer);
  timer = setTimeout(run, 200);
};

function restore() {
  tracked.forEach((t, n) => {
    if (t.applied !== null && n.data === t.applied) n.data = t.orig;
  });
  attrs.forEach((t, el) => {
    if (t.applied !== null && el.getAttribute('placeholder') === t.applied) el.setAttribute('placeholder', t.orig);
  });
  tracked.clear();
  attrs.clear();
}

export function setLang(code) {
  localStorage.setItem(KEY, code);
  document.documentElement.lang = code;
  document.documentElement.dir = RTL.has(code) ? 'rtl' : 'ltr';
  if (code === 'en') {
    observer?.disconnect();
    observer = null;
    clearTimeout(timer);
    lang = 'en';
    restore();
    return;
  }
  restore();
  lang = code;
  if (!observer) {
    observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  schedule();
}

export const initLang = () => {
  const c = getLang();
  if (c !== 'en') setLang(c);
};
