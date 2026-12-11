import DeptPage from '../components/DeptPage.jsx';

const C = {
  "prefix": "MQ",
  "kicker": "Manufacturing services · defects, stock and follow-up",
  "h1": [
    "Powering",
    "quality."
  ],
  "sub": [
    "Defects, stock levels and corrective actions.",
    "Logged, checked and followed up automatically."
  ],
  "label": "The quality desk",
  "way": [
    "Not just reports.",
    "Process."
  ],
  "lead": "Good quality control does not only log problems. It makes sure every one is closed.",
  "pillars": [
    [
      "alert",
      "Defects caught early",
      "High-risk defects are flagged and the right owner is emailed at once."
    ],
    [
      "check",
      "Stock that watches itself",
      "Items at or below minimum trigger an alert, with a daily automatic check."
    ],
    [
      "clock",
      "Downtime and follow-up",
      "Stopped machines and overdue corrective actions are chased automatically."
    ]
  ]
};

export default function IndustrialDept({ dept, list }) {
  return <DeptPage dept={dept} list={list} c={C} />;
}
