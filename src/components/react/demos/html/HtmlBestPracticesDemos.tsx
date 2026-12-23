'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/html-best-practices.css';

// Zwei kleine Demos für html/html-best-practices.
// 1. Regel-Finder: Situation wählen, die 3 bis 4 passenden Regeln mit Link zur Lektion sehen.
// 2. Vorher/Nachher: Beispiel und Fassung wählen, Code und einen in der Vorschau gemessenen Wert vergleichen.
// Fester Inhalt, keine Eingabe wird ausgeführt, nichts wird gezählt oder gespeichert.

/* ---------- 1. Regel-Finder ---------- */

interface Rule {
  text: ReactNode;
  code: string;
  href: string;
  linkText: string;
}

interface Situation {
  id: string;
  label: string;
  rules: Rule[];
}

const SITUATIONS: Situation[] = [
  {
    id: 'seite',
    label: 'Neue Seite anlegen',
    rules: [
      {
        text: 'Kopf komplett: DOCTYPE, Sprache, Zeichensatz zuerst, Viewport, Titel.',
        code: '<html lang="de">',
        href: '/html/dokumentaufbau/',
        linkText: 'Dokumentaufbau',
      },
      {
        text: 'Landmarks im Layout: header, nav, ein main, footer.',
        code: '<main>…</main>',
        href: '/html/seitenstruktur/',
        linkText: 'Seitenstruktur',
      },
      {
        text: 'Überschriften nach Struktur, keine Ebene überspringen.',
        code: '<h1> → <h2> → <h3>',
        href: '/html/semantik/',
        linkText: 'Was Semantik bedeutet',
      },
      {
        text: 'Eigene Skripte mit defer oder als Modul.',
        code: '<script src="app.js" defer>',
        href: '/html/script-laden/',
        linkText: 'script, async, defer',
      },
    ],
  },
  {
    id: 'formular',
    label: 'Neues Formular',
    rules: [
      {
        text: 'Jedes Feld hat ein sichtbares, verknüpftes Label.',
        code: '<label for="mail">E-Mail</label>',
        href: '/html/labels-gruppen/',
        linkText: 'Labels, fieldset und legend',
      },
      {
        text: 'Passender type und autocomplete für Daten über die Person.',
        code: 'type="email" autocomplete="email"',
        href: '/html/input-typen/',
        linkText: 'Input-Typen',
      },
      {
        text: 'Jeder Button bekommt einen type.',
        code: '<button type="button">',
        href: '/html/formdata-buttons/',
        linkText: 'FormData und Button-Typen',
      },
      {
        text: 'name an jedes Feld, native Prüfung nutzen, der Server prüft trotzdem.',
        code: '<input name="email" required>',
        href: '/html/validierung/',
        linkText: 'Native Validierung',
      },
    ],
  },
  {
    id: 'klick',
    label: 'Etwas Klickbares bauen',
    rules: [
      {
        text: 'Führt es woandershin: Link. Löst es etwas aus: Button.',
        code: '<a href="/hilfe/">Hilfe</a>',
        href: '/html/links-buttons/',
        linkText: 'Links und Buttons',
      },
      {
        text: 'Erst nach einem fertigen Element suchen: details, dialog, popover.',
        code: '<details><summary>…</summary>',
        href: '/html/native-statt-js/',
        linkText: 'Native statt JS',
      },
      {
        text: 'role und aria-* ändern nur die Ansage, nie das Verhalten.',
        code: '<button> statt <div role="button">',
        href: '/accessibility/aria/',
        linkText: 'ARIA richtig einsetzen',
      },
    ],
  },
  {
    id: 'bild',
    label: 'Bild einbauen',
    rules: [
      {
        text: 'Jedes img hat ein alt: Text oder leer bei Deko.',
        code: '<img alt="Berge im Nebel">',
        href: '/accessibility/bilder-alt-texte/',
        linkText: 'Bilder und Alt-Texte',
      },
      {
        text: 'width und height reservieren den Platz vor dem Laden.',
        code: 'width="800" height="600"',
        href: '/html/responsive-bilder/',
        linkText: 'Responsive Bilder',
      },
      {
        text: 'Großes Bild oben nicht lazy. Bilder weiter unten lazy.',
        code: 'loading="lazy"',
        href: '/html/responsive-bilder/',
        linkText: 'Responsive Bilder',
      },
      {
        text: 'Mit w-Angaben im srcset immer sizes dazuschreiben.',
        code: 'srcset="a.jpg 800w" sizes="100vw"',
        href: '/html/responsive-bilder/',
        linkText: 'Responsive Bilder',
      },
    ],
  },
  {
    id: 'iframe',
    label: 'Fremden Inhalt einbetten',
    rules: [
      {
        text: 'Jedes iframe bekommt einen title.',
        code: '<iframe title="Karte: Anfahrt">',
        href: '/html/iframes/',
        linkText: 'iframes und Sicherheit',
      },
      {
        text: 'sandbox setzen und nur freigeben, was der Inhalt braucht.',
        code: 'sandbox="allow-scripts"',
        href: '/html/iframes/',
        linkText: 'iframes und Sicherheit',
      },
      {
        text: 'allow sparsam, iframes weiter unten lazy laden.',
        code: 'loading="lazy"',
        href: '/html/iframes/',
        linkText: 'iframes und Sicherheit',
      },
    ],
  },
  {
    id: 'framework',
    label: 'Komponente in React oder Angular',
    rules: [
      {
        text: 'Semantik, Labels und Button-Typen prüft kein Framework.',
        code: '<button type="button">',
        href: '/html/html-in-frameworks/',
        linkText: 'HTML in Angular und React',
      },
      {
        text: 'Kein Wrapper-div zwischen ul und li. In React: Fragment.',
        code: '<>…</>',
        href: '/html/semantik/',
        linkText: 'Was Semantik bedeutet',
      },
      {
        text: 'Richtig verschachteln, sonst scheitert die Hydration.',
        code: 'kein <div> in <p>',
        href: '/html/content-modelle/',
        linkText: 'Content-Modelle',
      },
      {
        text: 'Eindeutige ids für Labels, in React mit useId.',
        code: 'const id = useId();',
        href: '/html/labels-gruppen/',
        linkText: 'Labels, fieldset und legend',
      },
    ],
  },
];

const SITUATION_OPTIONS = SITUATIONS.map((s) => ({ value: s.id, label: s.label }));

export function HtmlRuleFinderDemo() {
  const [id, setId] = useState(SITUATIONS[0].id);
  const sit = SITUATIONS.find((s) => s.id === id) ?? SITUATIONS[0];

  return (
    <MiniPlayground
      title="Welche Regeln passen?"
      task="Wähl aus, was du gerade baust. Du siehst die Regeln, die dann zählen."
      onReset={() => setId(SITUATIONS[0].id)}
      controls={<Select label="Situation" value={id} options={SITUATION_OPTIONS} onChange={setId} />}
    >
      <ul className="hbp-rules" aria-live="polite">
        {sit.rules.map((r, i) => (
          <li key={`${sit.id}-${i}`}>
            <p className="hbp-rule-text">{r.text}</p>
            <p className="hbp-rule-meta">
              <code className="hbp-rule-code">{r.code}</code>
              <Link className="hbp-link" href={r.href}>
                {r.linkText}
              </Link>
            </p>
          </li>
        ))}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 2. Vorher/Nachher ---------- */

interface Case {
  id: string;
  label: string;
  bad: string;
  good: string;
  css: string;
  /** Misst im Vorschau-Dokument genau einen Wert */
  measure: (doc: Document) => string;
  valueLabel: string;
  explainBad: ReactNode;
  explainGood: ReactNode;
  href: string;
  linkText: string;
}

const BASE = `body{padding:10px 12px}
input,button{font:inherit}`;

const CASES: Case[] = [
  {
    id: 'button',
    label: 'Button im Formular',
    bad: `<form>
  <input name="q" value="Schuhe">
  <button>Filter löschen</button>
</form>`,
    good: `<form>
  <input name="q" value="Schuhe">
  <button type="button">Filter löschen</button>
</form>`,
    css: `${BASE}
form{display:flex;flex-wrap:wrap;gap:8px}
input{width:7em}`,
    measure: (doc) => doc.querySelector('button')?.type ?? '–',
    valueLabel: 'button.type',
    explainBad: (
      <>
        Ohne <code>type</code> schickt der Button das Formular ab, statt nur den Filter zu löschen.
      </>
    ),
    explainGood: (
      <>
        Mit <code>type=&quot;button&quot;</code> schickt der Button nichts ab. Die Aktion hängst du per Skript daran.
      </>
    ),
    href: '/html/formdata-buttons/',
    linkText: 'FormData und Button-Typen',
  },
  {
    id: 'label',
    label: 'Feld ohne Label',
    bad: `<input type="email" placeholder="E-Mail">`,
    good: `<label for="mail">E-Mail</label>
<input type="email" id="mail" name="email"
       autocomplete="email">`,
    css: `${BASE}
label{display:block;font-weight:600}
input{width:100%;max-width:260px;box-sizing:border-box}`,
    measure: (doc) => {
      const n = doc.querySelector('input')?.labels?.length ?? 0;
      return n === 1 ? '1 Label' : `${n} Labels`;
    },
    valueLabel: 'input.labels.length',
    explainBad: (
      <>
        Der Platzhalter ist kein Label. Er verschwindet beim Tippen.
      </>
    ),
    explainGood: (
      <>
        <code>for</code> zeigt auf die <code>id</code>. Ein Klick auf das Label setzt den Fokus ins Feld.
      </>
    ),
    href: '/html/labels-gruppen/',
    linkText: 'Labels, fieldset und legend',
  },
  {
    id: 'link',
    label: 'Klickbarer Text',
    bad: `<span class="link" onclick="openHelp()">
  Zur Hilfe
</span>`,
    good: `<a href="/hilfe/">Zur Hilfe</a>`,
    css: `${BASE}
.link,a{color:#7a1f86;text-decoration:underline;cursor:pointer}`,
    measure: (doc) => (doc.querySelector('.link, a')?.matches(':any-link') ? 'ja' : 'nein'),
    valueLabel: 'Echter Link (:any-link)',
    explainBad: (
      <>
        Sieht aus wie ein Link, ist aber keiner: kein Fokus per Tab, keine Enter-Taste, kein neuer Tab.
      </>
    ),
    explainGood: (
      <>
        Ein echter Link: Tab, Enter und Kontextmenü funktionieren. In der Vorschau führt er nirgendwohin.
      </>
    ),
    href: '/html/links-buttons/',
    linkText: 'Links und Buttons',
  },
  {
    id: 'bild',
    label: 'Bild ohne Maße',
    bad: `<img alt="Berge im Nebel">`,
    good: `<img alt="Berge im Nebel"
     width="400" height="300">`,
    css: `${BASE}
img{display:block;width:100%;max-width:96px;height:auto;background:#e6dce9}`,
    measure: (doc) => {
      const img = doc.querySelector('img');
      return img ? `${Math.round(img.getBoundingClientRect().height)} px` : '–';
    },
    valueLabel: 'Höhe ohne Bilddatei',
    explainBad: (
      <>
        Die Höhe kommt nur vom alt-Text. Das Seitenverhältnis kennt der Browser erst nach dem Laden. Dann springt alles
        darunter nach unten.
      </>
    ),
    explainGood: (
      <>
        <code>width</code> und <code>height</code> nennen das Seitenverhältnis. Mit <code>height: auto</code> im CSS ist
        der Platz schon vor dem Laden reserviert.
      </>
    ),
    href: '/html/responsive-bilder/',
    linkText: 'Responsive Bilder',
  },
  {
    id: 'ueberschrift',
    label: 'Überschrift nach Optik',
    bad: `<h1>Shop</h1>
<h4>Angebote</h4>`,
    good: `<h1>Shop</h1>
<h2>Angebote</h2>`,
    css: `${BASE}
h1{font-size:22px;margin:0 0 4px}
h2,h4{font-size:15px;margin:0}`,
    measure: (doc) =>
      Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6'))
        .map((h) => h.tagName.toLowerCase())
        .join(' → '),
    valueLabel: 'Ebenen im DOM',
    explainBad: (
      <>
        <code>h4</code>, weil sie klein ist: Die Ebene springt von 1 auf 4. Wer per Überschrift navigiert,
        vermutet fehlende Abschnitte.
      </>
    ),
    explainGood: (
      <>
        Gleiche Optik, richtige Ebene. Die Größe regelt CSS, die Ebene sagt, wie der Inhalt gegliedert ist.
      </>
    ),
    href: '/html/semantik/',
    linkText: 'Was Semantik bedeutet',
  },
];

/** Klicks auf Links und Absenden in der Vorschau abfangen (einmal pro Vorschau-Dokument) */
const guarded = new WeakSet<Document>();
function guard(doc: Document) {
  if (guarded.has(doc)) return;
  guarded.add(doc);
  doc.addEventListener('click', (e) => {
    if ((e.target as Element | null)?.closest?.('a[href]')) e.preventDefault();
  });
  doc.addEventListener('submit', (e) => e.preventDefault());
}

type Version = 'vorher' | 'nachher';

const CASE_OPTIONS = CASES.map((x) => ({ value: x.id, label: x.label }));
const VERSION_OPTIONS = [
  { value: 'vorher' as const, label: 'Vorher' },
  { value: 'nachher' as const, label: 'Nachher' },
];

export function HtmlBeforeAfterDemo() {
  const [id, setId] = useState(CASES[0].id);
  const [version, setVersion] = useState<Version>('vorher');
  // Der Messwert gehört nur zu der Fassung, aus der er stammt
  const [m, setM] = useState<{ html: string; value: string } | null>(null);
  const c = CASES.find((x) => x.id === id) ?? CASES[0];
  const better = version === 'nachher';
  const html = better ? c.good : c.bad;

  const onRender = useCallback(
    (doc: Document) => {
      guard(doc);
      setM({ html, value: c.measure(doc) });
    },
    [c, html],
  );
  const value = m?.html === html ? m.value : null;

  const pick = (next: string) => {
    setId(next);
    setVersion('vorher');
  };

  return (
    <MiniPlayground
      title="Vorher und nachher"
      task="Vergleiche den Code und den Messwert."
      onReset={() => pick(CASES[0].id)}
      controls={
        <>
          <Select label="Beispiel" value={id} options={CASE_OPTIONS} onChange={pick} />
          <Segmented label="Fassung" value={version} options={VERSION_OPTIONS} onChange={setVersion} />
        </>
      }
      result={
        <>
          {better ? c.explainGood : c.explainBad} Mehr dazu:{' '}
          <Link className="hbp-link" href={c.href}>
            {c.linkText}
          </Link>
        </>
      }
    >
      <div className="hbp-code">
        <MiniCode lang="html" code={html} />
      </div>
      <LivePreview title={`Vorschau: ${c.label}, ${version}`} html={html} css={c.css} minHeight={48} onRender={onRender} />
      <Facts items={[{ label: `${c.valueLabel} (gemessen)`, value: value ?? '…', tone: value ? (better ? 'good' : 'bad') : undefined }]} />
    </MiniPlayground>
  );
}
