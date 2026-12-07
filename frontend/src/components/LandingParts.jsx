/** Shared pieces of the landing look: backdrop petals and the copy for domains and steps. */

export const DOMAIN_TEXT = [
  {
    name: 'Healthcare',
    text: 'Patient-facing and front-desk workflows for clinics and hospitals.',
    users: 'Clinics, hospitals, front desk, nurses',
    result: 'Faster patient flow and fewer missed follow-ups.',
    items: ['Book appointment', 'Blood donor & request', 'Outpatient token', 'Call next patient', 'Vaccination', 'Visitor pass'],
    about: 'Book appointments, register blood donors and requests, issue outpatient queue tokens, call the next patient, track child vaccination and register visitors. Staff get instant confirmations and alerts.',
  },
  {
    name: 'Education',
    text: 'Day-to-day workflows for schools, colleges and placement cells.',
    users: 'Schools, colleges, exam cells, placement cells',
    result: 'Parents, students and staff stay informed without manual calls.',
    items: ['Attendance alert', 'Fee reminder', 'Exam hall ticket', 'Answer script evaluator', 'Placement drive'],
    about: 'Send attendance alerts, remind parents about fees, issue exam hall tickets, evaluate answer scripts and run placement drives. Students and parents are notified automatically.',
  },
  {
    name: 'Manufacturing',
    text: 'Shop-floor workflows for quality, production and stock.',
    users: 'Quality, production, stores, maintenance',
    result: 'Problems are caught early and escalated before they repeat.',
    items: ['Defect report', 'Downtime report', 'Low-stock alert', 'Corrective action follow-up', 'Repeat defect escalation'],
    about: 'Report defects, log machine downtime, get low-stock alerts and follow up on corrective actions. Repeat defects are escalated on a schedule so nothing is forgotten.',
  },
];

export const STEPS = [
  { title: 'Pick a domain', text: 'Open Healthcare, Education or Manufacturing and choose the workflow you need.' },
  { title: 'Fill in the form', text: 'Each workflow has a simple form. The hub sends it to your n8n and follows the steps for you.' },
  { title: 'Track the result', text: 'See each run finish, with success and failure counts for the day on the dashboard.' },
];

/** Soft out-of-focus petals for the hero backdrop. Pure SVG, nothing fetched. */
export function Petals() {
  return (
    <svg className="lp-petals" viewBox="0 0 900 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="lp-p1" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#ff6a3d" />
          <stop offset="1" stopColor="#ffb08a" />
        </linearGradient>
        <linearGradient id="lp-p2" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#ff8a5c" />
          <stop offset="1" stopColor="#ffd0b5" />
        </linearGradient>
        <filter id="lp-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
      </defs>
      <g filter="url(#lp-blur)">
        <path d="M520 560C430 440 470 250 600 150c70 90 130 210 70 330-30 60-90 100-150 80z" fill="url(#lp-p1)" opacity="0.92" />
        <path d="M470 520C340 470 300 330 360 240c120 20 230 110 250 230-60 60-100 80-140 50z" fill="url(#lp-p2)" opacity="0.85" />
        <path d="M600 470C680 380 790 330 860 280c10 110-30 220-130 280-50 25-110 10-130-40z" fill="url(#lp-p1)" opacity="0.8" />
        <path d="M700 120C760 60 840 60 900 90c-20 70-90 130-170 130-40-20-50-60-30-100z" fill="url(#lp-p2)" opacity="0.75" />
      </g>
      <path d="M560 700C575 600 610 520 650 470" fill="none" stroke="#2f6f6a" strokeWidth="9" strokeLinecap="round" opacity="0.55" filter="url(#lp-blur)" />
    </svg>
  );
}

export const TRUST = ['Built on n8n', 'Runs on your own n8n server', 'Sign-in protected', 'No run data stored permanently'];

export const FAQ = [
  {
    q: 'Do I need to know n8n?',
    a: 'No. Each workflow is a simple form. Fill it in and the hub runs the n8n workflow for you.',
  },
  {
    q: 'Where does my data go?',
    a: 'Straight to your own n8n workflows. The hub keeps run results in memory only, and they are cleared when the server restarts.',
  },
  {
    q: 'Which domains are available?',
    a: 'Healthcare, Education and Manufacturing. Each has its own set of ready-to-run workflows.',
  },
  {
    q: 'Can we add our own workflows?',
    a: 'Yes. Import an n8n workflow and it appears in the right domain with its own form.',
  },
  {
    q: 'How do I see if a run worked?',
    a: 'Every run shows its status live. The dashboard counts successful and failed runs for the day.',
  },
];
