import { useInView } from './DomainPanel.jsx';

/* Lucide icon paths (layout-grid, clipboard-list, workflow), inlined so no new dependency is needed. */
const ICONS = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
    </>
  ),
  clipboard: (
    <>
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M12 11h4M12 16h4M8 11h.01M8 16h.01" />
    </>
  ),
  workflow: (
    <>
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <path d="M7 11v4a2 2 0 0 0 2 2h4" />
      <rect x="13" y="13" width="8" height="8" rx="2" />
    </>
  ),
};

const STEPS = [
  {
    icon: 'grid',
    title: 'Choose Your Domain',
    text: 'Select your preferred industry, whether Healthcare, Education, or Manufacturing, to explore relevant workflows.',
  },
  {
    icon: 'clipboard',
    title: 'Fill Out Your Form',
    text: 'Provide the required information through a simple, user-friendly form. No technical knowledge required.',
  },
  {
    icon: 'workflow',
    title: 'Let Automation Work',
    text: 'Your information triggers the n8n automation workflow, completing tasks automatically and efficiently.',
  },
];

function StepIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

/** "How it works": three numbered step cards with connecting arrows on desktop. */
export default function HowItWorks({ id = 'how' }) {
  const ref = useInView(0.2);
  return (
    <section className="hiw" id={id} ref={ref} aria-labelledby={`${id}-title`}>
      <div className="hiw-intro">
        <p className="hiw-eyebrow">Simple process</p>
        <h2 id={`${id}-title`}>Automation made simple.</h2>
        <p className="hiw-sub">Turn your everyday tasks into automated workflows in just three simple steps.</p>
        <a href="#solutions" className="lp-btn hiw-more">
          Learn more
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </a>
      </div>
      <ol className="hiw-steps">
        {STEPS.map((s, i) => (
          <li key={s.title} className="hiw-card" style={{ '--i': i }}>
            <div className="hiw-top">
              <span className="hiw-icon">
                <StepIcon name={s.icon} />
              </span>
              <span className="hiw-num">{String(i + 1).padStart(2, '0')}</span>
            </div>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
            {i < STEPS.length - 1 && (
              <span className="hiw-arrow" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
