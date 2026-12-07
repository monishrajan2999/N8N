import { useEffect, useState } from 'react';
import DomainArt from './DomainArt.jsx';

/** Auto-playing "video" of each domain: scripted chat plus short info. Pauses on hover. */
const SCENES = [
  {
    domain: 'Healthcare',
    info: 'Appointments, blood donors, outpatient tokens, vaccination and visitor passes.',
    lines: [
      ['me', 'Register a blood donor for tomorrow.'],
      ['bot', 'Done. Donor saved and the team is notified.'],
      ['me', 'Issue an outpatient token.'],
      ['bot', 'Token 24 issued. Patient gets the queue link.'],
    ],
  },
  {
    domain: 'Education',
    info: 'Attendance alerts, fee reminders, exam hall tickets, answer scripts and placements.',
    lines: [
      ['me', 'Send the exam hall ticket to Priya.'],
      ['bot', 'Ticket generated and emailed.'],
      ['me', 'Add a new placement company.'],
      ['bot', 'Company added. Students invited to apply.'],
    ],
  },
  {
    domain: 'Manufacturing',
    info: 'Defects, machine downtime, low-stock alerts and corrective-action follow-up.',
    lines: [
      ['me', 'Report a defect on line 3.'],
      ['bot', 'Logged. Quality team alerted.'],
      ['me', 'Any machine downtime today?'],
      ['bot', 'Press 2 down 14 min. Maintenance notified.'],
    ],
  },
];
const STEP_MS = 1500;
const HOLD_MS = 2200;

export default function DomainPlayer() {
  const [scene, setScene] = useState(0);
  const [shown, setShown] = useState(0);
  const [paused, setPaused] = useState(false);
  const s = SCENES[scene];

  useEffect(() => {
    if (paused) return undefined;
    const t = setTimeout(
      () => {
        if (shown < s.lines.length) setShown(shown + 1);
        else {
          setScene((scene + 1) % SCENES.length);
          setShown(0);
        }
      },
      shown < s.lines.length ? STEP_MS : HOLD_MS,
    );
    return () => clearTimeout(t);
  }, [shown, scene, paused, s.lines.length]);

  const typing = shown < s.lines.length && s.lines[shown][0] === 'bot';
  const pick = (i) => {
    setScene(i);
    setShown(0);
  };

  return (
    <div className="dp" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="dp-tabs" role="tablist">
        {SCENES.map((x, i) => (
          <button key={x.domain} role="tab" aria-selected={i === scene} className={`dp-tab ${i === scene ? 'on' : ''}`} onClick={() => pick(i)}>
            {x.domain}
          </button>
        ))}
      </div>
      <div className="dp-screen">
        <div className="dp-head">
          <div className="dp-art"><DomainArt domain={s.domain} /></div>
          <div>
            <b>{s.domain}</b>
            <p>{s.info}</p>
          </div>
        </div>
        <div className="dp-chat" key={scene}>
          {s.lines.slice(0, shown).map(([who, text], i) => (
            <div key={i} className={`hm-bubble ${who} dp-in`}>{text}</div>
          ))}
          {typing && (
            <div className="hm-bubble bot dp-dots"><i /><i /><i /></div>
          )}
        </div>
        <div className="dp-bar"><span key={`${scene}-${paused}`} style={{ animationPlayState: paused ? 'paused' : 'running' }} /></div>
      </div>
    </div>
  );
}
