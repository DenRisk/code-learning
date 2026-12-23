'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/seitenstruktur.css';

// Vier kleine Demos zur Lektion „Seitenstruktur“. JavaScript kann den Accessibility Tree nicht lesen.
// Die Rollen leitet diese Datei deshalb selbst aus dem DOM ab, nach den Tabellen aus HTML-AAM und MDN.

/** Vorfahren, in denen header, footer und (ohne Namen) aside keine Landmarks sind */
const SCOPE = 'article, aside, main, nav, section';

/** Zugänglicher Name für Container-Elemente: aria-labelledby, aria-label, zuletzt title */
function accName(el: Element): string {
  const ids = el.getAttribute('aria-labelledby')?.trim();
  if (ids) {
    const name = ids
      .split(/\s+/)
      .map((id) => (el.ownerDocument.getElementById(id)?.textContent ?? '').trim())
      .join(' ')
      .trim();
    if (name) return name;
  }
  return el.getAttribute('aria-label')?.trim() || el.getAttribute('title')?.trim() || '';
}

const scopeOf = (el: Element) => el.parentElement?.closest(SCOPE)?.localName ?? '';

// Gleiche Farben wie im Bild der Lektion: blau und durchgezogen = Landmark, weiß und gestrichelt = keins.
const LANDMARK = 'border: 2px solid #4f8fcf; background: #e3f0ff;';
function previewCss(tags: string[], landmarks: string[]): string {
  return `* { box-sizing: border-box; margin: 0; }
body { padding: 4px 10px; font-size: 14px; line-height: 1.4; }
[hidden] { display: none !important; }
${tags.join(', ')} {
  display: block; margin: 6px 0; padding: 4px 8px;
  border: 2px dashed #8a7a93; border-radius: 8px; background: #fff;
}
${tags.map((t) => `${t}::before { content: "<${t}> "; }`).join('\n')}
${tags.map((t) => `${t}::before`).join(', ')} { font: 700 12px/1.4 ui-monospace, Consolas, monospace; }
${landmarks.length ? `${landmarks.join(', ')} { ${LANDMARK} }` : ''}`;
}

const LEGEND = (
  <p className="ss-legend">
    <span className="ss-key is-lm" /> Landmark <span className="ss-key" /> kein Landmark
  </p>
);

const ROLE_NOTE = (
  <p>Die Rolle ist aus dem DOM der Vorschau abgeleitet, nach der Tabelle oben. Den Accessibility Tree selbst zeigen dir die DevTools.</p>
);

/* ---------- 1. header: Der Ort entscheidet ---------- */

type HeaderPos = 'body' | 'shell' | 'main' | 'article' | 'twice';
const HEADER_OPTIONS = [
  { value: 'body' as const, label: 'direkt im body' },
  { value: 'shell' as const, label: 'in <app-shell>' },
  { value: 'main' as const, label: 'in <main>' },
  { value: 'article' as const, label: 'in <article>' },
  { value: 'twice' as const, label: 'zweimal im body' },
];

const HEADER_HTML: Record<HeaderPos, string> = {
  body: `<header>Kopf</header>
<main>
  <article>Beitrag</article>
</main>`,
  shell: `<app-shell>
  <header>Kopf</header>
  <main>
    <article>Beitrag</article>
  </main>
</app-shell>`,
  main: `<main>
  <header>Kopf</header>
  <article>Beitrag</article>
</main>`,
  article: `<main>
  <article>
    <header>Kopf</header>
    Beitrag
  </article>
</main>`,
  twice: `<header>Kopf</header>
<header>Kopf des Bereichs</header>
<main>
  <article>Beitrag</article>
</main>`,
};

const HEADER_RESULT: Record<HeaderPos, ReactNode> = {
  body: (
    <>
      Der <code>header</code> gilt für die ganze Seite. Er ist das Landmark <code>banner</code>.
    </>
  ),
  shell: (
    <>
      Ein Host-Element dazwischen ändert nichts. Ein <code>div</code> auch nicht.
    </>
  ),
  main: (
    <>
      In <code>main</code> ist er nur noch dessen Einleitung. Die Seite hat kein <code>banner</code> mehr.
    </>
  ),
  article: (
    <>
      Er leitet nur den Artikel ein. Das ist richtig so, wenn er zum Artikel gehört.
    </>
  ),
  twice: (
    <>
      Beide werden <code>banner</code>. Eine Seite soll aber höchstens eins haben.
    </>
  ),
};

export function SeitenstrukturHeaderDemo() {
  const [pos, setPos] = useState<HeaderPos>('body');
  const [scopes, setScopes] = useState<string[] | null>(null);
  const html = HEADER_HTML[pos];
  const onRender = useCallback((doc: Document) => setScopes(Array.from(doc.querySelectorAll('header'), scopeOf)), []);
  const banners = scopes?.filter((s) => !s).length ?? 0;
  const css = previewCss(['header', 'main', 'article', 'app-shell'], banners ? ['header', 'main'] : ['main']);

  return (
    <MiniPlayground
      title="Wann ist header ein banner?"
      task="Verschiebe den header. Wo verliert er sein Landmark?"
      onReset={() => setPos('body')}
      controls={<Select label="header steht" value={pos} options={HEADER_OPTIONS} onChange={setPos} />}
      result={HEADER_RESULT[pos]}
      details={[
        { label: 'Code', content: <MiniCode lang="html" code={html} /> },
        { label: 'Woher die Rolle kommt', content: ROLE_NOTE },
      ]}
    >
      <LivePreview title="Vorschau: Verschachtelung mit header" html={html} css={css} minHeight={130} onRender={onRender} />
      {LEGEND}
      <Facts
        items={[
          { label: 'Rolle des header', value: scopes ? (banners ? 'banner' : 'sectionheader') : '…' },
          { label: 'banner auf der Seite', value: scopes ? banners : '…', tone: scopes ? (banners === 1 ? 'good' : 'bad') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. section: Der Name entscheidet ---------- */

type SectionName = 'none' | 'labelledby' | 'broken' | 'label' | 'title';
const SECTION_OPTIONS = [
  { value: 'none' as const, label: 'nichts, nur die Überschrift' },
  { value: 'labelledby' as const, label: 'aria-labelledby' },
  { value: 'broken' as const, label: 'aria-labelledby mit Tippfehler' },
  { value: 'label' as const, label: 'aria-label' },
  { value: 'title' as const, label: 'title' },
];
const SECTION_OPEN: Record<SectionName, string> = {
  none: '<section>',
  labelledby: '<section aria-labelledby="tests">',
  broken: '<section aria-labelledby="test">',
  label: '<section aria-label="Bewertungen">',
  title: '<section title="Bewertungen">',
};
const SECTION_RESULT: Record<SectionName, ReactNode> = {
  none: 'Die Überschrift steht zwar darin, ist aber noch kein Name.',
  labelledby: 'Die Überschrift ist jetzt auch der Name. Das ist die verbreitete Lösung.',
  broken: (
    <>
      Die id <code>test</code> gibt es nicht. Ohne gültige id kein Name, und niemand warnt dich.
    </>
  ),
  label: 'Funktioniert auch. Diesen Namen sieht man aber nicht auf der Seite.',
  title: (
    <>
      <code>title</code> zählt als letzte Möglichkeit, wenn sonst nichts einen Namen liefert.
    </>
  ),
};

export function SeitenstrukturSectionDemo() {
  const [mode, setMode] = useState<SectionName>('none');
  const [name, setName] = useState<string | null>(null);
  const html = `${SECTION_OPEN[mode]}
  <h2 id="tests">Bewertungen</h2>
  <p>Sitzt gut.</p>
</section>`;

  useEffect(() => {
    const section = new DOMParser().parseFromString(html, 'text/html').querySelector('section');
    setName(section && accName(section));
  }, [html]);

  return (
    <MiniPlayground
      title="Wann ist section eine region?"
      task="Gib der section einen Namen. Welche Wege funktionieren?"
      onReset={() => setMode('none')}
      controls={<Select label="Name der section" value={mode} options={SECTION_OPTIONS} onChange={setMode} />}
      result={SECTION_RESULT[mode]}
      details={[
        {
          label: 'Woher Name und Rolle kommen',
          content: (
            <p>
              Beides ist aus dem HTML abgeleitet, nach den Regeln aus diesem Abschnitt. Was der Browser berechnet, zeigen dir die
              DevTools.
            </p>
          ),
        },
      ]}
    >
      <MiniCode lang="html" code={html} />
      <Facts
        items={[
          { label: 'Name', value: name === null ? '…' : name || 'keiner' },
          {
            label: 'Rolle',
            value: name === null ? '…' : name ? 'region (Landmark)' : 'generic (kein Landmark)',
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. aside: Ort und Name ---------- */

type AsidePos = 'body' | 'main' | 'article';
const ASIDE_OPTIONS = [
  { value: 'body' as const, label: 'im body' },
  { value: 'main' as const, label: 'in main' },
  { value: 'article' as const, label: 'in article' },
];

function asideHtml(pos: AsidePos, named: boolean): string {
  const aside = `<aside${named ? ' aria-label="Siehe auch"' : ''}>Media Queries</aside>`;
  if (pos === 'body') return `<main>\n  <article>Beitrag</article>\n</main>\n${aside}`;
  if (pos === 'main') return `<main>\n  <article>Beitrag</article>\n  ${aside}\n</main>`;
  return `<main>\n  <article>\n    Beitrag\n    ${aside}\n  </article>\n</main>`;
}

export function SeitenstrukturAsideDemo() {
  const [pos, setPos] = useState<AsidePos>('body');
  const [named, setNamed] = useState(false);
  const [m, setM] = useState<{ scope: string; name: string } | null>(null);
  const html = asideHtml(pos, named);
  const onRender = useCallback((doc: Document) => {
    const aside = doc.querySelector('aside');
    if (aside) setM({ scope: scopeOf(aside), name: accName(aside) });
  }, []);
  const landmark = m ? !m.scope || m.scope === 'main' || m.name !== '' : true;
  const css = previewCss(['main', 'article', 'aside'], landmark ? ['main', 'aside'] : ['main']);

  return (
    <MiniPlayground
      title="Wann ist aside ein Landmark?"
      task="Finde die eine Kombination, bei der aside kein Landmark ist."
      onReset={() => {
        setPos('body');
        setNamed(false);
      }}
      controls={
        <>
          <Segmented label="aside steht" value={pos} options={ASIDE_OPTIONS} onChange={setPos} />
          <Toggle label="aria-label am aside" checked={named} onChange={setNamed} />
        </>
      }
      result={
        pos !== 'article' ? (
          <>An dieser Stelle ist es immer ein Landmark, mit und ohne Namen.</>
        ) : named ? (
          <>
            Mit Namen ist es auch im <code>article</code> ein Landmark.
          </>
        ) : (
          <>
            Gefunden: Im <code>article</code> und ohne Namen. Für eine Randnotiz ist das normal.
          </>
        )
      }
      details={[
        { label: 'Code', content: <MiniCode lang="html" code={html} /> },
        { label: 'Woher die Rolle kommt', content: ROLE_NOTE },
      ]}
    >
      <LivePreview title="Vorschau: Verschachtelung mit aside" html={html} css={css} minHeight={130} onRender={onRender} />
      {LEGEND}
      <Facts items={[{ label: 'Rolle des aside', value: m ? (landmark ? 'complementary' : 'generic') : '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 4. main: Anzahl und Ort ---------- */

type MainMode = 'one' | 'two' | 'hidden' | 'section' | 'none';
const MAIN_OPTIONS = [
  { value: 'one' as const, label: 'ein main' },
  { value: 'two' as const, label: 'zwei main, beide sichtbar' },
  { value: 'hidden' as const, label: 'zwei main, eins mit hidden' },
  { value: 'section' as const, label: 'main in einer section' },
  { value: 'none' as const, label: 'kein main, nur ein div' },
];
const MAIN_HTML: Record<MainMode, string> = {
  one: '<main>Startseite</main>',
  two: '<main>Startseite</main>\n<main>Archiv</main>',
  hidden: '<main>Startseite</main>\n<main hidden>Archiv</main>',
  section: '<section>\n  <main>Startseite</main>\n</section>',
  none: '<div>Startseite</div>',
};
const MAIN_RESULT: Record<MainMode, ReactNode> = {
  one: 'So soll es sein: ein main, direkt im body.',
  two: 'Nicht erlaubt. Die Vorschau sieht trotzdem normal aus.',
  hidden: (
    <>
      Erlaubt. Das zweite <code>main</code> zählt nicht mit, solange es <code>hidden</code> hat.
    </>
  ),
  section: (
    <>
      Nicht erlaubt. Nimm ein <code>div</code> als Hülle statt der <code>section</code>.
    </>
  ),
  none: (
    <>
      Die Regeln sind nicht verletzt, aber das Landmark <code>main</code> fehlt. Empfohlen ist genau eins.
    </>
  ),
};

interface MainState {
  visible: number;
  badParent: string;
  hiddenDisplay: string;
}

/** Vorfahren von main dürfen nur html, body, div, form ohne Namen und autonome Custom Elements sein. */
function badParentOf(main: Element | null): string {
  for (let cur = main?.parentElement; cur; cur = cur.parentElement) {
    const t = cur.localName;
    if (['html', 'body', 'div'].includes(t) || t.includes('-') || (t === 'form' && !accName(cur))) continue;
    return t;
  }
  return '';
}

export function SeitenstrukturMainDemo() {
  const [mode, setMode] = useState<MainMode>('one');
  const [m, setM] = useState<MainState | null>(null);
  const html = MAIN_HTML[mode];
  const onRender = useCallback((doc: Document) => {
    const hidden = doc.querySelector('main[hidden]');
    setM({
      visible: doc.querySelectorAll('main:not([hidden])').length,
      badParent: badParentOf(doc.querySelector('main')),
      hiddenDisplay: hidden ? (doc.defaultView?.getComputedStyle(hidden).display ?? '') : '',
    });
  }, []);
  const css = previewCss(['main', 'section', 'div'], ['main']);

  return (
    <MiniPlayground
      title="Ist dieses main erlaubt?"
      task="Rate vorher: Welche zwei Varianten brechen eine Regel?"
      onReset={() => setMode('one')}
      controls={<Select label="Variante" value={mode} options={MAIN_OPTIONS} onChange={setMode} />}
      result={MAIN_RESULT[mode]}
      details={[{ label: 'Code', content: <MiniCode lang="html" code={html} /> }]}
    >
      <LivePreview title="Vorschau: Seite mit main" html={html} css={css} minHeight={90} onRender={onRender} />
      {LEGEND}
      <Facts
        items={[
          { label: 'main ohne hidden', value: m?.visible ?? '…', tone: m ? (m.visible === 1 ? 'good' : 'bad') : undefined },
          {
            label: 'Ort erlaubt',
            value: !m ? '…' : m.visible === 0 ? 'kein main da' : m.badParent ? `nein, in ${m.badParent}` : 'ja',
            tone: m && m.visible > 0 ? (m.badParent ? 'bad' : 'good') : undefined,
          },
          ...(m?.hiddenDisplay ? [{ label: 'display des zweiten main', value: m.hiddenDisplay }] : []),
        ]}
      />
    </MiniPlayground>
  );
}
