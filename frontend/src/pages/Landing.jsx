import Logo from '../components/Logo.jsx';
import DomainPlayer from '../components/DomainPlayer.jsx';
import DomainPanel, { useInView } from '../components/DomainPanel.jsx';
import { DOMAIN_TEXT, STEPS } from '../components/LandingParts.jsx';
import { LoginForm } from './Login.jsx';

/** Signed-out screen: the landing hero (pitch + auto-playing domain demo) beside the sign-in card. */
export default function Landing({ appName, onLoggedIn }) {
  const stepsRef = useInView(0.2);
  return (
    <main className="landing lp-solo">
      <header className="lp-bar">
        <span className="lp-brand">
          <Logo size={30} /> {appName}
        </span>
        <span className="lp-bar-tag">Healthcare · Education · Manufacturing</span>
      </header>
      <div className="lp-signin-grid">
        <div className="lp-left">
          <section className="hm-hero lp-signin-hero">
          <div className="hm-hero-copy">
            <p className="lp-eyebrow">Workflow Hub</p>
            <h1>One hub to run every workflow.</h1>
            <p>
              Workflow Hub turns your n8n automations into simple forms. Pick a domain, fill in the form and the workflow
              runs for you. No n8n knowledge needed.
            </p>
          </div>
          <DomainPlayer />
        </section>
          <div className="dpanels">
            {DOMAIN_TEXT.map((d, i) => (
              <DomainPanel key={d.name} d={d} index={i} />
            ))}
          </div>
          <ol className="lp-info-steps" ref={stepsRef}>
            {STEPS.map((st, i) => (
              <li key={st.title}><b>{i + 1}</b><span><strong>{st.title}.</strong> {st.text}</span></li>
            ))}
          </ol>
        </div>
        <aside className="lp-side">
          <section className="lp-login" aria-label="Sign in">
            <div className="lp-login-head lf-head">
              <Logo size={44} />
              <h1>Welcome back</h1>
              <p>Sign in to run your workflows.</p>
            </div>
            <LoginForm onLoggedIn={onLoggedIn} />
            <p className="lf-foot">Secure sign-in · {appName}</p>
          </section>
        </aside>
      </div>
    </main>
  );
}

