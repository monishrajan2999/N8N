import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';

const PAGES = [['/dashboard', 'Dashboard'], ['/history', 'Run history'], ['/account', 'My account'], ['/settings', 'Settings'], ['/help', 'Help']];
// Replace with your helpdesk details.
const CONTACT = { email: 'support@citizenportal.example', hours: 'Helpdesk: Mon–Sat, 9:00 am – 6:00 pm', office: 'Citizen Services Help Centre' };
const DEPTS = [['education', 'Education'], ['healthcare', 'Health & Family Welfare'], ['manufacturing', 'Manufacturing & Industries'], ['civic', 'Civic Services']];

/** Site footer: brand, quick links to the main pages and departments. */
export default function Footer({ appName }) {
  return (
    <footer className="site-footer">
      <div className="sf-grid">
        <div className="sf-brand">
          <Link to="/dashboard" className="sf-logo"><Logo size={36} /><b>{appName}</b></Link>
          <p>One place to reach government services. Pick a department, fill in the form and follow your request live.</p>
        </div>
        <nav aria-label="Pages">
          <h4>Pages</h4>
          {PAGES.map(([to, t]) => <Link key={to} to={to}>{t}</Link>)}
        </nav>
        <nav aria-label="Departments">
          <h4>Departments</h4>
          {DEPTS.map(([id, t]) => <Link key={id} to={`/departments/${id}`}>{t}</Link>)}
        </nav>
        <div>
          <h4>Contact us</h4>
          <ul className="sf-contact">
            <li><Icon name="mail" size={17} /><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
            <li><Icon name="info" size={17} /><span>{CONTACT.hours}</span></li>
            <li><Icon name="shield" size={17} /><span>{CONTACT.office}</span></li>
          </ul>
        </div>
      </div>
      <div className="sf-base">© {new Date().getFullYear()} {appName}. All rights reserved.</div>
    </footer>
  );
}
