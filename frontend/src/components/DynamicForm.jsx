import { formatBytes } from '../format.js';

/** Initial form state built from the field definitions the backend sends. */
export function initialValues(inputs) {
  const values = {};
  for (const f of inputs) {
    if (f.type === 'boolean') values[f.name] = f.default === true;
    else if (f.type === 'multiselect') values[f.name] = Array.isArray(f.default) ? f.default : [];
    else if (f.type === 'file') values[f.name] = [];
    else if (f.type === 'json') values[f.name] = f.default !== undefined ? JSON.stringify(f.default, null, 2) : '';
    else values[f.name] = f.default !== undefined ? String(f.default) : '';
  }
  return values;
}

/** Light client-side checks. The backend validates again and is authoritative. */
export function validateClient(inputs, values) {
  const errors = {};
  for (const f of inputs) {
    const v = values[f.name];
    const empty = v === undefined || v === null || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);
    if (empty) {
      if (f.required) errors[f.name] = 'Required';
      continue;
    }
    if (f.type === 'json') {
      try {
        JSON.parse(v);
      } catch {
        errors[f.name] = 'Must be valid JSON';
      }
    }
    if ((f.type === 'number' || f.type === 'integer') && !Number.isFinite(Number(v))) errors[f.name] = 'Must be a number';
  }
  return errors;
}

/** Drops empty optional values so the workflow receives only what the user entered. */
export function toPayload(inputs, values) {
  const out = {};
  for (const f of inputs) {
    const v = values[f.name];
    if (f.type === 'boolean') out[f.name] = Boolean(v);
    else if (f.type === 'file') {
      if (v?.length) out[f.name] = f.multiple ? v : v[0];
    } else if (Array.isArray(v)) {
      if (v.length) out[f.name] = v;
    } else if (typeof v === 'number' && Number.isFinite(v)) out[f.name] = String(v);
    else if (typeof v === 'string' && v.trim() !== '') out[f.name] = v;
  }
  return out;
}

function Field({ field, value, error, disabled, onChange }) {
  const id = `field-${field.name}`;
  const describedBy = [field.help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  const common = { id, name: field.name, disabled, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy };

  let control;
  switch (field.type) {
    case 'textarea':
    case 'json':
      control = (
        <textarea
          {...common}
          className={field.type === 'json' ? 'mono' : undefined}
          rows={field.rows ?? (field.type === 'json' ? 8 : 5)}
          placeholder={field.placeholder ?? (field.type === 'json' ? '{ }' : undefined)}
          value={value}
          maxLength={field.maxLength}
          required={field.required}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={field.type !== 'json'}
        />
      );
      break;
    case 'boolean':
      return (
        <div className={`field field-check ${error ? 'has-error' : ''}`}>
          <label htmlFor={id} className="check">
            <input {...common} type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
            <span>
              {field.label}
              {field.required && <span className="req"> *</span>}
            </span>
          </label>
          {field.help && <p id={`${id}-help`} className="help">{field.help}</p>}
          {error && <p id={`${id}-error`} className="field-error">{error}</p>}
        </div>
      );
    case 'select':
      control = (
        <select {...common} value={value} required={field.required} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.required ? 'Select…' : '(none)'}</option>
          {field.options.map((o) => (
            <option key={String(o.value)} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;
    case 'multiselect':
      control = (
        <div className="check-group" role="group" aria-labelledby={`${id}-label`}>
          {field.options.map((o) => {
            const checked = value.some((x) => String(x) === String(o.value));
            return (
              <label key={String(o.value)} className="check">
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={checked}
                  onChange={() =>
                    onChange(checked ? value.filter((x) => String(x) !== String(o.value)) : [...value, String(o.value)])
                  }
                />
                <span>{o.label}</span>
              </label>
            );
          })}
        </div>
      );
      break;
    case 'file':
      control = (
        <>
          <input
            {...common}
            type="file"
            accept={field.accept}
            multiple={field.multiple}
            onChange={(e) => onChange([...e.target.files])}
          />
          {value.length > 0 && (
            <ul className="file-list">
              {value.map((f) => (
                <li key={f.name + f.size}>
                  {f.name} <span className="muted">({formatBytes(f.size)})</span>
                </li>
              ))}
            </ul>
          )}
        </>
      );
      break;
    default: {
      const typeMap = { email: 'email', url: 'url', password: 'password', number: 'number', integer: 'number', date: 'date', datetime: 'datetime-local' };
      control = (
        <input
          {...common}
          type={typeMap[field.type] ?? 'text'}
          step={field.type === 'integer' ? 1 : field.type === 'number' ? 'any' : undefined}
          min={field.min}
          max={field.max}
          minLength={field.minLength}
          maxLength={field.maxLength}
          placeholder={field.placeholder}
          required={field.required}
          autoComplete={field.type === 'password' ? 'off' : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    }
  }

  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label id={`${id}-label`} htmlFor={field.type === 'multiselect' ? undefined : id}>
        {field.label}
        {field.required && <span className="req"> *</span>}
      </label>
      {control}
      {field.help && <p id={`${id}-help`} className="help">{field.help}</p>}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}

export default function DynamicForm({ inputs, values, errors, disabled, onChange, onSubmit, submitLabel, busy, canSubmit = true }) {
  return (
    <form
      className="form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {inputs.length === 0 && <p className="muted">This workflow takes no input.</p>}
      {inputs.map((f) => (
        <Field
          key={f.name}
          field={f}
          value={values[f.name]}
          error={errors[f.name]}
          disabled={disabled}
          onChange={(v) => onChange(f.name, v)}
        />
      ))}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={disabled || !canSubmit}>
          {busy && <span className="spinner spinner-xs" aria-hidden="true" />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
