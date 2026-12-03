'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/hide.css';

type Tech =
  | 'display-none'
  | 'visibility-hidden'
  | 'visibility-collapse'
  | 'opacity'
  | 'hidden-attr'
  | 'content-visibility'
  | 'clip-path'
  | 'sr-only'
  | 'inert'
  | 'aria-hidden'
  | 'scale'
  | 'height-0'
  | 'offscreen';
type Layout = 'row' | 'column';

const START = {
  tech: 'display-none' as Tech,
  layout: 'row' as Layout,
  childVisible: false,
  displayBug: false,
};

interface Source {
  label: string;
  url: string;
}

const SRC = {
  mdnDisplay: { label: 'MDN: display', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/display' },
  mdnVisibility: { label: 'MDN: visibility', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/visibility' },
  mdnOpacity: { label: 'MDN: opacity', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/opacity' },
  whatwgHidden: {
    label: 'WHATWG HTML: hidden',
    url: 'https://html.spec.whatwg.org/multipage/interaction.html#the-hidden-attribute',
  },
  contain: { label: 'CSS Containment 2', url: 'https://www.w3.org/TR/css-contain-2/#content-visibility' },
  a11yProject: { label: 'The A11y Project', url: 'https://www.a11yproject.com/posts/how-to-hide-content/' },
  mdnInert: {
    label: 'MDN: inert',
    url: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inert',
  },
  mdnAriaHidden: {
    label: 'MDN: aria-hidden',
    url: 'https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-hidden',
  },
  webaim: { label: 'WebAIM: Invisible Content', url: 'https://webaim.org/techniques/css/invisiblecontent/' },
  bcdDisplay: {
    label: 'MDN-Kompatibilitätsdaten',
    url: 'https://github.com/mdn/browser-compat-data/blob/main/css/properties/transition-behavior.json',
  },
  mdnClipPath: { label: 'MDN: clip-path', url: 'https://developer.mozilla.org/en-US/docs/Web/CSS/clip-path' },
} satisfies Record<string, Source>;

interface TechInfo {
  label: string;
  /** Regel für .b (oder .visually-hidden) */
  css: string;
  /** Zusätzliches Attribut am mittleren Element */
  attr?: string;
  /** Zusätzliche Klasse am mittleren Element */
  cls?: string;
  /** Accessibility Tree: nicht messbar, deshalb aus der Quelle */
  a11y: { text: string; src?: Source };
  /** Transition möglich? */
  anim: { text: string; src?: Source };
}

const TECHS: Record<Tech, TechInfo> = {
  'display-none': {
    label: 'display: none',
    css: '.b {\n  display: none;\n}',
    a11y: { text: 'nein', src: SRC.mdnDisplay },
    anim: {
      text: 'nur mit transition-behavior: allow-discrete (Chrome/Edge ab 117, Safari ab 18, Firefox noch nicht)',
      src: SRC.bcdDisplay,
    },
  },
  'visibility-hidden': {
    label: 'visibility: hidden',
    css: '.b {\n  visibility: hidden;\n}',
    a11y: { text: 'nein', src: SRC.mdnVisibility },
    anim: {
      text: 'ja, aber diskret: springt so um, dass das Element während der Transition sichtbar bleibt',
      src: SRC.mdnVisibility,
    },
  },
  'visibility-collapse': {
    label: 'visibility: collapse',
    css: '.b {\n  visibility: collapse;\n}',
    a11y: { text: 'nein (außerhalb von Tabellen und Flexbox wie hidden)', src: SRC.mdnVisibility },
    anim: { text: 'ja, diskret wie hidden', src: SRC.mdnVisibility },
  },
  opacity: {
    label: 'opacity: 0',
    css: '.b {\n  opacity: 0;\n}',
    a11y: { text: 'ja, bleibt drin', src: SRC.mdnOpacity },
    anim: { text: 'ja, stufenlos', src: SRC.mdnOpacity },
  },
  'hidden-attr': {
    label: 'Attribut hidden',
    css: '',
    attr: ' hidden',
    a11y: { text: 'nein, versteckt für alle Darstellungen', src: SRC.whatwgHidden },
    anim: { text: 'wie display: none, denn der Browser setzt dafür display: none', src: SRC.mdnDisplay },
  },
  'content-visibility': {
    label: 'content-visibility: hidden',
    css: '.b {\n  content-visibility: hidden;\n}',
    a11y: { text: 'Box ja, übersprungener Inhalt nein', src: SRC.contain },
    anim: {
      text: 'nur mit transition-behavior: allow-discrete (Chrome/Edge ab 117, Safari ab 18, Firefox noch nicht)',
      src: SRC.bcdDisplay,
    },
  },
  'clip-path': {
    label: 'clip-path: inset(50%)',
    css: '.b {\n  clip-path: inset(50%);\n}',
    a11y: { text: 'ja, darauf baut das Visually-hidden-Muster auf', src: SRC.a11yProject },
    anim: { text: 'ja, z.B. von inset(0) nach inset(50%)', src: SRC.mdnClipPath },
  },
  'sr-only': {
    label: 'visually-hidden (sr-only)',
    css: `.visually-hidden {
  clip: rect(0 0 0 0);
  clip-path: inset(50%);
  height: 1px;
  overflow: hidden;
  position: absolute;
  white-space: nowrap;
  width: 1px;
}`,
    cls: ' visually-hidden',
    a11y: { text: 'ja, genau dafür gedacht', src: SRC.a11yProject },
    anim: { text: 'nicht dafür gedacht' },
  },
  inert: {
    label: 'Attribut inert',
    css: '',
    attr: ' inert',
    a11y: { text: 'nein', src: SRC.mdnInert },
    anim: { text: 'nein, HTML-Attribut ohne optische Wirkung' },
  },
  'aria-hidden': {
    label: 'aria-hidden="true"',
    css: '',
    attr: ' aria-hidden="true"',
    a11y: { text: 'nein', src: SRC.mdnAriaHidden },
    anim: { text: 'nein, HTML-Attribut ohne optische Wirkung' },
  },
  scale: {
    label: 'transform: scale(0)',
    css: '.b {\n  transform: scale(0);\n}',
    a11y: { text: 'keine verlässliche Quelle gefunden: in den DevTools prüfen' },
    anim: { text: 'ja, stufenlos' },
  },
  'height-0': {
    label: 'height: 0 + overflow: hidden',
    css: '.b {\n  height: 0;\n  padding-block: 0;\n  overflow: hidden;\n}',
    a11y: { text: 'unsicher: WebAIM rät davon ab, wenn Screenreader den Inhalt lesen sollen', src: SRC.webaim },
    anim: { text: 'ja zwischen festen Höhen, nicht ohne Weiteres zu height: auto' },
  },
  offscreen: {
    label: 'position: absolute; left: -9999px',
    css: '.b {\n  position: absolute;\n  left: -9999px;\n}',
    a11y: { text: 'ja, so versteckt WebAIM Text für Screenreader', src: SRC.webaim },
    anim: { text: 'nicht dafür gedacht' },
  },
};

const TECH_OPTIONS = (Object.keys(TECHS) as Tech[]).map((value) => ({ value, label: TECHS[value].label }));

const LAYOUTS = [
  { value: 'row' as const, label: 'nebeneinander (Flexbox)' },
  { value: 'column' as const, label: 'untereinander (Block)' },
];

// Farben und Abstände nur zur Darstellung. Sie stehen nicht im gezeigten Code.
const VISUAL_CSS = `.row{position:relative;font-size:15px;line-height:1.4}
.item{padding:10px 12px}
.a{background:#bfe0ff}.b{background:#fde7c8}.c{background:#c8efdc}
.b button{font:inherit;padding:3px 10px;border:1px solid #5b4a63;border-radius:6px;background:#fff;color:#1e1226}`;

type Visible = 'ja' | 'nein' | 'nur der Button' | 'nur die leere Box';

interface Measured {
  space: number;
  distWith: number;
  distWithout: number;
  visible: Visible;
  clickable: boolean;
  clickReason: string;
  hitLabel: string;
  focusable: boolean;
  focusReason: string;
  display: string;
  visibility: string;
  btnVisibility: string;
  opacity: string;
  contentVisibility: string;
  rect: { w: number; h: number };
}

const round = (n: number) => Math.round(n * 10) / 10;

/** Ist der berechnete clip-path ein inset(), das von allen Seiten mindestens 50 % abschneidet? */
function fullyClipped(clipPath: string): boolean {
  const m = /^inset\(([^)]*)\)/.exec(clipPath);
  if (!m) return false;
  const parts = m[1]
    .split(/\s+round\s+/)[0]
    .trim()
    .split(/\s+/);
  return parts.length > 0 && parts.every((p) => p.endsWith('%') && parseFloat(p) >= 50);
}

/**
 * Sichtbare Fläche eines Elements in px²: Rechteck aus getBoundingClientRect,
 * geschnitten mit dem Viewport des iframes und mit allen Vorfahren, die overflow abschneiden.
 * checkVisibility() prüft display: none, content-visibility: hidden, opacity: 0 und visibility.
 */
function visibleArea(el: HTMLElement, doc: Document): number {
  const win = doc.defaultView!;
  if (typeof el.checkVisibility === 'function') {
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return 0;
  } else if (el.getClientRects().length === 0) {
    return 0;
  }
  const r = el.getBoundingClientRect();
  let l = Math.max(r.left, 0);
  let t = Math.max(r.top, 0);
  let rr = Math.min(r.right, doc.documentElement.clientWidth);
  let b = Math.min(r.bottom, win.innerHeight);
  for (let n: HTMLElement | null = el; n && n !== doc.body; n = n.parentElement) {
    const s = win.getComputedStyle(n);
    if (fullyClipped(s.clipPath)) return 0;
    if (n !== el && (s.overflowX !== 'visible' || s.overflowY !== 'visible')) {
      const pr = n.getBoundingClientRect();
      l = Math.max(l, pr.left);
      t = Math.max(t, pr.top);
      rr = Math.min(rr, pr.right);
      b = Math.min(b, pr.bottom);
    }
  }
  return Math.max(0, rr - l) * Math.max(0, b - t);
}

/** Kurzer Name für das Element, das elementFromPoint() liefert */
function describe(el: Element | null): string {
  if (!el) return 'nichts (null)';
  if (el.tagName === 'BUTTON') return '<button>';
  if (el.classList.contains('b')) return 'B (.b)';
  if (el.classList.contains('a')) return 'A (.a)';
  if (el.classList.contains('c')) return 'C (.c)';
  if (el.classList.contains('row')) return 'Container (.row)';
  if (el.tagName === 'BODY') return '<body>';
  if (el.tagName === 'HTML') return '<html>';
  return `<${el.tagName.toLowerCase()}>`;
}

/** Hide-Playground: drei Elemente, das mittlere wird mit verschiedenen Techniken versteckt. */
export default function HidePlayground() {
  const [s, setS] = useState(START);
  const [m, setM] = useState<Measured | null>(null);
  const set =
    <K extends keyof typeof START>(k: K) =>
    (v: (typeof START)[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const info = TECHS[s.tech];
  const bug = s.tech === 'hidden-attr' && s.displayBug;
  const cssParts = [s.layout === 'row' ? '.row {\n  display: flex;\n}' : '/* .row: normaler Fluss, kein Flexbox */'];
  if (info.css) cssParts.push(info.css);
  if (bug)
    cssParts.push(
      '/* irgendwo im Projekt, z.B. im Komponenten-CSS */\n.b {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}',
    );
  if (s.childVisible) cssParts.push('.b button {\n  visibility: visible;\n}');
  const css = cssParts.join('\n\n');

  const bOpen = `<div class="item b${info.cls ?? ''}"${info.attr ?? ''}>`;
  const html = `<div class="row"><div class="item a">A</div>${bOpen}<button type="button">Kaufen</button> <span>Text in B</span></div><div class="item c">C</div></div>`;
  const htmlShown = `<div class="row">
  <div class="item a">A</div>
  ${bOpen}
    <button type="button">Kaufen</button>
    <span>Text in B</span>
  </div>
  <div class="item c">C</div>
</div>`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView!;
    const a = doc.querySelector<HTMLElement>('.a');
    const b = doc.querySelector<HTMLElement>('.b');
    const c = doc.querySelector<HTMLElement>('.c');
    const btn = doc.querySelector<HTMLElement>('.b button');
    if (!a || !b || !c || !btn) return;

    // 1. Platz: Abstand A → C messen, dann B kurz mit display: none entfernen und noch einmal messen.
    //    Beides passiert im selben Task, der Browser zeichnet den Zwischenzustand nie.
    const dist = () => {
      const ra = a.getBoundingClientRect();
      const rc = c.getBoundingClientRect();
      return { x: rc.left - ra.left, y: rc.top - ra.top };
    };
    const withB = dist();
    const oldStyle = b.getAttribute('style');
    b.style.setProperty('display', 'none', 'important');
    const withoutB = dist();
    if (oldStyle === null) b.removeAttribute('style');
    else b.setAttribute('style', oldStyle);
    const dx = withB.x - withoutB.x;
    const dy = withB.y - withoutB.y;
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const space = round(Math.max(Math.abs(dx), Math.abs(dy)));

    // 2. Sichtbar: B als Box (Hintergrund, Text) und der Button einzeln
    const bVis = visibleArea(b, doc) >= 4;
    const btnVis = visibleArea(btn, doc) >= 4;
    const visible: Visible = bVis && btnVis ? 'ja' : btnVis ? 'nur der Button' : bVis ? 'nur die leere Box' : 'nein';

    // checkVisibility() ohne Optionen: false bei display: none und bei übersprungenem Inhalt (content-visibility: hidden)
    const hasBox = typeof btn.checkVisibility === 'function' ? btn.checkVisibility() : btn.getClientRects().length > 0;

    // 3. Klickbar: Was trifft ein Klick in die Mitte des Buttons?
    let clickable = false;
    let clickReason = '';
    let hitLabel = '–';
    if (!hasBox) {
      clickReason = 'Der Button wird nicht gerendert.';
    } else {
      const r = btn.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x > doc.documentElement.clientWidth || y > win.innerHeight) {
        clickReason = 'Die Mitte des Buttons liegt außerhalb des sichtbaren Bereichs.';
        hitLabel = 'außerhalb';
      } else {
        const hit = doc.elementFromPoint(x, y);
        hitLabel = describe(hit);
        clickable = !!hit && (hit === btn || btn.contains(hit));
        clickReason = clickable ? 'Der Klick trifft den Button.' : `Der Klick trifft ${hitLabel}, nicht den Button.`;
      }
    }

    // 4. Per Tab erreichbar (Näherung, siehe Hinweis unter dem Playground)
    const btnStyle = win.getComputedStyle(btn);
    let focusable = true;
    let focusReason = 'button, nicht inert, visibility: visible, wird gerendert';
    if (btn.closest('[inert]')) {
      focusable = false;
      focusReason = 'liegt in einem inert-Bereich';
    } else if (btnStyle.visibility !== 'visible') {
      focusable = false;
      focusReason = `visibility: ${btnStyle.visibility}`;
    } else if (!hasBox) {
      focusable = false;
      focusReason = 'wird nicht gerendert (display: none oder übersprungener Inhalt)';
    }

    const cs = win.getComputedStyle(b);
    const br = b.getBoundingClientRect();
    setM({
      space,
      distWith: round(horizontal ? withB.x : withB.y),
      distWithout: round(horizontal ? withoutB.x : withoutB.y),
      visible,
      clickable,
      clickReason,
      hitLabel,
      focusable,
      focusReason,
      display: cs.display,
      visibility: cs.visibility,
      btnVisibility: btnStyle.visibility,
      opacity: cs.opacity,
      contentVisibility: cs.getPropertyValue('content-visibility') || '–',
      rect: { w: round(br.width), h: round(br.height) },
    });
  }, []);

  const computed: ComputedValue[] = m
    ? [
        { label: 'B: display / visibility', value: `${m.display} / ${m.visibility}`, hint: 'getComputedStyle(b)' },
        {
          label: 'B: opacity / content-visibility',
          value: `${m.opacity} / ${m.contentVisibility}`,
          hint: 'getComputedStyle(b)',
        },
        { label: 'B: Größe', value: `${m.rect.w} × ${m.rect.h}px`, hint: 'getBoundingClientRect(), nach transform' },
        { label: 'Button: visibility', value: m.btnVisibility, hint: 'vererbt, außer du überschreibst sie' },
        { label: 'Abstand A → C', value: `${m.distWith}px`, hint: `ohne B: ${m.distWithout}px` },
        { label: 'Treffer in Button-Mitte', value: m.hitLabel, hint: 'document.elementFromPoint()' },
      ]
    : [];

  return (
    <Playground
      title="Verstecken im Vergleich"
      task={
        <p>
          In der Vorschau stehen drei Elemente: A, B und C. B enthält einen Button und Text. Wähle aus, wie B versteckt
          wird. Die Tabelle zeigt, ob B noch Platz einnimmt, sichtbar ist, angeklickt und per <kbd>Tab</kbd> erreicht
          werden kann. Probiere danach <code>visibility: visible</code> am Button aus.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="B verstecken mit" value={s.tech} options={TECH_OPTIONS} onChange={set('tech')} />
          <Segmented label="Anordnung" value={s.layout} options={LAYOUTS} onChange={set('layout')} />
          <Toggle
            label="Button: visibility: visible"
            hint="Kind-Element wieder sichtbar machen"
            checked={s.childVisible}
            onChange={set('childVisible')}
          />
          {s.tech === 'hidden-attr' && (
            <Toggle
              label="Klassischer Bug: .b { display: flex }"
              hint="eigene display-Regel neben hidden"
              checked={s.displayBug}
              onChange={set('displayBug')}
            />
          )}
        </>
      }
      preview={
        <LivePreview
          title="Vorschau: Element verstecken"
          html={html}
          css={`
            ${VISUAL_CSS}\n${css}
          `}
          minHeight={s.layout === 'row' ? 90 : 160}
          onRender={onRender}
        />
      }
      aside={<ResultTable tech={s.tech} childVisible={s.childVisible} bug={bug} m={m} />}
      computed={computed}
      result={<Explanation s={s} m={m} />}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: htmlShown },
      ]}
      note={
        <>
          Gemessen in deinem Browser: Platz (Abstand A → C mit und ohne B), Sichtbarkeit (getBoundingClientRect,
          checkVisibility(), Abschneiden durch overflow und clip-path), Klick (elementFromPoint in der Mitte des
          Buttons). „Per Tab erreichbar“ ist eine Näherung: Gemessen werden inert, die berechnete visibility und ob der
          Button gerendert wird. Den echten Fokus setzt die Seite nicht, damit er dir nicht aus den Reglern springt. Den
          Accessibility Tree kann eine Webseite nicht auslesen. Diese Zeile stammt aus den genannten Quellen. Farben
          dienen nur der Darstellung.
        </>
      }
    />
  );
}

function Yes({ ok, children }: { ok: boolean | null; children: ReactNode }) {
  return <span className={ok === null ? 'hide-val' : ok ? 'hide-val is-yes' : 'hide-val is-no'}>{children}</span>;
}

function SourceRef({ src }: { src?: Source }) {
  if (!src) return <>eigene Einordnung</>;
  return (
    <>
      laut <a href={src.url}>{src.label}</a>
    </>
  );
}

function ResultTable({
  tech,
  childVisible,
  bug,
  m,
}: {
  tech: Tech;
  childVisible: boolean;
  bug: boolean;
  m: Measured | null;
}) {
  const info = TECHS[tech];
  const visOverride = childVisible && (tech === 'visibility-hidden' || tech === 'visibility-collapse');
  let a11y = info.a11y;
  if (bug) a11y = { text: 'ja: die display-Regel hebt hidden auf, B wird normal dargestellt', src: SRC.whatwgHidden };
  else if (visOverride)
    a11y = { text: 'B nein. Für den wieder sichtbaren Button macht MDN keine Angabe', src: SRC.mdnVisibility };
  return (
    <div className="hide-table-wrap">
      <table className="hide-table" data-testid="hide-table">
        <caption>
          B mit {info.label}
          {bug ? ' und eigener display-Regel' : ''}
        </caption>
        <thead>
          <tr>
            <th scope="col">Frage</th>
            <th scope="col">Ergebnis und Herkunft</th>
          </tr>
        </thead>
        <tbody>
          <tr data-row="space" data-value={m ? (m.space > 0.5 ? 'ja' : 'nein') : ''}>
            <th scope="row">Nimmt Platz ein</th>
            <td>
              {m ? <Yes ok={m.space > 0.5}>{m.space > 0.5 ? `ja (${m.space}px)` : 'nein'}</Yes> : '…'}
              <span className="hide-src">gemessen: Abstand A → C mit und ohne B</span>
            </td>
          </tr>
          <tr data-row="visible" data-value={m?.visible ?? ''}>
            <th scope="row">Sichtbar</th>
            <td>
              {m ? <Yes ok={m.visible === 'ja' ? true : m.visible === 'nein' ? false : null}>{m.visible}</Yes> : '…'}
              <span className="hide-src">gemessen: Fläche, checkVisibility(), Clipping</span>
            </td>
          </tr>
          <tr data-row="clickable" data-value={m ? (m.clickable ? 'ja' : 'nein') : ''}>
            <th scope="row">Button klickbar</th>
            <td>
              {m ? <Yes ok={m.clickable}>{m.clickable ? 'ja' : 'nein'}</Yes> : '…'}
              <span className="hide-src">gemessen mit elementFromPoint(). {m?.clickReason}</span>
            </td>
          </tr>
          <tr data-row="focusable" data-value={m ? (m.focusable ? 'ja' : 'nein') : ''}>
            <th scope="row">Button per Tab erreichbar</th>
            <td>
              {m ? <Yes ok={m.focusable}>{m.focusable ? 'ja' : 'nein'}</Yes> : '…'}
              <span className="hide-src">Näherung: {m?.focusReason}</span>
            </td>
          </tr>
          <tr data-row="a11y">
            <th scope="row">Im Accessibility Tree</th>
            <td>
              {a11y.text}
              <span className="hide-src">
                nicht messbar, <SourceRef src={a11y.src} />
              </span>
            </td>
          </tr>
          <tr data-row="anim">
            <th scope="row">Mit Transition animierbar</th>
            <td>
              {info.anim.text}
              <span className="hide-src">
                <SourceRef src={info.anim.src} />
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function Explanation({ s, m }: { s: typeof START; m: Measured | null }): ReactNode {
  const p: ReactNode[] = [];
  const t = s.tech;
  const row = s.layout === 'row';

  switch (t) {
    case 'display-none':
      p.push(
        <p key="a">
          <code>display: none</code> erzeugt keine Box. B und alle Kinder sind aus dem Layout verschwunden, C rückt an A
          heran. Ohne Box gibt es nichts zu sehen, zu klicken oder zu fokussieren. Laut MDN ist B auch aus dem
          Accessibility Tree entfernt.
        </p>,
      );
      break;
    case 'visibility-hidden':
      p.push(
        <p key="a">
          <code>visibility: hidden</code> zeichnet B nicht, das Layout bleibt aber gleich: Die Lücke zwischen A und C
          bleibt. Ein Klick an die Stelle geht durch B hindurch. Fokussieren kann man B laut MDN nicht, und es ist nicht
          im Accessibility Tree.
        </p>,
      );
      break;
    case 'visibility-collapse':
      if (!row) {
        p.push(
          <p key="a">
            Außerhalb von Tabellenzeilen, Tabellenspalten und Flex Items wirkt <code>visibility: collapse</code> laut
            MDN wie <code>hidden</code>. Hier im normalen Fluss bleibt der Platz deshalb frei.
          </p>,
        );
      } else if (m && m.space > 0.5) {
        p.push(
          <p key="a">
            In deinem Browser lässt <code>visibility: collapse</code> bei einem Flex Item eine Lücke, also wie{' '}
            <code>hidden</code>. Laut MDN-Kompatibilitätsdaten machen Chrome, Edge und Safari das so. Laut MDN sollte
            der Platz eigentlich verschwinden. Bei Tabellenzeilen funktioniert <code>collapse</code> dagegen in allen
            großen Browsern.
          </p>,
        );
      } else {
        p.push(
          <p key="a">
            In deinem Browser entfernt <code>visibility: collapse</code> das Flex Item samt Platz, so wie MDN es
            beschreibt. Laut MDN-Kompatibilitätsdaten lassen Chrome, Edge und Safari bei Flex Items aber eine Lücke wie
            bei <code>hidden</code>. Verlass dich nur bei Tabellenzeilen darauf.
          </p>,
        );
      }
      p.push(
        <p key="b">
          Sichtbar, klickbar und fokussierbar ist B in keinem Fall. <code>collapse</code> ist vor allem für Tabellen
          gedacht: Die Zeile verschwindet, die Spaltenbreiten werden aber so berechnet, als wäre sie noch da.
        </p>,
      );
      break;
    case 'opacity':
      p.push(
        <p key="a">
          <code>opacity: 0</code> macht B nur durchsichtig. B nimmt weiter Platz ein, der Button bekommt weiter Klicks
          und Fokus. Laut MDN registriert ein Element mit <code>opacity: 0</code> weiterhin Pointer-Events und ist in
          der Tab-Reihenfolge. Ein Screenreader liest es auch weiter vor.
        </p>,
        <p key="b">
          Nebenbei erzeugt jedes <code>opacity</code> unter 1 einen neuen Stacking Context. Das kann die Reihenfolge mit{' '}
          <code>z-index</code> ändern, siehe <Link href="/css/stacking-context/">z-index und Stacking Contexts</Link>.
        </p>,
      );
      break;
    case 'hidden-attr':
      if (s.displayBug) {
        p.push(
          <p key="a">
            Das ist der klassische Bug: B hat <code>hidden</code>, ist aber trotzdem da. Der Browser setzt{' '}
            <code>hidden</code> mit der Regel{' '}
            <code>
              [hidden] {'{'} display: none {'}'}
            </code>{' '}
            aus seinem eigenen Stylesheet um. Deine Regel{' '}
            <code>
              .b {'{'} display: flex {'}'}
            </code>{' '}
            stammt vom Autor und gewinnt in der Kaskade, egal wie spezifisch sie ist.
          </p>,
          <p key="b">
            Abhilfe:{' '}
            <code>
              [hidden] {'{'} display: none !important; {'}'}
            </code>{' '}
            im eigenen Reset, oder die <code>display</code>-Regel auf <code>.b:not([hidden])</code> beschränken.
          </p>,
        );
      } else {
        p.push(
          <p key="a">
            Das Attribut <code>hidden</code> wirkt hier genau wie <code>display: none</code>. Laut HTML-Spezifikation
            steht im Stylesheet des Browsers (vereinfacht){' '}
            <code>
              [hidden] {'{'} display: none {'}'}
            </code>
            . Der Inhalt ist für alle versteckt, auch für Screenreader. Schalte den Bug-Schalter ein, um zu sehen, wie
            leicht eigenes CSS das aufhebt.
          </p>,
        );
      }
      break;
    case 'content-visibility':
      p.push(
        <p key="a">
          <code>content-visibility: hidden</code> versteckt nur den <strong>Inhalt</strong> von B. Die Box selbst bleibt
          stehen, mit Padding und Hintergrund. Weil der Browser dabei Size Containment einschaltet, ist sie so groß, als
          wäre sie leer. Den übersprungenen Inhalt kann man laut Spezifikation nicht fokussieren, nicht finden und er
          fehlt im Accessibility Tree.
        </p>,
        <p key="b">
          Der Vorteil: Der Browser behält laut web.dev den Rendering-Zustand. Das Wiederanzeigen ist billiger als nach{' '}
          <code>display: none</code>.
        </p>,
      );
      break;
    case 'clip-path':
      p.push(
        <p key="a">
          <code>clip-path: inset(50%)</code> schneidet von jeder Seite die Hälfte weg. Übrig bleibt nichts. Das Layout
          ändert sich nicht, B nimmt weiter Platz ein. Laut CSS-Masking-Spezifikation bekommen abgeschnittene Bereiche
          keine Pointer-Events, der Klick geht ins Leere. Per <kbd>Tab</kbd> ist der Button aber erreichbar, und der
          Fokus ist dann unsichtbar.
        </p>,
      );
      break;
    case 'sr-only':
      p.push(
        <p key="a">
          Das Visually-hidden-Muster nimmt B aus dem Fluss (<code>position: absolute</code>), macht es 1 × 1 px groß und
          schneidet den Rest weg. Sehende sehen nichts, Screenreader lesen den Inhalt vor. Genau das ist der Zweck.
        </p>,
        <p key="b">
          Aber: Der Button ist weiter per <kbd>Tab</kbd> erreichbar. Wer mit der Tastatur arbeitet, landet auf einem
          unsichtbaren Button. Für fokussierbare Elemente zeigt The A11y Project deshalb die Variante{' '}
          <code>.visually-hidden:not(:focus):not(:active)</code>, die beim Fokus sichtbar wird.
        </p>,
      );
      break;
    case 'inert':
      p.push(
        <p key="a">
          <code>inert</code> versteckt nichts. B bleibt sichtbar und nimmt Platz ein. Aber laut MDN gibt es keine
          Klicks, keinen Fokus, keine Textauswahl, keine Suche im Browser, und B fehlt im Accessibility Tree. Der Klick
          fällt durch auf das, was dahinter liegt.
        </p>,
        <p key="b">
          Optisch ist <code>inert</code> nicht zu erkennen. Laut MDN musst du selbst zeigen, welche Bereiche gesperrt
          sind.
        </p>,
      );
      break;
    case 'aria-hidden':
      p.push(
        <p key="a">
          <code>aria-hidden="true"</code> ändert nur den Accessibility Tree. Optisch und für Maus und Tastatur bleibt
          alles gleich.
        </p>,
        <p key="b">
          Genau das ist hier das Problem: Der Button ist per <kbd>Tab</kbd> erreichbar, für den Screenreader aber nicht
          da. MDN und die vierte ARIA-Regel des W3C verbieten <code>aria-hidden="true"</code> auf fokussierbaren
          Elementen und auf ihren Eltern.
        </p>,
      );
      break;
    case 'scale':
      p.push(
        <p key="a">
          <code>transform: scale(0)</code> zeichnet B auf 0 × 0 px zusammen. Transformationen ändern das Layout nicht:
          Der Platz bleibt frei, C bleibt stehen. Ohne Fläche gibt es nichts zu klicken. Per <kbd>Tab</kbd> erreichbar
          bleibt der Button trotzdem.
        </p>,
      );
      break;
    case 'height-0':
      p.push(
        row ? (
          <p key="a">
            <code>height: 0</code> mit <code>overflow: hidden</code> nimmt nur die Höhe weg. In einer Zeile
            nebeneinander bleibt die <strong>Breite</strong>, der Platz zwischen A und C ist also noch da. Schalte auf
            „untereinander“, dann verschwindet er.
          </p>
        ) : (
          <p key="a">
            <code>height: 0</code> mit <code>overflow: hidden</code> drückt B untereinander auf 0 px zusammen, C rückt
            an A heran. So funktionieren viele Akkordeons.
          </p>
        ),
        <p key="b">
          Der Button wird abgeschnitten und bekommt keine Klicks. Per <kbd>Tab</kbd> ist er aber erreichbar. WebAIM rät
          außerdem davon ab, Inhalt auf 0 px zu verkleinern, wenn Screenreader ihn lesen sollen.
        </p>,
      );
      break;
    case 'offscreen':
      p.push(
        <p key="a">
          <code>position: absolute</code> nimmt B aus dem Fluss, C rückt an A heran. <code>left: -9999px</code> schiebt
          B aus dem sichtbaren Bereich. WebAIM nutzt diese Technik für Text, der nur für Screenreader da sein soll.
        </p>,
        <p key="b">
          Der Button bleibt per <kbd>Tab</kbd> erreichbar, der Fokus landet außerhalb des Bildschirms. WebAIM sagt
          deshalb: Links und Formularfelder nicht so verstecken.
        </p>,
      );
      break;
  }

  if (s.childVisible) {
    if (t === 'visibility-hidden' || t === 'visibility-collapse') {
      p.push(
        <p key="child">
          <strong>Kind überschreibt:</strong> <code>visibility</code> wird vererbt. Der Button erbt <code>hidden</code>,
          du kannst ihm aber <code>visibility: visible</code> geben. Dann ist er wieder sichtbar, klickbar und
          fokussierbar, mitten im unsichtbaren B. Laut MDN ist genau das vorgesehen. Bei <code>display: none</code> oder{' '}
          <code>opacity</code> geht das nicht.
        </p>,
      );
    } else if (t === 'display-none' || (t === 'hidden-attr' && !s.displayBug) || t === 'content-visibility') {
      p.push(
        <p key="child">
          <code>visibility: visible</code> am Button hilft hier nicht:{' '}
          {t === 'content-visibility' ? 'Der Inhalt von B wird übersprungen' : 'B hat keine Box'}, also auch der Button
          nicht.
        </p>,
      );
    } else if (t === 'opacity') {
      p.push(
        <p key="child">
          <code>visibility: visible</code> am Button hilft hier nicht. <code>opacity</code> wirkt auf B als Ganzes samt
          Kindern, ein Kind kann nicht deckender sein als sein Elternelement.
        </p>,
      );
    } else {
      p.push(
        <p key="child">
          <code>visibility: visible</code> am Button ändert hier nichts, weil B nicht über <code>visibility</code>{' '}
          versteckt ist.
        </p>,
      );
    }
  }

  return <>{p}</>;
}
