import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Carousel from '../components/Carousel.jsx';
import HeroBackground from '../components/HeroBackground.jsx';
import Icon from '../components/Icon.jsx';
import Logo from '../components/Logo.jsx';
import { ByDomain, Hourly, Kpis } from '../components/LivePanels.jsx';
import { Accordion, CountUp, Reveal } from '../components/Motion.jsx';
import NewsTicker from '../components/NewsTicker.jsx';
import { byDepartment } from '../departments.js';
import { useFavorites } from '../favorites.js';
import { useStats } from '../useStats.js';
import { useSystems } from '../systemsContext.jsx';
import { ServiceCard } from './Dashboard.jsx';

const FAQ = [
  ['What is this portal?', 'A single place where each department’s online services live. Every service is an automated n8n workflow behind a simple form.'],
  ['What happens when I submit a form?', 'The portal sends your details to n8n. The workflow checks them, saves the record and emails the right people. The result shows on the same page.'],
  ['Why did I get no email?', 'Some workflows only email when a rule is met, for example stock at or below its minimum. The result panel says whether an email was sent.'],
  ['Where can I see past runs?', 'Open Run history in the sidebar for this session, or the Dashboard for today’s totals by hour, department and service.'],
];

const STEPS = [
  ['Choose a department', 'Browse Education, Health, Manufacturing and more.'],
  ['Fill in the form', 'Each service asks only for what its workflow needs.'],
  ['We run the workflow', 'Your request goes to n8n, which does the work and sends the emails.'],
  ['See the result', 'Status and output show up here, and in today’s dashboard.'],
];

export default function Home({ app }) {
  const { systems, error } = useSystems();
  const { stats } = useStats();
  const [q, setQ] = useState('');
  const favIds = useFavorites();
  const favorites = (systems || []).filter((s) => favIds.includes(s.id));
  const depts = useMemo(() => byDepartment(systems), [systems]);
  const query = q.trim().toLowerCase();
  const matches = useMemo(
    () =>
      query
        ? (systems || []).filter((s) => `${s.name} ${s.description ?? ''} ${s.about?.summary ?? ''} ${s.group ?? ''}`.toLowerCase().includes(query))
        : [],
    [systems, query],
  );
  const liveDepts = depts.filter(([, l]) => l.length > 0);

  const features = [
    ['Automated workflows', 'Every form runs an n8n workflow that checks the details, saves the record and follows the rules for you.'],
    ['Instant email alerts', 'The right people are emailed straight away: staff, owners and citizens, with the result shown on screen.'],
    ['Live analytics', 'Runs by hour, department and service update through the day so nothing is hidden.'],
    ['Run history', 'Every request you send is listed with its status and the workflow response, ready to review.'],
    ['Secure sign-in', 'Password sign-in with email OTP recovery, optional authenticator codes and recovery codes.'],
    ['Your own profile', 'Set a profile picture, save favourite services and choose theme, text size and motion.'],
  ];
  const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const first = liveDepts[0]?.[0];

  return (
    <div className="cg">
      <div className="cg-bg" aria-hidden="true">
        <HeroBackground src="/videos/education.mp4" />
        <div className="cg-tint" />
      </div>

      <section className="cg-hero">
        <span className="cg-badge"><i /> One platform for every citizen service</span>
        <h1>
          Empowering Citizens, Simplifying Services with <em>Smart Workflows</em>
        </h1>
        <p>
          {app.tagline || 'Education, Healthcare and Manufacturing services on one connected platform.'} Each request becomes an automated workflow that checks the
          details, saves the record and emails the right people.
        </p>
        <div className="cg-cta">
          <button type="button" className="cg-btn gold-outline" onClick={() => go('departments')}>Get Started</button>
          <button type="button" className="cg-btn ghost" onClick={() => go('features')}>Discover Features</button>
        </div>
        <label className="cg-search">
          <Icon name="search" size={18} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search services, e.g. blood, fee, appointment, defect" aria-label="Search services" />
        </label>
        <ul className="cg-stats">
          <li><strong><CountUp value={liveDepts.length} /></strong><span>Live departments</span></li>
          <li><strong><CountUp value={systems?.length ?? '–'} /></strong><span>Online services</span></li>
          <li><strong><CountUp value={stats?.executed ?? '–'} /></strong><span>Runs today</span></li>
        </ul>
      </section>

      <div className="cg-wrap">
        <NewsTicker news={app.news} recent={stats?.recent} />

        {error && (
          <div className="alert alert-error">
            <Icon name="x" /> {error}
          </div>
        )}

        {query ? (
          <section>
            <h2 className="cg-title small">
              Search results <span className="count">{matches.length}</span>
            </h2>
            {matches.length === 0 ? (
              <div className="cg-card"><p className="muted">No service matches “{q}”.</p></div>
            ) : (
              <div className="services">
                {matches.map((sv) => (
                  <ServiceCard key={sv.id} system={sv} />
                ))}
              </div>
            )}
          </section>
        ) : (
          <>
            {favorites.length > 0 && (
              <section>
                <h2 className="cg-title small"><span className="star on static">★</span> Your favourites <span className="count">{favorites.length}</span></h2>
                <div className="services">
                  {favorites.map((sv) => (
                    <ServiceCard key={sv.id} system={sv} />
                  ))}
                </div>
              </section>
            )}

            <section id="departments" className="cg-section">
              <span className="cg-kicker">Department portals</span>
              <h2 className="cg-title">Designed for Every Department</h2>
              <p className="cg-lead">Whether you are a student, a patient or a plant engineer, each department has its own dedicated services.</p>
              <div className="cg-roles">
                {depts.map(([d, l], idx) => (
                  <Reveal key={d.id} delay={idx * 90} className={`cg-role${l.length ? '' : ' soon'}${idx === 1 ? ' raised' : ''}`} style={{ '--accent': d.accent }}>
                    <div className="cg-role-top">
                      <span className="cg-tag">{d.name.split(' ')[0]}</span>
                      <span className="cg-tag dim">{l.length ? `${l.length} services` : 'Coming soon'}</span>
                    </div>
                    <h3>{d.name}</h3>
                    <p>{d.details || d.description}</p>
                    <ul>
                      {l.slice(0, 4).map((sv) => (
                        <li key={sv.id}>{sv.name}</li>
                      ))}
                      {!l.length && <li>Services will appear here soon</li>}
                    </ul>
                    {l.length > 0 ? (
                      <Link to={`/departments/${d.id}`} className="cg-btn gold block">Enter {d.name.split(' ')[0]}</Link>
                    ) : (
                      <span className="cg-btn ghost block disabled">Coming soon</span>
                    )}
                  </Reveal>
                ))}
              </div>
            </section>

            <section id="features" className="cg-section">
              <span className="cg-kicker">Platform highlights</span>
              <h2 className="cg-title">Complete Service and Analytics Ecosystem</h2>
              <p className="cg-lead">Every feature is built to make public services faster, clearer and easier to follow.</p>
              <div className="cg-features">
                {features.map(([t, text], idx) => (
                  <Reveal key={t} delay={idx * 70} className="cg-card">
                    <b>{String(idx + 1).padStart(2, '0')}</b>
                    <h3>{t}</h3>
                    <p>{text}</p>
                  </Reveal>
                ))}
              </div>
            </section>

            <Reveal as="section" className="cg-section">
              <span className="cg-kicker">Live analytics</span>
              <h2 className="cg-title">Today at a Glance</h2>
              <div className="cg-glance">
                <Kpis stats={stats} />
                <div className="grid-2">
                  <Hourly hourly={stats?.hourly} />
                  <ByDomain stats={stats} systems={systems} departments={liveDepts.map(([d]) => d)} />
                </div>
              </div>
              <div className="cg-center">
                <Link to="/dashboard" className="cg-btn gold-outline">Open full dashboard</Link>
              </div>
            </Reveal>

            {(systems || []).length > 0 && (
              <Reveal as="section" className="cg-section">
                <span className="cg-kicker">Most used</span>
                <h2 className="cg-title">Popular Services</h2>
                <Carousel label="Popular services">
                  {(systems || []).map((sv) => (
                    <div className="car-item" key={sv.id}>
                      <ServiceCard system={sv} />
                    </div>
                  ))}
                </Carousel>
              </Reveal>
            )}

            <section className="cg-section">
              <span className="cg-kicker">How it works</span>
              <h2 className="cg-title">Four Simple Steps</h2>
              <ol className="cg-steps">
                {STEPS.map(([title, text], idx) => (
                  <Reveal as="li" key={title} delay={idx * 100} className="cg-card">
                    <b>{String(idx + 1).padStart(2, '0')}</b>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </Reveal>
                ))}
              </ol>
            </section>

            <section className="cg-section cg-faq">
              <span className="cg-kicker">Questions</span>
              <h2 className="cg-title">Common Questions</h2>
              <Accordion items={FAQ} />
            </section>

            <section className="cg-final">
              <h2 className="cg-title">Ready to Simplify Your Services?</h2>
              <p className="cg-lead">Pick a department and finish your request in minutes. Every result is tracked for you.</p>
              {first && <Link to={'/departments/' + first.id} className="cg-btn gold-outline">Start with {first.name.split(' ')[0]}</Link>}
            </section>
          </>
        )}

        <footer className="cg-foot">
          <div className="cg-foot-brand">
            <Logo size={30} />
            <div>
              <strong>{app.name}</strong>
              <span>Education, Health and Industry services on one connected platform.</span>
            </div>
          </div>
          <nav aria-label="Footer">
            <h4>Navigation</h4>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/history">Run history</Link>
            <Link to="/account">My account</Link>
          </nav>
          <nav aria-label="Help">
            <h4>Support</h4>
            <Link to="/help">Help centre</Link>
            <Link to="/settings">Settings</Link>
          </nav>
          <p className="cg-copy">© {new Date().getFullYear()} {app.name}. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}
