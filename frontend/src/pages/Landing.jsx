import LanguageMenu from '../components/LanguageMenu.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import HeroBackground from '../components/HeroBackground.jsx';
import Logo from '../components/Logo.jsx';
import { Accordion, CountUp, Reveal } from '../components/Motion.jsx';
import { DEPARTMENTS } from '../departments.js';

const LIVE = {
  education: ['Fee minimum payment alert', 'Attendance and performance alert', 'Answer script evaluator', 'Placement drive and exam hall tickets'],
  healthcare: ['Book an appointment', 'Blood donor registration and requests', 'Child vaccination reminders', 'Visitor pass and visiting hours'],
  manufacturing: ['Defect report with severity alert', 'Inventory stock and daily check', 'Repeat defect escalation', 'Downtime report and corrective follow-up'],
  civic: ['Citizen complaint registration', 'Garbage collection complaints', 'Streetlight repair complaints', 'Water supply and leakage complaints'],
};

const FEATURES = [
  ['Automated workflows', 'Every form runs an n8n workflow that checks the details, saves the record and follows the rules for you.'],
  ['Instant email alerts', 'The right people are emailed straight away: staff, owners and citizens, with the result shown on screen.'],
  ['Live analytics', 'Runs by hour, department and service update through the day so nothing is hidden.'],
  ['Run history', 'Every request you send is listed with its status and the workflow response, ready to review.'],
  ['Secure sign-in', 'Password sign-in with email OTP recovery, optional authenticator codes and recovery codes.'],
  ['Your own profile', 'Set a profile picture, save favourite services and choose theme, text size and motion.'],
];

const STEPS = [
  ['Create an account', 'Register with your email and phone number and verify it with a one-time code.'],
  ['Choose a department', 'Browse Education, Health and Manufacturing services.'],
  ['Fill in the form', 'Each service asks only for what its workflow needs.'],
  ['See the result', 'Status, output and email confirmations show up on the same page.'],
];

const FAQ = [
  ['What is this portal?', 'A single place where each department’s online services live. Every service is an automated n8n workflow behind a simple form.'],
  ['Do I need an account?', 'Yes. Create one with your email and phone number, verify the one-time code we email you, then sign in.'],
  ['What if I forget my password?', 'Use “Forgot password” on the sign-in page. We email a one-time code that lets you set a new password.'],
  ['Where can I see past runs?', 'After signing in, open Run history for your session or the Dashboard for today’s totals by hour, department and service.'],
];

const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

/** Public landing page shown before sign-in. */
export default function Landing({ appName, tagline, onSignIn, onSignUp }) {
  const live = DEPARTMENTS.filter((d) => LIVE[d.id]);
  const soon = DEPARTMENTS.filter((d) => !LIVE[d.id]);
  return (
    <div className="cg cg-public">
      <div className="cg-bg" aria-hidden="true">
        <HeroBackground src="/videos/education.mp4" />
        <div className="cg-tint" />
      </div>

      <header className="cg-nav">
        <div className="cg-nav-in">
          <a className="cg-logo" href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <Logo size={38} />
            <span>{appName}</span>
          </a>
          <nav className="cg-links" aria-label="Sections">
            <button type="button" onClick={() => go('features')}>Features</button>
            <button type="button" onClick={() => go('departments')}>Departments</button>
            <button type="button" onClick={() => go('faq')}>FAQ</button>
          </nav>
          <div className="cg-nav-actions">
            <LanguageMenu icon />
            <ThemeToggle />
            <button type="button" className="cg-btn nav ghost" onClick={onSignIn}>Sign In</button>
            <button type="button" className="cg-btn nav gold" onClick={onSignUp}>Sign Up</button>
          </div>
        </div>
      </header>

      <section className="cg-hero" id="top">
        <span className="cg-badge"><i /> One platform for every citizen service</span>
        <h1>
          Empowering Citizens, Simplifying Services with <em>Smart Workflows</em>
        </h1>
        <p>
          {tagline || 'Education, Healthcare, Manufacturing and Civic services on one connected platform.'} Every request becomes an automated workflow that checks the
          details, saves the record and emails the right people.
        </p>
        <div className="cg-cta">
          <button type="button" className="cg-btn gold-outline" onClick={onSignUp}>Get Started Free</button>
          <button type="button" className="cg-btn ghost" onClick={() => go('features')}>Discover Features</button>
        </div>
        <ul className="cg-stats">
          <li><strong><CountUp value={live.length} /></strong><span>Live departments</span></li>
          <li><strong>100%</strong><span>Runs tracked in history</span></li>
          <li><strong>Instant</strong><span>Email confirmations</span></li>
        </ul>
      </section>

      <div className="cg-wrap">
        <section id="departments" className="cg-section">
          <span className="cg-kicker">Department portals</span>
          <h2 className="cg-title">Designed for Every Department</h2>
          <p className="cg-lead">Whether you are a student, a patient, a plant engineer or a resident, each department has its own dedicated services.</p>
          <div className="cg-roles">
            {live.map((d, idx) => (
              <Reveal key={d.id} delay={idx * 90} className={`cg-role${idx === 1 ? ' raised' : ''}`}>
                <div className="cg-role-top">
                  <span className="cg-tag">{d.name.split(' ')[0]}</span>
                  <span className="cg-tag dim">Live</span>
                </div>
                <h3>{d.name}</h3>
                <p>{d.description}</p>
                <ul>
                  {LIVE[d.id].map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <button type="button" className="cg-btn gold block" onClick={onSignIn}>Sign in to enter {d.name.split(' ')[0]}</button>
              </Reveal>
            ))}
          </div>
          {soon.length > 0 && <p className="cg-soon">Coming soon: {soon.map((d) => d.name).join(', ')}.</p>}
        </section>

        <section id="features" className="cg-section">
          <span className="cg-kicker">Platform highlights</span>
          <h2 className="cg-title">Complete Service and Analytics Ecosystem</h2>
          <p className="cg-lead">Every feature is built to make public services faster, clearer and easier to follow.</p>
          <div className="cg-features">
            {FEATURES.map(([t, text], idx) => (
              <Reveal key={t} delay={idx * 70} className="cg-card">
                <b>{String(idx + 1).padStart(2, '0')}</b>
                <h3>{t}</h3>
                <p>{text}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="cg-section">
          <span className="cg-kicker">How it works</span>
          <h2 className="cg-title">Four Simple Steps</h2>
          <ol className="cg-steps">
            {STEPS.map(([t, text], idx) => (
              <Reveal as="li" key={t} delay={idx * 100} className="cg-card">
                <b>{String(idx + 1).padStart(2, '0')}</b>
                <h3>{t}</h3>
                <p>{text}</p>
              </Reveal>
            ))}
          </ol>
        </section>

        <section id="faq" className="cg-section cg-faq">
          <span className="cg-kicker">Questions</span>
          <h2 className="cg-title">Common Questions</h2>
          <Accordion items={FAQ} />
        </section>

        <section className="cg-final">
          <h2 className="cg-title">Ready to Simplify Your Services?</h2>
          <p className="cg-lead">Create your account in a minute and start using every department’s services.</p>
          <div className="cg-cta">
            <button type="button" className="cg-btn gold" onClick={onSignUp}>Create an account</button>
            <button type="button" className="cg-btn ghost" onClick={onSignIn}>Sign in</button>
          </div>
        </section>

        <footer className="cg-foot">
          <div className="cg-foot-brand">
            <Logo size={30} />
            <div>
              <strong>{appName}</strong>
              <span>Education, Health and Industry services on one connected platform.</span>
            </div>
          </div>
          <nav aria-label="Footer">
            <h4>Navigation</h4>
            <button type="button" onClick={onSignIn}>Sign in</button>
            <button type="button" onClick={onSignUp}>Sign up</button>
          </nav>
          <nav aria-label="Explore">
            <h4>Explore</h4>
            <button type="button" onClick={() => go('features')}>Features</button>
            <button type="button" onClick={() => go('departments')}>Departments</button>
          </nav>
          <p className="cg-copy">© {new Date().getFullYear()} {appName}. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}
