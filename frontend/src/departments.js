// Departments shown on the portal. A department collects n8n system groups
// (the "group" field in backend/systems/*.json). Departments with no groups are
// listed as "Coming soon". To add a department's services, add its group names here.
export const DEPARTMENTS = [
  {
    id: 'education',
    video: '/videos/education.mp4', // students sitting and reading
    details: "Fee collection, attendance and exams run themselves. Upload a CSV and the portal flags students below the fee or attendance minimum, rates risk, emails parents and staff for approval, marks answer scripts, notifies eligible students of placement drives and issues exam hall tickets with room-wise seating.",
    name: 'Education',
    icon: 'book',
    accent: '#0f766e',
    description: 'Fee reminders, attendance alerts and automatic exam marking.',
    groups: ['Education Dept'],
  },
  {
    id: 'healthcare',
    video: '/videos/healthcare.mp4',
    details: "Hospital front-desk work without the queue. Book appointment slots, register blood donors and match them to urgent requests, enrol children for vaccination reminders and record each dose, and issue visitor passes that follow each ward's visiting hours.",
    name: 'Health & Family Welfare',
    icon: 'heart',
    accent: '#be123c',
    description: 'Appointments, blood donors, child vaccination and hospital visitor passes.',
    groups: ['Appointment Slot Booking', 'Blood Donor Matching', 'Child Vaccination Reminders', 'Visitor Pass and Visiting Hours'],
  },
  {
    id: 'manufacturing',
    video: '/videos/manufacturing.mp4',
    details: "Quality control on the shop floor. Log a defect and high-risk ones raise an alert at once, keep stock levels current with low-stock warnings, and let scheduled checks escalate repeated defects and chase overdue corrective actions.",
    name: 'Manufacturing & Industries',
    icon: 'workflow',
    accent: '#c2410c',
    description: 'Defect reporting, stock levels, repeat-defect escalation and corrective-action follow-up.',
    groups: ['Manufacturing Quality'],
  },
  {
    id: 'civic',
    name: 'Civic Services',
    icon: 'home',
    accent: '#1d4ed8',
    video: '/videos/home.mp4',
    description: 'Complaints about garbage, streetlights, water supply and other civic issues.',
    details: 'Civic problems reported once and followed to the end. Register a complaint and get a ticket number by email; garbage, streetlight and water complaints go straight to the officer in charge, who closes the ticket with one click so you are told when it is fixed. Complaints still pending after two days are escalated automatically every morning.',
    // Scheduled workflows with no form: shown as cards that explain what runs on its own.
    automated: [
      {
        id: 'civic-overdue-escalation',
        name: 'Overdue complaint escalation',
        glyph: 'clock',
        what: 'Complaints still Pending after two days are escalated to the officials by email, every day at 9 AM.',
        when: 'Runs automatically every day at 9 AM',
      },
    ],
    groups: ['Civic Services'], // set each civic workflow's "group" to this in backend/systems/*.json
    showWhenEmpty: true,
  },
  { id: 'revenue', name: 'Revenue', icon: 'wallet', accent: '#b45309', description: 'Certificates, land records and tax services.', groups: [] },
  { id: 'transport', name: 'Transport', icon: 'steps', accent: '#1d4ed8', description: 'Licences, vehicle registration and permits.', groups: [] },
  { id: 'agriculture', name: 'Agriculture', icon: 'layers', accent: '#4d7c0f', description: 'Farmer schemes, subsidies and advisories.', groups: [] },
  { id: 'welfare', name: 'Social Welfare', icon: 'user', accent: '#7c3aed', description: 'Pensions, scholarships and welfare schemes.', groups: [] },
];

export function departmentOf(system) {
  return DEPARTMENTS.find((d) => d.groups.includes(system.group)) ?? null;
}

/** [[department, systems[]], ...] for every department, plus "Other" if some system fits none. */
export function byDepartment(systems) {
  const list = DEPARTMENTS.map((d) => [d, (systems || []).filter((s) => d.groups.includes(s.group))]);
  const other = (systems || []).filter((s) => !departmentOf(s));
  if (other.length) {
    list.push([{ id: 'other', name: 'Other services', icon: 'workflow', accent: '#475569', description: '', groups: [] }, other]);
  }
  return list;
}
