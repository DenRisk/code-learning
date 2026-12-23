'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground, MiniViews, type Fact } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/css-debugging.css';

// Lektion „Layout-Probleme lösen“ (css/css-debugging): fünf kaputte Layouts aus festem Code, je eine kleine Demo.
// Ablauf überall gleich: Symptom ansehen, Diagnose lesen, Fix wählen. Alle Werte misst der Browser im Vorschau-iframe.
// Ob ein Fix wirkt, entscheidet die Messung, nicht der Text.

type Verdict = 'behoben' | 'bleibt' | 'verdeckt';

interface Fix {
  id: string;
  label: string;
  /** Wird hinter das CSS des Falls gehängt */
  css?: string;
  /** Ersetzt das HTML des Falls */
  html?: string;
  /** Was diese Seite erwartet. Die Anzeige richtet sich nach der Messung. */
  expect: Verdict;
  note: ReactNode;
}

interface CaseMeasure {
  verdict: Verdict;
  facts: Fact[];
}

interface Case {
  title: string;
  task: ReactNode;
  previewTitle: string;
  html: string;
  /** Wird im Code gezeigt */
  css: string;
  /** Nur Darstellung (Farben, Abstände), steht nicht im gezeigten Code */
  look: string;
  /** Ergebnis, solange kein Fix gewählt ist */
  symptom: ReactNode;
  cause: ReactNode;
  fixes: Fix[];
  minHeight: number;
  /** Vorschau so schmal wie ein Handy, auch am Desktop. Sonst passt der lange Inhalt hinein. */
  phone?: boolean;
  measure: (doc: Document) => CaseMeasure | null;
}

/* ---------- Helfer ---------- */

const px = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString('de-DE', { useGrouping: false })}px`;
// Knoten aus dem iframe: Stile immer mit dem Fenster des iframes lesen
const styleOf = (el: Element) => el.ownerDocument.defaultView!.getComputedStyle(el);
const q = (doc: Document, sel: string) => doc.querySelector(sel);

/** Kurzname eines Elements: tag.klasse */
function describe(el: Element | null): string {
  if (!el) return 'nichts';
  const cls = el.classList[0];
  return cls ? `${el.localName}.${cls}` : el.localName;
}

/** Oberstes Element am Mittelpunkt */
function topAtCenter(el: Element): Element | null {
  const r = el.getBoundingClientRect();
  return el.ownerDocument.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
}

/** Nächster Vorfahre, der eine Bedingung erfüllt */
function closestAncestor(el: Element, test: (s: CSSStyleDeclaration) => boolean): Element | null {
  for (let cur = el.parentElement; cur; cur = cur.parentElement) if (test(styleOf(cur))) return cur;
  return null;
}

const isScrollContainer = (s: CSSStyleDeclaration) => ['hidden', 'scroll', 'auto'].some((v) => s.overflowX === v || s.overflowY === v);
/** Nur die Gründe, die in diesen Fällen vorkommen */
const isStackingContext = (s: CSSStyleDeclaration) => (s.position !== 'static' && s.zIndex !== 'auto') || s.isolation === 'isolate';
const catchesFixed = (s: CSSStyleDeclaration) => s.transform !== 'none' || s.willChange === 'transform';

/* ---------- Gemeinsamer Rahmen ---------- */

const VERDICT_TEXT: Record<Verdict, string> = {
  behoben: 'Symptom weg, Ursache behoben',
  bleibt: 'Symptom bleibt',
  verdeckt: 'Symptom nur verdeckt',
};

function DebugCase({ c }: { c: Case }) {
  const [fixId, setFixId] = useState('none');
  const [view, setView] = useState<'bild' | 'diagnose'>('bild');
  const [m, setM] = useState<(CaseMeasure & { key: string }) | null>(null);

  const fix = c.fixes.find((f) => f.id === fixId);
  const html = fix?.html ?? c.html;
  const css = fix?.css ? `${c.css}\n${fix.css}` : c.css;

  const onRender = useCallback(
    (doc: Document) => {
      const next = c.measure(doc);
      if (next) setM({ ...next, key: fixId });
    },
    [c, fixId],
  );

  const verdict = m?.key === fixId ? m.verdict : null;
  const expected = fix?.expect ?? 'bleibt';

  return (
    <MiniPlayground
      title={c.title}
      task={c.task}
      onReset={() => {
        setFixId('none');
        setView('bild');
      }}
      controls={
        <Select
          label="Fix ausprobieren"
          value={fixId}
          options={[{ value: 'none', label: 'noch keiner' }, ...c.fixes.map((f) => ({ value: f.id, label: f.label }))]}
          onChange={setFixId}
        />
      }
      result={
        <>
          {verdict && <span className={`cd-verdict is-${verdict}`}>{VERDICT_TEXT[verdict]}</span>}{' '}
          <span className="cd-note">{fix ? fix.note : c.symptom}</span>
          {verdict && verdict !== expected && <span className="cd-note">Dein Browser misst etwas anderes, als dieser Text erwartet. Die Messung zählt.</span>}
        </>
      }
      details={[
        { label: 'Ursache', content: <p>{c.cause}</p> },
        {
          label: 'CSS',
          content: (
            <>
              {fix?.css && <MiniCode lang="css" code={fix.css} label="Dein Fix, steht am Ende" />}
              <MiniCode lang="css" code={c.css} label="CSS der Demo" />
            </>
          ),
        },
        { label: 'HTML', content: <MiniCode lang="html" code={html} /> },
      ]}
    >
      <MiniViews
        label="Ansicht"
        value={view}
        onChange={setView}
        views={[
          {
            id: 'bild',
            label: 'Vorschau',
            content: (
              <div className={c.phone ? 'cd-phone' : undefined}>
                <LivePreview title={c.previewTitle} html={html} css={`${c.look}\n${css}`} minHeight={c.minHeight} onRender={onRender} />
              </div>
            ),
          },
          { id: 'diagnose', label: 'Diagnose', content: m ? <Facts items={m.facts} /> : <p>Wird gemessen …</p> },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 1. Seitliche Scrollleiste ---------- */

const FILE_NAME = 'Quartalsbericht_Vertrieb_Region_Nord_Endfassung_final_v3_mit_Anmerkungen_2026.pdf';

const SCROLL_CASE: Case = {
  title: 'Warum scrollt die Seite zur Seite?',
  task: 'Such in der Diagnose das Element, das zu breit ist. Wähl dann einen Fix.',
  previewTitle: 'Vorschau: Kommentar mit langem Dateinamen',
  html: `<div class="page">
  <article class="comment">
    <div class="avatar">MK</div>
    <div class="text">
      <p class="msg">Anhang:
        <code>${FILE_NAME}</code>
      </p>
    </div>
  </article>
</div>`,
  css: `.comment {
  display: flex;
  gap: 12px;
}
.avatar {
  flex: none;
  width: 40px;
}
.text {
  flex: 1;
}`,
  look: `.comment{padding:10px;border:2px solid #8a7695;border-radius:8px;background:#faf7fb}
.avatar{height:40px;border-radius:50%;background:#c21366;color:#fff;display:grid;place-items:center;font:700 14px/1 system-ui,sans-serif}
.msg{margin:0}
code{font:14px/1.4 ui-monospace,Consolas,monospace;background:#efe8f2;padding:0 2px}`,
  symptom: 'Die Seite ist breiter als die Vorschau und lässt sich seitlich scrollen.',
  cause: (
    <>
      <code>.text</code> ist ein Flex-Item. Seine <code>min-width</code> ist <code>auto</code>, also mindestens so breit wie der längste
      Teil, der nicht umbrechen kann. Das ist der Dateiname.
    </>
  ),
  fixes: [
    {
      id: 'min',
      label: '.text { min-width: 0 }',
      css: '.text {\n  min-width: 0;\n}',
      expect: 'bleibt',
      note: 'Die Box .text passt jetzt. Der Dateiname bricht aber nicht um und ragt aus ihr heraus.',
    },
    {
      id: 'word',
      label: '.msg { overflow-wrap: break-word }',
      css: '.msg {\n  overflow-wrap: break-word;\n}',
      expect: 'bleibt',
      note: 'break-word senkt die Mindestbreite nicht. .text bleibt so breit wie der Dateiname, also bricht nichts um.',
    },
    {
      id: 'any',
      label: '.msg { overflow-wrap: anywhere }',
      css: '.msg {\n  overflow-wrap: anywhere;\n}',
      expect: 'behoben',
      note: 'anywhere erlaubt den Umbruch überall und senkt auch die Mindestbreite von .text.',
    },
    {
      id: 'both',
      label: 'min-width: 0 und break-word',
      css: '.text {\n  min-width: 0;\n}\n.msg {\n  overflow-wrap: break-word;\n}',
      expect: 'behoben',
      note: 'min-width: 0 macht die Box schmal genug. Dann bricht break-word den Dateinamen um.',
    },
    {
      id: 'hide',
      label: '.page { overflow-x: hidden }',
      css: '.page {\n  overflow-x: hidden;\n}',
      expect: 'verdeckt',
      note: 'Die Scrollleiste ist weg, aber der Dateiname ist abgeschnitten. Außerdem ist .page jetzt ein Scroll-Container.',
    },
  ],
  minHeight: 100,
  phone: true,
  measure(doc) {
    const de = doc.documentElement;
    const comment = q(doc, '.comment');
    const text = q(doc, '.text');
    const code = q(doc, 'code');
    if (!comment || !text || !code) return null;
    const over = code.getBoundingClientRect().right - comment.getBoundingClientRect().right;
    const scrolls = de.scrollWidth > de.clientWidth;
    const sticksOut = over > 0.5;
    return {
      verdict: scrolls ? 'bleibt' : sticksOut ? 'verdeckt' : 'behoben',
      facts: [
        { label: 'Breite der Vorschau', value: px(de.clientWidth) },
        { label: 'Breite der Seite', value: px(de.scrollWidth), tone: scrolls ? 'bad' : 'good' },
        { label: <code>.text</code>, value: `${px(text.getBoundingClientRect().width)}, min-width: ${styleOf(text).minWidth}` },
        { label: 'Dateiname ragt heraus', value: sticksOut ? `um ${px(over)}` : 'nein', tone: sticksOut ? 'bad' : 'good' },
      ],
    };
  },
};

export function SideScrollDemo() {
  return <DebugCase c={SCROLL_CASE} />;
}

/* ---------- 2. Button reagiert nicht ---------- */

const CLICK_CASE: Case = {
  title: 'Warum reagiert der Button nicht?',
  task: 'Der Button ist zu sehen, aber Klicks kommen nicht an. Was liegt über ihm?',
  previewTitle: 'Vorschau: Karte mit Button und Glanz-Effekt',
  html: `<div class="promo">
  <p class="promo-text">Neu: unser Newsletter</p>
  <button class="cta">Anmelden</button>
  <div class="shine"></div>
</div>`,
  css: `.promo {
  position: relative;
}
.shine {
  position: absolute;
  inset: 0;
}`,
  look: `.promo{padding:14px;border-radius:10px;background:#3b1d4a;color:#fff}
.promo-text{margin:0 0 10px}
.cta{font:inherit;font-weight:700;padding:8px 14px;border:0;border-radius:6px;background:#ffd166;color:#1e1226}
.cta:focus-visible{outline:3px solid #fff;outline-offset:2px}
.shine{background:linear-gradient(120deg,transparent 40%,rgb(255 255 255 / .4) 50%,transparent 60%)}`,
  symptom: 'Ein Klick auf den Button landet bei einem anderen Element. Mit der Tab-Taste erreichst du ihn trotzdem.',
  cause: (
    <>
      <code>.shine</code> ist absolut positioniert und liegt über der ganzen Karte. Positionierte Elemente werden nach nicht positionierten
      gemalt, also auch nach dem Button.
    </>
  ),
  fixes: [
    {
      id: 'z',
      label: '.cta { z-index: 10 }',
      css: '.cta {\n  z-index: 10;\n}',
      expect: 'bleibt',
      note: 'Der Button ist nicht positioniert. Der Browser ignoriert z-index.',
    },
    {
      id: 'rel',
      label: '.cta { position: relative; z-index: 1 }',
      css: '.cta {\n  position: relative;\n  z-index: 1;\n}',
      expect: 'behoben',
      note: 'Jetzt liegt der Button über .shine. Der Glanz läuft dafür nicht mehr über ihn.',
    },
    {
      id: 'pe',
      label: '.shine { pointer-events: none }',
      css: '.shine {\n  pointer-events: none;\n}',
      expect: 'behoben',
      note: 'Klicks gehen durch die Ebene hindurch. Das passt für alles, was nur Dekoration ist.',
    },
    {
      id: 'op',
      label: '.shine { opacity: 0 }',
      css: '.shine {\n  opacity: 0;\n}',
      expect: 'bleibt',
      note: 'Durchsichtig ist nicht durchlässig. Auch mit opacity: 0 fängt die Ebene alle Klicks ab.',
    },
    {
      id: 'order',
      label: 'HTML: .shine vor den Button',
      html: `<div class="promo">
  <div class="shine"></div>
  <p class="promo-text">Neu: unser Newsletter</p>
  <button class="cta">Anmelden</button>
</div>`,
      expect: 'bleibt',
      note: 'Die Reihenfolge im HTML hilft nicht. Positioniert liegt über nicht positioniert.',
    },
  ],
  minHeight: 120,
  measure(doc) {
    const cta = q(doc, '.cta');
    const shine = q(doc, '.shine');
    if (!cta || !shine) return null;
    const top = topAtCenter(cta);
    const ok = top === cta;
    const s = styleOf(cta);
    const sh = styleOf(shine);
    return {
      verdict: ok ? 'behoben' : 'bleibt',
      facts: [
        { label: 'Oben am Klickpunkt', value: describe(top), tone: ok ? 'good' : 'bad' },
        { label: <code>.cta</code>, value: `${s.position}, z-index: ${s.zIndex}` },
        { label: <code>.shine</code>, value: `${sh.position}, opacity: ${sh.opacity}` },
        { label: 'pointer-events von .shine', value: sh.pointerEvents },
      ],
    };
  },
};

export function ClickTargetDemo() {
  return <DebugCase c={CLICK_CASE} />;
}

/* ---------- 3. Sticky klebt nicht ---------- */

const STICKY_CASE: Case = {
  title: 'Warum klebt die Leiste nicht?',
  task: 'Scroll in der Box. Die gelbe Leiste sollte oben bleiben. Welcher Vorfahre hält sie fest?',
  previewTitle: 'Vorschau: scrollbare Box mit gelber Leiste',
  html: `<div class="scroller" tabindex="0" role="region" aria-label="Warenkorb, scrollbar">
  <div class="page">
    <h3 class="bar">3 Artikel</h3>
    ${Array.from({ length: 8 }, (_, i) => `<p class="item">Artikel ${i + 1}</p>`).join('\n    ')}
  </div>
</div>`,
  css: `.scroller {
  height: 130px;
  overflow-y: auto;
}
.page {
  overflow-x: hidden;
}
.bar {
  position: sticky;
  top: 0;
}`,
  look: `.scroller{border:2px solid #5b4a63;border-radius:6px;background:#fff}
.scroller:focus-visible{outline:3px solid #d6186f;outline-offset:2px}
.page{padding:0 10px}
.bar{margin:0;padding:5px 8px;background:#ffe08a;color:#1e1226;font-size:16px;box-shadow:inset 0 -2px 0 #c99a00}
.item{margin:0;padding:6px 2px;border-bottom:1px solid #e6dcea}`,
  symptom: 'Die Leiste hat position: sticky und top: 0. Beim Scrollen rollt sie trotzdem mit weg.',
  cause: (
    <>
      <code>overflow-x: hidden</code> macht <code>.page</code> zum Scroll-Container, <code>overflow-y</code> wird dabei zu <code>auto</code>.
      Die Leiste klebt an <code>.page</code>, und <code>.page</code> scrollt nie.
    </>
  ),
  fixes: [
    {
      id: 'z',
      label: '.bar { z-index: 10 }',
      css: '.bar {\n  z-index: 10;\n}',
      expect: 'bleibt',
      note: 'z-index ändert nur, was oben liegt. Die Leiste klebt weiter am falschen Element.',
    },
    {
      id: 'clip',
      label: '.page { overflow-x: clip }',
      css: '.page {\n  overflow-x: clip;\n}',
      expect: 'behoben',
      note: 'clip schneidet ab wie hidden, erzeugt aber keinen Scroll-Container.',
    },
    {
      id: 'visible',
      label: '.page { overflow-x: visible }',
      css: '.page {\n  overflow-x: visible;\n}',
      expect: 'behoben',
      note: 'Ohne overflow ist .page kein Scroll-Container. Prüf aber, warum die Regel da war.',
    },
  ],
  minHeight: 166,
  measure(doc) {
    const scroller = q(doc, '.scroller');
    const page = q(doc, '.page');
    const bar = q(doc, '.bar');
    if (!scroller || !page || !bar) return null;
    // Testweise scrollen, messen, zurückstellen
    const prev = scroller.scrollTop;
    scroller.scrollTop = 100;
    const offset = bar.getBoundingClientRect().top - (scroller.getBoundingClientRect().top + scroller.clientTop);
    scroller.scrollTop = prev;
    const sticks = Math.abs(offset) <= 1;
    const ps = styleOf(page);
    return {
      verdict: sticks ? 'behoben' : 'bleibt',
      facts: [
        { label: 'Leiste klebt an', value: describe(closestAncestor(bar, isScrollContainer)), tone: sticks ? 'good' : 'bad' },
        { label: 'overflow-x von .page', value: ps.overflowX },
        { label: 'overflow-y von .page', value: ps.overflowY },
        { label: 'Leiste nach 100px Scrollen', value: sticks ? 'klebt oben' : `${px(-offset)} über dem Rand`, tone: sticks ? 'good' : 'bad' },
      ],
    };
  },
};

export function StickyAncestorDemo() {
  return <DebugCase c={STICKY_CASE} />;
}

/* ---------- 4. Dropdown unter dem Inhalt ---------- */

const ZINDEX_CASE: Case = {
  title: 'Warum verdeckt der Inhalt das Menü?',
  task: '„Abmelden“ ist nicht zu sehen. Vergleich in der Diagnose .header und .main.',
  previewTitle: 'Vorschau: Kopfzeile mit Kontomenü, darunter der Inhalt',
  html: `<header class="header">
  <span>Shop</span>
  <div class="menu">
    <span>Konto</span>
    <ul class="dropdown">
      <li>Profil</li>
      <li class="last">Abmelden</li>
    </ul>
  </div>
</header>
<main class="main">Angebote</main>`,
  css: `.header {
  position: relative;
  z-index: 1;
}
.menu {
  position: relative;
}
.dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 9999;
}
.main {
  position: relative;
  z-index: 2;
}`,
  look: `.header{display:flex;justify-content:space-between;padding:8px 12px;background:#3b1d4a;color:#fff;font-weight:700;border-radius:8px 8px 0 0}
.dropdown{list-style:none;margin:0;padding:4px;min-width:130px;background:#fff;color:#1e1226;font-weight:400;border:2px solid #c21366;border-radius:6px}
.dropdown li{padding:4px 8px}
.main{box-sizing:border-box;background:#dcebfd;color:#1e1226;padding:10px 12px;height:96px;border-radius:0 0 8px 8px}`,
  symptom: 'Das Menü hat z-index: 9999 und verschwindet trotzdem hinter dem Inhalt.',
  cause: (
    <>
      <code>.header</code> bildet mit <code>z-index: 1</code> einen Stacking Context. Das Menü ist darin eingesperrt. Verglichen werden{' '}
      <code>.header</code> (1) und <code>.main</code> (2), nicht 9999 und 2.
    </>
  ),
  fixes: [
    {
      id: 'max',
      label: '.dropdown { z-index: 999999 }',
      css: '.dropdown {\n  z-index: 999999;\n}',
      expect: 'bleibt',
      note: 'Der Wert zählt nur innerhalb von .header. Eine höhere Zahl hilft nie.',
    },
    {
      id: 'header',
      label: '.header { z-index: 3 }',
      css: '.header {\n  z-index: 3;\n}',
      expect: 'behoben',
      note: 'Jetzt liegt der ganze Header samt Menü über .main.',
    },
    {
      id: 'main',
      label: '.main { z-index: auto }',
      css: '.main {\n  z-index: auto;\n}',
      expect: 'behoben',
      note: '.main liegt jetzt auf Ebene 0, .header mit 1 darüber. Prüf vorher, ob .main den Wert für etwas anderes braucht.',
    },
    {
      id: 'iso',
      label: '.header { isolation: isolate }',
      css: '.header {\n  isolation: isolate;\n}',
      expect: 'bleibt',
      note: 'isolation erzeugt einen Stacking Context. Den hat .header schon, höher liegt er dadurch nicht.',
    },
  ],
  minHeight: 168,
  measure(doc) {
    const last = q(doc, '.last');
    const dropdown = q(doc, '.dropdown');
    const header = q(doc, '.header');
    const main = q(doc, '.main');
    if (!last || !dropdown || !header || !main) return null;
    const top = topAtCenter(last);
    const ok = top === last;
    return {
      verdict: ok ? 'behoben' : 'bleibt',
      facts: [
        { label: 'Oben an „Abmelden“', value: describe(top), tone: ok ? 'good' : 'bad' },
        { label: 'Menü ist eingesperrt in', value: describe(closestAncestor(dropdown, isStackingContext)) },
        { label: 'z-index von .header', value: styleOf(header).zIndex },
        { label: 'z-index von .main', value: styleOf(main).zIndex },
      ],
    };
  },
};

export function DropdownLayerDemo() {
  return <DebugCase c={ZINDEX_CASE} />;
}

/* ---------- 5. Modal füllt nicht den Bildschirm ---------- */

const FIXED_CASE: Case = {
  title: 'Warum füllt das Modal nicht alles?',
  task: 'Das dunkle Modal hat position: fixed und inset: 0. Trotzdem deckt es nicht alles ab.',
  previewTitle: 'Vorschau: Karte mit Modal',
  html: `<div class="card">
  <p class="card-text">Bestellung 1042</p>
  <div class="modal">Stornieren?</div>
</div>
<p class="rest">Weiterer Inhalt</p>`,
  css: `.card {
  /* Rest eines Hover-Effekts */
  transform: translateY(-2px);
}
.modal {
  position: fixed;
  inset: 0;
}`,
  look: `.card{width:200px;padding:10px 12px 44px;border:2px solid #8a7695;border-radius:8px;background:#faf7fb}
.card-text{margin:0}
.modal{background:rgb(30 18 38 / .78);color:#fff;font-weight:700;display:grid;place-items:end center;padding-bottom:10px}
.rest{margin:14px 0 0}`,
  symptom: 'Das Modal deckt nur die Karte ab.',
  cause: (
    <>
      Ein Vorfahre mit <code>transform</code> wird zum Containing Block für <code>fixed</code>. <code>inset: 0</code> misst dann ab der Karte
      und nicht ab dem Viewport. In der Vorschau ist das iframe der Viewport.
    </>
  ),
  fixes: [
    {
      id: 'z',
      label: '.modal { z-index: 9999 }',
      css: '.modal {\n  z-index: 9999;\n}',
      expect: 'bleibt',
      note: 'z-index ändert nur, was oben liegt, nicht den Bezug des Modals.',
    },
    {
      id: 'notf',
      label: '.card { transform: none }',
      css: '.card {\n  transform: none;\n}',
      expect: 'behoben',
      note: 'Ohne transform gilt wieder der Viewport. Kommt der Wert von einem Hover-Effekt, fehlt er dort aber.',
    },
    {
      id: 'will',
      label: '.card { will-change: transform }',
      css: '.card {\n  transform: none;\n  will-change: transform;\n}',
      expect: 'bleibt',
      note: 'transform ist jetzt none. will-change: transform reicht aber schon, damit die Karte das Modal einfängt.',
    },
    {
      id: 'abs',
      label: '.modal { position: absolute }',
      css: '.modal {\n  position: absolute;\n}',
      expect: 'bleibt',
      note: 'transform fängt auch absolute ein. Das Modal misst weiter ab der Karte.',
    },
    {
      id: 'move',
      label: 'HTML: Modal hinter die Karte',
      html: `<div class="card">
  <p class="card-text">Bestellung 1042</p>
</div>
<p class="rest">Weiterer Inhalt</p>
<div class="modal">Stornieren?</div>`,
      expect: 'behoben',
      note: 'Kein Vorfahre mit transform mehr. Genau das machen Portale in React und Overlays im Angular CDK.',
    },
  ],
  minHeight: 160,
  measure(doc) {
    const de = doc.documentElement;
    const modal = q(doc, '.modal');
    if (!modal) return null;
    const r = modal.getBoundingClientRect();
    const full = Math.abs(r.left) <= 1 && Math.abs(r.top) <= 1 && Math.abs(r.width - de.clientWidth) <= 1 && Math.abs(r.height - de.clientHeight) <= 1;
    const box = closestAncestor(modal, catchesFixed);
    const bs = box ? styleOf(box) : null;
    return {
      verdict: full ? 'behoben' : 'bleibt',
      facts: [
        { label: 'Modal', value: `${px(r.width)} × ${px(r.height)}`, tone: full ? 'good' : 'bad' },
        { label: 'Viewport', value: `${px(de.clientWidth)} × ${px(de.clientHeight)}` },
        { label: 'Modal misst ab', value: box ? describe(box) : 'Viewport', tone: box ? 'bad' : 'good' },
        { label: 'Grund', value: !bs ? 'kein Vorfahre fängt es ein' : bs.transform !== 'none' ? 'transform' : 'will-change' },
      ],
    };
  },
};

export function FixedModalDemo() {
  return <DebugCase c={FIXED_CASE} />;
}
