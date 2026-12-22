'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-i18n.css';

/*
 * Zwei kleine Modelle für angular/i18n (Konzert-Shop, Warenkorb).
 * Hier läuft kein Angular und kein @angular/localize. Nachgebaut ist nur dokumentiertes Verhalten
 * (geprüft Dezember 2026, Angular 22.3):
 * - ICU plural: exakte Werte (=0, =1) zuerst, dann die Plural-Kategorie der Locale, sonst other
 *   (angular.dev/guide/i18n/prepare). Deutsch kennt nur die Kategorien one und other.
 * - DatePipe und CurrencyPipe formatieren nach LOCALE_ID. Ohne Währungscode nimmt CurrencyPipe
 *   DEFAULT_CURRENCY_CODE, laut angular.dev immer USD, unabhängig von der Locale.
 * Die Ausgaben sind feste Werte nach den CLDR-Daten, keine Eingaben werden ausgeführt.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Welcher ICU-Zweig greift?                                                                */
/* ------------------------------------------------------------------------------------------ */

type Anzahl = '0' | '1' | '2' | '5';
type Zweig = '=0' | '=1' | 'other';

export function IcuPluralPlayground() {
  const [count, setCount] = useState<Anzahl>('1');
  const [withOne, setWithOne] = useState(true);

  const n = Number(count);
  const category = n === 1 ? 'one' : 'other';
  let hit: Zweig = 'other';
  if (n === 0) hit = '=0';
  else if (n === 1 && withOne) hit = '=1';

  const output = hit === '=0' ? 'Noch keine Tickets' : hit === '=1' ? 'Ein Ticket' : `${n} Tickets`;
  const broken = n === 1 && !withOne;

  let msg: string;
  if (hit === '=0') msg = '0 passt genau auf =0. Exakte Werte prüft Angular vor den Kategorien.';
  else if (hit === '=1') msg = '1 passt genau auf =1. Die Kategorie one braucht es dann nicht.';
  else if (broken) msg = 'Kein =1 und kein one-Zweig: 1 landet in other. Ausgabe „1 Tickets“.';
  else msg = `Kein exakter Wert passt. ${n} hat im Deutschen die Kategorie other.`;

  const lines: { key: Zweig; text: string }[] = [
    { key: '=0', text: '=0 {Noch keine Tickets}' },
    ...(withOne ? [{ key: '=1' as Zweig, text: '=1 {Ein Ticket}' }] : []),
    { key: 'other', text: 'other {{{ count() }} Tickets}' },
  ];

  return (
    <div className="ngin-mini">
      <Playground
        title="Welcher ICU-Zweig greift?"
        task={<p>Der Warenkorb zeigt die Zahl der Tickets.</p>}
        onReset={() => {
          setCount('1');
          setWithOne(true);
        }}
        controls={
          <div className="ngin-ctl">
            <Segmented
              label="count()"
              value={count}
              options={[
                { value: '0', label: '0' },
                { value: '1', label: '1' },
                { value: '2', label: '2' },
                { value: '5', label: '5' },
              ]}
              onChange={setCount}
            />
            <Toggle label="Zweig =1" checked={withOne} onChange={setWithOne} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngin-stack">
            <pre className="ngin-code">
              <code>
                <span className="ngin-line">{'{count(), plural,'}</span>
                {lines.map((l) => (
                  <span key={l.key} className="ngin-line ngin-case" data-hit={l.key === hit || undefined}>
                    {'  '}
                    {l.text}
                    {l.key === hit && <span className="ngin-mark"> ← greift</span>}
                  </span>
                ))}
                <span className="ngin-line">{'}'}</span>
              </code>
            </pre>
            <div className="ngin-card" data-bad={broken || undefined}>
              <p className="ngin-head">
                <span>Ausgabe:</span>
                <strong>{output}</strong>
                {broken && <span className="ngin-warn">falsch</span>}
              </p>
              <p className="ngin-sub">
                Kategorie für {n} (de): <code>{category}</code>
              </p>
            </div>
          </div>
        }
        result={
          <p role="status" className="ngin-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Pipes und LOCALE_ID                                                                       */
/* ------------------------------------------------------------------------------------------ */

type Loc = 'de' | 'en-US';

/* Feste Ausgaben nach CLDR: total = 49.9, Konzertdatum 14.03.2027 */
const OUT: Record<Loc, { eur: string; usd: string; date: string }> = {
  de: { eur: '49,90 €', usd: '49,90 $', date: '14.03.2027' },
  'en-US': { eur: '€49.90', usd: '$49.90', date: 'Mar 14, 2027' },
};

export function LocalePipesPlayground() {
  const [loc, setLoc] = useState<Loc>('de');
  const [eurDefault, setEurDefault] = useState(false);

  const o = OUT[loc];
  const plain = eurDefault ? o.eur : o.usd;
  const wrongCurrency = !eurDefault;

  const msg = wrongCurrency
    ? 'Die Locale ändert das Format, nicht die Währung: ohne Code nimmt die Pipe USD.'
    : 'DEFAULT_CURRENCY_CODE ist EUR: Jetzt stimmt auch currency ohne Code.';

  const rows = [
    { code: "total | currency:'EUR'", value: o.eur, bad: false },
    { code: 'total | currency', value: plain, bad: wrongCurrency },
    { code: 'date | date', value: o.date, bad: false },
  ];

  return (
    <div className="ngin-mini">
      <Playground
        title="Pipes und LOCALE_ID"
        task={<p>Dieselben Pipes, nur die Locale ändert sich.</p>}
        onReset={() => {
          setLoc('de');
          setEurDefault(false);
        }}
        controls={
          <div className="ngin-ctl">
            <Segmented
              label="LOCALE_ID"
              value={loc}
              options={[
                { value: 'de', label: 'de' },
                { value: 'en-US', label: 'en-US' },
              ]}
              onChange={setLoc}
            />
            <Toggle label="Standard EUR" checked={eurDefault} onChange={setEurDefault} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <ul className="ngin-rows" aria-label="Ausgabe der Pipes">
            {rows.map((r) => (
              <li key={r.code} data-bad={r.bad || undefined}>
                <code className="ngin-c">{r.code}</code>
                <span className="ngin-val">
                  {r.value}
                  {r.bad && <span className="ngin-warn">USD</span>}
                </span>
              </li>
            ))}
          </ul>
        }
        result={
          <p role="status" className="ngin-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
