'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-popover.css';

// auto, hint, manual im Vergleich (html/popover). Zwei echte Popovers direkt auf der Lern-Seite, festes Markup.
// Das Menü ist immer popover="auto", der Wert am Tipp ist wählbar. Ein Klick öffnet erst das Menü, dann den Tipp.
// Was offen bleibt, entscheidet der Browser. Die Demo liest es nach jedem toggle-Event aus :popover-open.

type Mode = 'auto' | 'hint' | 'manual';

interface State {
  menu: boolean;
  tip: boolean;
  /** Wert, den der Browser wirklich benutzt: ohne Support wird aus hint manual */
  used: string | null;
  touched: boolean;
}

const START: State = { menu: false, tip: false, used: null, touched: false };

function message({ menu, tip, used, touched }: State, mode: Mode) {
  if (!touched) return 'Noch ist nichts offen.';
  const manual = used === 'manual';
  const fallback = mode === 'hint' && manual ? 'Dein Browser macht aus hint manual. ' : '';
  if (menu && tip) return `${fallback}Klick daneben schließt ${manual ? 'nur das Menü' : 'beide'}.`;
  if (tip) return manual ? `${fallback}Der Tipp bleibt offen bis zum ×.` : 'Nur der Tipp ist offen, das Menü ist zu.';
  if (menu) return 'Nur das Menü ist offen.';
  return 'Beide sind zu.';
}

export default function PopoverModePlayground() {
  const uid = useId();
  const tipId = `${uid}-tip`;
  const [mode, setMode] = useState<Mode>('auto');
  const [state, setState] = useState<State>(START);
  const menu = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);

  const read = useCallback(() => {
    const m = menu.current;
    const t = tip.current;
    if (!m || !t || !('popover' in m)) return;
    setState((cur) => ({ ...cur, menu: m.matches(':popover-open'), tip: t.matches(':popover-open'), used: t.popover }));
  }, []);

  useEffect(() => {
    const boxes = [menu.current, tip.current];
    for (const box of boxes) box?.addEventListener('toggle', read);
    return () => {
      for (const box of boxes) box?.removeEventListener('toggle', read);
    };
  }, [read]);

  const closeAll = () => {
    for (const box of [menu.current, tip.current]) if (box && 'popover' in box && box.matches(':popover-open')) box.hidePopover();
  };

  const restart = (next: Mode) => {
    closeAll();
    setMode(next);
    setState(START);
  };

  const openBoth = () => {
    for (const box of [menu.current, tip.current]) if (box && 'popover' in box && !box.matches(':popover-open')) box.showPopover();
    setState((cur) => ({ ...cur, touched: true }));
    read();
  };

  return (
    <Playground
      title="Wer schließt wen?"
      task="Öffne beide. Klick dann daneben."
      controls={
        <Segmented
          label="popover am Tipp"
          value={mode}
          options={[
            { value: 'auto', label: 'auto' },
            { value: 'hint', label: 'hint' },
            { value: 'manual', label: 'manual' },
          ]}
          onChange={restart}
        />
      }
      preview={
        <div className="popl-stage popl-stage-mode">
          <button type="button" className="popl-btn" onClick={openBoth}>
            Beide öffnen
          </button>
          <div ref={menu} popover="auto" className="popl-pop popl-menu">
            Menü (auto)
          </div>
          <div ref={tip} id={tipId} popover={mode} className="popl-pop popl-tip">
            Tipp ({mode})
            <button type="button" className="popl-x" aria-label="Tipp schließen" popoverTarget={tipId} popoverTargetAction="hide">
              ×
            </button>
          </div>
        </div>
      }
      result={message(state, mode)}
      onReset={() => restart('auto')}
    />
  );
}
