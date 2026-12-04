import { Link } from 'react-router-dom';
import DomainArt from '../components/DomainArt.jsx';
import Icon from '../components/Icon.jsx';
import { DOMAINS, bySystemDomain, useSystems } from '../systemsContext.jsx';

const COPY = {
  Healthcare: {
    title: 'Healthcare',
    text: 'Appointments, blood donors, child vaccination and hospital visitor passes.',
  },
  Education: {
    title: 'Education',
    text: 'Attendance alerts, fee reminders and answer script evaluation for students.',
  },
};

export default function Home() {
  const { systems, error } = useSystems();
  const domains = bySystemDomain(systems);

  return (
    <div className="page home">
      <header className="home-hero">
        <h1>Run your workflows from one place</h1>
        <p className="muted">Choose a domain to see its forms. Each form starts an n8n workflow.</p>
      </header>

      {error && (
        <div className="alert alert-error">
          <Icon name="x" /> {error}
        </div>
      )}

      <div className="domain-cards">
        {DOMAINS.map((d) => (
          <Link key={d} to={`/workflows?domain=${d}`} className="domain-card">
            <DomainArt domain={d} />
            <div className="domain-card-body">
              <h2>{COPY[d].title}</h2>
              <p>{COPY[d].text}</p>
              <span className="domain-card-foot">
                <span className="muted small">{systems ? `${domains[d].length} form${domains[d].length === 1 ? '' : 's'}` : ' '}</span>
                <span className="domain-card-go">
                  Open <Icon name="arrowRight" size={14} />
                </span>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
