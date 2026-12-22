'use client';

import { useEffect, useRef, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-cdk-overlay.css';

/*
 * Zwei kleine Modelle für angular/cdk-overlay (Aufgaben-Board mit Aktionsmenü und Löschdialog).
 * Hier läuft kein Angular und kein CDK. Nachgebaut ist nur dokumentiertes Verhalten
 * (Quellcode angular/components 22.3.x, geprüft Dezember 2026):
 * - FlexibleConnectedPositionStrategy.apply(): Die erste Position, die ganz in den Viewport passt,
 *   gewinnt. Passt keine, gewinnt die mit der größten sichtbaren Fläche (ohne Push).
 * - DialogRef: Escape und Backdrop-Klick rufen close() ohne Ergebnis auf, closed liefert undefined.
 *   Der Fokus geht beim Öffnen auf das erste Tab-Ziel und beim Schließen zurück.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Positionen mit Ausweichplan                                                              */
/* ------------------------------------------------------------------------------------------ */

type Lage = 'oben' | 'unten';

const VIEW_H = 160;
const BTN_H = 26;
const MENU_H = 84;
const BTN_TOP: Record<Lage, number> = { oben: 12, unten: VIEW_H - BTN_H - 8 };

const POS_BELOW = "{ originY: 'bottom', overlayY: 'top' },";
const POS_ABOVE = "{ originY: 'top', overlayY: 'bottom' },";

export function PositionPlayground() {
  const [lage, setLage] = useState<Lage>('oben');
  const [fallback, setFallback] = useState(true);

  const btnTop = BTN_TOP[lage];
  const belowTop = btnTop + BTN_H;
  const aboveTop = btnTop - MENU_H;
  const belowFits = belowTop + MENU_H <= VIEW_H;
  const aboveFits = aboveTop >= 0;

  let chosen: 'unten' | 'oben';
  let msg: string;
  if (belowFits) {
    chosen = 'unten';
    msg = 'Position 1 (unten) passt ganz in den Viewport. Das CDK nimmt sie und prüft nicht weiter.';
  } else if (fallback && aboveFits) {
    chosen = 'oben';
    msg = 'Unten passt nicht. Position 2 (oben) passt ganz: Das Menü klappt nach oben.';
  } else {
    chosen = 'unten';
    const out = belowTop + MENU_H - VIEW_H;
    msg = `Keine Position passt. Das CDK nimmt die, die am wenigsten herausragt: ${out} px fehlen unten.`;
  }
  const menuTop = chosen === 'unten' ? belowTop : aboveTop;
  const cut = menuTop + MENU_H > VIEW_H;

  const reset = () => {
    setLage('oben');
    setFallback(true);
  };

  return (
    <div className="ngov-mini">
      <Playground
        title="Wohin klappt das Menü?"
        task={<p>Verschieb die Karte und schalte den Ausweichplan um.</p>}
        onReset={reset}
        controls={
          <div className="ngov-ctl">
            <Segmented
              label="Karte"
              value={lage}
              options={[
                { value: 'oben', label: 'Oben' },
                { value: 'unten', label: 'Unten' },
              ]}
              onChange={setLage}
            />
            <Toggle label="Ausweichplan" checked={fallback} onChange={setFallback} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngov-stack">
            <pre className="ngov-code" aria-label="Positionsliste">
              <code>
                <span data-on={chosen === 'unten' || undefined}>{POS_BELOW}</span>
                {'\n'}
                {fallback ? (
                  <span data-on={chosen === 'oben' || undefined}>{POS_ABOVE}</span>
                ) : (
                  <span className="ngov-dim">{'// kein Ausweichplan'}</span>
                )}
              </code>
            </pre>
            <div
              className="ngov-view"
              style={{ height: VIEW_H }}
              role="img"
              aria-label={`Viewport: Karte ${lage}, Menü ${chosen}${cut ? ', unten abgeschnitten' : ''}`}
            >
              <span className="ngov-view-label" aria-hidden="true">
                Viewport
              </span>
              <span className="ngov-trigger" style={{ top: btnTop, height: BTN_H }} aria-hidden="true">
                Karte ⋯
              </span>
              <span
                className="ngov-menu"
                data-cut={cut || undefined}
                style={{ top: menuTop, height: MENU_H }}
                aria-hidden="true"
              >
                <span>Umbenennen</span>
                <span>Löschen</span>
                <span>Archivieren</span>
              </span>
            </div>
          </div>
        }
        result={
          <p role="status" className="ngov-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Was liefert closed?                                                                      */
/* ------------------------------------------------------------------------------------------ */

type Pruefung = 'strict' | 'loose';
type Weg = 'Löschen' | 'Abbrechen' | 'Esc' | 'Backdrop';

const TASKS = ['Bericht', 'Rechnung', 'Umzug', 'Steuer'];

const CHECK: Record<Pruefung, string> = {
  strict: 'if (ok === true) remove(id);',
  loose: 'if (ok !== false) remove(id);',
};

const RESULT: Record<Weg, string> = {
  Löschen: 'true',
  Abbrechen: 'false',
  Esc: 'undefined',
  Backdrop: 'undefined',
};

export function ClosedPlayground() {
  const [check, setCheck] = useState<Pruefung>('strict');
  const [tasks, setTasks] = useState<string[]>(TASKS);
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const openBtn = useRef<HTMLButtonElement>(null);
  const firstBtn = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Modell für autoFocus 'first-tabbable' und restoreFocus: true
  useEffect(() => {
    if (open) firstBtn.current?.focus();
    else if (wasOpen.current) openBtn.current?.focus();
    wasOpen.current = open;
  }, [open]);

  const reset = (c: Pruefung = check) => {
    setCheck(c);
    setTasks(TASKS);
    setOpen(false);
    setLog([]);
    wasOpen.current = false;
  };

  const close = (weg: Weg) => {
    const value = RESULT[weg];
    const removes = check === 'strict' ? value === 'true' : value !== 'false';
    setOpen(false);
    if (removes) setTasks((list) => list.slice(1));
    const bad = removes && weg !== 'Löschen';
    const line = `${weg} → ${value} → ${removes ? 'gelöscht' : 'bleibt'}${bad ? ' (Fehler)' : ''}`;
    setLog((l) => [...l, line].slice(-4));
  };

  const current = tasks[0];

  return (
    <div className="ngov-mini">
      <Playground
        title="Was liefert closed?"
        task={<p>Öffne den Dialog und schließ ihn auf allen vier Wegen.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngov-ctl">
            <Segmented
              label="Prüfung"
              value={check}
              options={[
                { value: 'strict', label: '=== true' },
                { value: 'loose', label: '!== false' },
              ]}
              onChange={(v) => reset(v)}
            />
            <button
              ref={openBtn}
              type="button"
              className="btn btn-ghost ngov-btn"
              onClick={() => setOpen(true)}
              disabled={open || !current}
            >
              Öffnen
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngov-stack">
            <pre className="ngov-code">
              <code>{CHECK[check]}</code>
            </pre>
            <div className="ngov-stage">
              <ul className="ngov-tasks" aria-label="Aufgaben">
                {tasks.length ? tasks.map((t) => <li key={t}>{t}</li>) : <li>Keine Aufgaben mehr</li>}
              </ul>
              {open && current && (
                <>
                  <button type="button" className="ngov-backdrop" onClick={() => close('Backdrop')}>
                    <span>Backdrop</span>
                  </button>
                  <div
                    className="ngov-dialog"
                    role="group"
                    aria-label="Modell des Dialogs"
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        e.preventDefault();
                        close('Esc');
                      }
                    }}
                  >
                    <p className="ngov-dialog-title">„{current}“ löschen?</p>
                    <div className="ngov-row">
                      <button ref={firstBtn} type="button" className="btn btn-ghost ngov-btn" onClick={() => close('Abbrechen')}>
                        Abbrechen
                      </button>
                      <button type="button" className="btn btn-ghost ngov-btn" onClick={() => close('Löschen')}>
                        Löschen
                      </button>
                      <button type="button" className="btn btn-ghost ngov-btn ngov-esc" onClick={() => close('Esc')}>
                        Esc
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        }
        result={
          <div role="status" className="ngov-result">
            {log.length ? (
              <ol className="ngov-log">
                {log.map((l, i) => (
                  <li key={i} data-bad={l.endsWith('(Fehler)') || undefined}>
                    {l}
                  </li>
                ))}
              </ol>
            ) : (
              <p>Noch nichts geschlossen.</p>
            )}
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. „Esc“ wirkt auch als Taste.</>}
      />
    </div>
  );
}
