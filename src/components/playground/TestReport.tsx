import type { ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import '../../styles/test-report.css';

export interface TestCase {
  /** Name wie im Testcode, englisch */
  name: string;
  /** open: noch nicht gelaufen, skip: übersprungen */
  status: 'pass' | 'fail' | 'open' | 'skip';
  /** Meldung bei Rot, wörtlich aus einem echten Lauf (gekürzt) */
  message?: ReactNode;
}

interface Props {
  tests: readonly TestCase[];
  /** Dateiname über der Liste, z.B. "shipping.test.ts" */
  file?: string;
  /** Was die Liste zeigt, wenn mehrere nebeneinander stehen */
  label?: string;
}

const WORD = { pass: 'grün', fail: 'rot', open: 'offen', skip: 'übersprungen' } as const;

/**
 * Nachgebaute Testanzeige für Demos im Testing-Kurs. Nur Anzeige: Was grün oder rot ist, rechnet die Demo
 * mit den echten Funktionen aus. Der Zustand steht als Zeichen und Wort da, nicht nur als Farbe.
 */
export function TestReport({ tests, file, label }: Props) {
  const count = (s: TestCase['status']) => tests.filter((t) => t.status === s).length;
  const parts = [
    count('fail') > 0 && `${count('fail')} rot`,
    count('pass') > 0 && `${count('pass')} grün`,
    count('skip') > 0 && `${count('skip')} übersprungen`,
    count('open') > 0 && `${count('open')} offen`,
  ].filter(Boolean);
  return (
    <div className="trp">
      <div className="trp-head">
        <span className="trp-file">{file ?? label ?? 'Testlauf'}</span>
        <span className="trp-sum" data-state={count('fail') ? 'fail' : count('open') ? 'open' : 'pass'}>
          {parts.join(', ')}
        </span>
      </div>
      <ul className="trp-list" aria-label={label ?? 'Ergebnis der Tests'}>
        {tests.map((t) => (
          <li key={t.name} className="trp-row" data-status={t.status}>
            <span className="trp-mark">
              {t.status === 'pass' && <Icon name="check" size={14} strokeWidth={3} />}
              {t.status === 'fail' && <Icon name="cross" size={14} strokeWidth={3} />}
            </span>
            <span className="trp-text">
              <span className="trp-name">
                <span className="sr-only">{WORD[t.status]}: </span>
                <span lang="en">{t.name}</span>
              </span>
              {t.message && (
                <span className="trp-msg" lang="en">
                  {t.message}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
