'use client';

import { useCallback, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground, MiniViews } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/html-semantics.css';

// Zwei kleine Demos zur Lektion „Was Semantik bedeutet“. Baum, Höhen und Funde liest die Seite live aus dem DOM der Vorschau.

const text = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** Links in der Vorschau sollen nirgendwohin führen. */
const stopLinks = (e: Event) => {
  if ((e.target as Element | null)?.closest?.('a[href]')) e.preventDefault();
};

/* ---------- 1. Gleiche Optik, anderer DOM ---------- */

type Variant = 'div' | 'semantic';
const VARIANTS = [
  { value: 'div' as const, label: 'div-Suppe' },
  { value: 'semantic' as const, label: 'semantisch' },
];

// Gleiches CSS für beide Varianten. Es arbeitet nur mit Klassen, deshalb sehen beide gleich aus.
const PAGE_CSS = `* { margin: 0; padding: 0; box-sizing: border-box; }
body { padding: 0; background: #f6f3f8; }
.site-header { padding: 8px 14px; background: #2d1d38; }
.site-nav a { color: #f8dbe9; }
.post { margin: 10px; padding: 12px; border-radius: 10px; background: #fff; }
.title { font-size: 20px; line-height: 1.25; font-weight: 700; }
.meta { margin-bottom: 6px; }
.meta, .site-footer { font-size: 13px; color: #6b5a74; }
.site-footer { padding: 0 14px 10px; }`;

const PAGE_HTML: Record<Variant, string> = {
  div: `<div class="site-header">
  <div class="site-nav">
    <a href="#">Alle Artikel</a>
  </div>
</div>
<div class="layout">
  <div class="post">
    <div class="title">Container Queries</div>
    <div class="meta">
      <span class="date">28. November 2026</span>
    </div>
    <div>Ein Element wird zum Container.</div>
  </div>
</div>
<div class="site-footer">© 2026 Frontend-Notizen</div>`,
  semantic: `<header class="site-header">
  <nav class="site-nav">
    <a href="#">Alle Artikel</a>
  </nav>
</header>
<main class="layout">
  <article class="post">
    <h1 class="title">Container Queries</h1>
    <p class="meta">
      <time class="date" datetime="2026-11-28">28. November 2026</time>
    </p>
    <p>Ein Element wird zum Container.</p>
  </article>
</main>
<footer class="site-footer">© 2026 Frontend-Notizen</footer>`,
};

const GENERIC = new Set(['div', 'span']);

interface TreeLine {
  prefix: string;
  tag: string;
  cls: string;
}

function buildTree(root: Element): TreeLine[] {
  const lines: TreeLine[] = [{ prefix: '', tag: root.localName, cls: '' }];
  const walk = (el: Element, indent: string) => {
    const kids = Array.from(el.children);
    kids.forEach((kid, i) => {
      const last = i === kids.length - 1;
      lines.push({
        prefix: `${indent}${last ? '└ ' : '├ '}`,
        tag: kid.localName,
        cls: Array.from(kid.classList, (c) => `.${c}`).join(''),
      });
      walk(kid, `${indent}${last ? '  ' : '│ '}`);
    });
  };
  walk(root, '');
  return lines;
}

export function SemantikOptikDemo() {
  const [variant, setVariant] = useState<Variant>('div');
  const [view, setView] = useState<'bild' | 'baum'>('bild');
  const [tree, setTree] = useState<TreeLine[]>([]);
  const [heights, setHeights] = useState<Partial<Record<Variant, number>>>({});

  const onRender = useCallback(
    (doc: Document) => {
      doc.addEventListener('click', stopLinks);
      setTree(buildTree(doc.body));
      setHeights((p) => ({ ...p, [variant]: Math.round(doc.body.getBoundingClientRect().height) }));
    },
    [variant],
  );

  const heightOf = (v: Variant) => (heights[v] === undefined ? 'erst umschalten' : `${heights[v]} px`);

  return (
    <MiniPlayground
      title="Gleiche Optik, anderer DOM"
      task="Schalte um und vergleiche erst die Vorschau, dann den DOM-Baum."
      onReset={() => {
        setVariant('div');
        setView('bild');
      }}
      controls={<Segmented label="Blogseite gebaut als" value={variant} options={VARIANTS} onChange={setVariant} />}
      result={
        variant === 'div' ? (
          <>
            Fast nur <code>div</code> und <code>span</code>. Klassen wie <code>title</code> bedeuten dem Browser nichts.
          </>
        ) : (
          <>Sieht gleich aus. Jetzt sagen die Elemente selbst, was sie sind.</>
        )
      }
      details={[
        {
          label: 'Messwerte',
          content: (
            <Facts
              items={[
                { label: 'Seitenhöhe div-Suppe', value: heightOf('div') },
                { label: 'Seitenhöhe semantisch', value: heightOf('semantic') },
              ]}
            />
          ),
        },
        { label: 'HTML', content: <MiniCode lang="html" code={PAGE_HTML[variant]} /> },
        { label: 'CSS', content: <MiniCode lang="css" code={PAGE_CSS} label="CSS, gleich für beide" /> },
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
            content: <LivePreview title="Vorschau: Blogseite" html={PAGE_HTML[variant]} css={PAGE_CSS} minHeight={170} onRender={onRender} />,
          },
          {
            id: 'baum',
            label: 'DOM-Baum',
            content: (
              <>
                <pre className="sem-tree">
                  {tree.map((l, i) => (
                    <span key={i}>
                      <span className="sem-guide">{l.prefix}</span>
                      <span className={GENERIC.has(l.tag) ? 'sem-generic' : 'sem-tag'}>{l.tag}</span>
                      <span className="sem-cls">{l.cls}</span>
                      {'\n'}
                    </span>
                  ))}
                </pre>
                <p className="sem-legend">Fett: Element mit eigener Bedeutung.</p>
              </>
            ),
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Was ein Programm findet ---------- */

const CARD_CSS = `* { margin: 0; box-sizing: border-box; }
body { padding: 12px; }
.title { font-size: 19px; line-height: 1.25; font-weight: 700; }
.meta, .caption { font-size: 13px; color: #6b5a74; }
.fig { margin-top: 8px; padding: 8px; border-radius: 8px; background: #f3eef5; }
.code { font: 13px/1.5 ui-monospace, Consolas, monospace; }`;

interface Found {
  heading: string;
  date: string;
  caption: string;
}

export function SemantikProgrammDemo() {
  const [heading, setHeading] = useState(false);
  const [time, setTime] = useState(false);
  const [figure, setFigure] = useState(false);
  const [found, setFound] = useState<Found | null>(null);

  const h = heading ? 'h2' : 'div';
  const fig = figure ? 'figure' : 'div';
  const cap = figure ? 'figcaption' : 'div';
  const html = `<${h} class="title">Container Queries</${h}>
<p class="meta">
  Vom ${time ? '<time datetime="2026-11-28">28. November 2026</time>' : '<span>28. November 2026</span>'}
</p>
<${fig} class="fig">
  <pre class="code">container-type: inline-size;</pre>
  <${cap} class="caption">Listing 1: Die Karte</${cap}>
</${fig}>`;

  const onRender = useCallback((doc: Document) => {
    setFound({
      heading: text(doc.querySelector('h1, h2, h3, h4, h5, h6')),
      date: doc.querySelector('time')?.getAttribute('datetime') ?? '',
      caption: text(doc.querySelector('figure > figcaption')),
    });
  }, []);

  const count = found ? Object.values(found).filter(Boolean).length : 0;
  const fact = (label: string, value: string | undefined) => ({
    label,
    value: value || 'nicht gefunden',
    tone: value ? ('good' as const) : ('bad' as const),
  });

  return (
    <MiniPlayground
      title="Was findet ein Programm?"
      task="Tausche die Elemente aus. Was ändert sich, was nicht?"
      onReset={() => {
        setHeading(false);
        setTime(false);
        setFigure(false);
      }}
      controls={
        <>
          <Toggle label="Titel: h2 statt div" checked={heading} onChange={setHeading} />
          <Toggle label="Datum: time statt span" checked={time} onChange={setTime} />
          <Toggle label="Code: figure statt div" checked={figure} onChange={setFigure} />
        </>
      }
      result={
        <>
          {count} von 3 Angaben findet ein Programm <strong>ohne Raten</strong>. Die Vorschau bleibt gleich.
        </>
      }
      details={[
        {
          label: 'So wird gesucht',
          content: (
            <>
              <Facts
                items={[
                  { label: 'Überschrift', value: <code>h1, h2, … h6</code> },
                  { label: 'Datum', value: <code>time[datetime]</code> },
                  { label: 'Beschriftung', value: <code>figure &gt; figcaption</code> },
                ]}
              />
              <p>
                Die Seite sucht mit <code>querySelector</code> in der Vorschau. So ähnlich gehen auswertende Programme vor. Ein
                bestimmter Crawler oder Screenreader wird nicht simuliert.
              </p>
            </>
          ),
        },
        { label: 'Code', content: <MiniCode lang="html" code={html} /> },
      ]}
    >
      <LivePreview title="Vorschau: Artikel mit Codebeispiel" html={html} css={CARD_CSS} minHeight={130} onRender={onRender} />
      <Facts
        items={[
          fact('Überschrift', found?.heading),
          fact('Datum', found?.date),
          fact('Beschriftung', found?.caption),
        ]}
      />
    </MiniPlayground>
  );
}
