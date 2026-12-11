import DeptPage from '../components/DeptPage.jsx';

const C = {
  prefix: 'CV',
  kicker: 'Civic services · complaints, repairs and follow-up',
  h1: ['Better streets,', 'faster fixes.'],
  sub: ['Garbage, streetlights, water supply and more.', 'Reported once, tracked until it is fixed.'],
  label: 'The civic desk',
  way: ['Not just complaints.', 'Solutions.'],
  lead: 'A good civic service does not only take complaints. It makes sure every one is resolved.',
  pillars: [
    ['alert', 'Every complaint gets a ticket', 'You get a ticket number by email, and urgent complaints alert officials at once.'],
    ['check', 'Closed with one click', 'The officer marks the job done from the email, and you are told straight away.'],
    ['clock', 'Nothing left pending', 'Complaints still pending after two days are escalated every morning at 9 AM.'],
  ],
};

export default function CivicDept({ dept, list }) {
  return <DeptPage dept={dept} list={list} c={C} />;
}
