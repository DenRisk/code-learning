'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
import { Select } from '@/components/playground/controls';
import { Icon } from '../../Icon';
import '../../../../styles/demos/testen.css';

interface Item {
  id: string;
  text: ReactNode;
  how: ReactNode;
  wcag?: string;
}

interface Group {
  title: string;
  items: Item[];
}

const GROUPS: Group[] = [
  {
    title: 'Automatik und Grundgerüst',
    items: [
      {
        id: 'ci',
        text: 'Linter und axe-Tests laufen in CI ohne Fehler.',
        how: (
          <>
            Prüfe, ob ein Linter mit Barrierefreiheitsregeln (z.B. html-validate) aktiv ist und ein axe-Test mit den Tags für WCAG 2.0, 2.1 und 2.2
            (Stufe A und AA) in der Pipeline läuft. Schau auch auf Ergebnisse mit dem Status „incomplete“. Die muss ein Mensch
            prüfen.
          </>
        ),
      },
      {
        id: 'title',
        text: (
          <>
            Der Seitentitel (<code>&lt;title&gt;</code>) ist eindeutig und beschreibt die Seite.
          </>
        ),
        how: 'Schau auf den Browser-Tab. Wenn fünf Tabs deiner Website offen sind: Weißt du am Titel, welcher welcher ist?',
        wcag: '2.4.2',
      },
      {
        id: 'lang',
        text: (
          <>
            <code>&lt;html lang="de"&gt;</code> ist gesetzt, Sprachwechsel im Text sind markiert.
          </>
        ),
        how: (
          <>
            In den DevTools das <code>html</code>-Element ansehen. Englische Zitate oder Begriffe bekommen ein eigenes{' '}
            <code>lang="en"</code>, damit der Screenreader richtig ausspricht.
          </>
        ),
        wcag: '3.1.1, 3.1.2',
      },
    ],
  },
  {
    title: 'Struktur und Inhalt',
    items: [
      {
        id: 'headings',
        text: 'Die Überschriften ergeben eine sinnvolle Gliederung.',
        how: (
          <>
            Öffne die Elementliste im Screenreader (NVDA: <kbd>NVDA</kbd>+<kbd>F7</kbd>, VoiceOver: Rotor mit <kbd>VO</kbd>+
            <kbd>U</kbd>) oder nutze WAVE. Liest sich die Liste wie ein Inhaltsverzeichnis?
          </>
        ),
        wcag: '1.3.1',
      },
      {
        id: 'landmarks',
        text: (
          <>
            Landmarks sind vorhanden: <code>header</code>, <code>nav</code>, <code>main</code>, <code>footer</code>.
          </>
        ),
        how: (
          <>
            Dieselbe Elementliste, Kategorie Landmarks. In NVDA springst du mit <kbd>D</kbd> von Landmark zu Landmark.
          </>
        ),
        wcag: '1.3.1',
      },
      {
        id: 'alt',
        text: (
          <>
            Alle Bilder haben passenden Alt-Text, dekorative Bilder <code>alt=""</code>.
          </>
        ),
        how: 'Ein Tool sagt dir nur, ob alt fehlt. Ob der Text passt, entscheidest du. Würde dir der Satz am Telefon reichen, um zu verstehen, was das Bild zeigt?',
        wcag: '1.1.1',
      },
      {
        id: 'names',
        text: 'Buttons und Links haben verständliche Namen und korrekte Rollen.',
        how: (
          <>
            DevTools, Panel Elements, Tab Accessibility. Unter „Computed Properties“ stehen Name und Rolle, die der Browser
            berechnet hat. Im Screenreader springst du mit <kbd>B</kbd> von Button zu Button und mit <kbd>K</kbd> von Link zu
            Link (NVDA).
          </>
        ),
        wcag: '4.1.2',
      },
    ],
  },
  {
    title: 'Tastatur und Fokus',
    items: [
      {
        id: 'skip',
        text: 'Ein Skip-Link ist vorhanden und funktioniert.',
        how: (
          <>
            Adresszeile anklicken, dann <kbd>Tab</kbd>. Erscheint „Zum Inhalt springen“? Nach <kbd>Enter</kbd> muss der
            nächste <kbd>Tab</kbd> im Hauptinhalt landen.
          </>
        ),
        wcag: '2.4.1',
      },
      {
        id: 'keyboard',
        text: 'Alles ist per Tastatur erreichbar und bedienbar, ohne Tastaturfalle.',
        how: (
          <>
            Maus weglegen. Mit <kbd>Tab</kbd> und <kbd>Shift</kbd>+<kbd>Tab</kbd> durch die Seite. Links mit{' '}
            <kbd>Enter</kbd>, Buttons mit <kbd>Enter</kbd> und <kbd>Leertaste</kbd>, Checkboxen mit <kbd>Leertaste</kbd>,
            Radio-Buttons, Tabs und Menüs mit Pfeiltasten, Dialoge mit <kbd>Esc</kbd> schließen. Kommst du aus jedem Element
            wieder heraus?
          </>
        ),
        wcag: '2.1.1, 2.1.2',
      },
      {
        id: 'focus-visible',
        text: 'Der Fokus ist immer sichtbar, nichts verdeckt ihn.',
        how: 'Weißt du bei jedem Tab-Schritt, wo du bist? Achte besonders auf Elemente direkt unter einem Sticky-Header oder hinter einem Cookie-Banner.',
        wcag: '2.4.7, 2.4.11',
      },
      {
        id: 'order',
        text: 'Der Fokus folgt der Lesereihenfolge. Dialoge halten ihn und geben ihn zurück.',
        how: (
          <>
            Springt der Fokus quer über die Seite? Verdächtig sind <code>tabindex</code>-Werte ab 1. Bei Dialogen: Fokus rein,
            bei modalen Dialogen drin bleiben, nach dem Schließen zurück auf den Auslöser.
          </>
        ),
        wcag: '2.4.3',
      },
    ],
  },
  {
    title: 'Formulare und Darstellung',
    items: [
      {
        id: 'forms',
        text: 'Formularfelder haben sichtbare Labels. Fehler stehen als Text da und werden vorgelesen.',
        how: 'Feld im Screenreader fokussieren: Wird die Beschriftung angesagt? Dann das Formular absichtlich falsch abschicken: Wird der Fehler vorgelesen, und verstehst du ihn?',
        wcag: '3.3.1, 3.3.2',
      },
      {
        id: 'contrast',
        text: 'Kontrast: Text mindestens 4,5:1 (große Schrift 3:1), UI-Elemente und Fokusrahmen 3:1.',
        how: 'axe und Lighthouse prüfen Textkontrast gut. Bei Text auf Bildern oder Verläufen und bei Fokusrahmen hilft ein Kontrast-Checker, zum Beispiel die Pipette in den DevTools.',
        wcag: '1.4.3, 1.4.11',
      },
      {
        id: 'zoom',
        text: '200 % Zoom ohne Verlust, bei 320 px Breite (400 %) kein horizontales Scrollen.',
        how: (
          <>
            Mit <kbd>Strg</kbd> bzw. <kbd>Cmd</kbd> und <kbd>+</kbd> auf 200 %: Überlappt etwas, wird Text abgeschnitten? Dann
            Fenster auf 1280 px und Zoom 400 % oder in den DevTools 320 px Breite. Das Viewport-Meta-Tag darf kein{' '}
            <code>user-scalable=no</code> und kein <code>maximum-scale=1</code> enthalten.
          </>
        ),
        wcag: '1.4.4, 1.4.10',
      },
    ],
  },
];

const ALL_IDS = GROUPS.flatMap((g) => g.items.map((i) => i.id));
const STORAGE_KEY = 'cl-checklist-testen';

function readStored(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string' && ALL_IDS.includes(x)) : [];
  } catch {
    return [];
  }
}

function writeStored(ids: string[]) {
  try {
    if (ids.length === 0) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    /* Speicher nicht verfügbar (z.B. privater Modus): Die Liste funktioniert trotzdem. */
  }
}

const GROUP_OPTIONS = GROUPS.map((g, i) => ({ value: String(i), label: `${i + 1}. ${g.title}` }));

/**
 * Lektion „Testen“: Prüf-Checkliste zum Abhaken, ein Bereich pro Ansicht.
 * Ist eine Anleitung offen, zeigt die Liste nur diesen Punkt. So bleibt alles auf einem Bildschirm.
 * Der Stand bleibt in diesem Browser gespeichert.
 */
export default function TestChecklist() {
  const id = useId();
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [groupIndex, setGroupIndex] = useState(0);
  const [open, setOpen] = useState<string | null>(null);

  // Erst nach dem Hydrieren laden, damit Server- und Client-Markup gleich sind.
  useEffect(() => {
    setChecked(new Set(readStored()));
  }, []);

  // Gespeichert wird direkt bei der Änderung, nicht in einem Effekt. Sonst löscht der
  // doppelte Effekt-Lauf im StrictMode (npm run dev) den Stand vor dem Laden.
  const save = (next: Set<string>) => {
    setChecked(next);
    writeStored([...next]);
  };
  const toggle = (key: string) => {
    const next = new Set(checked);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    save(next);
  };
  const go = (i: number) => {
    setGroupIndex(i);
    setOpen(null);
  };

  const total = ALL_IDS.length;
  const done = checked.size;
  const group = GROUPS[groupIndex]!;
  const nextIndex = (groupIndex + 1) % GROUPS.length;
  const items = open === null ? group.items : group.items.filter((i) => i.id === open);

  return (
    <MiniPlayground
      title="Prüf-Checkliste vor dem Merge"
      task={done < total && 'Rund eine Viertelstunde. Dein Stand bleibt nur in diesem Browser gespeichert.'}
      controls={<Select label="Bereich" value={String(groupIndex)} options={GROUP_OPTIONS} onChange={(v) => go(Number(v))} />}
      result={
        <>
          <strong>
            {done === total ? `Alle ${total} Punkte geprüft.` : `${done} von ${total} Punkten geprüft.`}
          </strong>{' '}
          {done === total && 'Lass jetzt noch Menschen mit Behinderung testen, wenn du kannst.'}
          <span className="sr-only"> Bereich: {group.title}.</span>
        </>
      }
    >
      <ul className="tst-items" aria-label={group.title}>
        {items.map((item) => {
          const isOpen = open === item.id;
          const textId = `${id}-${item.id}-text`;
          const panelId = `${id}-${item.id}-how`;
          return (
            <li key={item.id} className="tst-item" data-checked={checked.has(item.id) || undefined}>
              <div className="tst-row">
                <label className="tst-check">
                  <input type="checkbox" checked={checked.has(item.id)} onChange={() => toggle(item.id)} />
                  <span id={textId}>{item.text}</span>
                </label>
                <button
                  type="button"
                  className="tst-how-btn"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  aria-describedby={textId}
                  onClick={() => setOpen(isOpen ? null : item.id)}
                >
                  <span>
                    Wie<span className="sr-only"> prüfe ich das</span>?
                  </span>
                  <Icon name="chevronDown" size={14} strokeWidth={2.5} />
                </button>
              </div>
              <div id={panelId} className="tst-how" hidden={!isOpen}>
                <p>{item.how}</p>
                {item.wcag && <p className="tst-how-wcag">WCAG {item.wcag}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="tst-actions">
        <button type="button" className="tst-btn" onClick={() => save(new Set())}>
          Alle Haken entfernen
        </button>
        <button type="button" className="tst-btn" onClick={() => go(nextIndex)}>
          {nextIndex === 0 ? 'Zum Anfang' : 'Weiter'}
          <Icon name="arrowRight" size={16} />
        </button>
      </div>
    </MiniPlayground>
  );
}
