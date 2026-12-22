'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-komponenten-tests.css';

/*
 * Zwei kleine Modelle für angular/komponenten-tests (Shop: Produktkarte, Warenkorb, Bewertungen).
 * Hier läuft kein Angular und kein Test-Runner. Nachgebaut ist nur das dokumentierte Verhalten
 * (angular.dev/guide/testing/components-scenarios, geprüft Dezember 2026, Angular 22.3):
 * - TestBed.createComponent rendert nicht synchron, der DOM bleibt leer, bis Angular gerendert hat.
 *   await fixture.whenStable() wartet darauf.
 * - Ein Output (OutputEmitterRef) ruft seine Abonnenten synchron auf.
 * - Provider in der Komponente erreicht configureTestingModule nicht, overrideComponent schon.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Ein Test, Zeile für Zeile                                                                */
/* ------------------------------------------------------------------------------------------ */

type Variante = 'mit' | 'ohne';

interface Line {
  code: string;
  /** Zeile wird in dieser Variante übersprungen */
  skipIn?: Variante;
}

const LINES: Line[] = [
  { code: 'f = TestBed.createComponent(ProductCard)' },
  { code: "f.componentRef.setInput('product', SCHAL)" },
  { code: 'await f.whenStable()', skipIn: 'ohne' },
  { code: "expect(el.textContent).toContain('Schal')" },
  { code: 'card.added.subscribe(id => ids.push(id))' },
  { code: "el.querySelector('button')!.click()" },
  { code: 'expect(ids).toEqual([7])' },
];

interface Model {
  created: boolean;
  input: boolean;
  rendered: boolean;
  subscribed: boolean;
  ids: number[];
  failed: boolean;
}

const START_MODEL: Model = { created: false, input: false, rendered: false, subscribed: false, ids: [], failed: false };

const T_START = 'Führ den Test mit „Nächste Zeile“ aus und sieh auf den DOM.';

/** Führt Zeile i aus und gibt neues Modell und Text zurück */
function run(i: number, m: Model): { next: Model; msg: string } {
  switch (i) {
    case 0:
      return { next: { ...m, created: true }, msg: 'Die Komponente ist erstellt, aber nicht gerendert. Der DOM ist leer.' };
    case 1:
      return { next: { ...m, input: true }, msg: 'Der Input ist gesetzt, das Rendern ist vorgemerkt. Der DOM ist noch leer.' };
    case 2:
      return { next: { ...m, rendered: true }, msg: 'whenStable() wartet, bis Angular gerendert hat. Jetzt steht „Schal“ im DOM.' };
    case 3:
      return m.rendered
        ? { next: m, msg: 'Bestanden: Der DOM zeigt „Schal“.' }
        : { next: { ...m, failed: true }, msg: "Fehlgeschlagen: textContent ist noch ''. Der Test bricht hier ab." };
    case 4:
      return { next: { ...m, subscribed: true }, msg: 'Der Test hört jetzt auf den Output added. Noch kam nichts.' };
    case 5:
      return { next: { ...m, ids: [7] }, msg: 'click() ruft den Handler sofort auf. added meldet 7, ohne Warten.' };
    default:
      return { next: m, msg: 'Bestanden: ids ist [7]. Für den Output war kein await nötig.' };
  }
}

export function TestAblaufPlayground() {
  const [variant, setVariant] = useState<Variante>('mit');
  const [pos, setPos] = useState(0); // nächste auszuführende Zeile
  const [model, setModel] = useState<Model>(START_MODEL);
  const [msg, setMsg] = useState(T_START);

  const reset = (v: Variante = variant) => {
    setVariant(v);
    setPos(0);
    setModel(START_MODEL);
    setMsg(T_START);
  };

  const done = model.failed || pos >= LINES.length;

  const step = () => {
    if (done) return;
    let i = pos;
    while (i < LINES.length && LINES[i].skipIn === variant) i++;
    if (i >= LINES.length) return;
    const r = run(i, model);
    setModel(r.next);
    setMsg(r.msg);
    let n = i + 1;
    while (n < LINES.length && LINES[n].skipIn === variant) n++;
    setPos(n);
  };

  const domText = model.rendered ? 'Schal · 24,90 € · [In den Warenkorb]' : '(leer)';

  return (
    <div className="ngkt-mini">
      <Playground
        title="Ein Test, Zeile für Zeile"
        task={<p>Der Test prüft die Produktkarte. Fehlt das await, bricht er früh ab.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngkt-ctl">
            <Segmented
              label="Variante"
              value={variant}
              options={[
                { value: 'mit', label: 'mit await' },
                { value: 'ohne', label: 'ohne await' },
              ]}
              onChange={(v) => reset(v)}
            />
            <button type="button" className="btn btn-ghost ngkt-btn" onClick={step} disabled={done}>
              Nächste Zeile
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngkt-stack">
            <ol className="ngkt-lines" aria-label="Testcode">
              {LINES.map((l, i) => {
                const skipped = l.skipIn === variant;
                const state = skipped ? 'skip' : i < pos ? (model.failed && i === pos - 1 ? 'fail' : 'done') : i === pos && !done ? 'next' : 'todo';
                return (
                  <li key={l.code} data-state={state}>
                    <code>{skipped ? `// ${l.code} fehlt` : l.code}</code>
                  </li>
                );
              })}
            </ol>
            <dl className="ngkt-state">
              <div>
                <dt>DOM</dt>
                <dd data-empty={!model.rendered || undefined}>{domText}</dd>
              </div>
              <div>
                <dt>ids</dt>
                <dd>{model.subscribed ? `[${model.ids.join(', ')}]` : '–'}</dd>
              </div>
            </dl>
          </div>
        }
        result={
          <p role="status" className="ngkt-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wo landet der Stub?                                                                      */
/* ------------------------------------------------------------------------------------------ */

type Ort = 'keiner' | 'testbed' | 'override';

const CODE_ORT: Record<Ort, string> = {
  keiner: '// kein Stub, nur createComponent()',
  testbed: `TestBed.configureTestingModule({
  providers: [{ provide: ReviewStore,
                useValue: fakeStore }] });`,
  override: `TestBed.overrideComponent(ProductReviews, {
  set: { providers: [{ provide: ReviewStore,
                       useValue: fakeStore }] } });`,
};

const MSG_ORT: Record<Ort, string> = {
  keiner: 'Die Komponente baut ihren echten ReviewStore. Der Test hängt an echten Daten.',
  testbed: 'Der Stub liegt im TestBed-Injector. Die Komponente fragt zuerst ihren eigenen und bekommt den echten.',
  override: 'overrideComponent ersetzt die providers der Komponente. Sie bekommt den Stub, der Test besteht.',
};

export function StubOrtPlayground() {
  const [ort, setOrt] = useState<Ort>('testbed');

  const elementHas = ort === 'override' ? 'Stub' : 'echt';
  const testbedHas = ort === 'testbed' ? 'Stub' : '–';
  const ok = ort === 'override';

  return (
    <div className="ngkt-mini">
      <Playground
        title="Wo landet der Stub?"
        task={<p>ProductReviews hat providers: [ReviewStore]. Wo muss der Stub hin?</p>}
        onReset={() => setOrt('testbed')}
        controls={
          <div className="ngkt-ctl">
            <Segmented
              label="Stub in"
              value={ort}
              options={[
                { value: 'keiner', label: 'keiner' },
                { value: 'testbed', label: 'TestBed' },
                { value: 'override', label: 'override' },
              ]}
              onChange={(v) => setOrt(v)}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngkt-stack">
            <pre className="ngkt-code">
              <code>{CODE_ORT[ort]}</code>
            </pre>
            <ol className="ngkt-inj" aria-label="Suche nach ReviewStore">
              <li data-hit="true">
                <span className="ngkt-step">1</span>
                <span className="ngkt-inj-name">Element-Injector von ProductReviews</span>
                <span className="ngkt-chip" data-kind={elementHas}>
                  {elementHas}
                </span>
              </li>
              <li>
                <span className="ngkt-step">2</span>
                <span className="ngkt-inj-name">TestBed-Injector</span>
                <span className="ngkt-chip" data-kind={testbedHas}>
                  {testbedHas}
                </span>
              </li>
            </ol>
            <p className="ngkt-expect" data-ok={ok || undefined}>
              <code>{"expect(text).toContain('2 Bewertungen')"}</code>
              <strong>{ok ? '✓ besteht' : '✗ echte Daten'}</strong>
            </p>
          </div>
        }
        result={
          <p role="status" className="ngkt-result">
            {MSG_ORT[ort]}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
