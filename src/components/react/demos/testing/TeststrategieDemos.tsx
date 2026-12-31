'use client';

import { useState } from 'react';
import { Icon } from '@/components/react/Icon';
import { Segmented, Select } from '@/components/playground/controls';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/testing-teststrategie.css';

// Demos zur Lektion „Teststrategie für ein Projekt“. Beide sind Denkhilfen: Die Reihenfolge und die Treffer
// rechnet die Demo aus, die Zahlen und Zuordnungen dahinter sind Einschätzungen.

/* ---------- 1. Wo zuerst testen? ---------- */

type Part = 'checkout' | 'login' | 'search' | 'export' | 'footer';
type Level = '1' | '2' | '3';

interface Rating {
  damage: Level;
  chance: Level;
}

const PARTS: readonly { id: Part; key: string; name: string; note: string }[] = [
  { id: 'checkout', key: 'A', name: 'Kasse', note: 'oft geändert' },
  { id: 'login', key: 'B', name: 'Login', note: 'seit Jahren gleich' },
  { id: 'search', key: 'C', name: 'Suche', note: 'wird umgebaut' },
  { id: 'export', key: 'D', name: 'Export', note: 'zwei Nutzerinnen' },
  { id: 'footer', key: 'E', name: 'Fußzeile', note: 'drei Links' },
];

const START: Record<Part, Rating> = {
  checkout: { damage: '3', chance: '3' },
  login: { damage: '3', chance: '1' },
  search: { damage: '2', chance: '3' },
  export: { damage: '1', chance: '2' },
  footer: { damage: '1', chance: '1' },
};

const LEVELS = [
  { value: '1', label: '1 klein' },
  { value: '2', label: '2 mittel' },
  { value: '3', label: '3 groß' },
] as const;

const risk = (r: Rating) => Number(r.damage) * Number(r.chance);

function advice(place: number, r: Rating) {
  if (place === 1) return 'Hier fängst du an.';
  if (r.damage === '3') return 'Mindestens ein Test muss sein, denn der Schaden wäre groß.';
  if (risk(r) <= 2) return 'Hier darfst du bewusst auf Tests verzichten.';
  return 'Kommt dran, wenn die Plätze darüber abgesichert sind.';
}

export function RisikoDemo() {
  const [part, setPart] = useState<Part>('checkout');
  const [ratings, setRatings] = useState(START);
  const current = ratings[part];
  const change = (patch: Partial<Rating>) => setRatings({ ...ratings, [part]: { ...current, ...patch } });
  // Bei gleichem Produkt steht der größere Schaden oben
  const order = [...PARTS].sort(
    (a, b) => risk(ratings[b.id]) - risk(ratings[a.id]) || Number(ratings[b.id].damage) - Number(ratings[a.id].damage),
  );
  const place = order.findIndex((p) => p.id === part) + 1;
  const info = PARTS.find((p) => p.id === part)!;

  return (
    <MiniPlayground
      title="Wo zuerst testen?"
      task="Schätze einen Teil anders ein. Wie ändert sich die Reihenfolge?"
      onReset={() => {
        setPart('checkout');
        setRatings(START);
      }}
      controls={
        <>
          <Select label="Teil des Shops" value={part} onChange={setPart} options={PARTS.map((p) => ({ value: p.id, label: `${p.name} (${p.note})` }))} />
          <Segmented label="Schaden bei einem Fehler" value={current.damage} onChange={(damage) => change({ damage })} options={LEVELS} />
          <Segmented label="Wahrscheinlichkeit" value={current.chance} onChange={(chance) => change({ chance })} options={LEVELS} />
        </>
      }
      result={
        <>
          <strong>
            {info.name}: {current.damage} × {current.chance} = {risk(current)}, Platz {place}.
          </strong>{' '}
          {advice(place, current)}
        </>
      }
    >
      <div className="tstg-risk">
        <div className="tstg-map" aria-hidden="true">
          <span className="tstg-axis-y">Schaden</span>
          <div className="tstg-grid">
            {(['3', '2', '1'] as const).map((damage) =>
              (['1', '2', '3'] as const).map((chance) => (
                <span key={damage + chance} className="tstg-cell" data-risk={risk({ damage, chance }) >= 6 ? 'high' : risk({ damage, chance }) >= 3 ? 'mid' : 'low'}>
                  {PARTS.filter((p) => ratings[p.id].damage === damage && ratings[p.id].chance === chance).map((p) => (
                    <b key={p.id} data-current={p.id === part}>
                      {p.key}
                    </b>
                  ))}
                </span>
              )),
            )}
          </div>
          <span className="tstg-axis-x">Wahrscheinlichkeit</span>
        </div>
        <ol className="tstg-rank" aria-label="Reihenfolge nach Risiko">
          {order.map((p) => (
            <li key={p.id} data-current={p.id === part}>
              <b>{p.key}</b>
              <span>{p.name}</span>
              <span>{risk(ratings[p.id])}</span>
            </li>
          ))}
        </ol>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Vier Projekte ---------- */

type Kind = 'unit' | 'integration' | 'e2e';
type Project = 'shop' | 'library' | 'form' | 'prototype';

const KINDS: readonly { id: Kind; label: string }[] = [
  { id: 'unit', label: 'Unit' },
  { id: 'integration', label: 'Integration' },
  { id: 'e2e', label: 'E2E' },
];

interface ProjectInfo {
  about: string;
  /** Drei mögliche Fehler und welche Testarten sie finden */
  bugs: readonly { text: string; foundBy: readonly Kind[] }[];
  /** Kleinste Auswahl, die alles findet, was Tests hier finden können */
  best: readonly Kind[];
  why: string;
}

const PROJECTS: Record<Project, ProjectInfo> = {
  shop: {
    about: 'Kunden kaufen hier rund um die Uhr.',
    bugs: [
      { text: 'Versand bei genau 50 € falsch', foundBy: ['unit'] },
      { text: 'Bestellung ohne E-Mail gespeichert', foundBy: ['integration'] },
      { text: 'Knopf „Bestellen“ tut nichts', foundBy: ['e2e'] },
    ],
    best: ['unit', 'integration', 'e2e'],
    why: 'Der Shop hat Regeln, Datenbank und Oberfläche.',
  },
  library: {
    about: 'Ein npm-Paket, das Preise einliest.',
    bugs: [
      { text: '„1.299,00“ wird zu 1,299', foundBy: ['unit'] },
      { text: 'Leerer Text ergibt 0 statt Fehler', foundBy: ['unit'] },
      { text: 'Fertiges Paket: Import scheitert', foundBy: ['integration'] },
    ],
    best: ['unit', 'integration'],
    why: 'Es gibt viele Eingaben, aber keine Seite.',
  },
  form: {
    about: 'Kolleginnen beantragen damit Urlaub.',
    bugs: [
      { text: 'Antrag ohne Datum geht durch', foundBy: ['integration'] },
      { text: 'Enddatum landet im Feld „Beginn“', foundBy: ['integration', 'e2e'] },
      { text: 'Serverfehler wird nicht angezeigt', foundBy: ['integration'] },
    ],
    best: ['integration'],
    why: 'Hier gibt es kaum Rechenregeln.',
  },
  prototype: {
    about: 'Ein Entwurf, der bald gelöscht wird.',
    bugs: [
      { text: 'Niemand versteht den Knopftext', foundBy: [] },
      { text: 'Schritte in falscher Reihenfolge', foundBy: [] },
      { text: 'Die Idee löst kein Problem', foundBy: [] },
    ],
    best: [],
    why: 'Automatische Tests finden davon nichts, Zuschauen schon.',
  },
};

function verdict(p: ProjectInfo, chosen: readonly Kind[]) {
  const missed = p.bugs.filter((b) => !b.foundBy.some((k) => chosen.includes(k))).length;
  const extra = KINDS.filter((k) => chosen.includes(k.id) && !p.best.includes(k.id)).map((k) => k.label);
  if (p.best.length === 0) return chosen.length ? `Aufwand ohne Treffer. ${p.why}` : p.why;
  if (chosen.length === 0) return 'Noch keine Tests: Jeder dieser Fehler rutscht durch.';
  if (missed === 1) return 'Ein Fehler rutscht durch. Was müsste laufen, damit er auffällt?';
  if (missed > 1) return `${missed} Fehler rutschen durch. Was müsste laufen, damit sie auffallen?`;
  if (extra.length) return `Alles gefunden, auch ohne ${extra.join(' und ')}. Was bringt der Zusatz hier?`;
  return `Alles gefunden, nichts zu viel. ${p.why}`;
}

export function ProjekteDemo() {
  const [project, setProject] = useState<Project>('shop');
  const [chosen, setChosen] = useState<readonly Kind[]>([]);
  const p = PROJECTS[project];
  return (
    <MiniPlayground
      title="Welche Tests reichen?"
      task="Finde alle Fehler mit so wenigen Testarten wie möglich."
      onReset={() => {
        setProject('shop');
        setChosen([]);
      }}
      controls={
        <>
          <Select
            label="Projekt"
            value={project}
            onChange={(v) => {
              setProject(v);
              setChosen([]);
            }}
            options={[
              { value: 'shop', label: 'Online-Shop' },
              { value: 'library', label: 'Bibliothek' },
              { value: 'form', label: 'Internes Formular' },
              { value: 'prototype', label: 'Prototyp' },
            ]}
          />
          <fieldset className="tstg-kinds">
            <legend>Testarten</legend>
            {KINDS.map((k) => (
              <label key={k.id}>
                <input
                  type="checkbox"
                  checked={chosen.includes(k.id)}
                  onChange={(e) => setChosen(e.target.checked ? [...chosen, k.id] : chosen.filter((c) => c !== k.id))}
                />
                {k.label}
              </label>
            ))}
          </fieldset>
        </>
      }
      result={verdict(p, chosen)}
      details={[
        {
          label: 'Modell',
          content: (
            <p>
              Vereinfachtes Modell: Hier läuft kein Test. Die Zuordnung ist meine Einschätzung. E2E steht für End-to-End. Angenommen ist, dass solche
              Tests nur den normalen Weg mit einem Beispiel gehen.
            </p>
          ),
        },
      ]}
    >
      <p className="tstg-about">{p.about}</p>
      <ul className="tstg-bugs" aria-label="Mögliche Fehler">
        {p.bugs.map((b) => {
          const by = KINDS.filter((k) => chosen.includes(k.id) && b.foundBy.includes(k.id)).map((k) => k.label);
          return (
            <li key={b.text} data-found={by.length > 0}>
              <Icon name={by.length ? 'check' : 'cross'} size={15} strokeWidth={3} />
              <span>
                {b.text}
                <small>{by.length ? `gefunden: ${by.join(', ')}` : 'rutscht durch'}</small>
              </span>
            </li>
          );
        })}
      </ul>
    </MiniPlayground>
  );
}
