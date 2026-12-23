'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/containment.css';

// Vier kleine Demos zur Lektion „will-change, Containment und content-visibility“.
// Alle Werte sind in der Vorschau gemessen.

/** Stand der Vorschau, damit keine alten Messwerte zu neuen Einstellungen angezeigt werden */
const cssOf = (doc: Document) => doc.getElementById('pg-css')?.textContent ?? '';
const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
const r1 = (n: number) => Math.round(n * 10) / 10;

/* ---------- 1. size: Die Box rechnet, als wäre sie leer ---------- */

type SizeRule = 'none' | 'content' | 'size' | 'strict';
const SIZE_OPTIONS = [
  { value: 'none' as const, label: 'none' },
  { value: 'content' as const, label: 'content' },
  { value: 'size' as const, label: 'size' },
  { value: 'strict' as const, label: 'strict' },
];
const CIS = 100;

const SIZE_HTML = `<div class="box">
  <p>Zeile 1</p>
  <p>Zeile 2</p>
  <p>Zeile 3</p>
</div>`;
const SIZE_BASE = `body { padding: 12px; }
.box { padding: 10px; border: 2px dashed #8a7d92; background: #fbf8fc; }
p { margin: 0; padding: 0 8px; font-size: 14px; line-height: 22px; background: #f9d3e3; }`;

function sizeResult(rule: SizeRule, cis: boolean): ReactNode {
  if (rule === 'none' || rule === 'content')
    return cis ? 'Die Ersatzgröße wirkt nicht, weil size fehlt. Die Höhe folgt weiter dem Inhalt.' : 'Die Box ist so hoch wie ihre drei Zeilen.';
  if (cis) return `Die Box rechnet mit ${CIS} px, egal wie viele Zeilen darin stehen.`;
  return rule === 'size'
    ? 'Die Box rechnet, als wäre sie leer. Die Zeilen sind noch da und ragen heraus.'
    : 'Auch strict rechnet mit einer leeren Box. Zusätzlich ist alles abgeschnitten, was herausragt.';
}

export function ContainSizeDemo() {
  const [rule, setRule] = useState<SizeRule>('none');
  const [cis, setCis] = useState(false);
  const [m, setM] = useState<{ css: string; used: number; content: number } | null>(null);
  const boxCss = `.box {\n  contain: ${rule};${cis ? `\n  contain-intrinsic-size: ${CIS}px;` : ''}\n}`;
  const css = `${SIZE_BASE}\n${boxCss}`;

  const onRender = useCallback((doc: Document) => {
    const box = doc.querySelector('.box');
    const lines = doc.querySelectorAll('.box p');
    const win = doc.defaultView;
    if (!win || !box || !lines.length) return;
    const cs = win.getComputedStyle(box);
    setM({
      css: cssOf(doc),
      used: r1(box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)),
      content: r1(lines[lines.length - 1].getBoundingClientRect().bottom - lines[0].getBoundingClientRect().top),
    });
  }, []);
  const now = m && m.css === css ? m : null;

  return (
    <MiniPlayground
      title="Zählt der Inhalt für die Höhe?"
      task="Wähle size und dann strict. Gib der Box danach eine Ersatzgröße."
      onReset={() => {
        setRule('none');
        setCis(false);
      }}
      controls={
        <>
          <Segmented label=".box { contain }" value={rule} options={SIZE_OPTIONS} onChange={setRule} />
          <Toggle label={`contain-intrinsic-size: ${CIS}px`} checked={cis} onChange={setCis} />
        </>
      }
      result={sizeResult(rule, cis)}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={boxCss} /> }]}
    >
      <LivePreview title="Vorschau: Box mit drei Zeilen" html={SIZE_HTML} css={css} minHeight={148} onRender={onRender} />
      <Facts
        items={[
          { label: 'So hoch ist der Inhalt', value: now ? `${now.content} px` : '…' },
          { label: 'Damit rechnet die Box', value: now ? `${now.used} px` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. und 4. Was ist in der Box gefangen? ---------- */

interface TrapRule {
  value: string;
  label: string;
  decl: string;
  /** Erwartung: Box ist Containing Block für fixed, Stacking Context, schneidet ab */
  cb: boolean;
  sc: boolean;
  clip: boolean;
  text: string;
}

const NOTHING: TrapRule = {
  value: 'none',
  label: 'nichts',
  decl: '',
  cb: false,
  sc: false,
  clip: false,
  text: 'Nichts ist gefangen: „fixed“ sitzt in der Ecke der Vorschau, und die 2 liegt über der 1.',
};
const CONTAIN_RULES: TrapRule[] = [
  NOTHING,
  {
    value: 'layout',
    label: 'contain: layout',
    decl: 'contain: layout;',
    cb: true,
    sc: true,
    clip: false,
    text: '„fixed“ hängt jetzt an der Box, und die 2 kommt nicht mehr über die 1. Abgeschnitten wird nichts.',
  },
  {
    value: 'paint',
    label: 'contain: paint',
    decl: 'contain: paint;',
    cb: true,
    sc: true,
    clip: true,
    text: 'Wie bei layout, und zusätzlich ist am Rand der Box Schluss.',
  },
  {
    value: 'content',
    label: 'contain: content',
    decl: 'contain: content;',
    cb: true,
    sc: true,
    clip: true,
    text: 'In content stecken layout und paint. Darum ist alles gefangen und abgeschnitten.',
  },
  {
    value: 'cv',
    label: 'content-visibility: auto',
    decl: 'content-visibility: auto;',
    cb: true,
    sc: true,
    clip: true,
    text: 'Die Box ist sichtbar und wird normal gerendert. layout und paint gelten trotzdem.',
  },
];
const WILL_CHANGE_RULES: TrapRule[] = [
  { ...NOTHING, label: 'auto', decl: 'will-change: auto;' },
  {
    value: 'opacity',
    label: 'opacity',
    decl: 'will-change: opacity;',
    cb: false,
    sc: true,
    clip: false,
    text: 'Nur der z-index ist gefangen: Die 2 liegt unter der 1. „fixed“ bleibt am Viewport.',
  },
  {
    value: 'transform',
    label: 'transform',
    decl: 'will-change: transform;',
    cb: true,
    sc: true,
    clip: false,
    text: 'Jetzt ist beides gefangen, der z-index und „fixed“. Dabei bewegt sich noch gar nichts.',
  },
];

const TRAP_HTML = `<div class="stage">
  <div class="box">
    <span class="hi">z-index: 2</span>
    <span class="out">ragt rechts heraus</span>
    <span class="fix">fixed</span>
  </div>
  <div class="ov">z-index: 1</div>
</div>`;
const TRAP_BASE = `body { padding: 12px; }
.stage { position: relative; font: 13px/1.3 system-ui, sans-serif; }
.box { width: 62%; padding: 10px 10px 34px; border: 2px dashed #8a7d92; border-radius: 8px; background: #fbf8fc; }
.hi, .out { display: block; padding: 4px 8px; border-radius: 6px; }
.hi { position: relative; z-index: 2; background: #f9d3e3; color: #1e1226; }
.out { margin: 6px -64px 0 0; background: #d7e7fb; color: #0d2a4d; }
.fix { position: fixed; right: 8px; bottom: 8px; padding: 2px 8px; border-radius: 6px; background: #1e1226; color: #fff; }
.ov { position: absolute; z-index: 1; top: 4px; left: 35%; width: 30%; height: 28px; display: grid; place-items: center; border-radius: 6px; background: #5b2a86; color: #fff; }`;

interface TrapMeasure {
  css: string;
  cb: 'box' | 'viewport' | 'other';
  sc: boolean;
  clip: boolean;
  skipped: boolean;
}

function measureTrap(doc: Document): TrapMeasure | null {
  const box = doc.querySelector('.box');
  const hi = doc.querySelector('.hi');
  const out = doc.querySelector('.out');
  const fix = doc.querySelector('.fix');
  const ov = doc.querySelector('.ov');
  if (!box || !hi || !out || !fix || !ov) return null;
  const bR = box.getBoundingClientRect();
  const hR = hi.getBoundingClientRect();
  const oR = out.getBoundingClientRect();
  const fR = fix.getBoundingClientRect();
  // An welcher Ecke hängt fixed (right: 8px, bottom: 8px)? An der Box oder am Viewport der Vorschau?
  let cb: TrapMeasure['cb'] = 'other';
  if (near(fR.right, bR.left + box.clientLeft + box.clientWidth - 8) && near(fR.bottom, bR.top + box.clientTop + box.clientHeight - 8)) cb = 'box';
  else if (near(fR.right, doc.documentElement.clientWidth - 8) && near(fR.bottom, doc.documentElement.clientHeight - 8)) cb = 'viewport';
  return {
    css: cssOf(doc),
    cb,
    // Liegt das äußere z-index: 1 über dem inneren z-index: 2?
    sc: doc.elementFromPoint(ov.getBoundingClientRect().left + 6, hR.top + 4) === ov,
    // Ist der Teil rechts neben der Box noch zu treffen?
    clip: doc.elementFromPoint(bR.right + 16, oR.top + oR.height / 2) !== out,
    skipped: !hi.checkVisibility({ contentVisibilityAuto: true }),
  };
}

function useTrap(rules: TrapRule[]) {
  const [value, setValue] = useState(rules[0].value);
  const [m, setM] = useState<TrapMeasure | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const rule = rules.find((r) => r.value === value) ?? rules[0];
  const boxCss = rule.decl ? `.box {\n  ${rule.decl}\n}` : '.box {\n  /* nichts */\n}';
  const css = `${TRAP_BASE}\n${boxCss}`;

  useEffect(() => () => window.clearTimeout(timer.current), []);
  const onRender = useCallback((doc: Document) => {
    setM(measureTrap(doc));
    // content-visibility entscheidet erst im nächsten Rendering-Update: kurz danach noch einmal messen
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setM(measureTrap(doc)), 150);
  }, []);

  const now = m && m.css === css && !m.skipped ? m : null;
  const differs = !!now && ((now.cb === 'box') !== rule.cb || now.sc !== rule.sc || now.clip !== rule.clip);
  const facts = [
    { label: '„fixed“ hängt', value: now ? (now.cb === 'box' ? 'an der Box' : now.cb === 'viewport' ? 'am Viewport' : 'woanders') : '…' },
    { label: 'z-index in der Box', value: now ? (now.sc ? 'gefangen' : 'wirkt nach außen') : '…' },
    { label: 'Überstehender Teil', value: now ? (now.clip ? 'abgeschnitten' : 'sichtbar') : '…' },
  ];
  return {
    value,
    setValue,
    facts,
    text: differs ? 'Dein Browser verhält sich anders als erwartet. Es gelten die gemessenen Werte.' : rule.text,
    code: (
      <>
        <MiniCode lang="css" code={boxCss} />
        <MiniCode lang="html" code={TRAP_HTML} />
      </>
    ),
    preview: <LivePreview title="Vorschau: Box mit z-index, Überstand und fixed" html={TRAP_HTML} css={css} minHeight={158} onRender={onRender} />,
  };
}

export function ContainTrapDemo() {
  const t = useTrap(CONTAIN_RULES);
  return (
    <MiniPlayground
      title="Was ist in der Box gefangen?"
      task="Achte auf „fixed“, auf den blauen Balken und darauf, ob die 2 über der 1 liegt."
      onReset={() => t.setValue('none')}
      controls={<Select label="Regel an der gestrichelten Box" value={t.value} options={CONTAIN_RULES} onChange={t.setValue} />}
      result={t.text}
      details={[{ label: 'Code', content: t.code }]}
    >
      {t.preview}
      <Facts items={t.facts} />
    </MiniPlayground>
  );
}

export function WillChangeTrapDemo() {
  const t = useTrap(WILL_CHANGE_RULES);
  return (
    <MiniPlayground
      title="will-change ohne Bewegung"
      task="Vergleiche opacity und transform. Was ist jeweils gefangen?"
      onReset={() => t.setValue('none')}
      controls={<Segmented label=".box { will-change }" value={t.value} options={WILL_CHANGE_RULES} onChange={t.setValue} />}
      result={t.text}
      details={[{ label: 'Code', content: t.code }]}
    >
      {t.preview}
      <Facts items={t.facts} />
    </MiniPlayground>
  );
}

/* ---------- 3. content-visibility in einer langen Liste ---------- */

type Cv = 'visible' | 'auto' | 'hidden';
type Cis = 'none' | 'auto';
const CV_OPTIONS = [
  { value: 'visible' as const, label: 'visible' },
  { value: 'auto' as const, label: 'auto' },
  { value: 'hidden' as const, label: 'hidden' },
];
const CIS_OPTIONS = [
  { value: 'none' as const, label: 'none' },
  { value: 'auto' as const, label: 'auto 40px' },
];

const N = 100;
/** Jede Einstellung bekommt frische Elemente (data-run ändert das HTML): keine gemerkten Größen von vorher */
const cvHtml = (run: string) =>
  `<div class="list" data-run="${run}" tabindex="0" role="region" aria-label="Liste mit ${N} Abschnitten">${Array.from(
    { length: N },
    (_, i) => `<section class="item"><div class="in">Abschnitt ${i + 1}</div></section>`,
  ).join('')}</div>`;
const CV_BASE = `body { padding: 8px; }
.list { height: 110px; overflow: auto; padding: 4px; font-size: 14px; }
.list:focus-visible { outline: 3px solid #c21366; outline-offset: 1px; }
.item { margin: 0 0 6px; padding: 8px; border: 1px solid #b9a5c4; border-radius: 6px; background: #fbf8fc; }
.in { height: 64px; }`;

interface CvMeasure {
  css: string;
  html: string;
  cih: string;
  rendered: boolean[];
  heights: number[];
  scrollHeight: number;
  textCount: number;
}

/** small: So viele Abschnitte haben gerade nur Padding und Rahmen */
function cvResult(cv: Cv, cis: Cis, small: number): ReactNode {
  if (cv === 'visible') return 'Der Normalfall: Der Browser rendert alle Abschnitte, auch die weit unten.';
  if (cv === 'auto')
    return cis === 'auto'
      ? 'Nur Abschnitte in der Nähe sind gerendert. Die anderen nehmen den Platzhalter oder ihre gemerkte Höhe.'
      : small > 0
        ? `${small} Abschnitte sind nur 18 px hoch. Beim Scrollen wachsen sie, und die Scrollbar springt.`
        : 'Jeder Abschnitt war schon einmal gerendert. Seine echte Höhe hat sich der Browser gemerkt.';
  return cis === 'auto'
    ? 'Alle Boxen bleiben stehen, aber jeder Inhalt fehlt. Scrollen ändert daran nichts.'
    : 'Jeder Inhalt fehlt. Von den Boxen bleiben nur Padding und Rahmen übrig.';
}

export function ContentVisibilityDemo() {
  const [cv, setCv] = useState<Cv>('auto');
  const [cis, setCis] = useState<Cis>('auto');
  const [m, setM] = useState<CvMeasure | null>(null);
  const [events, setEvents] = useState(0);
  const docRef = useRef<Document | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const wired = useRef<WeakSet<Document>>(new WeakSet());

  const itemCss = `.item {\n  content-visibility: ${cv};\n  contain-intrinsic-size: ${cis === 'auto' ? 'auto 40px' : 'none'};\n}`;
  const css = `${CV_BASE}\n${itemCss}`;
  const html = cvHtml(`${cv}-${cis}`);

  const measure = useCallback(() => {
    const doc = docRef.current;
    const list = doc?.querySelector<HTMLElement>('.list');
    if (!doc || !list) return;
    const items = Array.from(doc.querySelectorAll('.item'));
    setM({
      css: cssOf(doc),
      html: doc.body.innerHTML,
      cih: items[0] ? (doc.defaultView?.getComputedStyle(items[0]).containIntrinsicHeight ?? '') : '',
      // Am Kind fragen: Der Abschnitt selbst hat immer eine Box, nur sein Inhalt wird übersprungen
      rendered: items.map((it) => !!it.firstElementChild?.checkVisibility({ contentVisibilityAuto: true })),
      heights: items.map((it) => r1(it.getBoundingClientRect().height)),
      scrollHeight: list.scrollHeight,
      textCount: (list.innerText.match(/Abschnitt \d+/g) ?? []).length,
    });
  }, []);

  // Die Entscheidung über das Überspringen fällt im nächsten Rendering-Update, darum mit etwas Abstand messen.
  // setTimeout läuft auch in Hintergrund-Tabs.
  const schedule = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(measure, 120);
  }, [measure]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    setEvents(0);
  }, [html]);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!wired.current.has(doc)) {
        wired.current.add(doc);
        // Im Capture-Modus am Dokument mithören: fängt das Ereignis jedes Abschnitts
        doc.addEventListener(
          'contentvisibilityautostatechange',
          () => {
            setEvents((n) => n + 1);
            schedule();
          },
          true,
        );
        doc.addEventListener('scroll', schedule, true);
      }
      schedule();
    },
    [schedule],
  );

  const now = m && m.css === css && m.html === html ? m : null;
  const count = now ? now.rendered.filter(Boolean).length : 0;
  const counts = new Map<number, number>();
  now?.heights.forEach((h) => counts.set(h, (counts.get(h) ?? 0) + 1));
  const heightText = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([h, n]) => `${n} × ${h} px`)
    .join(', ');

  return (
    <MiniPlayground
      title="Was wird übersprungen?"
      task="Scroll in der Liste und beobachte die Kästchen. Jedes steht für einen Abschnitt."
      onReset={() => {
        setCv('auto');
        setCis('auto');
      }}
      controls={
        <>
          <Segmented label="content-visibility" value={cv} options={CV_OPTIONS} onChange={setCv} />
          <Segmented label="contain-intrinsic-size" value={cis} options={CIS_OPTIONS} onChange={setCis} />
        </>
      }
      result={cvResult(cv, cis, counts.get(18) ?? 0)}
      details={[
        {
          label: 'Messwerte',
          content: now ? (
            <>
              <Facts
                items={[
                  { label: 'Höhen der Abschnitte', value: heightText },
                  { label: 'contain-intrinsic-height', value: now.cih },
                  { label: 'Abschnitte in innerText', value: `${now.textCount} von ${N}` },
                  { label: 'Wechsel gemeldet', value: `${events} ×` },
                ]}
              />
              <p>
                Gerendert ist ein Abschnitt 82 px hoch. Jeden Wechsel meldet das Ereignis{' '}
                <code>contentvisibilityautostatechange</code>.
              </p>
            </>
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={itemCss} /> },
      ]}
    >
      <LivePreview title={`Vorschau: Liste mit ${N} Abschnitten zum Scrollen`} html={html} css={css} minHeight={134} onRender={onRender} />
      <div className="cnt-map">
        <div className="cnt-dots" aria-hidden="true">
          {Array.from({ length: N }, (_, i) => (
            <span key={i} className="cnt-dot" data-on={!!now?.rendered[i]} />
          ))}
        </div>
        <p>
          <span className="cnt-dot" data-on="true" aria-hidden="true" /> gerendert: <strong>{now ? `${count} von ${N}` : '…'}</strong>
          {' '}
          <span className="cnt-gap">
            Listenhöhe: <strong>{now ? `${now.scrollHeight} px` : '…'}</strong>
          </span>
        </p>
      </div>
    </MiniPlayground>
  );
}
