import DeptPage from '../components/DeptPage.jsx';

const C = {
  prefix: 'ED',
  kicker: 'Education services · fees, exams and placements',
  h1: ['Where learning', 'runs itself.'],
  sub: ['Small tasks, done once. Bold results, every time.', 'Services as simple as the people who use them.'],
  label: 'The education desk',
  way: ['Not just paperwork.', 'Progress.'],
  lead: 'We believe good administration doesn’t simply move files. It frees people to teach.',
  pillars: [
    ['book', 'Fees and attendance', 'Students below the minimum are flagged, parents and staff are emailed, and nothing slips through.'],
    ['check', 'Exams that mark themselves', 'Upload answer scripts and get marks, feedback and hall tickets with room-wise seating.'],
    ['user', 'Placements, simplified', 'Add a company drive, review exactly who is eligible, then notify them in one click.'],
  ],
};

export default function SchoolDept({ dept, list }) {
  return <DeptPage dept={dept} list={list} c={C} />;
}
