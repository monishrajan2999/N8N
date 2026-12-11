import { useState } from 'react';

// Small dependency-free SVG charts. All take plain arrays, size to their container, and read colours from props.

const W = 560;
const PAD = { l: 38, r: 14, t: 14, b: 26 };

function niceMax(v) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** Smooth curve through the points (Catmull-Rom converted to cubic Beziers). */
function smooth(pts) {
  if (pts.length < 2) return '';
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

function Axes({ H, max, labels, x }) {
  const ticks = [0, 1, 2, 3, 4];
  return (
    <>
      {ticks.map((t) => {
        const y = PAD.t + ((H - PAD.t - PAD.b) * (4 - t)) / 4;
        return (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y} y2={y} className="ch-grid" />
            <text x={PAD.l - 8} y={y + 4} textAnchor="end" className="ch-axis">
              {Math.round((max * t) / 4)}
            </text>
          </g>
        );
      })}
      {labels.map((l, i) => (
        <text key={i} x={x(i)} y={H - 6} textAnchor="middle" className="ch-axis">
          {l}
        </text>
      ))}
    </>
  );
}

export function Legend({ items }) {
  return (
    <ul className="ch-legend">
      {items.map((i) => (
        <li key={i.name}>
          <span style={{ background: i.color }} /> {i.name}
        </li>
      ))}
    </ul>
  );
}

/** series: [{ name, color, values }] */
export function LineChart({ labels, series, height = 230 }) {
  const [hover, setHover] = useState(null);
  const H = height;
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const x = (i) => PAD.l + ((W - PAD.l - PAD.r) * i) / Math.max(1, labels.length - 1);
  const y = (v) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / max);
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setHover(Math.max(0, Math.min(labels.length - 1, Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (labels.length - 1)))));
  };
  return (
    <div className="ch-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="ch" role="img" aria-label="Line chart" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        <Axes H={H} max={max} labels={labels} x={x} />
        {series.map((s) => (
          <g key={s.name}>
            <path d={smooth(s.values.map((v, i) => [x(i), y(v)]))} fill="none" stroke={s.color} strokeWidth="3" strokeLinecap="round" />
            {hover !== null && <circle cx={x(hover)} cy={y(s.values[hover])} r="5" fill={s.color} stroke="#fff" strokeWidth="2" />}
          </g>
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} className="ch-cursor" />}
      </svg>
      {hover !== null && (
        <div className="ch-tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <b>{labels[hover]}</b>
          {series.map((s) => (
            <span key={s.name}>
              <i style={{ background: s.color }} /> {s.name}: {s.values[hover]}
            </span>
          ))}
        </div>
      )}
      <Legend items={series} />
    </div>
  );
}

/** Grouped bars. series: [{ name, color, values }] */
export function GroupedBars({ labels, series, height = 230 }) {
  const H = height;
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const slot = (W - PAD.l - PAD.r) / labels.length;
  const bw = Math.min(16, (slot * 0.7) / series.length);
  const x = (i) => PAD.l + slot * i + slot / 2;
  const h = (v) => ((H - PAD.t - PAD.b) * v) / max;
  return (
    <div className="ch-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="ch" role="img" aria-label="Bar chart">
        <Axes H={H} max={max} labels={labels} x={x} />
        {labels.map((l, i) =>
          series.map((s, k) => {
            const v = s.values[i];
            const bx = x(i) - (bw * series.length) / 2 + k * bw;
            return (
              <rect key={`${i}-${s.name}`} x={bx} y={H - PAD.b - h(v)} width={bw - 2} height={Math.max(v ? 2 : 0, h(v))} rx="3" fill={s.color}>
                <title>{`${l} · ${s.name}: ${v}`}</title>
              </rect>
            );
          }),
        )}
      </svg>
      <Legend items={series} />
    </div>
  );
}

/** Stacked bars. series: [{ name, color, values }] */
export function StackedBars({ labels, series, height = 230 }) {
  const H = height;
  const totals = labels.map((_, i) => series.reduce((a, s) => a + s.values[i], 0));
  const max = niceMax(Math.max(1, ...totals));
  const slot = (W - PAD.l - PAD.r) / labels.length;
  const bw = Math.min(30, slot * 0.55);
  const x = (i) => PAD.l + slot * i + slot / 2;
  const h = (v) => ((H - PAD.t - PAD.b) * v) / max;
  return (
    <div className="ch-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="ch" role="img" aria-label="Stacked bar chart">
        <Axes H={H} max={max} labels={labels} x={x} />
        {labels.map((l, i) => {
          let base = H - PAD.b;
          return series.map((s) => {
            const v = s.values[i];
            base -= h(v);
            return v ? (
              <rect key={`${i}-${s.name}`} x={x(i) - bw / 2} y={base} width={bw} height={h(v)} rx="3" fill={s.color}>
                <title>{`${l} · ${s.name}: ${v}`}</title>
              </rect>
            ) : null;
          });
        })}
      </svg>
      <Legend items={series} />
    </div>
  );
}

/** parts: [{ name, color, value }] */
export function Donut({ parts, center, size = 170 }) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  const r = 62;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 160 160" width={size} height={size} role="img" aria-label="Share of runs by outcome">
        <circle cx="80" cy="80" r={r} fill="none" className="ch-grid" strokeWidth="18" />
        {total > 0 &&
          parts.map((p) => {
            const len = (p.value / total) * c;
            const el = <circle key={p.name} cx="80" cy="80" r={r} fill="none" stroke={p.color} strokeWidth="18" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} transform="rotate(-90 80 80)" />;
            offset += len;
            return el;
          })}
        <text x="80" y="78" textAnchor="middle" className="donut-big">
          {center}
        </text>
        <text x="80" y="98" textAnchor="middle" className="ch-axis">
          success
        </text>
      </svg>
      <ul className="donut-list">
        {parts.map((p) => (
          <li key={p.name}>
            <span style={{ background: p.color }} /> {p.name}
            <b>{p.value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
