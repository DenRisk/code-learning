'use client';

import { useState, type ReactNode } from 'react';
import { MiniPlayground, MiniViews } from '@/components/playground/MiniPlayground';
import { Segmented } from '@/components/playground/controls';
import '../../../../styles/demos/testen.css';

interface Row {
  action: string;
  /** Alternativen mit „ / “ getrennt, Tasten einer Kombination mit „+“ */
  keys: string;
}

type ReaderId = 'nvda' | 'vo';
type GroupId = 'basis' | 'jump';

interface Reader {
  name: string;
  /** Welche Taste ist gemeint? Immer sichtbar. */
  modifier: ReactNode;
  about: ReactNode;
  rows: Record<GroupId, Row[]>;
}

const READERS: Record<ReaderId, Reader> = {
  nvda: {
    name: 'NVDA',
    modifier: (
      <>
        <strong>NVDA-Taste:</strong> <kbd>Einfg</kbd> oder Feststelltaste
      </>
    ),
    about: (
      <>
        <p>NVDA läuft auf Windows und ist kostenlos. Gut zusammen mit Firefox oder Chrome. Die NVDA-Taste ist ab Werk Einfg (Insert).</p>
        <p>
          Im <strong>Lesemodus</strong> liest du die Seite wie ein Dokument und springst mit Buchstaben. Im <strong>Fokusmodus</strong> gehen
          deine Tasten direkt ins Formularfeld.
        </p>
        <p>Tipp: Der Sprachausgabe-Betrachter im NVDA-Menü unter Extras zeigt das Gesprochene als Text.</p>
        <p>Quelle: Befehlsübersicht von NV Access, Desktop-Tastaturlayout.</p>
      </>
    ),
    rows: {
      basis: [
        { action: 'Sprache sofort stoppen', keys: 'Strg' },
        { action: 'Lesemodus und Fokusmodus umschalten', keys: 'NVDA+Leertaste' },
        { action: 'Alles ab hier vorlesen', keys: 'NVDA+Pfeil runter' },
        { action: 'Elementliste (Überschriften, Links, Landmarks)', keys: 'NVDA+F7' },
        { action: 'NVDA beenden', keys: 'NVDA+Q' },
      ],
      jump: [
        { action: 'Nächste Überschrift', keys: 'H' },
        { action: 'Überschrift einer Ebene', keys: '1 bis 6' },
        { action: 'Nächster Link', keys: 'K' },
        { action: 'Nächstes Formularfeld', keys: 'F' },
        { action: 'Nächster Button', keys: 'B' },
        { action: 'Nächste Landmark', keys: 'D' },
        { action: 'Rückwärts springen', keys: 'Umschalt+Buchstabe' },
      ],
    },
  },
  vo: {
    name: 'VoiceOver',
    modifier: (
      <>
        <strong>VO:</strong> <kbd>Ctrl</kbd> + <kbd>Option</kbd> oder Feststelltaste
      </>
    ),
    about: (
      <>
        <p>VoiceOver ist in macOS eingebaut. Gut zusammen mit Safari. Die VO-Taste hältst du gedrückt, während du die andere Taste drückst.</p>
        <p>
          Der <strong>Rotor</strong> zeigt Listen von Überschriften, Links und Landmarks. Mit Pfeil links und rechts wählst du die Kategorie,
          mit Pfeil hoch und runter den Eintrag.
        </p>
        <p>Quelle: Apple-Support für VoiceOver auf dem Mac.</p>
      </>
    ),
    rows: {
      basis: [
        { action: 'VoiceOver ein- und ausschalten', keys: 'Cmd+F5' },
        { action: 'Sprache pausieren oder fortsetzen', keys: 'Ctrl' },
        { action: 'Ab hier bis zum Ende lesen', keys: 'VO+A' },
        { action: 'Element aktivieren („klicken“)', keys: 'VO+Leertaste' },
        { action: 'Quick Nav ein oder aus', keys: 'VO+Q' },
        { action: 'Tastaturhilfe', keys: 'VO+K' },
      ],
      jump: [
        { action: 'Nächstes oder vorheriges Element', keys: 'VO+Pfeil rechts / VO+Pfeil links' },
        { action: 'Rotor öffnen', keys: 'VO+U' },
        { action: 'Nächste Überschrift', keys: 'VO+Cmd+H' },
        { action: 'Vorherige Überschrift', keys: 'VO+Cmd+Shift+H' },
        { action: 'Nächster Link', keys: 'VO+Cmd+L' },
        { action: 'In eine Gruppe hinein oder heraus', keys: 'VO+Shift+Pfeil runter / VO+Shift+Pfeil hoch' },
      ],
    },
  },
};

const READER_OPTIONS = [
  { value: 'nvda', label: 'NVDA' },
  { value: 'vo', label: 'VoiceOver' },
] as const;

const GROUPS = [
  { id: 'basis', label: 'Grundlagen' },
  { id: 'jump', label: 'Springen' },
] as const;

/** Pfeiltasten kurz als Zeichen, für Screenreader als Wort */
const ARROWS: Record<string, string> = { 'Pfeil runter': '↓', 'Pfeil hoch': '↑', 'Pfeil rechts': '→', 'Pfeil links': '←' };

function Key({ name }: { name: string }) {
  const arrow = ARROWS[name];
  if (!arrow) return <kbd>{name}</kbd>;
  return (
    <kbd>
      <span aria-hidden="true">{arrow}</span>
      <span className="sr-only">{name}</span>
    </kbd>
  );
}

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
                  <Key name={k} />
                </span>
              ))
            : alt.split('+').map((k, ki) => (
            <span key={ki} className="tst-combo">
              {ki > 0 && (
                <span className="tst-combo-sep" aria-hidden="true">
                  +
                </span>
              )}
              <Key name={k} />
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

function KeyTable({ caption, rows }: { caption: string; rows: Row[] }) {
  return (
    <table className="tst-keys">
      <caption className="sr-only">{caption}</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">Aktion</th>
          <th scope="col">Tasten</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.action}>
            <th scope="row">{row.action}</th>
            <td>
              <Combo keys={row.keys} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Lektion „Testen“: Spickzettel für NVDA und VoiceOver, je zwei kurze Listen. */
export default function ScreenreaderCheatsheet() {
  const [reader, setReader] = useState<ReaderId>('nvda');
  const [group, setGroup] = useState<GroupId>('basis');
  const r = READERS[reader];
  return (
    <MiniPlayground
      title="Die wichtigsten Screenreader-Tasten"
      controls={<Segmented label="Screenreader" value={reader} options={READER_OPTIONS} onChange={setReader} />}
      details={[{ label: `Mehr zu ${r.name}`, content: r.about }]}
    >
      <p className="tst-modifier">{r.modifier}</p>
      <MiniViews
        label="Tasten"
        value={group}
        onChange={setGroup}
        views={GROUPS.map((g) => ({ id: g.id, label: g.label, content: <KeyTable caption={`${r.name}: ${g.label}`} rows={r.rows[g.id]} /> }))}
      />
    </MiniPlayground>
  );
}
