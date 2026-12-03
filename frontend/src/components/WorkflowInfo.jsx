import { useMemo, useState } from 'react';

const W = 168;
const H = 50;
const PAD = 28;

const KIND = {
  form: { color: '#8b5cf6', icon: '▤', label: 'Form / page' },
  webhook: { color: '#0ea5e9', icon: '↯', label: 'Webhook' },
  chat: { color: '#0ea5e9', icon: '❝', label: 'Chat' },
  schedule: { color: '#d97706', icon: '◷', label: 'Schedule' },
  table: { color: '#10b981', icon: '⊞', label: 'Data table' },
  code: { color: '#64748b', icon: '{ }', label: 'Code' },
  condition: { color: '#ca8a04', icon: '◇', label: 'Condition' },
  email: { color: '#ef4444', icon: '✉', label: 'Email' },
  reply: { color: '#06b6d4', icon: '↩', label: 'Reply' },
  set: { color: '#6366f1', icon: '=', label: 'Set fields' },
  http: { color: '#0ea5e9', icon: '⇄', label: 'HTTP request' },
  step: { color: '#6366f1', icon: '•', label: 'Step' },
};
const kindOf = (k) => KIND[k] ?? KIND.step;

function shorten(name, max = 22) {
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

/** Read-only drawing of the n8n workflow, using the node positions from the n8n canvas. */
export function DiagramView({ diagram }) {
  const layout = useMemo(() => {
    const minX = Math.min(...diagram.nodes.map((n) => n.x));
    const minY = Math.min(...diagram.nodes.map((n) => n.y));
    const pos = new Map(diagram.nodes.map((n) => [n.name, { ...n, px: n.x - minX + PAD, py: n.y - minY + PAD }]));
    const width = Math.max(...[...pos.values()].map((n) => n.px)) + W + PAD;
    const height = Math.max(...[...pos.values()].map((n) => n.py)) + H + PAD;
    return { pos, width, height };
  }, [diagram]);

  const kinds = [...new Set(diagram.nodes.map((n) => n.kind))];
  const hasOther = diagram.nodes.some((n) => n.other);

  return (
    <div className="diagram">
      <div className="diagram-scroll">
        <svg width={layout.width} height={layout.height} role="img" aria-label="Workflow diagram">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
            </marker>
          </defs>
          {diagram.edges.map((e, i) => {
            const a = layout.pos.get(e.from);
            const b = layout.pos.get(e.to);
            const x1 = a.px + W;
            const y1 = a.py + H / 2;
            const x2 = b.px;
            const y2 = b.py + H / 2;
            const dx = Math.max(40, Math.abs(x2 - x1) / 2);
            const faded = a.other || b.other;
            return (
              <g key={i} opacity={faded ? 0.3 : 1}>
                <path d={`M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2 - 2},${y2}`} fill="none" stroke="var(--muted)" strokeWidth="1.6" markerEnd="url(#arrow)" />
                {e.label && (
                  <text x={x1 + 8} y={y1 + (e.label === 'yes' ? -6 : 14)} className={`edge-label edge-${e.label}`}>
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}
          {[...layout.pos.values()].map((n) => {
            const k = kindOf(n.kind);
            return (
              <g key={n.name} transform={`translate(${n.px},${n.py})`} opacity={n.other ? 0.35 : 1}>
                <title>{`${n.name} (${k.label})`}</title>
                <rect width={W} height={H} rx="10" className="node-box" stroke={n.start ? k.color : 'var(--border)'} strokeWidth={n.start ? 2.5 : 1.2} />
                <rect width="34" height={H} rx="10" fill={k.color} />
                <rect x="24" width="10" height={H} fill={k.color} />
                <text x="17" y={H / 2 + 5} textAnchor="middle" className="node-icon">
                  {k.icon}
                </text>
                <text x="44" y={H / 2 - 3} className="node-name">
                  {shorten(n.name)}
                </text>
                <text x="44" y={H / 2 + 13} className="node-kind">
                  {n.start ? 'Start · ' : ''}
                  {k.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="legend">
        {kinds.map((k) => (
          <span key={k} className="legend-item">
            <span className="legend-dot" style={{ background: kindOf(k).color }} />
            {kindOf(k).label}
          </span>
        ))}
        {hasOther && <span className="legend-item muted">Faded: other parts of the same workflow</span>}
      </div>
    </div>
  );
}

/** Plain-language description of what the workflow does for this service. */
export function AboutView({ about }) {
  return (
    <div className="about">
      {about.summary && <p className="about-summary">{about.summary}</p>}
      {about.steps.length > 0 && (
        <ol className="about-steps">
          {about.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      {about.alsoInWorkflow.length > 0 && (
        <div className="about-also">
          <strong>Also in this workflow</strong>
          <ul>
            {about.alsoInWorkflow.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function WorkflowInfo({ system }) {
  const { about, diagram } = system;
  const [tab, setTab] = useState(about ? 'about' : 'diagram');
  if (!about && !diagram) return null;

  return (
    <section className="card">
      <div className="section-head">
        <h2>{system.group ? `Workflow: ${system.group}` : 'Workflow'}</h2>
        <div className="segmented" role="tablist" aria-label="Workflow information">
          {about && (
            <button role="tab" aria-selected={tab === 'about'} className={tab === 'about' ? 'on' : ''} onClick={() => setTab('about')}>
              How it works
            </button>
          )}
          {diagram && (
            <button role="tab" aria-selected={tab === 'diagram'} className={tab === 'diagram' ? 'on' : ''} onClick={() => setTab('diagram')}>
              Diagram
            </button>
          )}
        </div>
      </div>

      {tab === 'about' && about && (
        <div className="about">
          {about.summary && <p className="about-summary">{about.summary}</p>}
          {about.steps.length > 0 && (
            <ol className="about-steps">
              {about.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          )}
          {about.alsoInWorkflow.length > 0 && (
            <div className="about-also">
              <strong>Also in this workflow</strong>
              <ul>
                {about.alsoInWorkflow.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {tab === 'diagram' && diagram && <DiagramView diagram={diagram} />}
    </section>
  );
}
