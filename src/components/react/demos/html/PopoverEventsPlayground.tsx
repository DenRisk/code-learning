'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-popover.css';

// beforetoggle und toggle mitlesen (html/popover). Echter Button mit popovertarget und echtes Popover, festes Markup.
// Die Zeilen im Protokoll kommen aus den Events selbst (type, oldState, newState).

const MAX_LINES = 4;

export default function PopoverEventsPlayground() {
  const uid = useId();
  const popId = `${uid}-pop`;
  const [blocked, setBlocked] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const pop = useRef<HTMLDivElement>(null);
  const block = useRef(blocked);

  useEffect(() => {
    block.current = blocked;
  }, [blocked]);

  useEffect(() => {
    const el = pop.current;
    if (!el) return;
    const add = (line: string) => setLog((cur) => [...cur, line].slice(-MAX_LINES));
    const onEvent = (event: Event) => {
      const e = event as ToggleEvent;
      add(`${e.type}: ${e.oldState} → ${e.newState}`);
      if (e.type === 'beforetoggle' && e.newState === 'open' && block.current) {
        e.preventDefault();
        add('verhindert, es bleibt zu');
      }
    };
    el.addEventListener('beforetoggle', onEvent);
    el.addEventListener('toggle', onEvent);
    return () => {
      el.removeEventListener('beforetoggle', onEvent);
      el.removeEventListener('toggle', onEvent);
    };
  }, []);

  const reset = () => {
    const el = pop.current;
    if (el && 'popover' in el && el.matches(':popover-open')) el.hidePopover();
    setBlocked(false);
    // Das toggle-Event vom Schließen kommt später als dieser Code
    window.setTimeout(() => setLog([]), 50);
  };

  return (
    <Playground
      title="Events mitlesen"
      task="Öffne die Hilfe und schließ sie wieder."
      controls={<Toggle label="Öffnen verhindern" checked={blocked} onChange={setBlocked} />}
      preview={
        <div className="popl-stage popl-stage-events">
          <button type="button" className="popl-btn" popoverTarget={popId}>
            Hilfe
          </button>
          <div ref={pop} id={popId} popover="auto" className="popl-pop popl-help">
            Pflichtfelder haben ein Sternchen.
          </div>
        </div>
      }
      result={
        log.length ? (
          <ol className="popl-log">
            {log.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ol>
        ) : (
          <p className="popl-log">Noch kein Event.</p>
        )
      }
      onReset={reset}
    />
  );
}
