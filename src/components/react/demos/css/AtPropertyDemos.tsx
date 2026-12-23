'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/at-property.css';

// Drei kleine Demos zur Lektion „@property“. Alle Werte misst der Browser in der Vorschau.

const norm = (v: string) => v.replace(/\s+/g, ' ').trim().toLowerCase();
const show = (v: string | undefined) => (v === undefined ? '…' : v.trim() === '' ? '(leer)' : v.trim());

/* ---------- 1. Wird die Regel registriert? ---------- */

type RegCase = 'full' | 'noInherits' | 'noInitial' | 'emInitial' | 'typo' | 'star' | 'duplicate';
type RegResult = 'length' | 'color' | 'star' | 'none';

const REG_CASES: Record<RegCase, { label: string; rules: string; expect: RegResult; why: ReactNode }> = {
  full: {
    label: 'Vollständig',
    rules: `@property --size {
  syntax: '<length>';
  inherits: false;
  initial-value: 0px;
}`,
    expect: 'length',
    why: (
      <>
        Alle drei Angaben sind da und passen zusammen. Aus <code>2em</code> werden 20px.
      </>
    ),
  },
  noInherits: {
    label: 'inherits fehlt',
    rules: `@property --size {
  syntax: '<length>';
  initial-value: 0px;
}`,
    expect: 'none',
    why: (
      <>
        Ohne <code>inherits</code> ignoriert der Browser die ganze Regel. <code>2em</code> bleibt Text.
      </>
    ),
  },
  noInitial: {
    label: 'initial-value fehlt',
    rules: `@property --size {
  syntax: '<length>';
  inherits: false;
}`,
    expect: 'none',
    why: (
      <>
        Bei <code>&lt;length&gt;</code> ist <code>initial-value</code> Pflicht. Ohne ihn zählt die Regel nicht.
      </>
    ),
  },
  emInitial: {
    label: 'initial-value: 3em',
    rules: `@property --size {
  syntax: '<length>';
  inherits: false;
  initial-value: 3em;
}`,
    expect: 'none',
    why: (
      <>
        <code>3em</code> hängt von der Schrift eines Elements ab. Damit ist die ganze Regel ungültig.
      </>
    ),
  },
  typo: {
    label: 'Tippfehler im Typ',
    rules: `@property --size {
  syntax: '<lenght>';
  inherits: false;
  initial-value: 0px;
}`,
    expect: 'none',
    why: (
      <>
        <code>&lt;lenght&gt;</code> ist kein bekannter Typ. Damit ist die ganze Regel ungültig.
      </>
    ),
  },
  star: {
    label: "syntax: '*'",
    rules: `@property --size {
  syntax: '*';
  inherits: false;
}`,
    expect: 'star',
    why: (
      <>
        Bei <code>*</code> darf <code>initial-value</code> fehlen. <code>2em</code> bleibt Text, aber <code>.c</code> erbt nichts.
      </>
    ),
  },
  duplicate: {
    label: 'Zwei Regeln, gleicher Name',
    rules: `@property --size {
  syntax: '<length>'; inherits: false;
  initial-value: 0px;
}
@property --size {
  syntax: '<color>'; inherits: false;
  initial-value: teal;
}`,
    expect: 'color',
    why: (
      <>
        Die letzte Regel gewinnt. <code>2em</code> ist keine Farbe, also gilt <code>teal</code>.
      </>
    ),
  },
};

const REG_USE = `.p {
  font-size: 10px;
  --size: 2em;
}

.p, .c {
  border-left: var(--size) solid #c21366;
}`;
const REG_VISUAL = `body{padding:8px 12px;font:13px/1.3 ui-monospace,monospace}
.p,.c{padding:3px 10px;background:#fdf3f8}
.p span,.c span{font-size:13px}
.c{margin-top:3px;background:#fff}`;

/** Leitet aus den gemessenen Werten ab, welche Registrierung gilt */
function readRegistration(p: string, c: string): RegResult {
  if (norm(p) === '20px') return 'length';
  if (norm(p) === 'rgb(0, 128, 128)') return 'color';
  if (norm(p) === '2em' && c.trim() === '') return 'star';
  return 'none';
}

export function AtPropertyRegisterDemo() {
  const [k, setK] = useState<RegCase>('full');
  const [m, setM] = useState<{ css: string; p: string; c: string } | null>(null);
  const cs = REG_CASES[k];
  const css = `${cs.rules}\n\n${REG_USE}`;
  const fullCss = `${REG_VISUAL}\n${css}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const p = doc.querySelector('.p');
    const c = doc.querySelector('.c');
    if (!win || !p || !c) return;
    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      p: win.getComputedStyle(p).getPropertyValue('--size'),
      c: win.getComputedStyle(c).getPropertyValue('--size'),
    });
  }, []);

  // Nur Messungen zum aktuellen CSS auswerten
  const fresh = m && m.css === fullCss ? m : null;
  const got = fresh ? readRegistration(fresh.p, fresh.c) : cs.expect;

  return (
    <MiniPlayground
      title="Wird die Regel registriert?"
      task="Welche Regeln nimmt der Browser an?"
      onReset={() => setK('full')}
      controls={
        <Select
          label="Regel"
          value={k}
          options={(Object.keys(REG_CASES) as RegCase[]).map((v) => ({ value: v, label: REG_CASES[v].label }))}
          onChange={setK}
        />
      }
      result={
        <>
          <strong>{got === 'none' ? 'Nicht registriert.' : 'Registriert.'}</strong>{' '}
          {got === cs.expect ? cs.why : 'Dein Browser verhält sich anders, als es in der Lektion steht. Es zählt, was er misst.'}
        </>
      }
      details={[
        {
          label: 'Restlicher Code',
          content: (
            <>
              <MiniCode lang="css" code={REG_USE} />
              <p>
                <code>.c</code> liegt in <code>.p</code> und setzt <code>--size</code> nicht selbst. Ob die Regel zählt, liest die Demo an
                den gemessenen Werten ab.
              </p>
            </>
          ),
        },
      ]}
    >
      <pre className="atp-rule" aria-label="Gewählte Regel">
        <code>{cs.rules}</code>
      </pre>
      <LivePreview
        title="Vorschau: zwei Boxen mit einem Rand so breit wie --size"
        html={'<div class="p"><span>.p: 2em, Schrift 10px</span>\n  <div class="c"><span>.c liegt darin</span></div>\n</div>'}
        css={fullCss}
        minHeight={60}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: '--size an .p', value: show(fresh?.p) },
          { label: '--size an .c', value: show(fresh?.c) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Was erbt das Kind? ---------- */

type Reg = 'off' | 'true' | 'false';

const GAP_RESULT: Record<Reg, Record<'ok' | 'bad', ReactNode>> = {
  off: {
    ok: (
      <>
        <code>.child</code> erbt den Text <code>2em</code> und rechnet mit seiner eigenen Schrift: 2 × 10px.
      </>
    ),
    bad: (
      <>
        Niemand prüft den Wert. <code>red</code> wandert bis zum Kind, und erst <code>padding</code> scheitert daran.
      </>
    ),
  },
  true: {
    ok: (
      <>
        <code>2em</code> wird schon an <code>.parent</code> zu 40px. Das Kind erbt das Ergebnis.
      </>
    ),
    bad: (
      <>
        <code>red</code> ist keine Länge und wird an <code>.parent</code> abgelehnt. Weiter oben ist nichts gesetzt, also gilt der{' '}
        <code>initial-value</code> 8px.
      </>
    ),
  },
  false: {
    ok: (
      <>
        An <code>.parent</code> gelten 40px. Das Kind erbt nichts und bekommt den <code>initial-value</code> 8px.
      </>
    ),
    bad: (
      <>
        <code>red</code> wird abgelehnt, und vererbt wird auch nichts. Beide haben den <code>initial-value</code> 8px.
      </>
    ),
  },
};

export function AtPropertyInheritDemo() {
  const [reg, setReg] = useState<Reg>('off');
  const [bad, setBad] = useState(false);
  const [m, setM] = useState<{ parent: string; child: string; padding: string } | null>(null);
  const css = `${
    reg === 'off'
      ? ''
      : `@property --gap {
  syntax: '<length>';
  inherits: ${reg};
  initial-value: 8px;
}

`
  }.parent {
  font-size: 20px;
  --gap: ${bad ? 'red' : '2em'};
}

.child {
  font-size: 10px;
  padding: var(--gap);
}`;
  const visual = `body{padding:12px}
.parent{padding:4px 10px 10px;border-radius:8px;background:#fdf3f8;line-height:1.3}
.child{width:fit-content;border-radius:6px;background:#f3c2d6}
.child span{display:block;padding:0 6px;background:#fff}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const p = doc.querySelector('.parent');
    const c = doc.querySelector('.child');
    if (!win || !p || !c) return;
    setM({
      parent: win.getComputedStyle(p).getPropertyValue('--gap'),
      child: win.getComputedStyle(c).getPropertyValue('--gap'),
      padding: win.getComputedStyle(c).paddingTop,
    });
  }, []);

  return (
    <MiniPlayground
      title="Was erbt das Kind?"
      task="Der rosa Rand ist das Padding des Kindes. Wie breit wird er mit @property?"
      onReset={() => {
        setReg('off');
        setBad(false);
      }}
      controls={
        <>
          <Segmented
            label="@property mit inherits"
            value={reg}
            options={[
              { value: 'off', label: 'keine Regel' },
              { value: 'true', label: 'true' },
              { value: 'false', label: 'false' },
            ]}
            onChange={setReg}
          />
          <Toggle label="Falscher Wert: --gap: red" checked={bad} onChange={setBad} />
        </>
      }
      result={GAP_RESULT[reg][bad ? 'bad' : 'ok']}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Kind mit Padding in einem Elternelement"
        html={'<div class="parent">.parent\n  <div class="child"><span>.child</span></div>\n</div>'}
        css={`${visual}\n${css}`}
        minHeight={100}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: '--gap an .parent', value: show(m?.parent) },
          { label: '--gap an .child', value: show(m?.child) },
          { label: 'padding von .child', value: m?.padding ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Weich oder Sprung? ---------- */

type IType = 'angle' | 'color' | 'percentage';

const I_TYPES: Record<IType, { label: string; init: string; from: string; to: string; use: (name: string) => string }> = {
  angle: {
    label: '<angle>',
    init: '0deg',
    from: '0deg',
    to: '180deg',
    use: (n) => `background: linear-gradient(var(${n}), #c21366, #2f5fb3);`,
  },
  color: {
    label: '<color>',
    init: 'black',
    from: '#c21366',
    to: '#2f5fb3',
    use: (n) => `background: var(${n});`,
  },
  percentage: {
    label: '<percentage>',
    init: '0%',
    from: '0%',
    to: '100%',
    use: (n) => `background: linear-gradient(90deg, #c21366 var(${n}), #f3c2d6 0);`,
  },
};

const I_VISUAL = `body{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px;font:13px/1.4 system-ui,sans-serif;text-align:center}
.typed,.plain{height:64px;margin-bottom:4px;border-radius:8px}`;
const I_HTML = `<div>
  <div class="typed"></div>
  --a, mit Typ
</div>
<div>
  <div class="plain"></div>
  --b, ohne Typ
</div>`;

function buildInterpCss(type: IType) {
  const t = I_TYPES[type];
  return `@property --a {
  syntax: '${t.label}';
  inherits: false;
  initial-value: ${t.init};
}
/* --b ist nicht registriert */

@keyframes morph {
  from { --a: ${t.from}; --b: ${t.from}; }
  to { --a: ${t.to}; --b: ${t.to}; }
}

.typed, .plain {
  animation: morph 1000ms linear both paused;
}
.typed {
  ${t.use('--a')}
}
.plain {
  ${t.use('--b')}
}`;
}

/** Setzt beide Animationen auf t Millisekunden und liest --a und --b. Gibt null zurück, wenn keine Animation da ist. */
function seek(doc: Document, ms: number): { a: string; b: string } | null {
  const win = doc.defaultView;
  const typed = doc.querySelector('.typed');
  const plain = doc.querySelector('.plain');
  if (!win || !typed || !plain) return null;
  const anims = [...typed.getAnimations(), ...plain.getAnimations()];
  if (anims.length < 2) return null;
  for (const a of anims) {
    a.pause();
    a.currentTime = ms;
  }
  return { a: win.getComputedStyle(typed).getPropertyValue('--a'), b: win.getComputedStyle(plain).getPropertyValue('--b') };
}

export function AtPropertyInterpolationDemo() {
  const [type, setType] = useState<IType>('angle');
  const [pct, setPct] = useState(25);
  const [now, setNow] = useState<{ a: string; b: string } | null>(null);
  const docRef = useRef<Document | null>(null);
  const pctRef = useRef(pct);
  pctRef.current = pct;
  const css = buildInterpCss(type);

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    setNow(seek(doc, pctRef.current * 10));
  }, []);

  // Nur der Zeitpunkt hat sich geändert: Animation verschieben und neu messen
  useEffect(() => {
    if (docRef.current) setNow(seek(docRef.current, pct * 10));
  }, [pct]);

  let result: ReactNode;
  if (pct === 0) result = 'Beide stehen am Start.';
  else if (pct < 50)
    result = (
      <>
        <code>--a</code> ist schon unterwegs. <code>--b</code> steht noch auf dem Startwert.
      </>
    );
  else if (pct < 100)
    result = (
      <>
        <code>--b</code> ist bei 50 % auf den Zielwert gesprungen. <code>--a</code> gleitet weiter.
      </>
    );
  else result = 'Beide sind am Ziel, aber nur --a kam ohne Sprung an.';

  return (
    <MiniPlayground
      title="Weich oder Sprung?"
      task="Beide Flächen haben dieselbe Animation. Schieb die Zeit langsam über 50 %."
      onReset={() => {
        setType('angle');
        setPct(25);
      }}
      controls={
        <>
          <Segmented
            label="Typ von --a"
            value={type}
            options={(Object.keys(I_TYPES) as IType[]).map((v) => ({ value: v, label: I_TYPES[v].label }))}
            onChange={setType}
          />
          <Slider label="Zeitpunkt" value={pct} min={0} max={100} unit=" %" onChange={setPct} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <p>
                Die Animation ist angehalten. Der Regler setzt ihre <code>currentTime</code>, danach liest die Demo die Werte mit{' '}
                <code>getComputedStyle</code>.
              </p>
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: zwei animierte Flächen" html={I_HTML} css={`${I_VISUAL}\n${css}`} minHeight={110} onRender={onRender} />
      <Facts
        items={[
          { label: '--a (mit Typ)', value: show(now?.a) },
          { label: '--b (ohne Typ)', value: show(now?.b) },
        ]}
      />
    </MiniPlayground>
  );
}
