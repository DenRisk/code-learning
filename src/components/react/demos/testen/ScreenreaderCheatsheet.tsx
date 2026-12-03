'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Icon } from '../../Icon';
import '../../../../styles/demos/testen.css';

interface Row {
  action: string;
  /** Alternativen mit „ / “ getrennt, Tasten einer Kombination mit „+“ */
  keys: string;
}

interface Reader {
  id: 'nvda' | 'vo';
  name: string;
  platform: string;
  intro: ReactNode;
  rows: Row[];
  foot: string;
}

const READERS: Reader[] = [
  {
    id: 'nvda',
    name: 'NVDA',
    platform: 'Windows, kostenlos',
    intro: (
      <>
        <strong>NVDA-Taste</strong> ist standardmäßig <kbd>Einfg</kbd> (Insert), wahlweise die Feststelltaste. Im{' '}
        <strong>Lesemodus</strong> liest du die Seite wie ein Dokument und springst mit Buchstaben. Im{' '}
        <strong>Fokusmodus</strong> gehen deine Tasten direkt ins Formularfeld. Gut zusammen mit Firefox oder Chrome.
      </>
    ),
    rows: [
      { action: 'Sprache sofort stoppen', keys: 'Strg' },
      { action: 'Lesemodus und Fokusmodus umschalten', keys: 'NVDA+Leertaste' },
      { action: 'Alles ab hier vorlesen', keys: 'NVDA+Pfeil runter' },
      { action: 'Nächste Überschrift', keys: 'H' },
      { action: 'Überschrift einer bestimmten Ebene', keys: '1 bis 6' },
      { action: 'Nächster Link', keys: 'K' },
      { action: 'Nächstes Formularfeld', keys: 'F' },
      { action: 'Nächster Button', keys: 'B' },
      { action: 'Nächste Landmark', keys: 'D' },
      { action: 'Rückwärts springen', keys: 'Umschalt+Buchstabe' },
      { action: 'Elementliste (Überschriften, Links, Landmarks)', keys: 'NVDA+F7' },
      { action: 'NVDA beenden', keys: 'NVDA+Q' },
    ],
    foot: 'Laut Befehlsübersicht von NV Access, Desktop-Tastaturlayout. Tipp: Der Sprachausgabe-Betrachter im NVDA-Menü unter Extras zeigt das Gesprochene als Text.',
  },
  {
    id: 'vo',
    name: 'VoiceOver',
    platform: 'macOS, eingebaut',
    intro: (
      <>
        <strong>VO-Taste</strong> heißt: <kbd>Ctrl</kbd> und <kbd>Option</kbd> gedrückt halten (oder die Feststelltaste).
        Der <strong>Rotor</strong> zeigt Listen von Überschriften, Links und Landmarks: mit Pfeil links und rechts wählst du
        die Kategorie, mit Pfeil hoch und runter den Eintrag. Gut zusammen mit Safari.
      </>
    ),
    rows: [
      { action: 'VoiceOver ein- und ausschalten', keys: 'Cmd+F5' },
      { action: 'Sprache pausieren oder fortsetzen', keys: 'Ctrl' },
      { action: 'Nächstes oder vorheriges Element', keys: 'VO+Pfeil rechts / VO+Pfeil links' },
      { action: 'Element aktivieren („klicken“)', keys: 'VO+Leertaste' },
      { action: 'Ab hier bis zum Ende lesen', keys: 'VO+A' },
      { action: 'Rotor öffnen', keys: 'VO+U' },
      { action: 'Nächste Überschrift', keys: 'VO+Cmd+H' },
      { action: 'Vorherige Überschrift', keys: 'VO+Cmd+Shift+H' },
      { action: 'Nächster Link', keys: 'VO+Cmd+L' },
      { action: 'In eine Gruppe hinein oder heraus', keys: 'VO+Shift+Pfeil runter / VO+Shift+Pfeil hoch' },
      { action: 'Quick Nav ein oder aus', keys: 'VO+Q' },
      { action: 'Tastaturhilfe', keys: 'VO+K' },
    ],
    foot: 'Laut Apple-Support für VoiceOver auf dem Mac.',
  },
];

function Combo({ keys }: { keys: string }) {
  const alternatives = keys.split(' / ');
  return (
    <span className="tst-combo">
      {alternatives.map((alt, ai) => (
        <span key={ai} className="tst-combo">
          {ai > 0 && <span className="tst-combo-sep">oder</span>}
          {alt.includes(' bis ')
            ? alt.split(' bis ').map((k, ki) => (
                <span key={ki} className="tst-combo">
                  {ki > 0 && <span className="tst-combo-sep">bis</span>}
                  <kbd>{k}</kbd>
                </span>
              ))
            : alt.split('+').map((k, ki) => (
            <span key={ki} className="tst-combo">
              {ki > 0 && (
                <span className="tst-combo-sep" aria-hidden="true">
                  +
                </span>
              )}
              <kbd>{k}</kbd>
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

/**
 * Lektion „Testen“: Spickzettel für NVDA und VoiceOver als Registerkarten (Tabs-Muster mit Pfeiltasten).
 */
export default function ScreenreaderCheatsheet() {
  const id = useId();
  const [active, setActive] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (index: number) => {
    const next = (index + READERS.length) % READERS.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  // Tastatur nur innerhalb der Tab-Leiste: Pfeile, Pos1 und Ende
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') select(active + 1);
    else if (e.key === 'ArrowLeft') select(active - 1);
    else if (e.key === 'Home') select(0);
    else if (e.key === 'End') select(READERS.length - 1);
    else return;
    e.preventDefault();
  };

  return (
    <section className="gb not-prose" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="speaker" size={14} /> Spickzettel
          </p>
          <h3 id={`${id}-title`} className="gb-title">
            Die wichtigsten Screenreader-Tasten
          </h3>
        </div>
      </header>
      <p className="gb-task">
        Wähle deinen Screenreader. Die Registerkarten bedienst du auch mit den Pfeiltasten, so wie es Screenreader-Nutzer
        erwarten.
      </p>

      <div className="tst-panel">
        <div role="tablist" aria-label="Screenreader" className="tst-tablist" onKeyDown={onKeyDown}>
          {READERS.map((r, i) => (
            <button
              key={r.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${r.id}`}
              aria-selected={active === i}
              aria-controls={`${id}-panel-${r.id}`}
              tabIndex={active === i ? 0 : -1}
              className="tst-tab"
              onClick={() => setActive(i)}
            >
              {r.name}
              <span className="tst-tab-sub">{r.platform}</span>
            </button>
          ))}
        </div>

        {READERS.map((r, i) => (
          <div
            key={r.id}
            role="tabpanel"
            id={`${id}-panel-${r.id}`}
            aria-labelledby={`${id}-tab-${r.id}`}
            hidden={active !== i}
            tabIndex={0}
            className="tst-tabpanel"
          >
            <p className="tst-tabpanel-intro">{r.intro}</p>
            <table className="tst-keys">
              <caption>{r.name}: Tastenkürzel</caption>
              <thead>
                <tr>
                  <th scope="col">Aktion</th>
                  <th scope="col">Tasten</th>
                </tr>
              </thead>
              <tbody>
                {r.rows.map((row) => (
                  <tr key={row.action}>
                    <th scope="row">{row.action}</th>
                    <td>
                      <Combo keys={row.keys} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="tst-tabpanel-foot">{r.foot}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
