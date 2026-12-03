/**
 * Validates and coerces user input against a system's input definitions.
 * Values may arrive typed (JSON body) or as strings (multipart form), so every
 * type accepts its string form too. Unknown fields are rejected.
 */

const DEFAULT_MAX_TEXT = 20_000;
const MAX_JSON_CHARS = 200_000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isEmpty(value) {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

function checkLength(def, str) {
  const max = def.maxLength ?? DEFAULT_MAX_TEXT;
  if (str.length > max) return `Must be at most ${max} characters`;
  if (def.minLength !== undefined && str.length < def.minLength) return `Must be at least ${def.minLength} characters`;
  if (def.pattern && !new RegExp(`^(?:${def.pattern})$`).test(str)) return 'Has an invalid format';
  return null;
}

function optionValue(def, raw) {
  const match = def.options.find((o) => String(o.value) === String(raw));
  return match ? { value: match.value } : { error: 'Is not one of the allowed options' };
}

function coerce(def, raw) {
  switch (def.type) {
    case 'text':
    case 'textarea':
    case 'password': {
      if (typeof raw !== 'string' && typeof raw !== 'number') return { error: 'Must be text' };
      const str = String(raw);
      const err = checkLength(def, str);
      return err ? { error: err } : { value: str };
    }
    case 'email': {
      if (typeof raw !== 'string') return { error: 'Must be text' };
      const str = raw.trim();
      if (str.length > 320 || !EMAIL_RE.test(str)) return { error: 'Must be a valid email address' };
      return { value: str };
    }
    case 'url': {
      if (typeof raw !== 'string') return { error: 'Must be text' };
      try {
        const u = new URL(raw.trim());
        if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error();
        return { value: raw.trim() };
      } catch {
        return { error: 'Must be a valid http(s) URL' };
      }
    }
    case 'number':
    case 'integer': {
      const n = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw.trim()) : NaN;
      if (!Number.isFinite(n)) return { error: 'Must be a number' };
      if (def.type === 'integer' && !Number.isInteger(n)) return { error: 'Must be a whole number' };
      if (def.min !== undefined && n < def.min) return { error: `Must be at least ${def.min}` };
      if (def.max !== undefined && n > def.max) return { error: `Must be at most ${def.max}` };
      return { value: n };
    }
    case 'boolean': {
      if (typeof raw === 'boolean') return { value: raw };
      const s = String(raw).trim().toLowerCase();
      if (['true', 'on', '1', 'yes'].includes(s)) return { value: true };
      if (['false', 'off', '0', 'no'].includes(s)) return { value: false };
      return { error: 'Must be true or false' };
    }
    case 'hidden':
      return { value: String(raw) };
    case 'select':
      return optionValue(def, raw);
    case 'multiselect': {
      let arr = raw;
      if (typeof raw === 'string') {
        try {
          arr = JSON.parse(raw);
        } catch {
          arr = [raw];
        }
      }
      if (!Array.isArray(arr)) arr = [arr];
      const out = [];
      for (const item of arr) {
        const r = optionValue(def, item);
        if (r.error) return { error: `"${String(item).slice(0, 40)}" is not an allowed option` };
        out.push(r.value);
      }
      return { value: out };
    }
    case 'date': {
      if (typeof raw !== 'string' || !DATE_RE.test(raw) || Number.isNaN(Date.parse(raw))) {
        return { error: 'Must be a date (YYYY-MM-DD)' };
      }
      return { value: raw };
    }
    case 'datetime': {
      if (typeof raw !== 'string' || raw.length > 40 || Number.isNaN(Date.parse(raw))) {
        return { error: 'Must be a valid date and time' };
      }
      return { value: raw };
    }
    case 'json': {
      let value = raw;
      if (typeof raw === 'string') {
        if (raw.length > MAX_JSON_CHARS) return { error: 'JSON is too large' };
        try {
          value = JSON.parse(raw);
        } catch {
          return { error: 'Must be valid JSON' };
        }
      } else if (JSON.stringify(raw).length > MAX_JSON_CHARS) {
        return { error: 'JSON is too large' };
      }
      return { value };
    }
    default:
      return { error: `Unsupported field type "${def.type}"` };
  }
}

function acceptsFile(accept, file) {
  if (!accept) return true;
  const name = (file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();
  return accept
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule.startsWith('.')) return name.endsWith(rule);
      if (rule.endsWith('/*')) return mime.startsWith(rule.slice(0, -1));
      return mime === rule;
    });
}

/**
 * @param defs       system.inputs
 * @param rawValues  plain object of submitted non-file values
 * @param rawFiles   { fieldName: [multerFile, ...] }
 */
export function validateInputs(defs, rawValues = {}, rawFiles = {}) {
  const values = {};
  const files = {};
  const errors = {};
  const byName = new Map(defs.map((d) => [d.name, d]));

  for (const key of Object.keys(rawValues)) {
    const def = byName.get(key);
    if (!def || def.type === 'file' || def.type === 'hidden') errors[key] = 'Unknown field';
  }
  for (const key of Object.keys(rawFiles)) {
    const def = byName.get(key);
    if (!def || def.type !== 'file') errors[key] = 'Unexpected file upload';
  }

  for (const def of defs) {
    if (def.type === 'file') {
      const list = rawFiles[def.name] || [];
      if (list.length === 0) {
        if (def.required) errors[def.name] = 'Required';
        continue;
      }
      if (!def.multiple && list.length > 1) {
        errors[def.name] = 'Only one file is allowed';
        continue;
      }
      const bad = list.find((f) => !acceptsFile(def.accept, f));
      if (bad) {
        errors[def.name] = `File type not allowed (${def.accept})`;
        continue;
      }
      files[def.name] = list;
      continue;
    }

    const raw = Object.hasOwn(rawValues, def.name) ? rawValues[def.name] : undefined;
    if (def.type === 'hidden') {
      values[def.name] = def.default ?? '';
      continue;
    }
    if (isEmpty(raw)) {
      if (def.required) errors[def.name] = 'Required';
      else if (def.default !== undefined) values[def.name] = def.default;
      continue;
    }
    const result = coerce(def, raw);
    if (result.error) errors[def.name] = result.error;
    else values[def.name] = result.value;
  }

  return { ok: Object.keys(errors).length === 0, values, files, errors };
}
