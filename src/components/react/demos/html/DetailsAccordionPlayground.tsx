'use client';

import { useRef, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-details-summary.css';

// Akkordeon mit name (html/details-summary). Echte details-Elemente direkt auf der Lern-Seite, festes Markup.
// React schreibt open nur beim Einhängen (Versand). Danach öffnet und schließt der Browser allein.
// Die Demo liest nur mit: open aus dem DOM und die toggle-Events, die nach dem letzten Klick kamen.

type Mode = 'free' | 'group';

const ITEMS = [
  { title: 'Versand', text: '2 bis 3 Werktage.' },
  { title: 'Rückgabe', text: '30 Tage lang.' },
] as const;

const START_OPEN: string[] = [ITEMS[0].title];
const list = (names: string[]) => (names.length ? names.join(', ') : 'keinem');

export default function DetailsAccordionPlayground() {
  const [mode, setMode] = useState<Mode>('free');
  const [round, setRound] = useState(0);
  const [open, setOpen] = useState<string[]>(START_OPEN);
  const [events, setEvents] = useState<string[]>([]);
  const stage = useRef<HTMLDivElement>(null);
  /** Das toggle-Event vom Einhängen (Versand startet offen) nicht mitzählen */
  const clicked = useRef(false);

  const restart = (next: Mode) => {
    clicked.current = false;
    setMode(next);
    setRound((r) => r + 1);
    setOpen(START_OPEN);
    setEvents([]);
  };

  const onToggle = (title: string) => {
    if (!clicked.current) return;
    const all = Array.from(stage.current?.querySelectorAll('details') ?? []);
    setOpen(ITEMS.filter((_, i) => all[i]?.open).map((item) => item.title));
    setEvents((cur) => [...cur, title]);
  };

  return (
    <Playground
      title="Akkordeon"
      task="Lass Versand offen und öffne Rückgabe."
      controls={
        <Segmented
          label="Attribut am details"
          value={mode}
          options={[
            { value: 'free', label: 'ohne name' },
            { value: 'group', label: 'name="faq"' },
          ]}
          onChange={restart}
        />
      }
      preview={
        <div
          key={round}
          ref={stage}
          className="dsm-stage"
          onClickCapture={() => {
            clicked.current = true;
            setEvents([]);
          }}
        >
          {ITEMS.map((item, i) => (
            <details key={item.title} className="dsm-item" name={mode === 'group' ? 'faq' : undefined} open={i === 0} onToggle={() => onToggle(item.title)}>
              <summary>{item.title}</summary>
              <p>{item.text}</p>
            </details>
          ))}
        </div>
      }
      result={
        <p>
          <code>open</code> bei: {list(open)}
          <br />
          <code>toggle</code> von: {list(events)}
        </p>
      }
      onReset={() => restart('free')}
    />
  );
}
