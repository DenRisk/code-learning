'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { compareSpec, formatSpec, specificity } from './specificity';

// Vier kleine Demos zur Lektion „Scoping-Ansätze“. Gemessen wird mit getComputedStyle in der Vorschau.
// CSS Modules und Angular sind feste Beispielausgaben, kein echter Build. Der Shadow DOM ist echt.

/* ---------- Vorschau als ganzes Dokument ---------- */

interface DocFrameProps {
  title: string;
  css: string;
  /** Inhalt von <main>. Nur fester Code aus dieser Datei, keine Eingaben. */
  html: string;
  minHeight: number;
  /** Einmal pro Dokument, sobald es geladen ist */
  onReady: (doc: Document) => void;
}

/**
 * Nicht LivePreview: Die setzt den Body per innerHTML, und daraus entsteht kein Shadow Root.
 * Hier läuft das ganze Dokument durch den HTML-Parser. sandbox ohne allow-scripts wie dort.
 */
function DocFrame({ title, css, html, minHeight, onReady }: DocFrameProps) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(minHeight);
  const ready = useRef(onReady);
  ready.current = onReady;
  const srcDoc = `<!doctype html><html lang="de"><head><meta charset="utf-8"><style>body{margin:0;padding:12px;font:16px/1.5 system-ui,sans-serif;color:#1e1226}</style><style>${css}</style></head><body><main>${html}</main></body></html>`;

  // Das iframe wird pro Dokument neu eingehängt (key). Es kann schon vor der Hydration geladen sein:
  // deshalb nachfassen, bis der Inhalt da ist.
  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    const fit = () => {
      const d = frame.contentDocument;
      if (d?.querySelector('main')) setHeight(Math.max(minHeight, Math.ceil(d.documentElement.offsetHeight)));
    };
    const start = () => {
      const d = frame.contentDocument;
      if (d?.readyState !== 'complete' || !d.querySelector('main')) return false;
      ready.current(d);
      fit();
      return true;
    };
    let timer: number | undefined;
    if (!start()) {
      let tries = 0;
      timer = window.setInterval(() => {
        if (start() || ++tries > 200) window.clearInterval(timer);
      }, 50);
    }
    const ro = new ResizeObserver(fit);
    ro.observe(frame);
    return () => {
      window.clearInterval(timer);
      ro.disconnect();
    };
  }, [srcDoc, minHeight]);

  return <iframe key={srcDoc} ref={ref} title={title} className="pg-frame" sandbox="allow-same-origin" srcDoc={srcDoc} style={{ height }} />;
}

const yesNo = (v: boolean | undefined) => (v === undefined ? '…' : v ? 'ja' : 'nein');
const BLUE = 'rgb(0, 0, 255)';

/* ---------- 1. Hinein und hinaus bei Angular ---------- */

const PAGE_SELS = ['.title', '.page .title', '#app .title'] as const;
type PageSel = (typeof PAGE_SELS)[number];
const NG_SEL = '.title[_ngcontent-x]';

export function ScopingEmulatedDemo() {
  const [sel, setSel] = useState<PageSel>('.title');
  const [pageLast, setPageLast] = useState(true);
  const [color, setColor] = useState<string | null>(null);

  const comp = `/* Komponente */\n${NG_SEL} { color: blue; }`;
  const page = `/* Seite */\n${sel} { color: red; }`;
  const css = pageLast ? `${comp}\n\n${page}` : `${page}\n\n${comp}`;
  const html = `<main class="page" id="app">
  <app-card _nghost-x>
    <h3 class="title" _ngcontent-x>Titel der Komponente</h3>
  </app-card>
</main>`;
  const pageSpec = specificity(sel);
  const compSpec = specificity(NG_SEL);
  const cmp = compareSpec(pageSpec, compSpec);

  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector('.title');
    if (el && doc.defaultView) setColor(doc.defaultView.getComputedStyle(el).color);
  }, []);

  return (
    <MiniPlayground
      title="Kommt die Seite an den Titel?"
      task="Mach die Regel der Seite stärker. Tausche bei .page .title auch die Reihenfolge."
      onReset={() => {
        setSel('.title');
        setPageLast(true);
      }}
      controls={
        <>
          <Select label="Regel der Seite (rot)" value={sel} options={PAGE_SELS.map((v) => ({ value: v, label: v }))} onChange={setSel} />
          <Toggle label="CSS der Seite lädt zuletzt" checked={pageLast} onChange={setPageLast} />
        </>
      }
      result={
        cmp > 0
          ? 'Die Seite ist stärker, der Titel ist rot. Das Attribut hält sie nicht auf.'
          : cmp < 0
            ? 'Der Titel ist blau. Die Regel der Seite passt zwar, aber das Attribut macht die Komponente stärker.'
            : pageLast
              ? 'Unentschieden, also gewinnt die spätere Regel. Das ist die Seite.'
              : 'Unentschieden, also gewinnt die spätere Regel. Das ist die Komponente.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} label="CSS im Browser (Beispiel, verkürzt)" />
              <MiniCode lang="html" code={html} label="HTML im Browser (Beispiel, verkürzt)" />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Titel einer Angular-Komponente" html={html} css={`h3 { margin: 0; font-size: 20px; }\n${css}`} minHeight={62} onRender={onRender} />
      <Facts
        items={[
          { label: <>Seite: <code>{sel}</code></>, value: formatSpec(pageSpec) },
          { label: <>Komponente: <code>{NG_SEL}</code></>, value: formatSpec(compSpec) },
          { label: 'Farbe des Titels (gemessen)', value: color === null ? '…' : color === BLUE ? 'Blau' : color === 'rgb(255, 0, 0)' ? 'Rot' : color },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Am Host gewinnt die Seite ---------- */

export function ScopingHostDemo() {
  const [pageRule, setPageRule] = useState(true);
  const [important, setImportant] = useState(false);
  const [bg, setBg] = useState<string | null>(null);

  const css = pageRule ? 'demo-card {\n  background: white;\n}' : '/* keine Regel für demo-card */';
  const html = `<demo-card>
  <template shadowrootmode="open">
    <style>
      :host {
        display: block;
        padding: 10px;
        border: 2px solid gray;
        background: yellow${important ? ' !important' : ''};
      }
    </style>
    Karte
  </template>
</demo-card>`;

  const onReady = useCallback((doc: Document) => {
    const el = doc.querySelector('demo-card');
    if (el && doc.defaultView) setBg(doc.defaultView.getComputedStyle(el).backgroundColor);
  }, []);

  return (
    <MiniPlayground
      title="Wer bestimmt den Hintergrund?"
      task="Die Seite will Weiß, die Komponente Gelb. Schalte beides um."
      onReset={() => {
        setPageRule(true);
        setImportant(false);
      }}
      controls={
        <>
          <Toggle label="Seite setzt demo-card auf Weiß" checked={pageRule} onChange={setPageRule} />
          <Toggle label="!important in :host" checked={important} onChange={setImportant} />
        </>
      }
      result={
        important
          ? pageRule
            ? 'Mit !important dreht es sich um: Jetzt gewinnt die Regel von innen.'
            : 'Die Seite sagt nichts. Es gilt das Gelb der Komponente.'
          : pageRule
            ? 'Die Seite gewinnt, obwohl :host spezifischer ist. Die äußere Regel hat Vorrang.'
            : 'Ohne Regel der Seite gilt der Standardwert der Komponente.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} label="CSS der Seite" />
              <MiniCode lang="html" code={html} />
            </>
          ),
        },
      ]}
    >
      <DocFrame title="Vorschau: Karte mit Shadow DOM" css={css} html={html} minHeight={72} onReady={onReady} />
      <Facts
        items={[
          {
            label: 'Hintergrund (gemessen)',
            value: bg === null ? '…' : bg === 'rgb(255, 255, 255)' ? 'Weiß' : bg === 'rgb(255, 255, 0)' ? 'Gelb' : bg,
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Wie entsteht der Shadow Root? ---------- */

type Insert = 'parser' | 'innerHTML' | 'setHTMLUnsafe';
const INSERT_HTML = `<demo-card>
  <template shadowrootmode="open">
    <p>Inhalt der Karte</p>
  </template>
</demo-card>`;
const INSERT_WHY: Record<Insert, string> = {
  parser: 'Beim Lesen der Seite macht der Browser aus dem template einen Shadow Root.',
  innerHTML: 'Die Karte ist leer. Es gibt keinen Shadow Root, nur ein normales template.',
  setHTMLUnsafe: 'Diese Methode erzeugt den Shadow Root, anders als innerHTML.',
};

export function ScopingInsertDemo() {
  const [insert, setInsert] = useState<Insert>('parser');
  const [m, setM] = useState<{ root: boolean; template: boolean; missing: boolean } | null>(null);
  const css = 'demo-card { display: block; min-height: 40px; padding: 0 10px; border: 2px dashed #8a7d92; }';
  const html = insert === 'parser' ? INSERT_HTML : `<div id="mount" data-insert="${insert}"></div>`;

  const onReady = useCallback((doc: Document) => {
    let missing = false;
    const mount = doc.getElementById('mount') as (HTMLElement & { setHTMLUnsafe?: (s: string) => void }) | null;
    if (mount && !mount.firstElementChild) {
      if (mount.dataset.insert === 'innerHTML') mount.innerHTML = INSERT_HTML;
      else if (typeof mount.setHTMLUnsafe === 'function') mount.setHTMLUnsafe(INSERT_HTML);
      else missing = true;
    }
    const host = doc.querySelector('demo-card');
    setM({ root: !!host?.shadowRoot, template: !!host?.querySelector('template'), missing });
  }, []);

  return (
    <MiniPlayground
      title="Wann entsteht ein Shadow Root?"
      task="Füg dasselbe HTML auf drei Wegen ein."
      onReset={() => setInsert('parser')}
      controls={
        <Segmented
          label="Eingefügt durch"
          value={insert}
          options={[
            { value: 'parser', label: 'HTML-Seite' },
            { value: 'innerHTML', label: 'innerHTML' },
            { value: 'setHTMLUnsafe', label: 'setHTMLUnsafe()' },
          ]}
          onChange={setInsert}
        />
      }
      result={m?.missing ? 'Dein Browser kennt setHTMLUnsafe() nicht. Es wurde nichts eingefügt.' : INSERT_WHY[insert]}
      details={[{ label: 'Code', content: <MiniCode lang="html" code={INSERT_HTML} label="Eingefügtes HTML" /> }]}
    >
      <DocFrame title="Vorschau: eingefügte Karte" css={css} html={html} minHeight={84} onReady={onReady} />
      <Facts
        items={[
          { label: 'Shadow Root vorhanden', value: yesNo(m?.root) },
          { label: <><code>&lt;template&gt;</code> noch im DOM</>, value: yesNo(m?.template) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Alle Ansätze im Vergleich ---------- */

type Mode = 'global' | 'bem' | 'modules' | 'emulated' | 'shadow' | 'scope';

const MODES: Record<Mode, { label: string; why: ReactNode; css: string; html: string; sample?: boolean }> = {
  global: {
    label: 'gar keine Grenze',
    why: 'Die Regel der Karte trifft auch die Seite: Beide Titel sind blau.',
    css: '.title { color: blue; }',
    html: '<div class="card">\n  <h3 class="title">Titel der Karte</h3>\n</div>',
  },
  bem: {
    label: 'BEM',
    why: 'Die Namen sind verschieden. Ein h3 der Seite trifft den Titel trotzdem.',
    css: '.card__title { color: blue; }',
    html: '<div class="card">\n  <h3 class="card__title">Titel der Karte</h3>\n</div>',
  },
  modules: {
    label: 'CSS Modules (Beispielausgabe)',
    why: 'Der Build hat .title umbenannt. Einen Typselektor wie h3 kann er nicht umbenennen.',
    css: '.x7Kq2a_title { color: blue; }',
    html: '<div class="x7Kq2a_card">\n  <h3 class="x7Kq2a_title">Titel der Karte</h3>\n</div>',
    sample: true,
  },
  emulated: {
    label: 'Angular Emulated (Beispielausgabe)',
    why: 'Hinein offen: Der Titel wird kursiv. Blau bleibt er, weil das Attribut die Regel der Karte stärker macht.',
    css: '.title[_ngcontent-x] { color: blue; }',
    html: '<app-card _nghost-x>\n  <h3 class="title" _ngcontent-x>Titel der Karte</h3>\n</app-card>',
    sample: true,
  },
  shadow: {
    label: 'Shadow DOM',
    why: 'Keine Regel der Seite trifft den Titel. Nur die Schrift wird vererbt.',
    css: '',
    html: '<demo-card>\n  <template shadowrootmode="open">\n    <style>\n      .title { color: blue; }\n    </style>\n    <h3 class="title">Titel der Karte</h3>\n  </template>\n</demo-card>',
  },
  scope: {
    label: '@scope',
    why: 'Die Regel der Karte bleibt in der Karte. Die Regeln der Seite kommen weiter hinein.',
    css: '@scope (.card) {\n  .title { color: blue; }\n}',
    html: '<div class="card">\n  <h3 class="title">Titel der Karte</h3>\n</div>',
  },
};

const PAGE_CSS = `body { font-family: Georgia, serif; }
h3 { text-transform: uppercase; }
.title { color: red; font-style: italic; }`;
const COMPARE_VISUAL = `main > :last-child { display: block; padding: 0 12px; border: 2px dashed #8a7d92; border-radius: 8px; }
h3 { margin: 8px 0; font-size: 17px; }`;

export function ScopingCompareDemo() {
  const [mode, setMode] = useState<Mode>('global');
  const [m, setM] = useState<{ title: boolean; h3: boolean; font: boolean; leak: boolean } | null>(null);
  const d = MODES[mode];

  const onReady = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const page = doc.querySelector('main > h3');
    const box = doc.querySelector('main > :last-child');
    const title = (box?.shadowRoot ?? box)?.querySelector('h3');
    if (!win || !page || !title) return;
    const s = win.getComputedStyle(title);
    setM({
      title: s.fontStyle === 'italic',
      h3: s.textTransform === 'uppercase',
      font: /georgia/i.test(s.fontFamily),
      leak: win.getComputedStyle(page).color === BLUE,
    });
  }, []);

  return (
    <MiniPlayground
      title="Was lässt welcher Ansatz durch?"
      task="Die Seite macht .title rot und kursiv, h3 zu Großbuchstaben. Die Karte will nur Blau."
      onReset={() => setMode('global')}
      controls={
        <Select
          label="Grenze um die Karte"
          value={mode}
          options={(Object.keys(MODES) as Mode[]).map((v) => ({ value: v, label: MODES[v].label }))}
          onChange={setMode}
        />
      }
      result={d.why}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={PAGE_CSS} label="CSS der Seite" />
              {d.css && <MiniCode lang="css" code={d.css} label="CSS der Karte im Browser" />}
              <MiniCode lang="html" code={d.html} label="HTML der Karte im Browser" />
              {d.sample && <p>Ein festes Beispiel, verkürzt. Die echten Namen erzeugt das Werkzeug beim Build.</p>}
            </>
          ),
        },
      ]}
    >
      <DocFrame
        title="Vorschau: Seite mit einer Karte"
        css={`${COMPARE_VISUAL}\n${PAGE_CSS}\n${d.css}`}
        html={`<h3 class="title">Titel der Seite</h3>${d.html}`}
        minHeight={120}
        onReady={onReady}
      />
      <Facts
        items={[
          { label: <>Hinein: <code>.title</code> der Seite</>, value: yesNo(m?.title) },
          { label: <>Hinein: <code>h3</code> der Seite</>, value: yesNo(m?.h3) },
          { label: 'Vererbung: Schrift der Seite', value: yesNo(m?.font) },
          { label: 'Hinaus: Karte färbt die Seite', value: yesNo(m?.leak) },
        ]}
      />
    </MiniPlayground>
  );
}
