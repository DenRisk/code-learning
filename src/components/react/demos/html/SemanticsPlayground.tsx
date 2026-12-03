'use client';

import { useCallback, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/html-semantics.css';

type Variant = 'div' | 'semantic';

const START = { variant: 'div' as Variant, classes: true };

// Gleiches CSS für beide Varianten. Es arbeitet nur mit Klassen, deshalb sehen beide gleich aus.
const PAGE_CSS = `* { margin: 0; padding: 0; box-sizing: border-box; }
body { padding: 0; background: #f6f3f8; }
a { color: #a3135a; }
.site-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; padding: 12px 16px; background: #2d1d38; }
.logo { color: #fff; font-weight: 700; text-decoration: none; }
.nav-list { display: flex; flex-wrap: wrap; gap: 4px 14px; list-style: none; }
.nav-list a { color: #f8dbe9; }
.layout { display: grid; gap: 16px; padding: 16px; }
@media (min-width: 600px) {
  .layout { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); align-items: start; }
}
.post, .sidebar { padding: 16px; border: 1px solid #e3dbe8; border-radius: 10px; background: #fff; }
.post > * + * { margin-top: 12px; }
.post-header > * + * { margin-top: 4px; }
.title { font-size: 22px; line-height: 1.25; font-weight: 700; }
.meta, .caption, .post-footer, .site-footer { font-size: 13px; color: #6b5a74; }
.subtitle { font-size: 17px; font-weight: 700; }
.strong { font-weight: 700; }
.fig { padding: 10px; border-radius: 8px; background: #f3eef5; }
.code { display: block; font: 13px/1.5 ui-monospace, Consolas, monospace; white-space: pre-wrap; color: #2d1d38; }
.caption { margin-top: 6px; }
.post-footer { padding-top: 8px; border-top: 1px solid #e3dbe8; }
.side-title { font-size: 15px; font-weight: 700; }
.side-list { margin-top: 8px; list-style: none; }
.side-list > * + * { margin-top: 6px; }
.site-footer { padding: 12px 16px; border-top: 1px solid #e3dbe8; }`;

const DIV_HTML = `<div class="site-header">
  <a class="logo" href="#">Frontend-Notizen</a>
  <div class="site-nav">
    <div class="nav-list">
      <div><a href="#">Artikel</a></div>
      <div><a href="#">Themen</a></div>
      <div><a href="#">Über mich</a></div>
    </div>
  </div>
</div>
<div class="layout">
  <div class="post">
    <div class="post-header">
      <div class="title">Container Queries in der Praxis</div>
      <div class="meta">Veröffentlicht am <span class="date">28. November 2026</span></div>
    </div>
    <div>Komponenten sollen auf ihren Platz reagieren, nicht auf das ganze Fenster.</div>
    <div class="subtitle">Die Grundidee</div>
    <div>Ein Element wird zum Container. Seine Kinder fragen dessen Breite ab.</div>
    <div class="fig">
      <div class="code">.card { container-type: inline-size; }</div>
      <div class="caption">Listing 1: Die Karte wird zum Container.</div>
    </div>
    <div class="subtitle">Wann sie sich lohnen</div>
    <div><span class="strong">Wichtig:</span> Ein Container fragt nie sich selbst ab, nur seine Kinder.</div>
    <div class="post-footer">Abgelegt unter CSS</div>
  </div>
  <div class="sidebar">
    <div class="side-title">Ähnliche Artikel</div>
    <div class="side-list">
      <div><a href="#">Grid oder Flexbox?</a></div>
      <div><a href="#">Die Kaskade erklärt</a></div>
    </div>
  </div>
</div>
<div class="site-footer">© 2026 Frontend-Notizen</div>`;

const SEMANTIC_HTML = `<header class="site-header">
  <a class="logo" href="#">Frontend-Notizen</a>
  <nav class="site-nav">
    <ul class="nav-list">
      <li><a href="#">Artikel</a></li>
      <li><a href="#">Themen</a></li>
      <li><a href="#">Über mich</a></li>
    </ul>
  </nav>
</header>
<main class="layout">
  <article class="post">
    <header class="post-header">
      <h1 class="title">Container Queries in der Praxis</h1>
      <p class="meta">Veröffentlicht am <time datetime="2026-11-28">28. November 2026</time></p>
    </header>
    <p>Komponenten sollen auf ihren Platz reagieren, nicht auf das ganze Fenster.</p>
    <h2 class="subtitle">Die Grundidee</h2>
    <p>Ein Element wird zum Container. Seine Kinder fragen dessen Breite ab.</p>
    <figure class="fig">
      <pre class="code">.card { container-type: inline-size; }</pre>
      <figcaption class="caption">Listing 1: Die Karte wird zum Container.</figcaption>
    </figure>
    <h2 class="subtitle">Wann sie sich lohnen</h2>
    <p><strong class="strong">Wichtig:</strong> Ein Container fragt nie sich selbst ab, nur seine Kinder.</p>
    <footer class="post-footer">Abgelegt unter CSS</footer>
  </article>
  <aside class="sidebar">
    <h2 class="side-title">Ähnliche Artikel</h2>
    <ul class="side-list">
      <li><a href="#">Grid oder Flexbox?</a></li>
      <li><a href="#">Die Kaskade erklärt</a></li>
    </ul>
  </aside>
</main>
<footer class="site-footer">© 2026 Frontend-Notizen</footer>`;

/** Elemente, die laut HTML-Standard eine eigene Bedeutung tragen (Auswahl für diese Demo) */
const GENERIC = new Set(['div', 'span']);
const STRUCTURE_TAGS = ['header', 'nav', 'main', 'article', 'section', 'aside', 'footer'];
const SECTIONING = 'article, aside, nav, section, main';

interface TreeLine {
  prefix: string;
  tag: string;
  cls: string;
}

interface Extracted {
  tree: TreeLine[];
  headings: { level: number; text: string }[];
  structure: { tag: string; where: string }[];
  times: { datetime: string; text: string }[];
  figures: { caption: string; content: string }[];
  dateLikeText: string | null;
  height: number;
  width: number;
}

function buildTree(root: Element): TreeLine[] {
  const lines: TreeLine[] = [{ prefix: '', tag: root.localName, cls: '' }];
  const walk = (el: Element, indent: string) => {
    const kids = Array.from(el.children);
    kids.forEach((kid, i) => {
      const last = i === kids.length - 1;
      lines.push({ prefix: `${indent}${last ? '└─ ' : '├─ '}`, tag: kid.localName, cls: kid.classList.length ? `.${Array.from(kid.classList).join('.')}` : '' });
      walk(kid, `${indent}${last ? '   ' : '│  '}`);
    });
  };
  walk(root, '');
  return lines;
}

function extract(doc: Document): Extracted {
  const text = (el: Element | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const headings = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((h) => ({ level: Number(h.localName[1]), text: text(h) }));
  const structure = Array.from(doc.querySelectorAll(STRUCTURE_TAGS.join(', '))).map((el) => {
    const parent = el.parentElement?.closest(SECTIONING);
    return { tag: el.localName, where: parent ? `in <${parent.localName}>` : 'Seitenebene' };
  });
  const times = Array.from(doc.querySelectorAll('time')).map((t) => ({ datetime: t.getAttribute('datetime') ?? text(t), text: text(t) }));
  const figures = Array.from(doc.querySelectorAll('figure')).map((f) => {
    const content = Array.from(f.children).find((c) => c.localName !== 'figcaption');
    return { caption: text(f.querySelector(':scope > figcaption')), content: content ? `<${content.localName}>` : '–' };
  });
  return {
    tree: buildTree(doc.body),
    headings,
    structure,
    times,
    figures,
    dateLikeText: times.length ? null : text(doc.querySelector('.date')) || null,
    height: Math.ceil(doc.documentElement.offsetHeight),
    width: Math.round(doc.documentElement.clientWidth),
  };
}

/** Semantik-Playground: dieselbe Seite als div-Suppe und als semantisches HTML. Gleiche Optik, andere Struktur. */
export default function SemanticsPlayground() {
  const [s, setS] = useState(START);
  const [x, setX] = useState<Extracted | null>(null);
  // Gemessene Seitenhöhe je Variante, um zu zeigen: Optisch ändert sich nichts
  const [sizes, setSizes] = useState<Partial<Record<Variant, { w: number; h: number }>>>({});

  const html = s.variant === 'div' ? DIV_HTML : SEMANTIC_HTML;
  const variant = s.variant;

  const onRender = useCallback(
    (doc: Document) => {
      const data = extract(doc);
      setX(data);
      setSizes((p) => {
        const cur = p[variant];
        return cur && cur.w === data.width && cur.h === data.height ? p : { ...p, [variant]: { w: data.width, h: data.height } };
      });
    },
    [variant],
  );

  const other: Variant = variant === 'div' ? 'semantic' : 'div';
  const mine = sizes[variant];
  const theirs = sizes[other];
  const sameWidth = mine && theirs && mine.w === theirs.w;

  const computed: ComputedValue[] = x
    ? [
        { label: 'Überschriften (h1–h6)', value: String(x.headings.length), hint: 'querySelectorAll("h1, …, h6")' },
        { label: 'Strukturelemente', value: String(x.structure.length), hint: 'header, nav, main, article, section, aside, footer' },
        { label: 'Datum maschinenlesbar', value: x.times.length ? x.times[0].datetime : 'nein', hint: '<time datetime>' },
        { label: 'Abbildung mit Beschriftung', value: x.figures.length ? 'ja' : 'nein', hint: '<figure> + <figcaption>' },
        {
          label: 'Seitenhöhe',
          value: `${x.height}px`,
          hint: sameWidth ? `${variant === 'div' ? 'semantisch' : 'div-Suppe'}: ${theirs!.h}px bei gleicher Breite` : 'schalte um und vergleiche',
        },
      ]
    : [];

  const result =
    variant === 'div' ? (
      <>
        <p>
          Die Seite sieht fertig aus. Im DOM stehen aber nur <code>div</code>, <code>span</code>, <code>a</code> und Text. Ein
          Programm findet <strong>keine Überschrift</strong>, keinen Hauptbereich und kein Datum.
        </p>
        <p>
          Die Bedeutung steckt nur in Klassennamen wie <code>site-header</code> oder <code>title</code>. Für den Browser sind das
          beliebige Wörter ohne festgelegte Bedeutung.
        </p>
      </>
    ) : (
      <>
        <p>
          Gleiches CSS, gleiche Optik. Jetzt kann ein Programm die Seite <strong>ohne Raten</strong> lesen: Es findet{' '}
          {x?.headings.length ?? 0} Überschriften in sinnvoller Reihenfolge, einen Hauptbereich mit einem Artikel, eine Seitenleiste
          und das Datum als <code>{x?.times[0]?.datetime ?? '…'}</code>.
        </p>
        <p>
          Es gibt zwei <code>header</code> und zwei <code>footer</code>: einen für die Seite, einen für den Artikel. Das ist erlaubt.
          Ein <code>footer</code> gehört zum nächsten umgebenden Abschnitt, sonst zum <code>body</code>.
        </p>
      </>
    );

  return (
    <Playground
      title="Gleiche Optik, andere Struktur"
      task={
        <p>
          Schalte zwischen <strong>div-Suppe</strong> und <strong>semantisch</strong> um. Die Vorschau bleibt gleich. Vergleiche den
          DOM-Baum und das, was ein Programm aus der Seite herauslesen kann.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Segmented
            label="Variante"
            value={s.variant}
            options={[
              { value: 'div', label: 'div-Suppe' },
              { value: 'semantic', label: 'semantisch' },
            ]}
            onChange={(v) => setS((p) => ({ ...p, variant: v }))}
          />
          <Toggle
            label="Klassen im DOM-Baum zeigen"
            hint="Klassen helfen Menschen beim Lesen. Für den Browser haben sie keine Bedeutung."
            checked={s.classes}
            onChange={(v) => setS((p) => ({ ...p, classes: v }))}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Blogseite" html={html} css={PAGE_CSS} minHeight={420} onRender={onRender} />}
      aside={x ? <Panels data={x} showClasses={s.classes} /> : null}
      computed={computed}
      result={result}
      code={[
        { lang: 'html', code: html, label: `Aktuelles HTML (${variant === 'div' ? 'div-Suppe' : 'semantisch'})` },
        { lang: 'css', code: PAGE_CSS, label: 'CSS (gleich für beide Varianten)' },
      ]}
      note="Alle Werte liest die Seite live aus dem DOM der Vorschau, mit querySelectorAll und getAttribute. So ähnlich gehen Programme vor, die eine Seite auswerten. Wie ein bestimmter Lesemodus, Crawler oder Screenreader die Seite genau verarbeitet, simuliert die Demo nicht."
    />
  );
}

function Panels({ data, showClasses }: { data: Extracted; showClasses: boolean }) {
  return (
    <div className="sem-panels">
      <div className="sem-panel">
        <h4>DOM-Baum</h4>
        <pre className="sem-tree" tabIndex={0}>
          {data.tree.map((l, i) => (
            <span key={i}>
              <span className="sem-guide">{l.prefix}</span>
              <span className={GENERIC.has(l.tag) ? 'sem-generic' : 'sem-tag'}>{l.tag}</span>
              {showClasses && l.cls && <span className="sem-cls">{l.cls}</span>}
              {'\n'}
            </span>
          ))}
        </pre>
        <p className="sem-legend">
          <b>Fett und farbig:</b> Element mit eigener Bedeutung. Normal und grau: <code>div</code> und <code>span</code>, ohne
          Bedeutung.
        </p>
      </div>

      <div className="sem-panel">
        <h4>Was ein Programm herausliest</h4>
        <div className="sem-group">
          <h5>Überschriften (Outline)</h5>
          {data.headings.length ? (
            <ol className="sem-list">
              {data.headings.map((h, i) => (
                <li key={i} style={{ paddingLeft: `${(h.level - 1) * 14}px` }}>
                  <code>h{h.level}</code> {h.text}
                </li>
              ))}
            </ol>
          ) : (
            <p className="sem-empty">Keine Überschriften gefunden.</p>
          )}
        </div>
        <div className="sem-group">
          <h5>Seitenstruktur</h5>
          {data.structure.length ? (
            <ul className="sem-list">
              {data.structure.map((st, i) => (
                <li key={i}>
                  <code>{st.tag}</code> {st.where}
                </li>
              ))}
            </ul>
          ) : (
            <p className="sem-empty">Keine Strukturelemente. Kopf, Navigation und Hauptinhalt sind nicht erkennbar.</p>
          )}
        </div>
        <div className="sem-group">
          <h5>Datum</h5>
          {data.times.length ? (
            <ul className="sem-list">
              {data.times.map((t, i) => (
                <li key={i}>
                  „{t.text}“ → <code>{t.datetime}</code>
                </li>
              ))}
            </ul>
          ) : (
            <p className="sem-empty">
              Kein <code>time</code>-Element.{data.dateLikeText ? ` Nur Text: „${data.dateLikeText}“.` : ''}
            </p>
          )}
        </div>
        <div className="sem-group">
          <h5>Abbildungen</h5>
          {data.figures.length ? (
            <ul className="sem-list">
              {data.figures.map((f, i) => (
                <li key={i}>
                  <code>figure</code> mit {f.content}, Beschriftung: „{f.caption || '–'}“
                </li>
              ))}
            </ul>
          ) : (
            <p className="sem-empty">Keine Abbildung. Dass der graue Text die Beschriftung des Codes ist, steht nirgends im DOM.</p>
          )}
        </div>
      </div>
    </div>
  );
}
