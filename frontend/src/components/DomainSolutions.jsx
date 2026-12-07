import DomainArt from './DomainArt.jsx';
import Icon from './Icon.jsx';
import { useInView } from './DomainPanel.jsx';

const SOLUTIONS = [
  { name: 'Healthcare', icon: 'pulse', text: 'Patient appointments and notifications.' },
  { name: 'Education', icon: 'book', text: 'Student registration and attendance.' },
  { name: 'Manufacturing', icon: 'factory', text: 'Defect reporting and machine monitoring.' },
];

/** "Tailored for every domain": one compact card per domain; the arrow jumps to that domain's panel. */
export default function DomainSolutions({ id = 'solutions' }) {
  const ref = useInView(0.2);
  return (
    <section className="dsol" id={id} ref={ref} aria-labelledby={`${id}-title`}>
      <p className="hiw-eyebrow">Industry solutions</p>
      <h2 id={`${id}-title`}>Tailored for every domain</h2>
      <div className="dsol-grid">
        {SOLUTIONS.map((s, i) => (
          <a key={s.name} href={`#domain-${s.name.toLowerCase()}`} className="dsol-card" data-domain={s.name} style={{ '--i': i }}>
            <div className="dsol-body">
              <span className="dsol-icon">
                <Icon name={s.icon} size={20} />
              </span>
              <h3>{s.name}</h3>
              <p>{s.text}</p>
            </div>
            <div className="dsol-art" aria-hidden="true">
              <DomainArt domain={s.name} />
            </div>
            <span className="dsol-go" aria-hidden="true">
              <Icon name="arrowRight" size={16} />
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
