'use client';

import { useEffect, useRef, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/reaktionszeit.css';

// performance/performance-arten: Wie fühlt sich eine Wartezeit an?
// Der Button wartet die gewählte Zeit (setTimeout), dann ist „gespeichert“.
// Mit „Sofort reagieren“ zeigt er schon beim Klick, dass er arbeitet.

type Delay = '50' | '100' | '300' | '1000' | '3000';
const DELAYS: { value: Delay; label: string }[] = [
  { value: '50', label: '50 ms' },
  { value: '100', label: '100 ms' },
  { value: '300', label: '300 ms' },
  { value: '1000', label: '1 s' },
  { value: '3000', label: '3 s' },
];

// Grenzen nach Nielsen (0,1 s, 1 s, 10 s) und der Tabelle in High Performance Browser Networking
const feel = (ms: number) =>
  ms <= 100 ? 'fühlt sich sofort an' : ms <= 300 ? 'kleine, spürbare Verzögerung' : ms < 1000 ? '„der Rechner arbeitet“' : 'Gedanke reißt ab, Feedback nötig';

export default function ReaktionszeitPlayground() {
  const [delay, setDelay] = useState<Delay>('300');
  const [feedback, setFeedback] = useState(false);
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const click = () => {
    window.clearTimeout(timer.current);
    setState('busy');
    timer.current = window.setTimeout(() => setState('done'), Number(delay));
  };
  const reset = () => {
    window.clearTimeout(timer.current);
    setDelay('300');
    setFeedback(false);
    setState('idle');
  };

  const label = state === 'done' ? 'Gespeichert ✓' : state === 'busy' && feedback ? 'Speichert …' : 'Speichern';

  return (
    <Playground
      title="Wie lang ist kurz?"
      task={<>Stell eine Wartezeit ein und klick auf Speichern. Ab wann merkst du die Pause? Schalte dann „Sofort reagieren“ ein.</>}
      controls={
        <>
          <Segmented label="Wartezeit nach dem Klick" value={delay} options={DELAYS} onChange={(v) => { setDelay(v); setState('idle'); }} />
          <Toggle label="Sofort reagieren" hint="Button zeigt beim Klick, dass er arbeitet" checked={feedback} onChange={(v) => { setFeedback(v); setState('idle'); }} />
        </>
      }
      preview={
        <div className="rz-stage">
          <button type="button" className="rz-btn" data-busy={state === 'busy' && feedback ? '' : undefined} data-done={state === 'done' ? '' : undefined} onClick={click}>
            {label}
          </button>
          <p className="rz-status" role="status">
            {state === 'done' ? `Fertig nach ${delay} ms` : '\u00A0'}
          </p>
        </div>
      }
      computed={[{ label: 'Wirkung', value: feel(Number(delay)) }]}
      note={<>Gleiche Wartezeit, anderes Gefühl: Mit sofortiger Rückmeldung wirken auch 1 s noch geordnet. Ohne sie fragst du dich, ob der Klick angekommen ist.</>}
      onReset={reset}
    />
  );
}
