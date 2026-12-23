'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { getRole } from '@/lib/a11y';
import { canFocus, commandFallback, describeFocus, DIALOG_BASE_CSS, keepOuterFocus, watchOpen, type El } from './dialogFrame';
import '../../../../styles/demos/native-statt-js.css';

// Vier kleine Demos zur Lektion „Native Elemente statt eigener JavaScript-Lösungen“.
// Im iframe läuft kein Skript. Die nativen Varianten funktionieren dort trotzdem.
// Das Verhalten der Nachbauten (Klick, aria-expanded, Tasten) führt die Lern-Seite von außen aus:
// fester Code auf festen Elementen, keine Eingaben.

const yesNo = (b: boolean) => (b ? 'ja' : 'nein');

/* ---------- 1. Nachbau in Stufen ---------- */

type Level = '0' | '1' | '2' | '3';
const LEVELS = [
  { value: '0' as const, label: 'div' },
  { value: '1' as const, label: '+ Klick' },
  { value: '2' as const, label: '+ ARIA' },
  { value: '3' as const, label: '+ Tasten' },
];

const LEVEL_RESULT: Record<Level, ReactNode> = {
  '0': 'Der Nachbau sieht fast gleich aus. Ohne Skript tut er nichts.',
  '1': 'Mit der Maus klappt es. Tab überspringt den Nachbau, und die Rolle fehlt.',
  '2': 'Tab und Rolle stimmen. Enter tut nichts, denn ARIA ändert kein Verhalten.',
  '3': 'Jetzt hält der Nachbau mit. Den Code dafür schreibst und testest du selbst.',
};

const levelHtml = (l: Level) => `<details>
  <summary>Versand (nativ)</summary>
  <p>Ab 50 Euro kostenlos.</p>
</details>

<div class="head"${l >= '2' ? '\n  role="button" tabindex="0"\n  aria-expanded="false"' : ''}>Versand (Nachbau)</div>
<div class="panel" hidden>
  <p>Ab 50 Euro kostenlos.</p>
</div>`;

const LEVEL_CSS = `body {
  padding: 6px 12px;
}

summary, .head {
  margin-top: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  background: #f3eef7;
  cursor: pointer;
}

.head::before {
  content: "▸ ";
}

.head.open::before {
  content: "▾ ";
}

:focus-visible {
  outline: 3px solid #c21366;
}

p {
  margin: 4px 10px;
}`;

function levelJs(l: Level): string {
  if (l === '0') return '// kein Skript';
  const L = ['function toggle() {', '  panel.hidden = !panel.hidden;', "  head.classList.toggle('open');"];
  if (l >= '2') L.push('  head.setAttribute(', "    'aria-expanded',", '    String(!panel.hidden)', '  );');
  L.push('}', "head.addEventListener('click', toggle);");
  if (l === '3')
    L.push(
      "head.addEventListener('keydown', (e) => {",
      "  if (e.key === 'Enter' || e.key === ' ') {",
      '    // Leertaste würde sonst scrollen',
      '    e.preventDefault();',
      '    toggle();',
      '  }',
      '});',
    );
  return L.join('\n');
}

interface Side {
  click: boolean;
  tab: boolean;
  role: string;
}

export function NativeLevelsDemo() {
  const [level, setLevel] = useState<Level>('1');
  const [m, setM] = useState<{ nat: Side; fake: Side } | null>(null);
  /** Von dir gedrückte Tasten. Bis dahin steht das übliche Verhalten da. */
  const [keys, setKeys] = useState<{ nat?: boolean; fake?: boolean }>({});
  const levelRef = useRef(level);
  levelRef.current = level;
  const hooked = useRef(new WeakSet<Document>());
  const html = levelHtml(level);

  const onRender = useCallback((doc: Document) => {
    const isOpen = (side: 'nat' | 'fake') => (side === 'nat' ? Boolean((doc.querySelector('details') as El)?.open) : !(doc.querySelector('.panel') as El)?.hidden);
    if (!hooked.current.has(doc)) {
      hooked.current.add(doc);
      const toggle = () => {
        const head: El = doc.querySelector('.head');
        const panel: El = doc.querySelector('.panel');
        panel.hidden = !panel.hidden;
        head.classList.toggle('open', !panel.hidden);
        if (levelRef.current >= '2') head.setAttribute('aria-expanded', String(!panel.hidden));
      };
      doc.addEventListener('click', (e) => {
        if (levelRef.current >= '1' && (e.target as El)?.closest?.('.head')) toggle();
      });
      let pending: { side: 'nat' | 'fake'; before: boolean } | null = null;
      doc.addEventListener(
        'keydown',
        (e) => {
          const t = e.target as El;
          if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
          const side = t?.localName === 'summary' ? 'nat' : t?.closest?.('.head') ? 'fake' : null;
          if (!side) return;
          pending = { side, before: isOpen(side) };
          if (side === 'nat') return;
          e.preventDefault(); // Leertaste würde sonst scrollen
          if (levelRef.current === '3') toggle();
        },
        true,
      );
      doc.addEventListener(
        'keyup',
        () => {
          const p = pending;
          pending = null;
          // Kurz warten: Bei der Leertaste klappt summary erst nach keyup um
          if (p) window.setTimeout(() => setKeys((k) => ({ ...k, [p.side]: isOpen(p.side) !== p.before })), 80);
        },
        true,
      );
    }
    /** Echtes click(), danach zurück */
    const probe = (side: 'nat' | 'fake'): Side => {
      const el: El = doc.querySelector(side === 'nat' ? 'summary' : '.head');
      const before = isOpen(side);
      el.click();
      const click = isOpen(side) !== before;
      if (click) el.click();
      return { click, tab: el.tabIndex >= 0, role: side === 'nat' ? 'button' : getRole(el) };
    };
    setM({ nat: probe('nat'), fake: probe('fake') });
  }, []);

  const choose = (l: Level) => {
    setLevel(l);
    setKeys({});
  };

  const cell = (v?: boolean) => <td data-ok={v}>{v === undefined ? '…' : yesNo(v)}</td>;
  return (
    <MiniPlayground
      title="Was fehlt dem Nachbau?"
      task="Schalte eine Stufe nach der anderen dazu."
      onReset={() => choose('1')}
      controls={<Segmented label="Stufe des Nachbaus" value={level} options={LEVELS} onChange={choose} />}
      result={LEVEL_RESULT[level]}
      details={[
        { label: 'Skript', content: <MiniCode lang="text" label="Skript des Nachbaus" code={levelJs(level)} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={html} /> },
        {
          label: 'Messung',
          content: (
            <p>
              Die Demo ruft <code>click()</code> auf und liest <code>tabIndex</code>. Die Rolle ist vereinfacht berechnet, bei{' '}
              <code>summary</code> so, wie Browser sie üblicherweise melden. Bei Enter steht das übliche Verhalten, bis du die Taste selbst in der
              Vorschau drückst.
            </p>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: details und Nachbau aus div" html={html} css={LEVEL_CSS} minHeight={160} onRender={onRender} />
      <table className="nsj-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Prüfung</span>
            </th>
            <th scope="col">nativ</th>
            <th scope="col">Nachbau</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Klick klappt um</th>
            {cell(m?.nat.click)}
            {cell(m?.fake.click)}
          </tr>
          <tr>
            <th scope="row">Tab erreicht es</th>
            {cell(m?.nat.tab)}
            {cell(m?.fake.tab)}
          </tr>
          <tr>
            <th scope="row">Rolle „button“</th>
            {cell(m ? m.nat.role === 'button' : undefined)}
            {cell(m ? m.fake.role === 'button' : undefined)}
          </tr>
          <tr>
            <th scope="row">Enter klappt um</th>
            {cell(keys.nat ?? true)}
            {cell(keys.fake ?? level === '3')}
          </tr>
        </tbody>
      </table>
    </MiniPlayground>
  );
}

/* ---------- 2. details mit name ---------- */

const groupHtml = (name: boolean) => {
  const n = name ? ' name="faq"' : '';
  return `<details${n} open>
  <summary>Versandkosten</summary>
  <p>Ab 50 Euro kostenlos.</p>
</details>
<details${n}>
  <summary>Rückgabe</summary>
  <p>30 Tage Rückgabefrist.</p>
</details>`;
};

const GROUP_CSS = `summary {
  margin-top: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  background: #f3eef7;
  cursor: pointer;
}

:focus-visible {
  outline: 3px solid #c21366;
}

p {
  margin: 4px 10px;
}`;

export function DetailsNameDemo() {
  const [name, setName] = useState(true);
  const [run, setRun] = useState(0);
  const [m, setM] = useState<{ open: number; hidden: string } | null>(null);
  const html = groupHtml(name);

  const onRender = useCallback((doc: Document) => {
    const read = () => {
      const all: El[] = Array.from(doc.querySelectorAll('details'));
      const closed = all.find((d) => !d.open);
      let hidden = 'alles offen';
      if (closed) hidden = doc.defaultView?.getComputedStyle(closed, '::details-content').contentVisibility || 'nicht messbar';
      setM({ open: all.filter((d) => d.open).length, hidden });
    };
    doc.querySelectorAll('details').forEach((d) => watchOpen(d, read));
    read();
  }, []);

  return (
    <MiniPlayground
      title="Eins auf, das andere zu"
      task="Öffne „Rückgabe“. Schalte dann name aus und öffne beide."
      onReset={() => {
        setName(true);
        setRun((r) => r + 1);
      }}
      controls={<Toggle label='Beide haben name="faq"' checked={name} onChange={setName} />}
      result={
        name
          ? 'Mit gleichem name schließt der Browser den anderen Eintrag, ganz ohne Skript.'
          : 'Ohne name sind die Einträge unabhängig. Du kannst beide Antworten vergleichen.'
      }
      details={[
        { label: 'Code', content: <MiniCode lang="html" code={html} /> },
        {
          label: 'Suche testen',
          content: (
            <p>
              Klapp „Rückgabe“ zu und such mit <kbd>Strg</kbd>+<kbd>F</kbd> nach „Rückgabefrist“. Neuere Browser klappen den Eintrag auf. Der
              zugeklappte Inhalt hat <code>content-visibility: {m?.hidden ?? '…'}</code> und bleibt so für die Suche auffindbar.
            </p>
          ),
        },
      ]}
    >
      <LivePreview key={run} title="Vorschau: zwei Einträge zum Aufklappen" html={html} css={GROUP_CSS} minHeight={180} onRender={onRender} />
      <Facts items={[{ label: 'Offene Einträge (gemessen)', value: m?.open ?? '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Popover gegen overflow: hidden ---------- */

type Hint = 'popover' | 'div';
const HINT_OPTIONS = [
  { value: 'div' as const, label: 'div' },
  { value: 'popover' as const, label: 'popover' },
];

const hintHtml = (h: Hint) =>
  h === 'popover'
    ? `<div class="karte">
  <button type="button"
    popovertarget="tipp">Hilfe</button>
  <div id="tipp" popover>
    Pflichtfelder haben ein Sternchen.
  </div>
</div>`
    : `<div class="karte">
  <button type="button">Hilfe</button>
  <div id="tipp" hidden>
    Pflichtfelder haben ein Sternchen.
  </div>
</div>`;

const hintCss = (h: Hint, clip: boolean) => `.karte {
  position: relative;
  height: 40px;
  padding: 10px;
  border: 2px dashed #7a5aa6;${clip ? '\n  overflow: hidden;' : ''}
}

#tipp {
  width: 170px;
  padding: 6px 10px;
  border: 1px solid #5b4a63;
  border-radius: 8px;
  background: #fff3c4;
  color: #1e1226;${
    h === 'div'
      ? `
  position: absolute;
  top: 46px;
  left: 10px;
  z-index: 9999;`
      : ''
  }
}${
  h === 'popover'
    ? `

/* an den Button andocken */
@supports (position-area: bottom) {
  #tipp {
    inset: auto;
    margin: 4px 0 0;
    position-area: bottom span-right;
  }
}`
    : ''
}`;
const HINT_BASE = `button {
  font: inherit;
  padding: 3px 12px;
}

`;

interface HintState {
  open: boolean;
  clipped: boolean | null;
  /** Blieb der Hinweis bei einem Tipp daneben offen? null: noch nicht probiert */
  outside: boolean | null;
}

export function PopoverClipDemo() {
  const [kind, setKind] = useState<Hint>('div');
  const [clip, setClip] = useState(true);
  const [s, setS] = useState<HintState>({ open: false, clipped: null, outside: null });
  const hooked = useRef(new WeakSet<Document>());
  /** Soll der Nachbau offen sein? Beim Umschalten von overflow setzt die Vorschau ihr HTML zurück. */
  const fakeOpen = useRef(false);
  const html = hintHtml(kind);
  const css = hintCss(kind, clip);

  const onRender = useCallback((doc: Document) => {
    const tip = (): El => doc.getElementById('tipp');
    const isOpen = () => {
      const t = tip();
      return t.hasAttribute('popover') ? t.matches(':popover-open') : !t.hidden;
    };
    /** Trifft ein Punkt im unteren Teil des Hinweises wirklich den Hinweis? */
    const measure = () => {
      const open = isOpen();
      let clipped: boolean | null = null;
      if (open) {
        const r = tip().getBoundingClientRect();
        const hit = doc.elementFromPoint(r.left + 14, r.bottom - 8);
        clipped = !(hit && tip().contains(hit));
      }
      setS((v) => ({ ...v, open, clipped }));
    };
    if (!hooked.current.has(doc)) {
      hooked.current.add(doc);
      doc.addEventListener('click', (e) => {
        const btn = (e.target as El)?.closest?.('button');
        const t = tip();
        // Der Nachbau: Die Lern-Seite blendet das div ein und aus
        if (btn && !t.hasAttribute('popover')) t.hidden = !(fakeOpen.current = t.hidden);
        window.setTimeout(measure, 0);
      });
      let wasOpen = false;
      doc.addEventListener('pointerdown', () => (wasOpen = isOpen()), true);
      doc.addEventListener(
        'pointerup',
        (e) => {
          const t = e.target as El;
          if (!wasOpen || t?.closest?.('button, #tipp')) return;
          window.setTimeout(() => {
            setS((v) => ({ ...v, outside: isOpen() }));
            measure();
          }, 60);
        },
        true,
      );
      doc.addEventListener('toggle', measure, true);
    }
    const t = tip();
    if (!t.hasAttribute('popover')) t.hidden = !fakeOpen.current;
    measure();
  }, []);

  const choose = (h: Hint) => {
    fakeOpen.current = false;
    setKind(h);
    setS({ open: false, clipped: null, outside: null });
  };

  return (
    <MiniPlayground
      title="Abgeschnitten oder nicht?"
      task="Tipp auf „Hilfe“ und danach auf die leere Fläche daneben. Wechsle dann zu popover."
      onReset={() => {
        choose('div');
        setClip(true);
      }}
      controls={
        <>
          <Segmented label="Der Hinweis ist ein" value={kind} options={HINT_OPTIONS} onChange={choose} />
          <Toggle label="Karte mit overflow: hidden" checked={clip} onChange={setClip} />
        </>
      }
      result={
        kind === 'popover'
          ? 'Das Popover liegt über allem. Ein Tipp daneben schließt es.'
          : clip
            ? 'Die Karte schneidet das div ab. Da hilft auch kein z-index.'
            : 'Jetzt ist das div ganz zu sehen. Ein Tipp daneben schließt es aber nicht.'
      }
      details={[
        { label: 'HTML', content: <MiniCode lang="html" code={html} /> },
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview title="Vorschau: Karte mit Hilfe-Button" html={html} css={HINT_BASE + css} minHeight={170} onRender={onRender} />
      <Facts
        items={[
          {
            label: 'Hinweis ganz zu sehen',
            value: s.clipped === null ? '–' : yesNo(!s.clipped),
            tone: s.clipped === null ? undefined : s.clipped ? 'bad' : 'good',
          },
          {
            label: 'Tipp daneben schließt',
            value: s.outside === null ? '–' : yesNo(!s.outside),
            tone: s.outside === null ? undefined : s.outside ? 'bad' : 'good',
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Modal ohne Skript ---------- */

type Modal = 'dialog' | 'div';
const MODAL_OPTIONS = [
  { value: 'div' as const, label: 'div' },
  { value: 'dialog' as const, label: 'dialog' },
];

const MODAL_HTML: Record<Modal, string> = {
  dialog: `<button type="button" id="auf"
  commandfor="d" command="show-modal"
>Löschen …</button>
<button type="button" id="bg">Zurück</button>

<dialog id="d" aria-labelledby="t">
  <p id="t">Wirklich löschen?</p>
  <button type="button" commandfor="d"
    command="close">Abbrechen</button>
</dialog>`,
  div: `<button type="button" id="auf"
>Löschen …</button>
<button type="button" id="bg">Zurück</button>

<div id="d" class="flaeche" hidden>
  <div class="fenster">
    <p>Wirklich löschen?</p>
    <button type="button" id="zu"
      >Abbrechen</button>
  </div>
</div>`,
};

const MODAL_CSS = `

.flaeche {
  position: fixed;
  inset: 0;
  background: rgb(30 18 38 / 0.5);
}

.flaeche:not([hidden]) {
  display: grid;
  place-items: center;
}

.fenster {
  padding: 14px 16px;
  border-radius: 10px;
  background: #fff;
}`;

export function ModalWithoutScriptDemo() {
  const [kind, setKind] = useState<Modal>('div');
  const [m, setM] = useState<{ focus: string; reach: boolean } | null>(null);
  const docRef = useRef<Document | null>(null);
  const hooked = useRef(new WeakSet<Document>());

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    const measure = () => setM({ focus: describeFocus(doc.activeElement), reach: canFocus(doc, doc.getElementById('bg')) });
    if (!hooked.current.has(doc)) {
      hooked.current.add(doc);
      commandFallback(doc);
      doc.addEventListener('click', (e) => {
        const id = (e.target as El)?.closest?.('button')?.id;
        const d: El = doc.getElementById('d');
        if (d.localName === 'dialog') return;
        // Das kleine Skript des Nachbaus: nur ein- und ausblenden
        if (id === 'auf') {
          d.hidden = false;
          measure();
        } else if (id === 'zu') d.hidden = true;
      });
    }
    const d: El = doc.getElementById('d');
    if (d?.localName === 'dialog') watchOpen(d, () => d.open && measure());
  }, []);

  const choose = (k: Modal) => {
    const d: El = docRef.current?.getElementById('d');
    keepOuterFocus(() => {
      if (d?.localName === 'dialog') d.close();
      else if (d) d.hidden = true;
    });
    setKind(k);
    setM(null);
  };

  return (
    <MiniPlayground
      title="Sperrt das Fenster die Seite?"
      task="Tipp auf „Löschen …“ und dann auf „Abbrechen“. Vergleich beide Varianten."
      onReset={() => choose('div')}
      controls={<Segmented label="Das Fenster ist ein" value={kind} options={MODAL_OPTIONS} onChange={choose} />}
      result={
        !m
          ? 'Das Fenster ist noch zu.'
          : kind === 'dialog'
            ? 'Der Fokus steht im Dialog, und die Seite dahinter ist gesperrt. Ganz ohne Skript.'
            : 'Sieht aus wie ein Modal. Der Fokus bleibt aber dahinter, und Tab erreicht verdeckte Buttons.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="html" code={MODAL_HTML[kind]} />
              {kind === 'div' && (
                <MiniCode lang="text" label="JavaScript" code={"auf.addEventListener('click', () => {\n  d.hidden = false;\n});\nzu.addEventListener('click', () => {\n  d.hidden = true;\n});"} />
              )}
            </>
          ),
        },
        {
          label: 'Tab in der Vorschau',
          content: (
            <p>
              Im echten Modal kann <kbd>Tab</kbd> aus der Vorschau auf diese Seite springen. Das ist kein Fehler: Ein Modal sperrt nur sein eigenes
              Dokument, nicht das drumherum.
            </p>
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: Seite mit Lösch-Frage"
        html={MODAL_HTML[kind]}
        css={DIALOG_BASE_CSS + (kind === 'div' ? MODAL_CSS : '')}
        minHeight={180}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Fokus nach dem Öffnen', value: m?.focus ?? '–' },
          { label: '„Zurück“ dahinter gesperrt', value: m ? yesNo(!m.reach) : '–', tone: m ? (m.reach ? 'bad' : 'good') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}
