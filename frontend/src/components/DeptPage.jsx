import DeptBanner from './DeptBanner.jsx';
import Emblem from './Emblem.jsx';
import Icon from './Icon.jsx';
import { Reveal } from './Motion.jsx';
import ServiceTile from './ServiceTile.jsx';

/** Department page in the editorial style: full-bleed hero, service cards, "way" section. Used by every department. */
export default function DeptPage({ dept, list, c }) {
  return (
    <div className="school">
      <header className="sc-hero">
        <DeptBanner dept={dept} />
        <div className="sc-hero-in">
          <p className="sc-kicker">
            <i /> {c.kicker}
          </p>
          <h1>
            <span>{c.h1[0]}</span>
            <span className="gold">{c.h1[1]}</span>
          </h1>
          <p className="sc-sub">
            {c.sub[0]}
            <br />
            {c.sub[1]}
          </p>
          <div className="sc-cta">
            <a href="#services" className="sc-btn gold-btn">
              Browse {list.length + (dept.automated?.length || 0)} services
            </a>
            <a href="#way" className="sc-btn ghost-btn">
              How it works
            </a>
          </div>
        </div>
      </header>

      <section id="services" className="sc-services" aria-label={`${dept.name} services`}>
        <div className="vp-cards">
          {list.map((sv, i) => (
            <Reveal key={sv.id} delay={(i % 3) * 80}>
              <ServiceTile system={sv} index={i} variant="mq" prefix={c.prefix} />
            </Reveal>
          ))}
          {(dept.automated || []).map((a, i) => (
            <Reveal key={a.id} delay={((list.length + i) % 3) * 80}>
              <div className="vp-card vp-card-auto">
                <span className="vp-card-tag">{c.prefix} / {String(list.length + i + 1).padStart(2, '0')}</span>
                <span className="vp-card-art">
                  <Emblem id="service" glyph={a.glyph} accent={dept.accent} size={96} />
                </span>
                <strong>{a.name}</strong>
                <span className="vp-card-desc">{a.what}</span>
                <span className="vp-card-more"><Icon name="clock" size={15} /> {a.when}</span>
                <i className="vp-corner" />
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal as="section" id="way" className="sc-way">
        <div className="sc-way-grid">
          <div>
            <p className="sc-label">{c.label}</p>
            <h2>
              {c.way[0]}
              <em>{c.way[1]}</em>
            </h2>
            <hr />
          </div>
          <div>
            <p className="sc-lead">{c.lead}</p>
            <p className="sc-body">{dept.details}</p>
            <ul className="sc-pillars">
              {c.pillars.map(([icon, title, text]) => (
                <li key={title}>
                  <Icon name={icon} size={26} />
                  <strong>{title}</strong>
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
