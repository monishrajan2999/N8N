function Scalar({ value }) {
  if (value === null) return <span className="j-null">null</span>;
  switch (typeof value) {
    case 'string':
      return <span className="j-str">"{value}"</span>;
    case 'number':
      return <span className="j-num">{String(value)}</span>;
    case 'boolean':
      return <span className="j-bool">{String(value)}</span>;
    default:
      return <span>{String(value)}</span>;
  }
}

function Node({ name, value, depth }) {
  const isObj = value !== null && typeof value === 'object';
  const label = name !== undefined && <span className="j-key">{name}: </span>;
  if (!isObj) {
    return (
      <div className="j-row">
        {label}
        <Scalar value={value} />
      </div>
    );
  }
  const entries = Array.isArray(value) ? value.map((v, i) => [i, v]) : Object.entries(value);
  const summary = Array.isArray(value) ? `[${entries.length}]` : `{${entries.length}}`;
  if (entries.length === 0) {
    return (
      <div className="j-row">
        {label}
        <span className="j-null">{Array.isArray(value) ? '[]' : '{}'}</span>
      </div>
    );
  }
  return (
    <details className="j-node" open={depth < 2}>
      <summary>
        {label}
        <span className="j-meta">{summary}</span>
      </summary>
      <div className="j-children">
        {entries.slice(0, 500).map(([k, v]) => (
          <Node key={k} name={k} value={v} depth={depth + 1} />
        ))}
        {entries.length > 500 && <div className="j-meta">… {entries.length - 500} more (see Raw)</div>}
      </div>
    </details>
  );
}

export default function JsonTree({ data }) {
  return (
    <div className="json-tree mono">
      <Node value={data} depth={0} />
    </div>
  );
}
