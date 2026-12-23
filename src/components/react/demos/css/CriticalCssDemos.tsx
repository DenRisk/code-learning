'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { MiniCode, MiniPlayground, MiniViews } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/critical-css-devtools.css';

// Zwei kleine Demos zur Lektion „Critical CSS und DevTools“. Beide sind Modelle: Sie lesen die Regeln aus dem CSSOM
// der Vorschau und prüfen mit querySelectorAll(), matchMedia() und getBoundingClientRect(), was gerade zutrifft.

/* ---------- Gemeinsame Bausteine ---------- */

/** Eine Stilregel aus dem CSSOM der Vorschau, mit ihren Treffern */
interface RuleInfo {
  key: string;
  selector: string;
  media: string | null;
  mediaMatches: boolean;
  /** cssText der Regel, so wie der Browser sie serialisiert */
  text: string;
  /** Elemente, die den Selektor jetzt treffen */
  matched: Element[];
  /** Elemente, die den Selektor ohne Zustands-Pseudoklassen treffen (z.B. .btn statt .btn:hover) */
  base: Element[];
  /** Selektor enthält eine Zustands-Pseudoklasse oder ein Pseudo-Element */
  dynamic: boolean;
}

const DYNAMIC = /:(?:hover|focus-visible|focus-within|focus|active|visited|target)\b/g;
const PSEUDO_EL = /::[a-z-]+/g;

function baseSelector(sel: string): string {
  return sel
    .split(',')
    .map((part) => {
      const s = part.replace(DYNAMIC, '').replace(PSEUDO_EL, '').trim();
      // Blieb nur ein Kombinator übrig (".nav > :hover" → ".nav >"), gilt jedes Element
      return s === '' || /[>+~]$/.test(s) ? `${s} *`.trim() : s;
    })
    .join(', ');
}

function qsa(doc: Document, sel: string): Element[] {
  try {
    return Array.from(doc.querySelectorAll(sel));
  } catch {
    return [];
  }
}

/** Liest alle Stilregeln aus <style id="pg-css"> im Vorschau-Dokument (auch in @media) */
function readRules(doc: Document): RuleInfo[] {
  const style = doc.getElementById('pg-css') as HTMLStyleElement | null;
  const sheet = style?.sheet;
  const win = doc.defaultView;
  if (!sheet || !win) return [];
  const out: RuleInfo[] = [];
  const visit = (rules: CSSRuleList, media: string | null, mediaMatches: boolean) => {
    for (const r of Array.from(rules)) {
      // Regeln stammen aus dem iframe (anderer Realm): kein instanceof, sondern Eigenschaften prüfen
      if ('selectorText' in r) {
        const sr = r as CSSStyleRule;
        const selector = sr.selectorText;
        if (selector === 'html') continue; // Hilfsregel NO_SCROLL, gehört nicht zur gezeigten Seite
        const base = baseSelector(selector);
        out.push({
          key: `${media ?? ''}|${selector}`,
          selector,
          media,
          mediaMatches,
          text: sr.cssText,
          matched: qsa(doc, selector),
          base: base === selector ? [] : qsa(doc, base),
          dynamic: base !== selector,
        });
      } else if ('media' in r && 'cssRules' in r) {
        const mr = r as CSSMediaRule;
        const text = mr.media.mediaText;
        visit(mr.cssRules, text, mediaMatches && win.matchMedia(text).matches);
      }
    }
  };
  visit(sheet.cssRules, null, true);
  return out;
}

/** Das iframe wächst mit dem Inhalt. Ohne diese Regel bleibt am Desktop manchmal eine Scrollleiste stehen und macht die Seite schmaler. */
const NO_SCROLL = '\nhtml { overflow: hidden; }';

/** Verhindert, dass ein Klick auf einen Link die Vorschau selbst navigiert */
const guarded = new WeakSet<Document>();
function guardLinks(doc: Document) {
  if (guarded.has(doc)) return;
  guarded.add(doc);
  doc.addEventListener('click', (e) => {
    const t = e.target as Element | null;
    if (t && t.nodeType === 1 && t.closest('a[href]')) e.preventDefault();
  });
}

/**
 * Zeigt ein iframe in fester Breite und verkleinert es, bis es in den Platz und in maxHeight passt.
 * Die Messung im iframe sieht immer die volle Breite.
 */
function ScaledFrame({ width, maxHeight, foldAt, side, children }: { width: number; maxHeight?: number; foldAt?: number; side?: ReactNode; children: ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(300);
  const [h, setH] = useState(0);
  useEffect(() => {
    const outer = outerRef.current;
    const box = boxRef.current;
    if (!outer || !box) return;
    const update = () => {
      setAvail(outer.clientWidth || 300);
      setH(box.offsetHeight);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(outer);
    ro.observe(box);
    return () => ro.disconnect();
  }, [width]);
  const scale = Math.min(1, avail / width, maxHeight && h ? maxHeight / h : 1);
  return (
    <div ref={outerRef} className="ccss-stage">
      <div className="ccss-outer" style={{ width: Math.floor(width * scale), height: h ? Math.ceil(h * scale) : (maxHeight ?? 160) }}>
        <div ref={boxRef} className="ccss-box" style={{ width, transform: `scale(${scale})` }}>
          {children}
        </div>
        {foldAt !== undefined && <div className="ccss-below" style={{ top: foldAt * scale }} aria-hidden="true" />}
      </div>
      {side}
    </div>
  );
}

/** Nach einer Breitenänderung selbst neu messen: LivePreview tut das nicht zuverlässig */
function useRemeasure(docRef: RefObject<Document | null>, measure: (doc: Document) => void, deps: unknown[]) {
  const measureRef = useRef(measure);
  measureRef.current = measure;
  useEffect(() => {
    const timers = [60, 300].map((ms) =>
      window.setTimeout(() => {
        if (docRef.current) measureRef.current(docRef.current);
      }, ms),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

const pct = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

/* ---------- 1. Above the fold ---------- */

type FoldView = 'phone' | 'desktop';
type FoldImg = 'with' | 'without';
const VIEWS: Record<FoldView, { w: number; h: number }> = { phone: { w: 375, h: 667 }, desktop: { w: 1280, h: 720 } };

const FOLD_CSS = `body { margin: 0; padding: 0; font: 16px/1.5 system-ui, sans-serif; }
.top { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: #2a1f33; color: #fff; }
.top a { color: #f9d3e3; }
.hero { padding: 24px 16px; }
.hero h1 { margin: 0 0 8px; font-size: 2rem; line-height: 1.15; }
.hero p { margin: 0 0 16px; }
.hero-img { aspect-ratio: 4 / 3; border-radius: 12px; background: linear-gradient(135deg, #f9d3e3, #c21366); }
.cards { display: grid; gap: 16px; padding: 16px; }
.card { padding: 16px; border: 1px solid #d9cde0; border-radius: 12px; }
.card h2 { margin: 0 0 4px; font-size: 1.25rem; }
.quote { margin: 0; padding: 32px 16px; background: #f1edf3; font-size: 1.25rem; }
.foot { padding: 24px 16px; background: #2a1f33; color: #fff; }
.foot a { color: #f9d3e3; }
@media (min-width: 700px) {
  .hero { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: center; padding: 48px 32px; }
  .hero h1 { font-size: 3rem; }
  .cards { grid-template-columns: repeat(3, 1fr); padding: 16px 32px; }
}`;

function foldHtml(img: FoldImg): string {
  const card = (n: number, t: string) =>
    `  <article class="card" data-n="Karte ${n}"><h2>${t}</h2><p>Kräftig, mit wenig Säure. Frisch gemahlen am besten.</p></article>`;
  return `<header class="top" data-n="Header"><strong>Kaffeerei</strong><a href="#konto">Konto</a></header>
<section class="hero" data-n="Hero">
  <div><h1 data-n="h1">Frisch geröstet, jede Woche</h1><p data-n="Text">Bohnen aus kleinen Röstereien. Du wählst Sorte und Mahlgrad, wir rösten und schicken.</p></div>${
    img === 'with' ? '\n  <div class="hero-img" role="img" aria-label="Bild (Platzhalter)" data-n="Bild"></div>' : ''
  }
</section>
<section class="cards">
${card(1, 'Espresso')}
${card(2, 'Filter')}
${card(3, 'Entkoffeiniert')}
</section>
<blockquote class="quote" data-n="Zitat">„Der beste Kaffee im Viertel.“</blockquote>
<footer class="foot" data-n="Footer">Kaffeerei · <a href="#impressum">Impressum</a></footer>`;
}

interface FoldResult {
  docH: number;
  /** Namen der Elemente unterhalb des ersten Viewports */
  below: string[];
  rules: { text: string; media: string | null; critical: boolean }[];
}

/** Baut aus den kritischen Regeln einen CSS-Text, Regeln in @media bleiben darin */
function candidateCss(rules: FoldResult['rules']): string {
  const out: string[] = [];
  let open: string | null = null;
  for (const r of rules.filter((x) => x.critical)) {
    if (r.media !== open) {
      if (open) out.push('}');
      if (r.media) out.push(`@media ${r.media} {`);
      open = r.media;
    }
    out.push(r.media ? `  ${r.text}` : r.text);
  }
  if (open) out.push('}');
  return out.join('\n');
}

export function FoldDemo() {
  const [view, setView] = useState<FoldView>('phone');
  const [img, setImg] = useState<FoldImg>('with');
  const [res, setRes] = useState<FoldResult | null>(null);
  const docRef = useRef<Document | null>(null);
  const v = VIEWS[view];
  const html = foldHtml(img);

  const measure = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      guardLinks(doc);
      const win = doc.defaultView;
      // Erst messen, wenn das iframe die gewählte Breite hat
      if (!win || Math.abs(win.innerWidth - v.w) > 1 || doc.body.innerHTML !== html) return;
      // Das iframe wächst mit dem Inhalt. Der „erste Viewport“ ist im Modell der Bereich 0 bis v.h.
      const isAbove = (el: Element) => {
        const r = el.getBoundingClientRect();
        return r.height > 0 && r.top < v.h && r.bottom > 0;
      };
      setRes({
        docH: Math.ceil(doc.documentElement.offsetHeight),
        below: qsa(doc, '[data-n]')
          .filter((el) => !isAbove(el))
          .map((el) => el.getAttribute('data-n') ?? ''),
        rules: readRules(doc).map((r) => ({
          text: r.text,
          media: r.media,
          critical: r.mediaMatches && (r.dynamic ? r.base : r.matched).some(isAbove),
        })),
      });
    },
    [html, v.w, v.h],
  );
  useRemeasure(docRef, measure, [view, img]);

  const chars = (rules: FoldResult['rules']) => rules.reduce((a, r) => a + r.text.length, 0);
  const share = res ? pct(chars(res.rules.filter((r) => r.critical)), chars(res.rules)) : 0;
  const below = res?.below.join(', ') || 'nichts';

  return (
    <MiniPlayground
      title="Above the fold"
      task="Der dunkle Teil liegt unter dem ersten Viewport. Wechsle das Gerät, dann nimm das Bild weg."
      onReset={() => {
        setView('phone');
        setImg('with');
      }}
      controls={
        <>
          <Segmented
            label="Viewport"
            value={view}
            options={[
              { value: 'phone', label: '375 × 667' },
              { value: 'desktop', label: '1280 × 720' },
            ]}
            onChange={setView}
          />
          <Toggle label="Bild im Hero" checked={img === 'with'} onChange={(on) => setImg(on ? 'with' : 'without')} />
        </>
      }
      result={
        res ? (
          <>
            <strong>{share} % des CSS sind kritisch.</strong>{' '}
            {res.docH <= v.h
              ? 'Die ganze Seite passt in den ersten Viewport. Aufteilen bringt dann wenig.'
              : view === 'phone'
                ? 'Die Regeln in @media (min-width: 700px) fehlen, denn am Handy gelten sie nicht.'
                : 'Jetzt gehören auch die Regeln in @media (min-width: 700px) dazu.'}
          </>
        ) : (
          'Wird gemessen …'
        )
      }
      details={[
        { label: 'Kritisches CSS', content: <MiniCode lang="css" code={res ? candidateCss(res.rules) : '/* wird gemessen */'} label="Kandidat für Critical CSS" /> },
        {
          label: 'Messung',
          content: (
            <>
              <p>
                Ein Element zählt, wenn es den ersten Viewport auch nur anschneidet. Kritisch ist jede Regel, die so ein Element trifft.
                Gezählt werden Zeichen.
              </p>
              <p>
                Das ist ein Modell. Je nach Schriftart liegt die Grenze bei dir etwas anders. Echte Werkzeuge entscheiden auch anders:
                Beasties nimmt alle Regeln, die im Dokument treffen, nicht nur die oben.
              </p>
            </>
          ),
        },
      ]}
    >
      <ScaledFrame
        width={v.w}
        maxHeight={200}
        foldAt={v.h}
        side={
          <p className="ccss-side">
            <strong>Unter dem ersten Viewport:</strong> {below}
          </p>
        }
      >
        <LivePreview title="Vorschau: verkleinerte Seite einer Kaffeerösterei" html={html} css={FOLD_CSS + NO_SCROLL} minHeight={120} onRender={measure} />
      </ScaledFrame>
    </MiniPlayground>
  );
}

/* ---------- 2. Mini-Coverage ---------- */

type CovState = 'load' | 'menu' | 'alert';
type Status = 'used' | 'interaction' | 'media' | 'unused';

const COV_CSS = `.top { display: flex; justify-content: space-between; gap: 8px; padding: 8px 12px; background: #2a1f33; color: #fff; }
.menu-list { display: none; margin: 0; padding: 0; list-style: none; }
.menu.is-open .menu-list { display: block; }
h1 { margin: 12px 0; font-size: 1.5rem; }
.btn { display: inline-block; padding: 8px 14px; border-radius: 8px; background: #c21366; color: #fff; }
.btn:hover { background: #8a1048; }
.alert { margin: 12px 0 0; padding: 6px 12px; background: #e6f4ea; }
.card { padding: 16px; border: 1px solid #d9cde0; border-radius: 12px; }
@media (min-width: 700px) {
  h1 { font-size: 3rem; }
}`;

const covHtml = (state: CovState) => `<header class="top">
  <strong>Kaffeerei</strong>
  <nav class="${state === 'menu' ? 'menu is-open' : 'menu'}">
    <button type="button">Menü</button>
    <ul class="menu-list"><li>Sorten</li><li>Kontakt</li></ul>
  </nav>
</header>
<h1>Frisch geröstet</h1>
<a class="btn" href="#bestellen">Bestellen</a>${state === 'alert' ? '\n<p class="alert" role="status">Bestellung gespeichert.</p>' : ''}`;

const STATUS_LABEL: Record<Status, string> = {
  used: 'genutzt',
  interaction: 'erst bei Hover',
  media: 'Breite passt nicht',
  unused: 'kein Element',
};

function statusOf(r: RuleInfo): Status {
  if (!r.mediaMatches) return 'media';
  if (r.matched.length > 0) return 'used';
  return r.dynamic && r.base.length > 0 ? 'interaction' : 'unused';
}

const COV_RESULT: Record<CovState, string> = {
  load: 'Das offene Menü und die Meldung zählen noch als ungenutzt.',
  menu: 'Erst mit .is-open zählt die Regel für das offene Menü.',
  alert: 'Erst jetzt steht .alert im DOM und zählt als genutzt.',
};

export function MiniCoverageDemo() {
  const [state, setState] = useState<CovState>('load');
  const [wide, setWide] = useState(false);
  const [view, setView] = useState<'bild' | 'regeln'>('bild');
  const [rows, setRows] = useState<{ key: string; label: string; status: Status; chars: number }[] | null>(null);
  const docRef = useRef<Document | null>(null);
  const html = covHtml(state);
  const width = wide ? 800 : 375;

  const measure = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      guardLinks(doc);
      const win = doc.defaultView;
      if (!win || Math.abs(win.innerWidth - width) > 1 || doc.body.innerHTML !== html) return;
      setRows(
        readRules(doc).map((r) => ({
          key: r.key,
          label: r.media ? `@media … ${r.selector}` : r.selector,
          status: statusOf(r),
          chars: r.text.length,
        })),
      );
    },
    [html, width],
  );
  useRemeasure(docRef, measure, [state, wide]);

  const sum = (list: { chars: number }[]) => list.reduce((a, r) => a + r.chars, 0);
  const used = rows ? pct(sum(rows.filter((r) => r.status === 'used')), sum(rows)) : 0;

  return (
    <MiniPlayground
      title="Mini-Coverage"
      task="Schätz vorher: Wie viel vom CSS nutzt die Seite gleich nach dem Laden?"
      onReset={() => {
        setState('load');
        setWide(false);
        setView('bild');
      }}
      controls={
        <>
          <Segmented
            label="Zustand der Seite"
            value={state}
            options={[
              { value: 'load', label: 'geladen' },
              { value: 'menu', label: 'Menü auf' },
              { value: 'alert', label: 'Meldung' },
            ]}
            onChange={setState}
          />
          <Toggle label="Breites Fenster (800px)" checked={wide} onChange={setWide} />
        </>
      }
      result={
        <>
          <strong>{rows ? `${used} % genutzt.` : 'Wird gemessen …'}</strong> {COV_RESULT[state]}
        </>
      }
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={COV_CSS} /> },
        {
          label: 'Modell oder echt?',
          content: (
            <p>
              Das ist ein Modell. Es fragt für jede Regel, ob sie gerade ein Element trifft, und zählt Zeichen. Das Coverage-Panel
              zeichnet dagegen alles auf, was bis zum Stopp passiert. <code>.card</code> trifft hier in keinem Zustand etwas. Nur das ist
              ein Kandidat zum Löschen.
            </p>
          ),
        },
      ]}
    >
      <div className="ccss-bar" role="img" aria-label={`${used} Prozent des CSS genutzt`}>
        <span style={{ width: `${used}%` }} />
      </div>
      <MiniViews
        label="Ansicht"
        value={view}
        onChange={setView}
        views={[
          {
            id: 'bild',
            label: 'Vorschau',
            content: (
              <ScaledFrame width={width}>
                <LivePreview title="Vorschau: Seite für die Mini-Coverage" html={html} css={COV_CSS + NO_SCROLL} minHeight={120} onRender={measure} />
              </ScaledFrame>
            ),
          },
          {
            id: 'regeln',
            label: 'Regeln',
            content: (
              <ul className="ccss-rules">
                {rows?.map((r) => (
                  <li key={r.key} data-status={r.status}>
                    <code>{r.label}</code>
                    <span>{STATUS_LABEL[r.status]}</span>
                  </li>
                ))}
              </ul>
            ),
          },
        ]}
      />
    </MiniPlayground>
  );
}
