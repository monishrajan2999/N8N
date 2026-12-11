import { Link } from 'react-router-dom';
import Emblem, { Glyph } from './Emblem.jsx';
import Icon from './Icon.jsx';

const GLYPH = {
  'blood-donor-registration': 'blooddonor',
  'blood-request': 'bloodrequest',
  'book-appointment': 'appointment',
  'child-vaccination-registration': 'syringe',
  'vaccine-given': 'shield',
  'visitor-pass-request': 'badge',
  'visitor-pass-and-visiting-hours-decision-link': 'clock',
  'student-fee-minimum-alert': 'fee',
  'education-attendance-alert': 'attendance',
  'education-answer-script-evaluator': 'script',
  'education-placement-drive': 'briefcase',
  'education-exam-hall-ticket': 'ticket',
  'manufacturing-defect-report': 'defect',
  'manufacturing-inventory-stock': 'stock',
  'manufacturing-repeat-defects': 'repeat',
  'manufacturing-corrective-followup': 'followup',
  'manufacturing-inventory-check': 'stockcheck',
  'manufacturing-downtime-report': 'downtime',
  'civic-complaint-registration': 'megaphone',
  'civic-garbage-complaint': 'trash',
  'civic-streetlight-complaint': 'bulb',
  'civic-water-complaint': 'drop',
};
const TONES = ['#0a6fd6', '#12b3a8', '#7c5cff', '#f59e0b', '#ef4a6b', '#0891b2'];

/**
 * A service as a card with its own animated symbol.
 * variant "clinic": white card, pastel disc with rippling rings (Healthcare).
 * variant "school": deep green card, gold symbol inside a turning ring (Education).
 */
export default function ServiceTile({ system, index = 0, variant = 'clinic', prefix = 'MQ' }) {
  const glyph = GLYPH[system.id];
  const tone = TONES[index % TONES.length];
  const n = String(index + 1).padStart(2, '0');
  if (variant === 'mq') {
    return (
      <Link to={`/systems/${system.id}`} className="vp-card">
        <span className="vp-card-tag">{prefix} / {n}</span>
        <span className="vp-card-art">
          <Emblem id="service" glyph={glyph} accent={system.accent || tone} size={96} />
        </span>
        <strong>{system.name}</strong>
        <span className="vp-card-desc">{system.description}</span>
        <i className="vp-corner" />
      </Link>
    );
  }
  if (variant === 'school') {
    return (
      <Link to={`/systems/${system.id}`} className="st-school">
        <span className="st-tag">
          ED / {n}
        </span>
        <span className="st-ring">
          <span className="st-spin" />
          <Glyph id={glyph} size={40} />
        </span>
        <strong>{system.name}</strong>
        <span className="st-desc">{system.description}</span>
        <span className="st-go">
          Explore <Icon name="arrowRight" size={15} />
        </span>
      </Link>
    );
  }
  return (
    <Link to={`/systems/${system.id}`} className="st-clinic" style={{ '--tone': tone }}>
      <span className="st-disc">
        <i className="r1" />
        <i className="r2" />
        <span className="st-icon">
          <Glyph id={glyph} size={34} />
        </span>
      </span>
      <strong>{system.name}</strong>
      <span className="st-desc">{system.description}</span>
      <span className="st-foot">
        <span className="st-meta">
          <Icon name="check" size={13} /> Ready
        </span>
      </span>
    </Link>
  );
}
