'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/utility-first.css';

/*
 * Vier kleine Demos zur Lektion „Utility-First CSS“.
 * Eine eigene kleine Utility-Sammlung im Tailwind-Stil (nicht Tailwind selbst) und ein vereinfachter Scan:
 * Er sucht im Quelltext (Text, kein Parser) nach Wörtern, die genau einer Utility entsprechen.
 */

/** Design-Tokens. Ins CSS kommen nur die benutzten, wie bei Tailwind. */
const TOKENS: Record<string, string> = {
  '--spacing': '0.25rem',
  '--radius-md': '0.375rem',
  '--color-white': '#ffffff',
  '--color-plum': '#4a2560',
  '--color-rose': '#f9c6d8',
  '--color-mint': '#b8ecd6',
  '--color-sun': '#ffe08a',
  '--text-sm': '0.875rem',
  '--shadow-md': '0 4px 10px -2px rgb(30 18 38 / 0.3)',
};

/** Reihenfolge = Reihenfolge im erzeugten Stylesheet */
const UTILS: Record<string, string> = {
  'p-2': 'padding: calc(var(--spacing) * 2);',
  'p-4': 'padding: calc(var(--spacing) * 4);',
  'p-6': 'padding: calc(var(--spacing) * 6);',
  'rounded-md': 'border-radius: var(--radius-md);',
  'bg-plum': 'background-color: var(--color-plum);',
  'bg-rose': 'background-color: var(--color-rose);',
  'bg-mint': 'background-color: var(--color-mint);',
  'bg-sun': 'background-color: var(--color-sun);',
  'text-white': 'color: var(--color-white);',
  'text-sm': 'font-size: var(--text-sm);',
  'font-bold': 'font-weight: 700;',
  'shadow-md': 'box-shadow: var(--shadow-md);',
};

const layer = (name: string, body: string) => `@layer ${name} {\n${body.replace(/^(?=.)/gm, '  ')}\n}`;
const ruleText = (sel: string, decls: string[]) => `${sel} {\n${decls.map((d) => `  ${d}`).join('\n')}\n}`;

/** Vereinfachter Scan: Text in Wörter zerlegen und nur bekannte Utilities behalten, in Stylesheet-Reihenfolge */
function scan(source: string): string[] {
  const words = new Set(source.match(/[A-Za-z0-9_:\-./[\]#%!]+/g) ?? []);
  return Object.keys(UTILS).filter((u) => words.has(u));
}

const utilitiesCss = (names: string[]) => layer('utilities', names.map((n) => ruleText(`.${n}`, [UTILS[n]])).join('\n'));

function themeCss(css: string): string {
  const used = new Set([...css.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]));
  const vars = Object.entries(TOKENS).filter(([k]) => used.has(k));
  return layer('theme', ruleText(':root', vars.map(([k, v]) => `${k}: ${v};`)));
}

const LAYER_ORDER = '@layer theme, base, components, utilities;';

/** Anordnung der Vorschau in @layer base. Setzt keine der gemessenen Eigenschaften der Karten. */
const FRAME_CSS = layer('base', ruleText('p', ['margin: 0;']) + '\n' + ruleText('span', ['display: inline-block;']));

/* ---------- 1. Utilities oder Komponentenklasse ---------- */

type Pad = 'p-2' | 'p-4' | 'p-6';
const PAD_OPTIONS = (['p-2', 'p-4', 'p-6'] as const).map((p) => ({ value: p, label: p }));
const BADGE = ['p-2', 'rounded-md', 'bg-plum', 'text-white', 'text-sm', 'font-bold'];
const PROPS = ['paddingTop', 'borderTopLeftRadius', 'backgroundColor', 'color', 'boxShadow'] as const;

const COMPARE_FRAME = `${FRAME_CSS}
${layer('base', '.cols {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  align-items: start;\n  gap: 12px;\n}\n.cols span {\n  margin-top: 8px;\n}')}`;

export function UtilityCompareDemo() {
  const [pad, setPad] = useState<Pad>('p-4');
  const [badge, setBadge] = useState(false);
  const [m, setM] = useState<{ same: boolean; utils: number; comps: number } | null>(null);

  const card = [pad, 'rounded-md', 'bg-plum', 'text-white', 'shadow-md'];
  const html = `<div class="cols">
  <div>
    <p id="u" class="${card.join(' ')}">Utilities</p>${badge ? `\n    <span class="${BADGE.join(' ')}">Neu</span>` : ''}
  </div>
  <div>
    <p id="c" class="card">.card</p>${badge ? '\n    <span class="badge">Neu</span>' : ''}
  </div>
</div>`;
  const utilities = utilitiesCss(scan(html));
  const decls = (names: string[]) => names.map((n) => UTILS[n]);
  const components = layer('components', [ruleText('.card', decls(card)), ...(badge ? [ruleText('.badge', decls(BADGE))] : [])].join('\n'));
  const theme = themeCss(utilities + components);
  const css = [LAYER_ORDER, theme, COMPARE_FRAME, components, utilities].join('\n\n');
  const fresh = BADGE.filter((c) => !card.includes(c));

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const u = doc.getElementById('u');
    const c = doc.getElementById('c');
    const sheet = (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet;
    if (!win || !u || !c || !sheet) return;
    const a = win.getComputedStyle(u);
    const b = win.getComputedStyle(c);
    // Kein instanceof: Die Regeln stammen aus dem Fenster des iframes
    const count = (name: string) => {
      const l = Array.from(sheet.cssRules).find((r) => 'cssRules' in r && (r as CSSLayerBlockRule).name === name);
      return l ? (l as CSSLayerBlockRule).cssRules.length : 0;
    };
    setM({ same: PROPS.every((p) => a[p] === b[p]), utils: count('utilities'), comps: count('components') });
  }, []);

  const size = (n: number | undefined, text: string) => (n === undefined ? '…' : `${n} ${n === 1 ? 'Regel' : 'Regeln'}, ${text.length} Zeichen`);

  return (
    <MiniPlayground
      title="Zwei Wege, ein Aussehen"
      task="Zähl die Regeln. Was passiert, wenn eine Badge dazukommt?"
      onReset={() => {
        setPad('p-4');
        setBadge(false);
      }}
      controls={
        <>
          <Segmented label="Innenabstand" value={pad} options={PAD_OPTIONS} onChange={setPad} />
          <Toggle label="Badge „Neu“ dazu" checked={badge} onChange={setBadge} />
        </>
      }
      result={
        badge
          ? `Die Badge braucht nur ${fresh.length} neue Utilities. Als Klasse braucht sie eine ganze Regel, die viele Werte wiederholt.`
          : 'Für eine einzelne Karte ist die Komponentenklasse kleiner: eine Regel statt fünf.'
      }
      details={[
        { label: 'Utilities', content: <MiniCode lang="css" code={utilities} /> },
        { label: 'Klassen', content: <MiniCode lang="css" code={components} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={html} /> },
      ]}
    >
      <LivePreview title="Vorschau: links aus Utilities, rechts mit Komponentenklasse" html={html} css={css} minHeight={80} onRender={onRender} />
      <Facts
        items={[
          { label: 'Berechnete Werte gleich', value: m ? (m.same ? 'ja' : 'nein') : '…', tone: m ? (m.same ? 'good' : 'bad') : undefined },
          { label: 'Utilities', value: size(m?.utils, utilities) },
          { label: 'Komponenten', value: size(m?.comps, components) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Varianten für Breakpoints ---------- */

const VARIANT_CSS = `.bg-rose {
  background-color: #f9c6d8;
}
.p-2 {
  padding: 0.5rem;
}
@media (width >= 15rem) {
  .xs\\:p-6 {
    padding: 1.5rem;
  }
}`;
const VARIANT_HTML = '<p class="bg-rose p-2 xs:p-6">Karte</p>';

export function UtilityVariantDemo() {
  const [width, setWidth] = useState(200);
  const [m, setM] = useState<{ width: number; match: boolean; padding: string } | null>(null);
  const docRef = useRef<Document | null>(null);

  const measure = useCallback((doc: Document) => {
    docRef.current = doc;
    const win = doc.defaultView;
    const p = doc.querySelector('p');
    if (!win || !p) return;
    setM({ width: win.innerWidth, match: win.matchMedia('(width >= 15rem)').matches, padding: win.getComputedStyle(p).paddingTop });
  }, []);

  // Die Breite ändert weder HTML noch CSS. Deshalb hier selbst neu messen.
  useEffect(() => {
    const timer = window.setTimeout(() => docRef.current && measure(docRef.current), 50);
    return () => window.clearTimeout(timer);
  }, [width, measure]);

  return (
    <MiniPlayground
      title="xs: heißt „ab“, nicht „bis“"
      task="Zieh die Vorschau breiter. Ab wann greift xs:p-6?"
      onReset={() => setWidth(200)}
      controls={<Slider label="Breite der Vorschau" value={width} min={180} max={290} step={10} unit="px" onChange={setWidth} />}
      result={
        m?.match ? (
          <>
            Die Bedingung trifft zu. <code>xs:p-6</code> überschreibt <code>p-2</code>.
          </>
        ) : (
          <>
            Zu schmal für <code>xs:</code>. Es gilt <code>p-2</code>, der Wert ohne Präfix.
          </>
        )
      }
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={VARIANT_CSS} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={VARIANT_HTML} /> },
      ]}
    >
      <div className="uf-frame" style={{ width }}>
        <LivePreview title="Vorschau: Karte mit p-2 und xs:p-6" html={VARIANT_HTML} css={`p{margin:0}\n${VARIANT_CSS}`} minHeight={104} onRender={measure} />
      </div>
      <Facts
        items={[
          { label: 'Breite (gemessen)', value: m ? `${m.width}px` : '…' },
          { label: 'Ab 15rem (240px)', value: m ? (m.match ? 'trifft zu' : 'trifft nicht zu') : '…' },
          { label: 'Innenabstand (gemessen)', value: m?.padding ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Zwei Utilities für dieselbe Eigenschaft ---------- */

type Pair = 'p-6 p-2' | 'p-2 p-6';
type LastRule = 'p-6' | 'p-2';

export function UtilityConflictDemo() {
  const [cls, setCls] = useState<Pair>('p-6 p-2');
  const [last, setLast] = useState<LastRule>('p-6');
  const [padding, setPadding] = useState<string | null>(null);

  const first = last === 'p-6' ? 'p-2' : 'p-6';
  const utilities = utilitiesCss([first, last, 'bg-mint']);
  const css = [LAYER_ORDER, themeCss(utilities), FRAME_CSS, utilities].join('\n\n');
  const html = `<p class="bg-mint ${cls}">Karte</p>`;

  const onRender = useCallback((doc: Document) => {
    const p = doc.querySelector('p');
    if (p && doc.defaultView) setPadding(doc.defaultView.getComputedStyle(p).paddingTop);
  }, []);

  return (
    <MiniPlayground
      title="p-2 und p-6 zugleich: Wer gewinnt?"
      task="Tausch erst die Klassen im Attribut, dann die Regeln im Stylesheet."
      onReset={() => {
        setCls('p-6 p-2');
        setLast('p-6');
      }}
      controls={
        <>
          <Segmented
            label="class-Attribut"
            value={cls}
            options={[
              { value: 'p-6 p-2', label: 'p-6 p-2' },
              { value: 'p-2 p-6', label: 'p-2 p-6' },
            ]}
            onChange={setCls}
          />
          <Segmented
            label="Steht im Stylesheet zuletzt"
            value={last}
            options={[
              { value: 'p-6', label: '.p-6' },
              { value: 'p-2', label: '.p-2' },
            ]}
            onChange={setLast}
          />
        </>
      }
      result={
        <>
          <code>.{last}</code> gewinnt, weil die Regel im Stylesheet später steht. Die Reihenfolge im Attribut zählt nicht.
        </>
      }
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={utilities} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={html} /> },
      ]}
    >
      <LivePreview title="Vorschau: Karte mit zwei Klassen für den Innenabstand" html={html} css={css} minHeight={104} onRender={onRender} />
      <Facts items={[{ label: 'Innenabstand (gemessen)', value: padding ?? '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 4. Was der Scan findet ---------- */

type Mode = 'static' | 'dynamic' | 'lookup';
type Tone = 'rose' | 'mint' | 'sun';
const TONE_OPTIONS = (['rose', 'mint', 'sun'] as const).map((t) => ({ value: t, label: t }));

/** Namen für die gemessenen Farben. 'rgba(0, 0, 0, 0)' heißt: kein Hintergrund */
const BG_NAMES: Record<string, string> = {
  'rgb(249, 198, 216)': 'rosa',
  'rgb(184, 236, 214)': 'mintgrün',
  'rgb(255, 224, 138)': 'gelb',
  'rgba(0, 0, 0, 0)': 'durchsichtig',
};

function cardSource(mode: Mode, tone: Tone): string {
  if (mode === 'static') return `<p className="p-4 bg-${tone}">`;
  if (mode === 'dynamic') return '<p className={`p-4 bg-${tone}`}>';
  return `const tones = {
  rose: 'bg-rose',
  mint: 'bg-mint',
  sun: 'bg-sun',
};
<p className={\`p-4 \${tones[tone]}\`}>`;
}

export function UtilityScanDemo() {
  const [mode, setMode] = useState<Mode>('static');
  const [tone, setTone] = useState<Tone>('rose');
  const [badge, setBadge] = useState(false);
  const [bg, setBg] = useState<string | null>(null);

  const cls = `bg-${tone}`;
  const source = `${cardSource(mode, tone)}${badge ? '\n\n// Badge.jsx\n<span className="bg-mint">' : ''}`;
  const found = scan(source);
  const hasRule = found.includes(cls);
  const utilities = utilitiesCss(found);
  const css = [LAYER_ORDER, themeCss(utilities), FRAME_CSS, utilities].join('\n\n');
  const html = `<p class="p-4 ${cls}">Karte</p>${badge ? '\n<span class="bg-mint">Badge</span>' : ''}`;

  const onRender = useCallback((doc: Document) => {
    const p = doc.querySelector('p');
    if (p && doc.defaultView) setBg(doc.defaultView.getComputedStyle(p).backgroundColor);
  }, []);

  let result: ReactNode;
  if (mode === 'static') result = 'Der Name steht vollständig im Code. Der Scan findet ihn.';
  else if (mode === 'lookup') result = 'Alle drei Namen stehen vollständig im Code. Der Scan erzeugt alle drei Regeln, auch die ungenutzten.';
  else if (hasRule) result = 'Das klappt nur zufällig: Die Badge schreibt bg-mint aus. Ohne sie fehlt die Regel.';
  else
    result = (
      <>
        Der Scan findet nur <code>bg-</code> und <code>tone</code>. Die Klasse steht im DOM, aber ohne Regel.
      </>
    );

  return (
    <MiniPlayground
      title="Findet der Scan die Klasse?"
      task="Setz den Namen aus Teilen zusammen."
      onReset={() => {
        setMode('static');
        setTone('rose');
        setBadge(false);
      }}
      controls={
        <>
          <Segmented
            label="className im Code"
            value={mode}
            options={[
              { value: 'static', label: cls },
              { value: 'dynamic', label: 'bg-${tone}' },
              { value: 'lookup', label: 'tones[tone]' },
            ]}
            onChange={setMode}
          />
          <Segmented label="tone" value={tone} options={TONE_OPTIONS} onChange={setTone} />
          <Toggle label="Badge nutzt bg-mint" checked={badge} onChange={setBadge} />
        </>
      }
      result={result}
      details={[
        { label: 'Quelltext', content: <MiniCode lang="html" code={source} label="Quelltext, den der Scan liest" /> },
        { label: 'Erzeugtes CSS', content: <MiniCode lang="css" code={utilities} /> },
      ]}
    >
      <LivePreview title="Vorschau: Karte mit einer Farbklasse" html={html} css={css} minHeight={80} onRender={onRender} />
      <Facts
        items={[
          { label: `Regel für .${cls}`, value: hasRule ? 'ja' : 'nein', tone: hasRule ? 'good' : 'bad' },
          { label: 'Hintergrund (gemessen)', value: bg === null ? '…' : (BG_NAMES[bg] ?? bg) },
        ]}
      />
    </MiniPlayground>
  );
}
