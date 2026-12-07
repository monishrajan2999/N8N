import { useCallback, useState } from 'react';
import Logo from '../components/Logo.jsx';
import BgDecor from '../components/BgDecor.jsx';
import LandingNav from '../components/LandingNav.jsx';
import DomainPlayer from '../components/DomainPlayer.jsx';
import DomainPanel from '../components/DomainPanel.jsx';
import { DOMAIN_TEXT, FAQ, TRUST } from '../components/LandingParts.jsx';
import DomainSolutions from '../components/DomainSolutions.jsx';
import HowItWorks from '../components/HowItWorks.jsx';
import LoginScreen from '../components/LoginScreen.jsx';

/** Signed-out screen: landing content; every Sign in button switches to the split-screen login. */
export default function Landing({ appName, onLoggedIn }) {
  const [open, setOpen] = useState(false);
  const back = useCallback(() => setOpen(false), []);

  if (open) return <LoginScreen appName={appName} onLoggedIn={onLoggedIn} onBack={back} />;

  return (
    <main className="landing lp-solo" id="top">
      <LandingNav appName={appName} onSignIn={() => setOpen(true)} />
      <BgDecor />
      <div className="lp-page">
        <section className="hm-hero lp-signin-hero">
          <span className="hero-orb hero-orb-1" aria-hidden="true" />
          <span className="hero-orb hero-orb-2" aria-hidden="true" />
          <span className="hero-grid" aria-hidden="true" />
          <div className="hm-hero-copy">
            <p className="lp-eyebrow">Workflow Hub</p>
            <h1>
              One hub to run <span className="hl">every workflow.</span>
            </h1>
            <p>
              Workflow Hub turns your n8n automations into simple forms. Pick a domain, fill in the form and the workflow
              runs for you. No n8n knowledge needed.
            </p>
            <div className="hero-ctas">
              <button type="button" className="lp-btn lp-hero-cta" onClick={() => setOpen(true)}>
                Get started <span className="lp-btn-dot" aria-hidden="true" />
              </button>
              <a href="#how" className="hero-ghost">
                See how it works
              </a>
            </div>
          </div>
          <div className="hero-float">
            <DomainPlayer />
          </div>
        </section>
        <ul className="lp-trust" aria-label="Why it is safe">
          {TRUST.map((t) => (
            <li key={t}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12l5 5L20 7" />
              </svg>
              {t}
            </li>
          ))}
        </ul>
        <HowItWorks />
        <DomainSolutions />
        <div className="dpanels lp-preview" id="domains">
          {DOMAIN_TEXT.map((d, i) => (
            <DomainPanel key={d.name} d={d} index={i} />
          ))}
        </div>

        <section className="lp-faq" id="faq">
          <p className="lp-eyebrow">FAQ</p>
          <h2>Questions, answered</h2>
          <div className="lp-faq-list">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="lp-end lp-final">
          <h2>Ready to run your first workflow?</h2>
          <p>Sign in and pick a domain. It takes less than a minute.</p>
          <button type="button" className="lp-btn" onClick={() => setOpen(true)}>
            Sign in <span className="lp-btn-dot" aria-hidden="true" />
          </button>
        </section>
      </div>

      <footer className="lp-footer ft">
        <div className="ft-grid">
          <div className="ft-brand">
            <span className="lp-brand">
              <Logo size={26} /> {appName}
            </span>
            <p>Simple forms for your n8n automations across healthcare, education and manufacturing.</p>
            <button type="button" className="ln-signin" onClick={() => setOpen(true)}>
              Sign in
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
          <nav aria-label="Product">
            <h4>Product</h4>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
          </nav>
          <nav aria-label="Domains">
            <h4>Domains</h4>
            {DOMAIN_TEXT.map((d) => (
              <a key={d.name} href={`#domain-${d.name.toLowerCase()}`}>
                {d.name}
              </a>
            ))}
          </nav>
        </div>
        <div className="ft-bottom">
          <span>© {new Date().getFullYear()} {appName}</span>
          <span>Built on n8n</span>
        </div>
      </footer>

    </main>
  );
}
