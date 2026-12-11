// Display-only HTML fields of an n8n form page (the "HTML" field type), for example a
// table of eligible students shown before the user confirms. n8n renders them as
// <div class="form-group html">CONTENT<input type="hidden" ...></div>.

const SAFE_TAGS = new Set(['h3', 'h4', 'p', 'strong', 'b', 'em', 'i', 'br', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'span', 'div']);

/** Keeps plain layout tags only. Drops scripts, styles, links, and every attribute except colspan. */
export function sanitizeHtml(html) {
  return String(html)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|embed)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\/?([a-z][a-z0-9]*)\b([^>]*)>/gi, (m, name, attrs) => {
      const tag = name.toLowerCase();
      if (!SAFE_TAGS.has(tag)) return '';
      if (m.startsWith('</')) return `</${tag}>`;
      const span = /\bcolspan\s*=\s*["']?(\d{1,2})/i.exec(attrs)?.[1];
      return span && (tag === 'td' || tag === 'th') ? `<${tag} colspan="${span}">` : `<${tag}>`;
    });
}

export function htmlBlocks(formHtml) {
  const out = [];
  const re = /<div class=['"]form-group html['"][^>]*>([\s\S]*?)<input type=['"]hidden['"]/gi;
  let m;
  while ((m = re.exec(formHtml))) {
    const clean = sanitizeHtml(m[1]).trim();
    if (clean) out.push(clean);
  }
  return out;
}
