'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/pseudo.css';

// Fünf kleine Demos zur Lektion „Pseudoklassen und Pseudoelemente“. Treffer und Werte misst der Browser in der Vorschau.

const MARK = '#c21366';

/* ---------- 1. Erst zählen, dann filtern ---------- */

const KIDS = [
  { tag: 'h2', neu: false },
  { tag: 'p', neu: false },
  { tag: 'p', neu: true },
  { tag: 'div', neu: false },
  { tag: 'p', neu: true },
];
const KIDS_HTML = `<section>
${KIDS.map((k) => `  <${k.tag}${k.neu ? ' class="neu"' : ''}>${k.tag}${k.neu ? '.neu' : ''}</${k.tag}>`).join('\n')}
</section>`;

// Nur zur Darstellung: Kästen mit Nummer. Die Nummer kommt aus einem CSS-Zähler in ::before.
const KIDS_VISUAL = `body{padding:12px 8px}
section{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;counter-reset:k}
section>*{counter-increment:k;margin:0;padding:4px 0 6px;border-radius:8px;background:#f4eef7;font:600 13px/1.4 ui-monospace,monospace;text-align:center}
section>*::before{content:counter(k);display:block;font:500 13px/1.5 system-ui,sans-serif;color:#5b4a63}`;

type CountKind = 'child' | 'type' | 'classType' | 'of';
const COUNT_SEL: Record<CountKind, (n: number | string) => string> = {
  child: (n) => `p:nth-child(${n})`,
  type: (n) => `p:nth-of-type(${n})`,
  classType: (n) => `.neu:nth-of-type(${n})`,
  of: (n) => `:nth-child(${n} of .neu)`,
};
const COUNT_OPTIONS = (Object.keys(COUNT_SEL) as CountKind[]).map((k) => ({ value: k, label: COUNT_SEL[k]('N') }));

/** Kind-Nummern (ab 1), die eine Bedingung erfüllen */
const numbers = (ok: (k: (typeof KIDS)[number]) => boolean) => KIDS.flatMap((k, i) => (ok(k) ? [i + 1] : []));
const P_KIDS = numbers((k) => k.tag === 'p');
const NEU_KIDS = numbers((k) => k.neu);

function countResult(kind: CountKind, n: number): string {
  if (kind === 'child') {
    const { tag } = KIDS[n - 1];
    return `Gezählt werden alle Kinder. Kind ${n} ist ein ${tag}${tag === 'p' ? ', also ein Treffer.' : ' und kein p, also kein Treffer.'}`;
  }
  if (kind === 'of') {
    const kid = NEU_KIDS[n - 1];
    return `Gezählt werden nur Kinder mit .neu. ${kid ? `Nummer ${n} davon ist Kind ${kid}.` : 'Davon gibt es nur zwei.'}`;
  }
  const kid = P_KIDS[n - 1];
  if (kind === 'type') return `Gezählt werden nur die p. ${kid ? `Nummer ${n} davon ist Kind ${kid}.` : 'Davon gibt es nur drei.'}`;
  if (!kid) return 'Gezählt wird nach Elementname. Keiner kommt so oft vor.';
  return `Gezählt wird nach Elementname, nicht nach Klasse. Das ${n}. p ist Kind ${kid} und hat ${KIDS[kid - 1].neu ? 'die Klasse .neu.' : 'keine Klasse .neu.'}`;
}

export function PseudoCountDemo() {
  const [kind, setKind] = useState<CountKind>('child');
  const [n, setN] = useState(1);
  const [m, setM] = useState<number[] | null>(null);
  const sel = COUNT_SEL[kind](n);
  const rule = `section > ${sel} {
  outline: 3px solid ${MARK};
  background: #ffd9e9;
}`;

  const onRender = useCallback(
    (doc: Document) => {
      const kids = Array.from(doc.querySelector('section')?.children ?? []);
      const hits = kids.flatMap((k, i) => {
        try {
          return k.matches(sel) ? [i + 1] : [];
        } catch {
          return [];
        }
      });
      setM(hits);
    },
    [sel],
  );

  return (
    <MiniPlayground
      title="Welches Kind ist gemeint?"
      task="Such mit jedem Selektor das zweite p.neu, also Kind 5."
      onReset={() => {
        setKind('child');
        setN(1);
      }}
      controls={
        <>
          <Select label="Selektor" value={kind} options={COUNT_OPTIONS} onChange={setKind} />
          <Slider label="N" value={n} min={1} max={5} onChange={setN} />
        </>
      }
      result={countResult(kind, n)}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={rule} />
              <MiniCode lang="html" code={KIDS_HTML} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: fünf Kinder mit Nummer" html={KIDS_HTML} css={`${KIDS_VISUAL}\n${rule}`} minHeight={76} onRender={onRender} />
      <Facts items={[{ label: <code>{sel}</code>, value: m ? (m.length ? `trifft Kind ${m.join(', ')}` : 'trifft nichts') : '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. An+B ausrechnen ---------- */

const COUNT = 10;
const LIST_HTML = `<ol>
${Array.from({ length: COUNT }, (_, i) => `  <li>${i + 1}</li>`).join('\n')}
</ol>`;
const LIST_VISUAL = `body{padding:12px}
ol{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:0;padding:0;list-style:none}
li{padding:4px 0;border-radius:8px;background:#f4eef7;text-align:center}`;

function formulaText(a: number, b: number): string {
  if (a === 0) return String(b);
  const an = a === 1 ? 'n' : a === -1 ? '-n' : `${a}n`;
  return b === 0 ? an : `${an}${b > 0 ? '+' : '-'}${Math.abs(b)}`;
}

/** Setzt n = 0, 1, 2 … ein, bis die Positionen aus 1 … COUNT laufen. Lange Strecken unter 1 werden gekürzt. */
function steps(a: number, b: number): { n: number; pos: number }[] {
  if (a === 0) return [{ n: 0, pos: b }];
  const rows: { n: number; pos: number }[] = [];
  for (let n = 0; n < 50; n++) {
    const pos = a * n + b;
    if (a > 0 && pos < 1 && rows.length > 0) continue;
    rows.push({ n, pos });
    if (a > 0 ? pos > COUNT : pos < 1) break;
  }
  return rows;
}

function formulaResult(a: number, b: number, last: boolean): string {
  const hits = steps(a, b).filter((s) => s.pos >= 1 && s.pos <= COUNT);
  const from = last ? ' Gezählt wird vom letzten Eintrag aus.' : '';
  if (a === 0) return (hits.length ? `Ohne n bleibt eine feste Position: ${b}.` : `Ohne n bleibt nur ${b}. Diese Position gibt es nicht.`) + from;
  if (!hits.length) return `Keine der Zahlen ist eine Position von 1 bis 10. Die Regel trifft nichts.${from}`;
  if (hits.length === 1) return `Das trifft nur Position ${hits[0].pos}.${from}`;
  if (a === 1) return (b <= 1 ? 'Das trifft alle Einträge.' : `Das trifft alle Einträge ab Position ${b}.`) + from;
  if (a === -1) return `Das trifft die ersten ${b} Positionen.${from}`;
  if (a < 0) return `Bei negativem A laufen die Positionen rückwärts: ${hits.map((h) => h.pos).join(', ')}.${from}`;
  return `Ab Position ${hits[0].pos} trifft es jeden ${a}. Eintrag.${from}`;
}

export function PseudoFormulaDemo() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(1);
  const [last, setLast] = useState(false);
  const [m, setM] = useState<number[] | null>(null);
  const sel = `li:nth-${last ? 'last-' : ''}child(${formulaText(a, b)})`;
  const rule = `${sel} {
  background: ${MARK};
  color: white;
  font-weight: bold;
}`;

  const onRender = useCallback(
    (doc: Document) => {
      setM(Array.from(doc.querySelectorAll('li')).flatMap((li, i) => (li.matches(sel) ? [i + 1] : [])));
    },
    [sel],
  );

  return (
    <MiniPlayground
      title="Die Formel An+B ausrechnen"
      task="Triff nur die ersten drei Einträge. Triff danach jeden dritten."
      onReset={() => {
        setA(2);
        setB(1);
        setLast(false);
      }}
      controls={
        <>
          <Slider label="A" value={a} min={-3} max={5} onChange={setA} />
          <Slider label="B" value={b} min={-3} max={10} onChange={setB} />
          <Toggle label="Von hinten: :nth-last-child()" checked={last} onChange={setLast} />
        </>
      }
      result={formulaResult(a, b, last)}
      details={[
        {
          label: 'Rechnung',
          content: (
            <>
              <ul className="ps-steps">
                {steps(a, b).map((s) => {
                  const off = s.pos < 1 || s.pos > COUNT;
                  return (
                    <li key={s.n} data-off={off || undefined}>
                      {a !== 0 && `n=${s.n}: `}
                      {off ? <s>{s.pos}</s> : <strong>{s.pos}</strong>}
                    </li>
                  );
                })}
              </ul>
              <p>Durchgestrichen: Diese Position gibt es in der Liste nicht.</p>
            </>
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={rule} /> },
      ]}
    >
      <LivePreview title="Vorschau: zehn Einträge" html={LIST_HTML} css={`${LIST_VISUAL}\n${rule}`} minHeight={96} onRender={onRender} />
      <Facts items={[{ label: <code>{sel}</code>, value: m ? m.join(', ') || 'kein Treffer' : '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- Zustände messen ---------- */

const watched = new WeakSet<Document>();
const EVENTS = ['focusin', 'focusout', 'input', 'change', 'keyup', 'pointerup'];

/** Im iframe läuft kein Skript. Die Lern-Seite hört deshalb von außen zu und misst nach jeder Aktion neu. */
function watch(doc: Document, measure: (doc: Document) => void) {
  if (!watched.has(doc)) {
    watched.add(doc);
    const again = () => window.setTimeout(() => measure(doc), 0);
    for (const type of EVENTS) doc.addEventListener(type, again, true);
  }
  measure(doc);
}

const yesNo = (v: boolean | undefined) => (v === undefined ? '…' : v ? 'ja' : 'nein');

/* ---------- 3. :focus oder :focus-visible ---------- */

type FocusVia = 'focus' | 'focus-visible';
const FOCUS_OPTIONS = [
  { value: 'focus' as const, label: ':focus' },
  { value: 'focus-visible' as const, label: ':focus-visible' },
];
const FOCUS_HTML = `<button type="button">Speichern</button>
<input type="text" aria-label="Name" placeholder="Name">`;
const FOCUS_VISUAL = `body{display:flex;gap:12px}
button,input{box-sizing:border-box;min-width:0;height:44px;padding:0 14px;border:1.5px solid #8c7a96;border-radius:8px;background:#fff;color:#1e1226;font:inherit}
input{flex:1}`;

export function PseudoFocusDemo() {
  const [via, setVia] = useState<FocusVia>('focus');
  const [round, setRound] = useState(0);
  const [m, setM] = useState<{ on: string; focus: boolean; visible: boolean } | null>(null);
  const rule = `button:${via},
input:${via} {
  outline: 3px solid ${MARK};
  outline-offset: 2px;
}`;
  // Ohne diese Zeile würde der Browser bei :focus-visible seinen eigenen Rahmen zeigen
  const visual = `${FOCUS_VISUAL}\nbutton:focus,input:focus{outline:none}`;

  const onRender = useCallback((doc: Document) => {
    watch(doc, (d) => {
      const el = d.querySelector(':focus');
      setM({
        on: el ? (el.localName === 'button' ? 'Button' : 'Textfeld') : 'nichts',
        focus: !!el,
        visible: !!el?.matches(':focus-visible'),
      });
    });
  }, []);

  return (
    <MiniPlayground
      title="Wann erscheint der Fokusrahmen?"
      task="Klick den Button an, dann das Textfeld. Geh danach mit der Tab-Taste durch beide."
      onReset={() => {
        setVia('focus');
        setRound((r) => r + 1);
      }}
      controls={<Segmented label="Rahmen bei" value={via} options={FOCUS_OPTIONS} onChange={setVia} />}
      result={
        via === 'focus'
          ? 'Der Rahmen erscheint bei jedem Fokus, auch nach einem Mausklick auf den Button.'
          : 'Nach einem Klick auf den Button bleibt der Rahmen meist weg. Mit der Tab-Taste und im Textfeld erscheint er.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={rule} /> }]}
    >
      <LivePreview key={round} title="Vorschau: Button und Textfeld" html={FOCUS_HTML} css={`${visual}\n${rule}`} minHeight={76} onRender={onRender} />
      <Facts
        items={[
          { label: 'Fokus liegt auf', value: m?.on ?? '…' },
          { label: <code>:focus</code>, value: yesNo(m?.focus) },
          { label: <code>:focus-visible</code>, value: yesNo(m?.visible) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. :invalid oder :user-invalid ---------- */

type ErrorVia = 'invalid' | 'user-invalid';
const ERROR_OPTIONS = [
  { value: 'invalid' as const, label: ':invalid' },
  { value: 'user-invalid' as const, label: ':user-invalid' },
];
const MAIL_HTML = `<label for="mail">E-Mail (Pflichtfeld)</label>
<input id="mail" type="email" required>`;
const MAIL_VISUAL = `label{display:block;margin-bottom:4px;font-weight:600}
input{box-sizing:border-box;width:100%;height:44px;padding:0 12px;border:2px solid #8c7a96;border-radius:8px;background:#fff;color:#1e1226;font:inherit}`;

export function PseudoInvalidDemo() {
  const [via, setVia] = useState<ErrorVia>('invalid');
  const [round, setRound] = useState(0);
  const [m, setM] = useState<{ invalid: boolean; user: boolean } | null>(null);
  const rule = `input:${via} {
  border-color: #b3261e;
  background: #fdecea;
}`;

  const onRender = useCallback((doc: Document) => {
    watch(doc, (d) => {
      const input = d.querySelector('input');
      if (!input) return;
      let user = false;
      try {
        user = input.matches(':user-invalid');
      } catch {
        // sehr alter Browser: kennt :user-invalid nicht
      }
      setM({ invalid: input.matches(':invalid'), user });
    });
  }, []);

  return (
    <MiniPlayground
      title="Ab wann ist das Feld rot?"
      task="Wechsle zu :user-invalid. Tipp dann „abc“ ein und verlass das Feld."
      onReset={() => {
        setVia('invalid');
        setRound((r) => r + 1);
      }}
      controls={<Segmented label="Fehlerfarbe bei" value={via} options={ERROR_OPTIONS} onChange={setVia} />}
      result={
        via === 'invalid'
          ? 'Das leere Pflichtfeld ist sofort rot, noch bevor du etwas getippt hast.'
          : 'Das Feld wird erst rot, wenn du es benutzt hast und der Inhalt nicht passt.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={rule} />
              <MiniCode lang="html" code={MAIL_HTML} />
            </>
          ),
        },
      ]}
    >
      <LivePreview key={round} title="Vorschau: Pflichtfeld für eine E-Mail" html={MAIL_HTML} css={`${MAIL_VISUAL}\n${rule}`} minHeight={104} onRender={onRender} />
      <Facts
        items={[
          { label: <code>:invalid</code>, value: yesNo(m?.invalid) },
          { label: <code>:user-invalid</code>, value: yesNo(m?.user) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 5. ::before braucht content ---------- */

type Content = 'none' | 'empty' | 'text';
type Display = 'inline' | 'inline-block';
const CONTENT_OPTIONS = [
  { value: 'none' as const, label: 'fehlt' },
  { value: 'empty' as const, label: '""' },
  { value: 'text' as const, label: '"Neu"' },
];
const DISPLAY_OPTIONS = [
  { value: 'inline' as const, label: 'inline' },
  { value: 'inline-block' as const, label: 'inline-block' },
];

const BEFORE_RESULT: Record<Content, Record<Display, ReactNode>> = {
  none: {
    inline: 'Ohne content gibt es keine Box. Farbe und Größe haben nichts, worauf sie wirken.',
    'inline-block': 'Auch mit inline-block passiert nichts. Ohne content gibt es keine Box.',
  },
  empty: {
    inline: 'Die Box ist jetzt da, aber leer. Als inline ignoriert sie width und height, also siehst du nichts.',
    'inline-block': 'Jetzt wirken width und height. Das Rechteck erscheint.',
  },
  text: {
    inline: 'Die Box ist so breit wie ihr Text. width und height wirken nicht.',
    'inline-block': 'Der Text steht in einer Box, die genau 48 px breit ist.',
  },
};

export function PseudoBeforeDemo() {
  const [content, setContent] = useState<Content>('none');
  const [display, setDisplay] = useState<Display>('inline');
  const [m, setM] = useState<{ content: string; space: number } | null>(null);
  const css = `p::before {
${content === 'none' ? '  /* content fehlt */' : `  content: ${content === 'empty' ? '""' : '"Neu"'};`}
  display: ${display};
  width: 48px;
  height: 24px;
  background: crimson;
  color: white;
}`;

  const onRender = useCallback((doc: Document) => {
    const p = doc.querySelector('p');
    if (!p?.firstChild || !doc.defaultView) return;
    // Abstand vom Rand des Absatzes bis zum ersten echten Buchstaben: So breit ist die Box von ::before
    const range = doc.createRange();
    range.selectNodeContents(p.firstChild);
    const space = Math.round(range.getBoundingClientRect().left - p.getBoundingClientRect().left);
    setM({ content: doc.defaultView.getComputedStyle(p, '::before').content, space });
  }, []);

  return (
    <MiniPlayground
      title="Warum ist ::before unsichtbar?"
      task="Mach aus ::before ein rotes Rechteck. Du brauchst beide Schalter."
      onReset={() => {
        setContent('none');
        setDisplay('inline');
      }}
      controls={
        <>
          <Segmented label="content" value={content} options={CONTENT_OPTIONS} onChange={setContent} />
          <Segmented label="display" value={display} options={DISPLAY_OPTIONS} onChange={setDisplay} />
        </>
      }
      result={BEFORE_RESULT[content][display]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Absatz mit ::before" html={'<p style="margin: 0">Erster Absatz</p>'} css={css} minHeight={60} onRender={onRender} />
      <Facts
        items={[
          { label: 'content laut Browser', value: m?.content ?? '…' },
          { label: 'Breite von ::before', value: m ? `${m.space} px` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
