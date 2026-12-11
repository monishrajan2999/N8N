import DeptPage from '../components/DeptPage.jsx';

const C = {
  "prefix": "HC",
  "kicker": "Healthcare services · appointments, blood and vaccines",
  "h1": [
    "Care that",
    "reaches you."
  ],
  "sub": [
    "Book, register and get reminded in minutes.",
    "Services as caring as the people who run them."
  ],
  "label": "The health desk",
  "way": [
    "Not just records.",
    "Wellbeing."
  ],
  "lead": "Good health administration does not simply file forms. It gets people to the right care sooner.",
  "pillars": [
    [
      "clock",
      "Appointments",
      "Pick a department and a free hourly slot, and get a confirmation by email."
    ],
    [
      "heart",
      "Blood donor network",
      "Register once. Matching donors are emailed right away when a patient needs blood."
    ],
    [
      "check",
      "Vaccination reminders",
      "Child vaccinations are tracked and parents are reminded when the next dose is due."
    ]
  ]
};

export default function HealthDept({ dept, list }) {
  return <DeptPage dept={dept} list={list} c={C} />;
}
