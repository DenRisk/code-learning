'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-angular-best-practices.css';

/*
 * Ein kleines Modell für angular/angular-best-practices (Code-Review einer Bestellliste).
 * Hier läuft kein Angular. Gezeigt wird pro Stelle die alte und die moderne Fassung und die Folge,
 * die in den verlinkten Lektionen erklärt ist (geprüft Dezember 2026, Angular 22.3):
 * - Ein Feld, das ein subscribe() setzt, meldet zoneless mit OnPush nichts (angular.dev/guide/zoneless).
 * - Eine Methode im Template läuft bei jeder Prüfung der Komponente (angular.dev/style-guide, computed).
 * - subscribe im subscribe bricht nichts ab; switchMap beendet das alte innere Abo (rxjs.dev).
 */

type Stelle = 'klasse' | 'state' | 'liste' | 'rxjs';

interface Fall {
  alt: string[];
  neu: string[];
  /** Zeilen, die im Review markiert werden (Index in alt bzw. neu) */
  altMark: number[];
  neuMark: number[];
  folgeAlt: string;
  folgeNeu: string;
  altOk: boolean;
  textAlt: string;
  textNeu: string;
  href: string;
  linkText: string;
}

const FAELLE: Record<Stelle, Fall> = {
  klasse: {
    alt: [
      '@Component({ standalone: true,',
      '  imports: [CommonModule], … })',
      'constructor(private http: HttpClient) {}',
    ],
    neu: [
      '@Component({',
      '  imports: [CurrencyPipe], … })',
      'private readonly http = inject(HttpClient);',
    ],
    altMark: [0, 1, 2],
    neuMark: [1, 2],
    folgeAlt: 'läuft, aber unnötig',
    folgeNeu: 'läuft, weniger Code',
    altOk: true,
    textAlt: 'standalone ist Standard, CommonModule holt mehr als nötig.',
    textNeu: 'Nur die Pipe, die das Template nutzt. inject() statt Konstruktor.',
    href: '/angular/di-grundlagen/#inject-oder-konstruktor-injection',
    linkText: 'inject() erklärt',
  },
  state: {
    alt: [
      'orders: Order[] = [];',
      'ngOnInit() { this.http.get<Order[]>(url)',
      '  .subscribe((o) => (this.orders = o)); }',
    ],
    neu: [
      'readonly orders = toSignal(',
      '  this.http.get<Order[]>(url),',
      '  { initialValue: [] });',
    ],
    altMark: [0, 2],
    neuMark: [0],
    folgeAlt: 'Liste bleibt leer',
    folgeNeu: '3 Bestellungen',
    altOk: false,
    textAlt: 'Ein Feld meldet nichts. Zoneless mit OnPush folgt kein Lauf.',
    textNeu: 'Das Signal meldet den Wert, Angular rendert die Liste neu.',
    href: '/angular/signals-und-rxjs/#schritt-3-tosignal-statt-subscribe',
    linkText: 'toSignal() erklärt',
  },
  liste: {
    alt: [
      '<li *ngFor="let o of orders()">',
      '  {{ total(o) | currency: \'EUR\' }}',
      '</li>',
    ],
    neu: [
      '@for (o of rows(); track o.id) {',
      '  <li>{{ o.total | currency: \'EUR\' }}</li>',
      '}',
    ],
    altMark: [0, 1],
    neuMark: [0, 1],
    folgeAlt: 'rechnet bei jeder Prüfung',
    folgeNeu: 'rechnet nur bei neuen Daten',
    altOk: true,
    textAlt: '*ngFor ist deprecated, total(o) läuft bei jeder Prüfung neu.',
    textNeu: 'rows ist computed(): rechnet nur bei neuen Bestellungen.',
    href: '/angular/control-flow/#for-und-track',
    linkText: '@for und track erklärt',
  },
  rxjs: {
    alt: [
      'this.selectedId$.subscribe((id) =>',
      '  this.api.details(id).subscribe(',
      '    (d) => this.details.set(d)));',
    ],
    neu: [
      'readonly details = toSignal(',
      '  this.selectedId$.pipe(switchMap(',
      '    (id) => this.api.details(id))));',
    ],
    altMark: [0, 1],
    neuMark: [1],
    folgeAlt: 'alte Antwort gewinnt',
    folgeNeu: 'nur die letzte Wahl',
    altOk: false,
    textAlt: 'Kommt #1 nach #2 an, zeigt die Seite #1. Nichts bricht ab.',
    textNeu: 'switchMap bricht den alten Request ab, toSignal räumt auf.',
    href: '/angular/higher-order-mapping/#schritt-1-suchen-der-naive-weg',
    linkText: 'subscribe im subscribe',
  },
};

function Lines({ lines, mark, kind }: { lines: string[]; mark: number[]; kind: 'alt' | 'neu' }) {
  return (
    <pre className="ngbp-code" data-kind={kind}>
      <code>
        {lines.map((l, i) => {
          const m = mark.includes(i);
          return (
            <span key={i} className="ngbp-line" data-mark={m || undefined}>
              <span className="ngbp-gut" aria-hidden="true">
                {m ? (kind === 'alt' ? '−' : '+') : ' '}
              </span>
              {l}
            </span>
          );
        })}
      </code>
    </pre>
  );
}

export function ReviewPlayground() {
  const [stelle, setStelle] = useState<Stelle>('state');
  const [fixed, setFixed] = useState(false);
  const f = FAELLE[stelle];

  const reset = () => {
    setStelle('state');
    setFixed(false);
  };

  const bad = !fixed && !f.altOk;

  return (
    <div className="ngbp-mini">
      <Playground
        title="Code-Review: alt und neu"
        task={<p>Wähl eine Stelle und korrigiere sie.</p>}
        onReset={reset}
        controls={
          <div className="ngbp-ctl">
            <Segmented
              label="Stelle im Code"
              value={stelle}
              options={[
                { value: 'klasse', label: 'Klasse' },
                { value: 'state', label: 'State' },
                { value: 'liste', label: 'Liste' },
                { value: 'rxjs', label: 'RxJS' },
              ]}
              onChange={(v) => {
                setStelle(v);
                setFixed(false);
              }}
            />
            <button
              type="button"
              className="btn btn-ghost ngbp-btn"
              aria-pressed={fixed}
              onClick={() => setFixed((x) => !x)}
            >
              {fixed ? 'Original zeigen' : 'Korrigieren'}
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngbp-stack">
            <p className="ngbp-head">
              <strong>{fixed ? 'Neu' : 'Alt'}</strong>
              <span className="ngbp-chip" data-state={bad ? 'bad' : fixed ? 'good' : 'meh'}>
                {fixed ? f.folgeNeu : f.folgeAlt}
              </span>
            </p>
            <Lines lines={fixed ? f.neu : f.alt} mark={fixed ? f.neuMark : f.altMark} kind={fixed ? 'neu' : 'alt'} />
          </div>
        }
        result={
          <p role="status" className="ngbp-result">
            {fixed ? f.textNeu : f.textAlt}{' '}
            <Link href={f.href}>{f.linkText}</Link>
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
