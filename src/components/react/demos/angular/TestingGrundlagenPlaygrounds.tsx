'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-testing-grundlagen.css';

/*
 * Zwei kleine Modelle für angular/testing-grundlagen (Lagerbestand-Badge im Shop).
 * Hier läuft kein Angular und kein Vitest. Nachgebaut ist nur dokumentiertes Verhalten
 * (geprüft Dezember 2026, Angular 22.3):
 * - TestBed nutzt standardmäßig zoneless (angular.dev/guide/zoneless). setInput() und Signals melden
 *   eine Änderung, Angular plant einen Lauf. Er läuft nicht synchron, await fixture.whenStable()
 *   wartet auf ihn (angular.dev/guide/testing/components-scenarios).
 * - detectChanges() erzwingt sofort einen Lauf samt zweiter Prüfrunde. Ein Feld ohne Meldung
 *   führt laut Zoneless-Guide zu ExpressionChangedAfterItHasBeenCheckedError (NG0100).
 * - Provider der Komponente gehen vor Providern des Testmoduls; overrideComponent ersetzt sie
 *   (angular.dev/guide/testing/components-scenarios, guide/di/hierarchical-dependency-injection).
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Wann ist das DOM aktuell?                                                                */
/* ------------------------------------------------------------------------------------------ */

type Aenderung = 'input' | 'feld';
type Warten = 'nichts' | 'stable' | 'detect';

interface Lauf {
  log: string[];
  dom: string | null;
  ok: boolean;
  msg: string;
}

const ALT = 'Nur noch 3 auf Lager';
const NEU = 'Ausverkauft';

function run(a: Aenderung, w: Warten): Lauf {
  const first = a === 'input' ? "setInput('count', 0)" : 'count = 0 (keine Meldung)';
  if (a === 'input') {
    if (w === 'nichts')
      return {
        log: [first, '→ Lauf geplant, läuft später', 'expect: DOM noch alt'],
        dom: ALT,
        ok: false,
        msg: 'Rot. Der Lauf ist geplant, aber der Test prüft vorher. Warte mit await whenStable().',
      };
    if (w === 'stable')
      return {
        log: [first, '→ Lauf geplant', 'await whenStable() → Lauf läuft', 'expect: Ausverkauft'],
        dom: NEU,
        ok: true,
        msg: 'Grün. whenStable() wartet, bis der geplante Lauf fertig ist, wie in der echten App.',
      };
    return {
      log: [first, 'detectChanges() → Lauf sofort', '+ zweite Runde: alles gleich', 'expect: Ausverkauft'],
      dom: NEU,
      ok: true,
      msg: 'Grün. Geht, erzwingt aber einen Lauf. Der Zoneless-Guide empfiehlt whenStable().',
    };
  }
  if (w === 'nichts')
    return {
      log: [first, '→ nichts geplant', 'expect: DOM noch alt'],
      dom: ALT,
      ok: false,
      msg: 'Rot. Ein Feld meldet keine Änderung, Angular plant keinen Lauf.',
    };
  if (w === 'stable')
    return {
      log: [first, 'await whenStable() → sofort fertig', 'expect: DOM noch alt'],
      dom: ALT,
      ok: false,
      msg: 'Rot. Nichts war geplant, also gibt es nichts abzuwarten.',
    };
  return {
    log: [first, 'detectChanges() → Lauf + 2. Runde', 'Fehler NG0100'],
    dom: null,
    ok: false,
    msg: 'Rot mit NG0100: Ein Wert hat sich ohne Meldung geändert. Der Test findet einen echten Fehler.',
  };
}

const WAIT_CODE: Record<Warten, string> = {
  nichts: '// nicht warten',
  stable: 'await f.whenStable();',
  detect: 'f.detectChanges();',
};

const D_START = 'Wähl Änderung und Warten, dann starte den Test.';

export function DomAktuellPlayground() {
  const [a, setA] = useState<Aenderung>('input');
  const [w, setW] = useState<Warten>('nichts');
  const [res, setRes] = useState<Lauf | null>(null);

  const reset = () => {
    setA('input');
    setW('nichts');
    setRes(null);
  };

  const code = [
    a === 'input' ? "f.componentRef.setInput('count', 0);" : 'f.componentInstance.count = 0;',
    WAIT_CODE[w],
    'expect(f.nativeElement.textContent)',
    "  .toContain('Ausverkauft');",
  ].join('\n');

  const dom = res ? res.dom : ALT;

  return (
    <div className="ngtg-mini">
      <Playground
        title="Wann ist das DOM aktuell?"
        task={<p>Das Badge zeigt „{ALT}“. Der Test setzt den Bestand auf 0.</p>}
        onReset={reset}
        controls={
          <div className="ngtg-ctl">
            <Segmented
              label="Änderung"
              value={a}
              options={[
                { value: 'input', label: 'setInput()' },
                { value: 'feld', label: 'Feld = 0' },
              ]}
              onChange={(v) => {
                setA(v);
                setRes(null);
              }}
            />
            <div className="ngtg-row">
              <Select
                label="Warten"
                value={w}
                options={[
                  { value: 'nichts', label: 'nicht warten' },
                  { value: 'stable', label: 'whenStable()' },
                  { value: 'detect', label: 'detectChanges()' },
                ]}
                onChange={(v) => {
                  setW(v);
                  setRes(null);
                }}
              />
              <button type="button" className="btn btn-ghost ngtg-btn" onClick={() => setRes(run(a, w))}>
                Test starten
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngtg-stack">
            <pre className="ngtg-code">
              <code>{code}</code>
            </pre>
            <div className="ngtg-card" data-state={res ? (res.ok ? 'ok' : 'bad') : undefined}>
              <p className="ngtg-head">
                <strong>DOM</strong>
                <code className="ngtg-dom">{dom === null ? 'Test abgebrochen' : `<p>${dom}</p>`}</code>
                {res && <span className="ngtg-chip">{res.ok ? 'grün' : 'rot'}</span>}
              </p>
              {res && (
                <ol className="ngtg-log" aria-label="Ablauf">
                  {res.log.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        }
        result={
          <p role="status" className="ngtg-result">
            {res ? res.msg : D_START}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Echt oder Fake?                                                                          */
/* ------------------------------------------------------------------------------------------ */

type Ort = 'root' | 'komp';
type Setup = 'modul' | 'override';

interface Ergebnis {
  comp: 'fake' | 'echt';
  inject: 'fake' | 'echt';
  msg: string;
}

function resolve(o: Ort, s: Setup): Ergebnis {
  if (o === 'root' && s === 'modul')
    return { comp: 'fake', inject: 'fake', msg: 'Der Fake ersetzt den Store im Test-Injector. Komponente und TestBed.inject() sehen ihn.' };
  if (o === 'root')
    return { comp: 'fake', inject: 'echt', msg: 'Die Komponente bekommt den Fake, TestBed.inject() den echten Store: zwei Instanzen.' };
  if (s === 'modul')
    return { comp: 'echt', inject: 'fake', msg: 'Die Komponente fragt zuerst ihren eigenen Injector. Der Fake im Testmodul kommt nicht an.' };
  return { comp: 'fake', inject: 'echt', msg: 'overrideComponent ersetzt die providers der Komponente. Sie bekommt den Fake.' };
}

const SETUP_CODE: Record<Setup, string> = {
  modul: `configureTestingModule({
  providers: [{ provide: StockStore,
    useValue: fake }] })`,
  override: `overrideComponent(StockBadge, {
  set: { providers: [{ provide: StockStore,
    useValue: fake }] } })`,
};

export function EchtOderFakePlayground() {
  const [o, setO] = useState<Ort>('root');
  const [s, setS] = useState<Setup>('modul');
  const r = resolve(o, s);

  const reset = () => {
    setO('root');
    setS('modul');
  };

  return (
    <div className="ngtg-mini">
      <Playground
        title="Echt oder Fake?"
        task={<p>Der Test will den StockStore durch einen Fake ersetzen.</p>}
        onReset={reset}
        controls={
          <div className="ngtg-ctl">
            <Segmented
              label="Store in"
              value={o}
              options={[
                { value: 'root', label: '@Service()' },
                { value: 'komp', label: '+ providers' },
              ]}
              onChange={setO}
            />
            <Select
              label="Test-Setup"
              value={s}
              options={[
                { value: 'modul', label: 'providers im Testmodul' },
                { value: 'override', label: 'overrideComponent' },
              ]}
              onChange={setS}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngtg-stack">
            <pre className="ngtg-code">
              <code>{SETUP_CODE[s]}</code>
            </pre>
            <p className="ngtg-where">
              {o === 'root' ? 'StockBadge: ohne eigene providers' : 'StockBadge: providers: [StockStore]'}
            </p>
            <div className="ngtg-pair">
              <div className="ngtg-card" data-state={r.comp === 'fake' ? 'ok' : 'bad'}>
                <p className="ngtg-k">Komponente bekommt</p>
                <p className="ngtg-v">{r.comp === 'fake' ? 'Fake' : 'echten Store'}</p>
              </div>
              <div className="ngtg-card" data-state={r.inject === 'fake' ? 'ok' : 'warn'}>
                <p className="ngtg-k">TestBed.inject()</p>
                <p className="ngtg-v">{r.inject === 'fake' ? 'Fake' : 'echten Store'}</p>
              </div>
            </div>
          </div>
        }
        result={
          <p role="status" className="ngtg-result">
            {r.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
