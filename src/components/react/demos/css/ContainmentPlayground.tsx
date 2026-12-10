'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/containment.css';

/** Stand der Vorschau, damit keine alten Messwerte zu neuem Code angezeigt werden */
const cssOf = (doc: Document) => doc.getElementById('pg-css')?.textContent ?? '';

/* ------------------------------------------------------------------------------------------ */
/* 1. Was ändert contain (oder will-change) an der Box?                                       */
/* ------------------------------------------------------------------------------------------ */

type Rule =
  | 'none'
  | 'size'
  | 'inline-size'
  | 'layout'
  | 'paint'
  | 'style'
  | 'content'
  | 'strict'
  | 'cv-auto'
  | 'wc-transform'
  | 'wc-opacity';

interface RuleInfo {
  label: string;
  decl: string;
  /** Erwartung laut Spezifikation */
  size: boolean;
  cb: boolean;
  sc: boolean;
  clip: boolean;
  why: string;
}

const RULES: Record<Rule, RuleInfo> = {
  none: {
    label: 'nichts',
    decl: '',
    size: false,
    cb: false,
    sc: false,
    clip: false,
    why: 'Ohne Containment gilt der normale Fluss: Die Höhe folgt dem Inhalt, fixed hängt am Viewport, z-index 2 innen schlägt z-index 1 außen.',
  },
  size: {
    label: 'contain: size',
    decl: 'contain: size;',
    size: true,
    cb: false,
    sc: false,
    clip: false,
    why: 'Size Containment: Die Box wird so groß, als hätte sie keinen Inhalt. Der Inhalt wird trotzdem ausgelegt und ragt heraus. Sonst ändert sich nichts.',
  },
  'inline-size': {
    label: 'contain: inline-size',
    decl: 'contain: inline-size;',
    size: false,
    cb: false,
    sc: false,
    clip: false,
    why: 'Inline-Size Containment wirkt nur auf die Breite. Die ist hier ohnehin fest (62 %), darum ändert sich nichts Messbares. Bei einer Box mit fit-content oder als Float würde die Breite auf 0 fallen.',
  },
  layout: {
    label: 'contain: layout',
    decl: 'contain: layout;',
    size: false,
    cb: true,
    sc: true,
    clip: false,
    why: 'Layout Containment: eigener Formatierungskontext, Containing Block für absolute und fixed Nachfahren, Stacking Context. Die Höhe folgt weiter dem Inhalt, Überlauf bleibt sichtbar.',
  },
  paint: {
    label: 'contain: paint',
    decl: 'contain: paint;',
    size: false,
    cb: true,
    sc: true,
    clip: true,
    why: 'Paint Containment: Nichts wird außerhalb der Box gemalt (Clip an der Overflow Clip Edge, wie overflow: clip). Dazu kommen wie bei layout Containing Block und Stacking Context.',
  },
  style: {
    label: 'contain: style',
    decl: 'contain: style;',
    size: false,
    cb: false,
    sc: false,
    clip: false,
    why: 'Style Containment begrenzt nur Zähler (counter-increment, counter-set) und Anführungszeichen (open-quote …) auf den Teilbaum. Geometrie, Stapelung und Malen ändern sich nicht.',
  },
  content: {
    label: 'contain: content',
    decl: 'contain: content;',
    size: false,
    cb: true,
    sc: true,
    clip: true,
    why: 'content ist kurz für layout paint style: alle Nebenwirkungen von layout und paint, aber die Höhe folgt weiter dem Inhalt.',
  },
  strict: {
    label: 'contain: strict',
    decl: 'contain: strict;',
    size: true,
    cb: true,
    sc: true,
    clip: true,
    why: 'strict ist kurz für size layout paint style. Ohne contain-intrinsic-size ist die Inhaltshöhe 0, und paint schneidet alles ab, was herausragt. Die Box zeigt nur noch ihr Padding.',
  },
  'cv-auto': {
    label: 'content-visibility: auto',
    decl: 'content-visibility: auto;',
    size: false,
    cb: true,
    sc: true,
    clip: true,
    why: 'content-visibility: auto schaltet immer layout, style und paint ein, auch wenn die Box sichtbar ist. Size Containment kommt nur dazu, solange der Inhalt übersprungen wird.',
  },
  'wc-transform': {
    label: 'will-change: transform',
    decl: 'will-change: transform;',
    size: false,
    cb: true,
    sc: true,
    clip: false,
    why: 'Ein transform außer none erzeugt Stacking Context und Containing Block. Laut Spezifikation muss will-change: transform beides sofort erzeugen, ohne dass sich etwas bewegt. Abgeschnitten wird nichts.',
  },
  'wc-opacity': {
    label: 'will-change: opacity',
    decl: 'will-change: opacity;',
    size: false,
    cb: false,
    sc: true,
    clip: false,
    why: 'opacity unter 1 erzeugt einen Stacking Context, aber keinen Containing Block. will-change: opacity übernimmt genau das: z-index ist gefangen, fixed hängt weiter am Viewport.',
  },
};
const RULE_KEYS = Object.keys(RULES) as Rule[];

const CIS = 100;

const SE_HTML = `<div class="stage"><div class="box" id="box"><span class="hi" id="hi">z-index: 2</span><span class="out" id="out">ragt rechts heraus</span><span class="fix" id="fix">fixed</span></div><div class="ov" id="ov">z-index: 1</div></div>`;
const SE_SHOWN_HTML = `<div class="stage"> <!-- position: relative -->
  <div class="box">
    <span class="hi">z-index: 2</span>
    <span class="out">ragt rechts heraus</span>
    <span class="fix">fixed</span>
  </div>
  <div class="ov">z-index: 1</div>
</div>`;
const SE_VISUAL = `.stage{position:relative;padding-bottom:8px;font:13px/1.3 system-ui,sans-serif}
.box{width:62%;padding:10px;border:2px dashed #8a7d92;border-radius:8px;background:#fbf8fc}
.hi,.out{display:block;padding:4px 8px;border-radius:6px}
.hi{position:relative;z-index:2;background:#f9d3e3;color:#1e1226}
.out{margin:6px -64px 0 0;background:#d7e7fb;color:#0d2a4d}
.fix{position:fixed;right:8px;bottom:8px;padding:2px 8px;border-radius:6px;background:#1e1226;color:#fff}
.ov{position:absolute;z-index:1;top:4px;left:35%;width:30%;height:30px;display:grid;place-items:center;border-radius:6px;background:#5b2a86;color:#fff}`;

interface SeMeasure {
  css: string;
  innerH: number;
  natural: number;
  cb: 'box' | 'viewport' | 'other';
  sc: boolean;
  clip: boolean;
  skipped: boolean;
}

const near = (a: number, b: number) => Math.abs(a - b) < 1.5;

export function ContainSideEffectsPlayground() {
  const [rule, setRule] = useState<Rule>('none');
  const [cis, setCis] = useState(false);
  const [m, setM] = useState<SeMeasure | null>(null);

  const r = RULES[rule];
  const boxDecls = [r.decl, cis ? `contain-intrinsic-size: ${CIS}px;` : ''].filter(Boolean);
  const boxCss = boxDecls.length ? `.box {\n  ${boxDecls.join('\n  ')}\n}` : '.box { /* nichts */ }';
  const fullCss = `${SE_VISUAL}\n${boxCss}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const box = doc.getElementById('box');
    const hi = doc.getElementById('hi');
    const out = doc.getElementById('out');
    const fix = doc.getElementById('fix');
    const ov = doc.getElementById('ov');
    if (!win || !box || !hi || !out || !fix || !ov) return;
    const cs = win.getComputedStyle(box);
    const bR = box.getBoundingClientRect();
    const hR = hi.getBoundingClientRect();
    const oR = out.getBoundingClientRect();
    const fR = fix.getBoundingClientRect();
    const vR = ov.getBoundingClientRect();
    const innerH = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    // Höhe, die der Inhalt selbst braucht (wird auch bei Size Containment normal ausgelegt)
    const natural = oR.bottom - hR.top;
    // Containing Block von fixed: rechte untere Ecke der Padding Box der Box oder des Viewports?
    const padRight = bR.left + box.clientLeft + box.clientWidth;
    const padBottom = bR.top + box.clientTop + box.clientHeight;
    const vw = doc.documentElement.clientWidth;
    const vh = doc.documentElement.clientHeight;
    let cb: SeMeasure['cb'] = 'other';
    if (near(fR.right, padRight - 8) && near(fR.bottom, padBottom - 8)) cb = 'box';
    else if (near(fR.right, vw - 8) && near(fR.bottom, vh - 8)) cb = 'viewport';
    // Stacking Context: Liegt das äußere z-index: 1 über dem inneren z-index: 2?
    const top = doc.elementFromPoint(vR.left + 6, hR.top + 4);
    // Paint-Clip: Wird der Teil rechts neben der Box noch gemalt?
    const right = doc.elementFromPoint(bR.right + 16, oR.top + oR.height / 2);
    setM({
      css: cssOf(doc),
      innerH: Math.round(innerH * 10) / 10,
      natural: Math.round(natural * 10) / 10,
      cb,
      sc: top?.id === 'ov',
      clip: right?.id !== 'out',
      skipped: !hi.checkVisibility({ contentVisibilityAuto: true }),
    });
  }, []);

  const fresh = m && m.css === fullCss ? m : null;
  const expSize = r.size || (rule === 'cv-auto' && !!fresh?.skipped);
  const sizeContained = fresh ? !near(fresh.innerH, fresh.natural) : false;
  const mismatch: string[] = [];
  if (fresh) {
    const expH = cis ? CIS : 0;
    if (expSize && !near(fresh.innerH, expH)) mismatch.push(`Inhaltshöhe (erwartet ${expH}px)`);
    if (!expSize && sizeContained) mismatch.push('Inhaltshöhe (erwartet: folgt dem Inhalt)');
    if (r.cb !== (fresh.cb === 'box')) mismatch.push(`Containing Block (erwartet ${r.cb ? 'die Box' : 'der Viewport'})`);
    if (!fresh.skipped && r.sc !== fresh.sc) mismatch.push(`Stacking Context (erwartet ${r.sc ? 'ja' : 'nein'})`);
    if (!fresh.skipped && r.clip !== fresh.clip) mismatch.push(`Abschneiden (erwartet ${r.clip ? 'ja' : 'nein'})`);
  }

  const computed: ComputedValue[] = fresh
    ? [
        {
          label: 'Inhaltshöhe der Box',
          value: `${fresh.innerH}px`,
          hint: sizeContained
            ? `Size Containment: Der Inhalt bräuchte ${fresh.natural}px, zählt aber nicht${cis ? ', contain-intrinsic-size gibt die Höhe vor' : ''}.`
            : `folgt dem Inhalt (${fresh.natural}px)${cis ? ', contain-intrinsic-size wirkt ohne Size Containment nicht' : ''}`,
        },
        {
          label: 'Containing Block von fixed',
          value: fresh.cb === 'box' ? 'die Box' : fresh.cb === 'viewport' ? 'der Viewport' : 'unklar',
          hint: 'gemessen: Abstand der rechten unteren Ecke von fixed (right: 8px; bottom: 8px)',
        },
        {
          label: 'Stacking Context an der Box',
          value: fresh.sc ? 'ja' : 'nein',
          hint: fresh.sc
            ? 'elementFromPoint trifft das äußere z-index: 1. Das innere z-index: 2 ist in der Box gefangen.'
            : 'elementFromPoint trifft das innere z-index: 2.',
        },
        {
          label: 'Rechts neben der Box',
          value: fresh.clip ? 'abgeschnitten' : 'gemalt',
          hint: 'elementFromPoint 16px rechts der Box auf Höhe von „ragt rechts heraus“',
        },
        ...(rule === 'cv-auto'
          ? [
              {
                label: 'Inhalt übersprungen',
                value: fresh.skipped ? 'ja' : 'nein',
                hint: 'checkVisibility({ contentVisibilityAuto: true }) am Kind',
              },
            ]
          : []),
      ]
    : [];

  return (
    <Playground
      title="Was ändert contain an der Box?"
      task={
        <p>
          Wähle eine Regel für die gestrichelte Box. Die Demo misst vier Nebenwirkungen: die Höhe, den Containing Block
          eines <code>position: fixed</code>-Kinds, ob ein <code>z-index</code> innen gefangen ist und ob Überlauf
          abgeschnitten wird. Schalte dann <code>contain-intrinsic-size</code> dazu.
        </p>
      }
      onReset={() => {
        setRule('none');
        setCis(false);
      }}
      controls={
        <>
          <Select
            label="Regel an der Box"
            value={rule}
            options={RULE_KEYS.map((k) => ({ value: k, label: RULES[k].label }))}
            onChange={setRule}
          />
          <Toggle label={`contain-intrinsic-size: ${CIS}px`} checked={cis} onChange={setCis} />
        </>
      }
      preview={<LivePreview title="Vorschau: Nebenwirkungen von contain" html={SE_HTML} css={fullCss} minHeight={170} onRender={onRender} />}
      computed={computed}
      result={
        fresh ? (
          <>
            <p className="cnt-verdict">{r.why}</p>
            {rule === 'cv-auto' && fresh.skipped && (
              <p className="cnt-warn" role="status">
                Der Inhalt wurde gerade übersprungen, vermutlich weil die Vorschau weit außerhalb des sichtbaren Bereichs
                lag. Dann gilt auch Size Containment. Scroll die Vorschau ins Bild und wähle die Regel neu.
              </p>
            )}
            {mismatch.length > 0 && (
              <p className="cnt-warn" role="status">
                Dein Browser weicht von der Erwartung laut Spezifikation ab: {mismatch.join(', ')}.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: boxCss },
        { lang: 'html', code: SE_SHOWN_HTML },
      ]}
      note={
        <>
          Gemessen in der Vorschau mit <code>getBoundingClientRect</code>, <code>clientHeight</code> und{' '}
          <code>elementFromPoint</code>. Die Erwartung pro Regel stammt aus CSS Containment 2 und CSS Will Change. Den
          eigenen Formatierungskontext misst die Demo nicht, siehe{' '}
          <Link href="/css/normal-flow/">Normal Flow und Block Formatting Context</Link>.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. content-visibility: Was wird übersprungen?                                              */
/* ------------------------------------------------------------------------------------------ */

type Cv = 'visible' | 'auto' | 'hidden';
type Cis = 'none' | 'fixed' | 'auto';
const CV_LABEL: Record<Cv, string> = { visible: 'visible', auto: 'auto', hidden: 'hidden' };
const CIS_DECL: Record<Cis, string> = { none: 'none', fixed: '40px', auto: 'auto 40px' };

const N = 40;
/** Jede Einstellung bekommt frische Elemente (data-run ändert das HTML): keine gemerkten Größen von vorher */
const cvHtml = (run: string) =>
  `<div class="list" id="list" data-run="${run}" tabindex="0" role="region" aria-label="Liste mit ${N} Abschnitten">${Array.from(
    { length: N },
    (_, i) => `<section class="item"><div class="in"><h4>Abschnitt ${i + 1}</h4><p>Echte Höhe: 64px Inhalt</p></div></section>`,
  ).join('')}</div>`;
const CV_SHOWN_HTML = `<div class="list"> <!-- 220px hoch, scrollt -->
  <section class="item">
    <div class="in">
      <h4>Abschnitt 1</h4>
      <p>…</p>
    </div>
  </section>
  <!-- … ${N} Abschnitte -->
</div>`;
const CV_VISUAL = `.list{height:220px;overflow:auto;padding:6px;border:2px solid #8a7d92;border-radius:8px;font:13px/1.3 system-ui,sans-serif}
.list:focus-visible{outline:3px solid #c21366;outline-offset:2px}
.item{margin:0 0 6px;padding:8px;border:1px solid #d9cde0;border-radius:6px;background:#fbf8fc}
.in{height:64px}
h4{margin:0;font-size:14px}p{margin:4px 0 0;color:#5b4a63}`;

/** [true, true, false, true] → "1–2, 4" */
function rangeText(flags: boolean[]) {
  const parts: string[] = [];
  let start = -1;
  flags.forEach((on, i) => {
    if (on && start < 0) start = i;
    if (start >= 0 && (!on || i === flags.length - 1)) {
      const end = on ? i : i - 1;
      parts.push(start === end ? `${start + 1}` : `${start + 1}–${end + 1}`);
      start = -1;
    }
  });
  return parts.join(', ');
}

interface CvMeasure {
  css: string;
  html: string;
  cih: string;
  rendered: boolean[];
  heights: number[];
  scrollHeight: number;
  textCount: number;
}

export function ContentVisibilityPlayground() {
  const [cv, setCv] = useState<Cv>('auto');
  const [cis, setCis] = useState<Cis>('auto');
  const [m, setM] = useState<CvMeasure | null>(null);
  const [events, setEvents] = useState(0);
  const docRef = useRef<Document | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const wired = useRef<WeakSet<Document>>(new WeakSet());

  const itemCss = `.item {\n  content-visibility: ${cv};\n  contain-intrinsic-size: ${CIS_DECL[cis]};\n}`;
  const fullCss = `${CV_VISUAL}\n${itemCss}`;
  const html = cvHtml(`${cv}-${cis}`);

  const measure = useCallback(() => {
    const doc = docRef.current;
    const list = doc?.getElementById('list');
    if (!doc || !list) return;
    const items = Array.from(doc.querySelectorAll('.item'));
    const rendered = items.map((it) => {
      const inner = it.firstElementChild;
      return !!inner && inner.checkVisibility({ contentVisibilityAuto: true });
    });
    setM({
      css: cssOf(doc),
      html: doc.body.innerHTML,
      cih: items[0] ? (doc.defaultView?.getComputedStyle(items[0]).containIntrinsicHeight ?? '') : '',
      rendered,
      heights: items.map((it) => Math.round(it.getBoundingClientRect().height * 10) / 10),
      scrollHeight: list.scrollHeight,
      textCount: (list.innerText.match(/Abschnitt \d+/g) ?? []).length,
    });
  }, []);

  // Neu messen, kurz nachdem sich etwas getan hat. Die Entscheidung über das Überspringen fällt im
  // nächsten Rendering-Update, darum mit etwas Abstand. setTimeout läuft auch in Hintergrund-Tabs.
  const schedule = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(measure, 120);
  }, [measure]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Zähler zurücksetzen, wenn sich die Einstellung ändert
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
      measure();
      schedule();
    },
    [measure, schedule],
  );

  const fresh = m && m.css === fullCss && m.html === html ? m : null;
  const renderedCount = fresh ? fresh.rendered.filter(Boolean).length : 0;
  const counts = new Map<number, number>();
  fresh?.heights.forEach((h) => counts.set(h, (counts.get(h) ?? 0) + 1));
  const heightText = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([h, n]) => `${n} × ${h}px`)
    .join(', ');

  let why = '';
  if (cv === 'visible') why = 'visible ist der Normalfall: Alle Abschnitte werden gerendert, contain-intrinsic-size wirkt ohne Size Containment nicht.';
  if (cv === 'auto')
    why =
      'auto überspringt nur Abschnitte, die weit weg vom sichtbaren Bereich sind. Scroll in der Liste: Abschnitte wechseln zwischen gerendert und übersprungen, und jeder Wechsel feuert contentvisibilityautostatechange.';
  if (cv === 'hidden')
    why =
      'hidden überspringt den Inhalt immer. Die Boxen bleiben stehen, so groß wie contain-intrinsic-size. Der Text fehlt in innerText, und laut Spezifikation auch in der Seitensuche und der Tab-Reihenfolge.';
  let cisWhy = '';
  if (cv === 'hidden') {
    cisWhy =
      cis === 'none'
        ? 'Ohne contain-intrinsic-size ist jeder Abschnitt nur Padding und Rahmen hoch (18px).'
        : 'Jeder Abschnitt ist 40px plus Padding und Rahmen hoch (58px). Mit auto würde eine gemerkte Größe gelten, aber diese frischen Abschnitte waren nie gerendert.';
  }
  if (cv === 'auto') {
    cisWhy =
      cis === 'none'
        ? 'Ohne Platzhalter ist ein übersprungener Abschnitt nur Padding und Rahmen hoch (18px). Dann rücken die Abschnitte dahinter näher, werden relevant, gerendert und wieder übersprungen. Achte auf die vielen Ereignisse. Einmal gerenderte Abschnitte behalten danach ihre echte Größe (82px).'
        : 'Nie gerenderte, übersprungene Abschnitte nehmen den Platzhalter (58px). Einmal gerenderte behalten ihre echte Größe (82px).';
    if (fresh && cis !== 'auto' && fresh.cih.startsWith('auto'))
      cisWhy += ` Obwohl im CSS kein auto steht: Dein Browser berechnet contain-intrinsic-height als „${fresh.cih}“. So hat es die CSSWG 2023 für content-visibility: auto beschlossen.`;
  }

  return (
    <Playground
      title="content-visibility: Was wird übersprungen?"
      task={
        <p>
          Die Liste hat {N} Abschnitte. Stell <code>content-visibility</code> und <code>contain-intrinsic-size</code> ein
          und scroll in der Liste (mit dem Finger, dem Mausrad oder nach Klick mit den Pfeiltasten). Die Kästchen unten
          zeigen, welche Abschnitte der Browser gerade rendert.
        </p>
      }
      onReset={() => {
        setCv('auto');
        setCis('auto');
      }}
      controls={
        <>
          <Segmented
            label="content-visibility"
            value={cv}
            options={(Object.keys(CV_LABEL) as Cv[]).map((v) => ({ value: v, label: CV_LABEL[v] }))}
            onChange={setCv}
          />
          <Segmented
            label="contain-intrinsic-size"
            value={cis}
            options={(Object.keys(CIS_DECL) as Cis[]).map((v) => ({ value: v, label: CIS_DECL[v] }))}
            onChange={setCis}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: content-visibility" html={html} css={fullCss} minHeight={250} onRender={onRender} />}
      aside={
        fresh ? (
          <div className="cnt-map">
            <div
              className="cnt-dots"
              role="img"
              aria-label={`Abschnitte 1 bis ${N}: ${renderedCount} gerendert${
                renderedCount > 0 && renderedCount < N ? `, nämlich ${rangeText(fresh.rendered)}` : ''
              }, der Rest übersprungen`}
            >
              {fresh.rendered.map((on, i) => (
                <span key={i} className={on ? 'cnt-dot cnt-on' : 'cnt-dot'} />
              ))}
            </div>
            <p className="cnt-legend" aria-hidden="true">
              <span className="cnt-dot cnt-on" /> gerendert <span className="cnt-dot" /> übersprungen
            </p>
          </div>
        ) : null
      }
      computed={
        fresh
          ? [
              {
                label: 'Abschnitte gerendert',
                value: `${renderedCount} von ${N}`,
                hint: 'checkVisibility({ contentVisibilityAuto: true }) am Kind jedes Abschnitts',
              },
              { label: 'Höhen der Abschnitte', value: heightText, hint: 'getBoundingClientRect().height, gerendert sind es 82px' },
              { label: 'scrollHeight der Liste', value: `${fresh.scrollHeight}px` },
              {
                label: 'contain-intrinsic-height',
                value: fresh.cih,
                hint: 'berechneter Wert am ersten Abschnitt (getComputedStyle)',
              },
              {
                label: 'Überschriften in innerText',
                value: `${fresh.textCount} von ${N}`,
                hint: 'Übersprungener Inhalt trägt laut Spezifikation nichts zu innerText bei.',
              },
              {
                label: 'contentvisibilityautostatechange',
                value: `${events}×`,
                hint: 'Ereignisse seit der letzten Einstellung',
              },
            ]
          : []
      }
      result={
        fresh ? (
          <>
            <p className="cnt-verdict">
              {why} {cv !== 'visible' && cisWhy}
            </p>
            {cv === 'auto' && (
              <p className="cnt-verdict">
                Wie viele Abschnitte gerendert bleiben, entscheidet der Browser über einen Rand um den sichtbaren
                Bereich. Die Zahl hängt von deinem Bildschirm ab: auf diesem Gerät gemessen.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: itemCss },
        { lang: 'html', code: CV_SHOWN_HTML },
      ]}
      note={
        <>
          Gemessen in der Vorschau. Die Ereignisse hört die Lern-Seite selbst mit, im iframe läuft kein Skript. Scrollst
          du die ganze Seite so weit, dass die Vorschau aus dem Bild verschwindet, überspringt der Browser bei{' '}
          <code>auto</code> alle Abschnitte: Er rechnet mit dem sichtbaren Bereich des Browserfensters.
        </>
      }
    />
  );
}
