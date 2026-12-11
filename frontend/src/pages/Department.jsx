import { Link, useParams } from 'react-router-dom';
import DeptBanner from '../components/DeptBanner.jsx';
import Emblem from '../components/Emblem.jsx';
import HealthDept from './HealthDept.jsx';
import IndustrialDept from './IndustrialDept.jsx';
import CivicDept from './CivicDept.jsx';
import SchoolDept from './SchoolDept.jsx';
import Icon from '../components/Icon.jsx';
import { byDepartment } from '../departments.js';
import { groupSystems, useSystems } from '../systemsContext.jsx';
import { ServiceCard } from './Dashboard.jsx';

function AutoCard({ item }) {
  return (
    <article className="service auto-card">
      <div className="service-top">
        <span className="service-icon">
          <Icon name={item.icon || 'clock'} size={22} />
        </span>
        <span className="pill pill-ok">
          <Icon name="clock" size={13} />
          Automatic
        </span>
      </div>
      <h3>{item.name}</h3>
      <p className="service-desc">{item.what}</p>
      <p className="auto-when">
        <Icon name="clock" size={14} /> {item.when}
      </p>
      <details className="auto-more">
        <summary>What it does</summary>
        <ol>
          {item.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="muted small">
          Uses table{item.tables.length === 1 ? '' : 's'}: {item.tables.join(', ')}.{item.partOf ? ` Part of the "${item.partOf}" workflow.` : ''}
        </p>
      </details>
      <div className="service-foot">
        <span className="service-meta">Runs on its own in n8n. Nothing to fill in.</span>
      </div>
    </article>
  );
}

export default function Department() {
  const { id } = useParams();
  const { systems } = useSystems();
  if (!systems) {
    return (
      <div className="center-block">
        <span className="spinner" aria-label="Loading" />
      </div>
    );
  }
  const found = byDepartment(systems).find(([d]) => d.id === id);
  if (found && found[1].length === 0 && found[0].showWhenEmpty) {
    const [dept] = found;
    return (
      <div className="page">
        <section className="panel empty-state civic-soon">
          <Emblem id={dept.id} accent={dept.accent} size={72} />
          <h1>{dept.name}</h1>
          <p className="muted">{dept.description}</p>
          <p>Online services for this department are coming soon. Please check back shortly.</p>
          <Link to="/dashboard" className="btn btn-primary">Back to dashboard</Link>
        </section>
      </div>
    );
  }
  if (!found || found[1].length === 0) {
    return (
      <div className="panel empty-state">
        <h1>Department not available</h1>
        <p className="muted">This department has no online services yet.</p>
        <Link to="/" className="btn btn-primary">
          Back to home
        </Link>
      </div>
    );
  }
  const [dept, list] = found;
  if (dept.id === 'education') return <SchoolDept dept={dept} list={list} />;
  if (dept.id === 'healthcare') return <HealthDept dept={dept} list={list} />;
  if (dept.id === 'manufacturing') return <IndustrialDept dept={dept} list={list} />;
  if (dept.id === 'civic') return <CivicDept dept={dept} list={list} />;
  return (
    <div className="page" style={{ '--accent': dept.accent }}>
      <header className={'dept-head with-video'}>
        <DeptBanner dept={dept} />
        <Emblem id={dept.id} accent={dept.accent} size={72} />
        <div>
          <h1>{dept.name}</h1>
          <p className="muted">{dept.description}</p>
        </div>
      </header>
      {groupSystems(list).map(([group, items]) => (
        <section key={group} className="service-group">
          <h2 className="section-title">
            <Icon name="workflow" size={16} />
            {group}
            <span className="count">{items.length}</span>
          </h2>
          <div className="services">
            {items.map((s) => (
              <ServiceCard key={s.id} system={s} />
            ))}
          </div>
        </section>
      ))}
      {dept.automated?.length > 0 && (
        <section className="service-group">
          <h2 className="section-title">
            <Icon name="clock" size={16} />
            Scheduled workflows
            <span className="count">{dept.automated.length}</span>
          </h2>
          <div className="services">
            {dept.automated.map((a) => (
              <AutoCard key={a.id} item={a} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
