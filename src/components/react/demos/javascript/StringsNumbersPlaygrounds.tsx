'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-strings-numbers.css';

/*
 * Demo für javascript/strings-numbers: Rechnen mit Geld.
 * Sicherheit: Hier wird keine Eingabe ausgeführt. Die Beträge sind fest eingebaut, das Ergebnis
 * rechnet echtes JavaScript mit genau diesen Werten aus (Float, Cent, toFixed, Intl.NumberFormat).
 */

type CaseKey = 'a' | 'b' | 'c';
type Way = 'float' | 'cent' | 'fixed' | 'intl';

/** Vorgegebene Rechnungen: zwei Preise in Euro und dieselben Preise in Cent */
const CASES: Record<CaseKey, { label: string; euros: [number, number]; cents: [number, number] }> = {
  a: { label: '0,10 € + 0,20 €', euros: [0.1, 0.2], cents: [10, 20] },
  b: { label: '1,10 € + 2,20 €', euros: [1.1, 2.2], cents: [110, 220] },
  c: { label: '0,70 € + 0,10 €', euros: [0.7, 0.1], cents: [70, 10] },
};
const CASE_OPTIONS = (Object.keys(CASES) as CaseKey[]).map((k) => ({ value: k, label: CASES[k].label }));

const WAY_OPTIONS: { value: Way; label: string }[] = [
  { value: 'float', label: 'Float' },
  { value: 'cent', label: 'Cent' },
  { value: 'fixed', label: 'toFixed' },
  { value: 'intl', label: 'Intl' },
];

const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });

/** Code und echtes Ergebnis für eine Rechnung und einen Weg */
function run(key: CaseKey, way: Way): { code: string; value: number | string; why: string } {
  const [x, y] = CASES[key].euros;
  const [cx, cy] = CASES[key].cents;
  const centTotal = cx + cy;
  if (way === 'float') {
    const total = x + y;
    const exact = total === centTotal / 100;
    return {
      code: `const total = ${x} + ${y};\nconsole.log(total);`,
      value: total,
      why: exact
        ? 'Hier geht es zufällig auf. Verlassen kannst du dich darauf nicht.'
        : 'Nicht exakt: Beide Preise sind binär gerundet gespeichert, die Fehler addieren sich.',
    };
  }
  if (way === 'cent') {
    return {
      code: `const total = ${cx} + ${cy}; // Cent\nconsole.log(total / 100);`,
      value: centTotal / 100,
      why: 'Ganze Zahlen sind exakt. Erst für die Anzeige wird durch 100 geteilt.',
    };
  }
  if (way === 'fixed') {
    return {
      code: `const total = ${x} + ${y};\nconsole.log(total.toFixed(2));`,
      value: (x + y).toFixed(2),
      why: 'Sieht richtig aus, ist aber ein String. Nur für die Anzeige, nicht zum Weiterrechnen.',
    };
  }
  return {
    code: `const eur = new Intl.NumberFormat('de-DE',\n  { style: 'currency', currency: 'EUR' });\nconst total = ${cx} + ${cy}; // Cent\nconsole.log(eur.format(total / 100));`,
    value: eur.format(centTotal / 100),
    why: 'Deutsches Format mit Komma und €-Zeichen. Auch das ist ein String für die Anzeige.',
  };
}

export function GeldRechnenPlayground() {
  const [key, setKey] = useState<CaseKey>('a');
  const [way, setWay] = useState<Way>('float');
  const { code, value, why } = run(key, way);

  return (
    <div className="jssn-mini">
      <Playground
        title="Rechnen mit Geld"
        onReset={() => {
          setKey('a');
          setWay('float');
        }}
        controls={
          <div className="jssn-controls">
            <Select label="Rechnung" value={key} options={CASE_OPTIONS} onChange={setKey} />
            <Segmented label="Weg" value={way} options={WAY_OPTIONS} onChange={setWay} />
          </div>
        }
        previewLabel="Code"
        preview={
          <pre className="jssn-code" aria-label="Code" tabIndex={0}>
            <code>{code}</code>
          </pre>
        }
        result={
          <div role="status" className="jssn-result">
            <p>
              Ausgabe: <code className="jssn-value">{String(value)}</code> <span className="jssn-type">{typeof value}</span>
            </p>
            <p className="jssn-why">{why}</p>
          </div>
        }
        note={<>Ergebnisse mit echtem JavaScript in deinem Browser berechnet.</>}
      />
    </div>
  );
}
