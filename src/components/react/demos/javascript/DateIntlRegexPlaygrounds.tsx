'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-date-intl-regex.css';

/*
 * Demos für javascript/date-intl-regex.
 * Beide rechnen mit echtem JavaScript (Date, Intl.DateTimeFormat, RegExp) auf fest eingebauten
 * Werten. Besucher wählen nur aus vorgegebenen Optionen; es wird keine Eingabe ausgeführt.
 */

const subscribe = () => () => {};

/* ------------------------------------------------------------------------------------------ */
/* 1. Ein ISO-String, ein Timestamp, drei Zeitzonen                                             */
/* ------------------------------------------------------------------------------------------ */

type InputKind = 'date' | 'local' | 'utc';

const INPUTS: Record<InputKind, string> = {
  date: '2026-12-24',
  local: '2026-12-24T18:30',
  utc: '2026-12-24T18:30Z',
};

const INPUT_OPTIONS = [
  { value: 'date' as const, label: 'nur Datum' },
  { value: 'local' as const, label: 'mit Uhrzeit' },
  { value: 'utc' as const, label: 'mit Z' },
];

const ZONES = ['UTC', 'Europe/Berlin', 'America/New_York'] as const;

const formatters = ZONES.map(
  (timeZone) => [timeZone, new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short', timeZone })] as const,
);

const READ_AS: Record<InputKind, string> = {
  date: 'Nur ein Datum gilt als UTC: Mitternacht UTC. In New York ist dann noch der 23.12.',
  local: 'Uhrzeit ohne Zone gilt als Ortszeit deines Geräts. Der Timestamp hängt vom Gerät ab.',
  utc: '`Z` heißt UTC. Ein fester Zeitpunkt, den jede Zeitzone nur anders anzeigt.',
};

function renderInline(text: string): ReactNode[] {
  return text.split('`').map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : part));
}

export function TimezonePlayground() {
  const [kind, setKind] = useState<InputKind>('date');
  // Ortszeit des Geräts gibt es erst im Browser, nicht beim statischen Build
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const known = kind !== 'local' || isClient;
  const date = new Date(INPUTS[kind]);
  const deviceZone = isClient ? Intl.DateTimeFormat().resolvedOptions().timeZone : '…';

  return (
    <div className="jsdir-mini">
      <Playground
        title="Ein Zeitpunkt, drei Zeitzonen"
        task={null}
        onReset={() => setKind('date')}
        controls={<Segmented label="ISO-String" value={kind} options={INPUT_OPTIONS} onChange={setKind} />}
        previewLabel="Anzeige mit Intl.DateTimeFormat"
        preview={
          <div className="jsdir-stage">
            <pre className="jsdir-code" aria-label="Code" tabIndex={0}>
              <code>
                {'const d = new Date(\n  '}
                <mark className="jsdir-mark">{`'${INPUTS[kind]}'`}</mark>
                {'\n);\n// d.getTime(): '}
                {known ? String(date.getTime()) : '…'}
              </code>
            </pre>
            <table className="jsdir-table">
              <caption className="jsdir-caption">de-DE mit Option timeZone</caption>
              <thead>
                <tr>
                  <th scope="col">timeZone</th>
                  <th scope="col">Anzeige</th>
                </tr>
              </thead>
              <tbody>
                {formatters.map(([zone, fmt]) => (
                  <tr key={zone}>
                    <td>{zone}</td>
                    <td>{known ? fmt.format(date) : '…'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
        result={
          <div role="status" className="jsdir-result">
            <p>
              {kind === 'local' && <strong>{`Dein Gerät: ${deviceZone}`}</strong>}
              {kind === 'local' && <br />}
              {renderInline(READ_AS[kind])}
            </p>
          </div>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Muster und Text wählen, Treffer mit echtem RegExp markieren                               */
/* ------------------------------------------------------------------------------------------ */

type PatternKey = 'zip' | 'digits' | 'date' | 'word';
type TextKey = 'zip' | 'city' | 'orders' | 'delivery' | 'search';

const PATTERNS: Record<PatternKey, { source: string; flags: string }> = {
  zip: { source: '^\\d{5}$', flags: '' },
  digits: { source: '\\d+', flags: 'g' },
  date: { source: '(\\d{4})-(\\d{2})-(\\d{2})', flags: '' },
  word: { source: 'keyboard', flags: 'gi' },
};

const PATTERN_OPTIONS = (Object.keys(PATTERNS) as PatternKey[]).map((key) => ({
  value: key,
  label: `/${PATTERNS[key].source}/${PATTERNS[key].flags}`,
}));

const TEXTS: Record<TextKey, string> = {
  zip: '10115',
  city: 'D-10115 Berlin',
  orders: 'Order 101, 102',
  delivery: 'Lieferung 2026-12-24',
  search: 'Keyboard, keyboard',
};

const TEXT_OPTIONS = (Object.keys(TEXTS) as TextKey[]).map((key) => ({ value: key, label: `'${TEXTS[key]}'` }));

interface Hit {
  start: number;
  end: number;
  groups: string[];
}

function findHits(pattern: PatternKey, text: string): Hit[] {
  const { source, flags } = PATTERNS[pattern];
  // Für jede Rechnung ein frisches RegExp: kein lastIndex aus einem früheren Aufruf
  const re = new RegExp(source, flags);
  const toHit = (m: RegExpMatchArray): Hit => ({ start: m.index ?? 0, end: (m.index ?? 0) + m[0].length, groups: m.slice(1) });
  if (re.global) return [...text.matchAll(re)].map(toHit);
  const m = re.exec(text);
  return m ? [toHit(m)] : [];
}

function showMatch(pattern: PatternKey, text: string): string {
  const { source, flags } = PATTERNS[pattern];
  const m = text.match(new RegExp(source, flags));
  if (m === null) return 'null';
  if (flags.includes('g')) return `[${m.map((s) => `'${s}'`).join(', ')}]`;
  return `'${m[0]}' (Index ${m.index})`;
}

export function RegexPlayground() {
  const [pattern, setPattern] = useState<PatternKey>('zip');
  const [textKey, setTextKey] = useState<TextKey>('city');
  const text = TEXTS[textKey];
  const { source, flags } = PATTERNS[pattern];
  const passed = new RegExp(source, flags).test(text);
  const hits = findHits(pattern, text);
  const groups = hits.length === 1 && hits[0].groups.length > 0 ? hits[0].groups : [];

  const parts: ReactNode[] = [];
  let pos = 0;
  hits.forEach((h, i) => {
    if (h.start > pos) parts.push(text.slice(pos, h.start));
    parts.push(
      <mark key={i} className="jsdir-hit">
        {text.slice(h.start, h.end)}
      </mark>,
    );
    pos = h.end;
  });
  if (pos < text.length) parts.push(text.slice(pos));

  return (
    <div className="jsdir-mini">
      <Playground
        title="Treffer eines Musters"
        task={null}
        onReset={() => {
          setPattern('zip');
          setTextKey('city');
        }}
        controls={
          <div className="jsdir-selects">
            <Select label="Muster" value={pattern} options={PATTERN_OPTIONS} onChange={setPattern} />
            <Select label="Text" value={textKey} options={TEXT_OPTIONS} onChange={setTextKey} />
          </div>
        }
        previewLabel="Treffer"
        preview={
          <div className="jsdir-stage">
            <p className="jsdir-text">{parts}</p>
            <pre className="jsdir-code" aria-label="Ergebnisse" tabIndex={0}>
              <code>
                {`const re = /${source}/${flags};\nre.test(text);  // ${passed}\ntext.match(re); // ${showMatch(pattern, text)}`}
                {groups.length > 0 ? `\n// Gruppen 1–${groups.length}: ${groups.join(', ')}` : ''}
              </code>
            </pre>
          </div>
        }
        result={
          <div role="status" className="jsdir-result">
            <p>
              <strong>{hits.length === 0 ? 'Kein Treffer' : `${hits.length} Treffer`}</strong>
              <br />
              {pattern === 'zip'
                ? '^ und $ verlangen: Der ganze Text besteht aus genau fünf Ziffern.'
                : flags.includes('g')
                  ? 'Mit Flag g liefert match alle Treffer als Array, ohne Gruppen.'
                  : 'Ohne g liefert match den ersten Treffer samt Gruppen.'}
            </p>
          </div>
        }
      />
    </div>
  );
}
