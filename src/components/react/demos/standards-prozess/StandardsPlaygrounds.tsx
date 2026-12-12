'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/standards-prozess.css';

/*
 * Drei kleine Playgrounds für accessibility/standards-prozess. Präfix: a11ystd-
 * 1. Dokument-Finder: Frage wählen, passendes W3C-Dokument mit Art (normativ/informativ) und Status sehen.
 * 2. Definition-of-Done-Baukasten: Story-Typ wählen, Checkliste abhaken (nur im Speicher, nichts wird gespeichert).
 * 3. Design-Annotationen: ein Wireframe mit vier Ebenen (Landmarks, Überschriften, Fokus, Namen).
 * Alle Daten sind statisch. Stand der Dokumente: 11. Dezember 2026.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="a11ystd-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Welches Dokument hilft mir?                                                              */
/* ------------------------------------------------------------------------------------------ */

type Kind = 'normativ' | 'informativ' | 'pruefregel';

interface Doc {
  name: string;
  kind: Kind;
  status: string;
  reader: string;
  reason: ReactNode;
  lesson: { href: string; title: string };
}

type Question = 'a-role' | 'tabs' | 'wcag' | 'name' | 'act' | 'mapping' | 'switch' | 'cms';

const QUESTIONS: { value: Question; label: string; doc: Doc }[] = [
  {
    value: 'a-role',
    label: 'Welche Rollen darf <a href> haben?',
    doc: {
      name: 'ARIA in HTML',
      kind: 'normativ',
      status: 'W3C Recommendation',
      reader: 'Entwickler und Prüftools (Validatoren)',
      reason: (
        <>
          Eine Tabelle pro Element: erlaubte Rollen und <code>aria-*</code>-Attribute. Für <code>&lt;a href&gt;</code> sind z.B.{' '}
          <code>button</code> und <code>tab</code> erlaubt, <code>heading</code> nicht.
        </>
      ),
      lesson: { href: '/accessibility/native-oder-eigen/', title: 'Native Elemente oder eigene Komponente?' },
    },
  },
  {
    value: 'tabs',
    label: 'Wie baue ich Tabs?',
    doc: {
      name: 'ARIA Authoring Practices Guide (APG)',
      kind: 'informativ',
      status: 'Leitfaden, keine Norm',
      reader: 'Entwickler',
      reason: <>Musterseite „Tabs“: Rollen, Zustände und Tasten, dazu Beispielcode zum Lernen. Nicht fertig für die Produktion.</>,
      lesson: { href: '/accessibility/tabs-carousel/', title: 'Tabs und Carousels' },
    },
  },
  {
    value: 'wcag',
    label: 'Ist das ein WCAG-Fehler?',
    doc: {
      name: 'WCAG 2.2, dann Understanding',
      kind: 'normativ',
      status: 'W3C Recommendation',
      reader: 'alle, die Inhalte bauen oder prüfen',
      reason: <>Es zählt nur der Text des Erfolgskriteriums. Die Understanding-Seite (informativ) erklärt, wie er gemeint ist.</>,
      lesson: { href: '/accessibility/wcag-verstehen/', title: 'WCAG-Erfolgskriterien lesen und anwenden' },
    },
  },
  {
    value: 'name',
    label: 'Wie entsteht der Name?',
    doc: {
      name: 'Accessible Name and Description Computation (accname)',
      kind: 'normativ',
      status: '1.1 Recommendation, 1.2 Entwurf',
      reader: 'Browser-Hersteller',
      reason: <>Der Algorithmus: In welcher Reihenfolge zählen aria-labelledby, aria-label, Label, Inhalt und title?</>,
      lesson: { href: '/accessibility/aria/', title: 'ARIA richtig einsetzen' },
    },
  },
  {
    value: 'act',
    label: 'Wie prüft ein Tool 1.1.1?',
    doc: {
      name: 'ACT Rules',
      kind: 'pruefregel',
      status: 'Format: W3C Recommendation',
      reader: 'Hersteller von Prüftools',
      reason: (
        <>
          Z.B. die Regel „Image has non-empty accessible name“. Durchgefallen heißt: 1.1.1 nicht erfüllt. Bestanden heißt nur: weiter prüfen.
        </>
      ),
      lesson: { href: '/accessibility/testen/', title: 'Barrierefreiheit testen' },
    },
  },
  {
    value: 'mapping',
    label: 'Welche Rolle hat <nav>?',
    doc: {
      name: 'HTML-AAM',
      kind: 'normativ',
      status: 'Entwurf (Working Draft)',
      reader: 'Browser-Hersteller',
      reason: <>Legt fest, welches HTML-Element welche Rolle im Accessibility Tree bekommt: <code>&lt;nav&gt;</code> wird zu navigation.</>,
      lesson: { href: '/accessibility/screenreader-accessibility-tree/', title: 'Screenreader und der Accessibility Tree' },
    },
  },
  {
    value: 'switch',
    label: 'Was braucht role="switch"?',
    doc: {
      name: 'WAI-ARIA 1.2',
      kind: 'normativ',
      status: 'W3C Recommendation',
      reader: 'Browser, Hilfstechnik, Entwickler',
      reason: <>Die Definition jeder Rolle: Pflicht-Zustände (für switch: aria-checked), erlaubte Eigenschaften, Namensquelle.</>,
      lesson: { href: '/accessibility/aria/', title: 'ARIA richtig einsetzen' },
    },
  },
  {
    value: 'cms',
    label: 'Muss das CMS beim Alt-Text helfen?',
    doc: {
      name: 'ATAG 2.0',
      kind: 'normativ',
      status: 'W3C Recommendation',
      reader: 'Hersteller von Autorenwerkzeugen',
      reason: <>Richtlinien für Werkzeuge, mit denen Inhalte entstehen (CMS, Editoren). Sie sollen selbst bedienbar sein und barrierefreie Inhalte fördern.</>,
      lesson: { href: '/accessibility/bilder-alt-texte/', title: 'Bilder, Icons und Alt-Texte' },
    },
  },
];

const KIND_LABEL: Record<Kind, string> = {
  normativ: 'Normativ: verbindlich',
  informativ: 'Informativ: erklärt und empfiehlt',
  pruefregel: 'Prüfregel: keine eigene Anforderung',
};

/** Die Karte: Bereiche mit ihren Dokumenten. Der Treffer wird hervorgehoben. */
const MAP: { area: string; docs: { key: string; short: string }[] }[] = [
  {
    area: 'Inhalte',
    docs: [
      { key: 'WCAG 2.2, dann Understanding', short: 'WCAG' },
      { key: 'ACT Rules', short: 'ACT Rules' },
    ],
  },
  {
    area: 'ARIA-Familie',
    docs: [
      { key: 'WAI-ARIA 1.2', short: 'WAI-ARIA' },
      { key: 'ARIA in HTML', short: 'ARIA in HTML' },
      { key: 'HTML-AAM', short: 'HTML-AAM' },
      { key: 'Accessible Name and Description Computation (accname)', short: 'accname' },
      { key: 'ARIA Authoring Practices Guide (APG)', short: 'APG' },
    ],
  },
  { area: 'Werkzeuge', docs: [{ key: 'ATAG 2.0', short: 'ATAG' }] },
];

export function DocFinderPlayground() {
  const [q, setQ] = useState<Question>('a-role');
  const current = QUESTIONS.find((x) => x.value === q) ?? QUESTIONS[0];
  const d = current.doc;

  return (
    <Mini>
      <Playground
        title="Welches Dokument hilft mir?"
        task={<p>Wähl eine Frage. Du siehst, wo die Antwort steht und wie verbindlich sie ist.</p>}
        onReset={() => setQ('a-role')}
        previewLabel="Antwort"
        controls={
          <Select label="Meine Frage" value={q} options={QUESTIONS.map(({ value, label }) => ({ value, label }))} onChange={setQ} />
        }
        preview={
          <div className="a11ystd-answer">
            <ul className="a11ystd-map" aria-label="Karte der Dokumente">
              {MAP.map((g) => (
                <li key={g.area}>
                  <span className="a11ystd-map-area">{g.area}</span>
                  <span className="a11ystd-map-docs">
                    {g.docs.map((doc) => {
                      const hit = doc.key === d.name;
                      return (
                        <span key={doc.key} className={hit ? 'a11ystd-chip a11ystd-chip-hit' : 'a11ystd-chip'}>
                          {doc.short}
                          {hit && <span className="a11ystd-sr"> (Treffer)</span>}
                        </span>
                      );
                    })}
                  </span>
                </li>
              ))}
            </ul>
            <div className="a11ystd-card" aria-live="polite">
              <p className="a11ystd-card-name">{d.name}</p>
              <p>
                <span className={`a11ystd-tag a11ystd-tag-${d.kind}`}>{KIND_LABEL[d.kind]}</span>
              </p>
              <dl className="a11ystd-facts">
                <div>
                  <dt>Status</dt>
                  <dd>{d.status}</dd>
                </div>
                <div>
                  <dt>Liest vor allem</dt>
                  <dd>{d.reader}</dd>
                </div>
              </dl>
              <p className="a11ystd-reason">{d.reason}</p>
              <p className="a11ystd-more">
                Mehr dazu: <Link href={d.lesson.href}>{d.lesson.title}</Link>
              </p>
            </div>
          </div>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Definition of Done                                                                        */
/* ------------------------------------------------------------------------------------------ */

type Story = 'form' | 'dialog' | 'page' | 'component';

interface Item {
  text: ReactNode;
  /** „WCAG 3.3.2“, „APG“ oder „Prozess“ */
  tag: string;
  href: string;
  title: string;
}

const STORIES: { value: Story; label: string; items: Item[] }[] = [
  {
    value: 'form',
    label: 'Formular',
    items: [
      { text: <>Jedes Feld hat ein sichtbares, verknüpftes Label.</>, tag: 'WCAG 3.3.2', href: '/accessibility/formulare/', title: 'Formulare' },
      { text: <>Fehler stehen als Text da, mit Lösungsvorschlag.</>, tag: 'WCAG 3.3.1, 3.3.3', href: '/accessibility/formulare-vertiefung/', title: 'Fehlermeldungen' },
      { text: <>Alles geht per Tastatur, auch Absenden.</>, tag: 'WCAG 2.1.1', href: '/accessibility/tastatur-fokus/', title: 'Tastatur und Fokus' },
      { text: <>axe läuft in der Pipeline ohne Verstöße.</>, tag: 'Prozess', href: '/accessibility/debugging-audits/', title: 'Tests in CI' },
      { text: <>Screenreader liest Labels und Fehler vor.</>, tag: 'Prozess', href: '/accessibility/testen/', title: 'Testen' },
    ],
  },
  {
    value: 'dialog',
    label: 'Dialog',
    items: [
      { text: <><code>&lt;dialog&gt;</code> mit <code>showModal()</code> oder APG-Muster.</>, tag: 'APG', href: '/accessibility/dialoge-popover/', title: 'Dialoge' },
      { text: <>Der Dialog hat einen Namen, z.B. über seine Überschrift.</>, tag: 'WCAG 4.1.2', href: '/accessibility/aria/', title: 'ARIA' },
      { text: <>Fokus geht hinein und nach dem Schließen zurück zum Auslöser.</>, tag: 'WCAG 2.4.3', href: '/accessibility/tastatur-fokus/', title: 'Tastatur und Fokus' },
      { text: <>Escape schließt den Dialog.</>, tag: 'APG', href: '/accessibility/dialoge-popover/', title: 'Dialoge' },
      { text: <>Screenreader meldet beim Öffnen Name und Rolle.</>, tag: 'Prozess', href: '/accessibility/testen/', title: 'Testen' },
    ],
  },
  {
    value: 'page',
    label: 'Neue Seite',
    items: [
      { text: <>Eigener, passender <code>&lt;title&gt;</code>.</>, tag: 'WCAG 2.4.2', href: '/accessibility/navigation-seitentitel/', title: 'Seitentitel' },
      { text: <>Ein <code>&lt;main&gt;</code>, Landmarks und Überschriften ohne Sprünge.</>, tag: 'WCAG 1.3.1', href: '/accessibility/semantic-html/', title: 'Semantisches HTML' },
      { text: <>Logische Tab-Reihenfolge, Fokus immer sichtbar.</>, tag: 'WCAG 2.4.3, 2.4.7', href: '/accessibility/tastatur-fokus/', title: 'Tastatur und Fokus' },
      { text: <>Kontraste von Text und Bedienelementen.</>, tag: 'WCAG 1.4.3, 1.4.11', href: '/accessibility/farbe-kontrast/', title: 'Farbe und Kontrast' },
      { text: <>Im End-to-End-Test mit axe abgedeckt.</>, tag: 'Prozess', href: '/accessibility/debugging-audits/', title: 'Tests in CI' },
    ],
  },
  {
    value: 'component',
    label: 'Komponente im Designsystem',
    items: [
      { text: <>Geprüft: Reicht ein natives Element als Basis?</>, tag: 'Prozess', href: '/accessibility/native-oder-eigen/', title: 'Native oder eigen' },
      { text: <>Tastatur- und ARIA-Vertrag nach APG dokumentiert.</>, tag: 'APG', href: '/accessibility/native-oder-eigen/', title: 'Eine APG-Seite lesen' },
      { text: <>Der Name lässt sich von außen setzen.</>, tag: 'WCAG 4.1.2', href: '/accessibility/aria/', title: 'ARIA' },
      { text: <>Fokus und Kontrast passen in allen Farbmodi.</>, tag: 'WCAG 2.4.7, 1.4.11', href: '/accessibility/farbe-kontrast/', title: 'Farbe und Kontrast' },
      { text: <>Mit Tastatur und Screenreader in euren Ziel-Browsern getestet.</>, tag: 'Prozess', href: '/accessibility/testen/', title: 'Testen' },
    ],
  },
];

export function DodBuilderPlayground() {
  const [story, setStory] = useState<Story>('form');
  const [done, setDone] = useState<boolean[]>([]);
  const current = STORIES.find((s) => s.value === story) ?? STORIES[0];
  const count = current.items.filter((_, i) => done[i]).length;
  const wcagOpen = current.items.filter((it, i) => it.tag.startsWith('WCAG') && !done[i]).length;

  const change = (s: Story) => {
    setStory(s);
    setDone([]);
  };

  const computed: ComputedValue[] = [
    { label: 'Abgehakt', value: `${count} von ${current.items.length}`, hint: 'aus den Checkboxen' },
    { label: 'WCAG-Punkte offen', value: String(wcagOpen), hint: wcagOpen ? 'Pflicht, noch offen' : 'alle erledigt' },
  ];

  return (
    <Mini>
      <Playground
        title="DoD-Baukasten"
        task={<p>Story wählen, abhaken. „WCAG“ = Pflicht, Rest = Empfehlung. Nichts wird gespeichert.</p>}
        onReset={() => change('form')}
        previewLabel="Checkliste"
        controls={
          <Select label="Art der Story" value={story} options={STORIES.map(({ value, label }) => ({ value, label }))} onChange={change} />
        }
        preview={
          <fieldset className="a11ystd-dod">
            <legend className="a11ystd-sr">Definition of Done: {current.label}</legend>
            <ul>
              {current.items.map((it, i) => {
                const id = `a11ystd-dod-${story}-${i}`;
                return (
                  <li key={id}>
                    <input
                      id={id}
                      type="checkbox"
                      checked={!!done[i]}
                      onChange={(e) => {
                        const next = [...done];
                        next[i] = e.target.checked;
                        setDone(next);
                      }}
                    />
                    <span className="a11ystd-dod-body">
                      <label htmlFor={id}>{it.text}</label>
                      <span className="a11ystd-dod-meta">
                        <span className={it.tag.startsWith('WCAG') ? 'a11ystd-tag a11ystd-tag-normativ' : 'a11ystd-tag a11ystd-tag-informativ'}>
                          {it.tag}
                        </span>{' '}
                        <Link href={it.href}>{it.title}</Link>
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        }
        computed={computed}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Design-Annotationen                                                                       */
/* ------------------------------------------------------------------------------------------ */

type Layer = 'landmarks' | 'headings' | 'focus' | 'names';

/** Bereiche im Wireframe: top, left, width, height in Prozent */
type Spot = 'header' | 'logo' | 'nav' | 'search' | 'cart' | 'aside' | 'filter' | 'main' | 'h1' | 'card1' | 'card2' | 'footer';

const BOX: Record<Spot, [number, number, number, number]> = {
  header: [0, 0, 100, 18],
  logo: [4, 3, 16, 10],
  nav: [5, 25, 35, 8],
  search: [4, 64, 22, 10],
  cart: [4, 89, 8, 10],
  aside: [22, 0, 28, 60],
  filter: [33, 3, 22, 40],
  main: [22, 31, 69, 60],
  h1: [26, 34, 40, 8],
  card1: [40, 34, 29, 38],
  card2: [40, 67, 29, 38],
  footer: [86, 0, 100, 14],
};

/** Reihenfolge beim Zeichnen: große Flächen zuerst */
const DRAW: Spot[] = ['header', 'aside', 'main', 'footer', 'logo', 'nav', 'search', 'cart', 'filter', 'h1', 'card1', 'card2'];

const pct = (n: number) => `${n}%`;

const LAYERS: Record<Layer, { label: string; items: { spot: Spot; text: ReactNode }[] }> = {
  landmarks: {
    label: 'Landmarks',
    items: [
      { spot: 'header', text: <>Kopf: <code>&lt;header&gt;</code> (banner)</> },
      { spot: 'nav', text: <>Hauptmenü: <code>&lt;nav aria-label="Hauptmenü"&gt;</code></> },
      { spot: 'aside', text: <>Filter: <code>&lt;aside aria-label="Filter"&gt;</code></> },
      { spot: 'main', text: <>Inhalt: <code>&lt;main&gt;</code></> },
      { spot: 'footer', text: <>Fuß: <code>&lt;footer&gt;</code> (contentinfo)</> },
    ],
  },
  headings: {
    label: 'Überschriften',
    items: [
      { spot: 'h1', text: <>„Wanderschuhe“: <code>&lt;h1&gt;</code></> },
      { spot: 'filter', text: <>„Filter“: <code>&lt;h2&gt;</code></> },
      { spot: 'card1', text: <>Produktname: <code>&lt;h2&gt;</code></> },
      { spot: 'card2', text: <>Produktname: <code>&lt;h2&gt;</code></> },
    ],
  },
  focus: {
    label: 'Fokus',
    items: [
      { spot: 'logo', text: <>Skip-Link, dann Logo-Link zur Startseite</> },
      { spot: 'nav', text: <>Menü-Links</> },
      { spot: 'search', text: <>Suchfeld und Such-Button</> },
      { spot: 'cart', text: <>Warenkorb-Link</> },
      { spot: 'filter', text: <>Filter-Checkboxen</> },
      { spot: 'card1', text: <>erster Produkt-Link</> },
      { spot: 'card2', text: <>zweiter Produkt-Link</> },
    ],
  },
  names: {
    label: 'Namen',
    items: [
      { spot: 'logo', text: <>Logo: <code>alt="Startseite Wanderladen"</code></> },
      { spot: 'search', text: <>Lupe: Name „Suchen“</> },
      { spot: 'cart', text: <>Korb-Icon: Name „Warenkorb, 2 Artikel“</> },
      { spot: 'card1', text: <>Produktbild: <code>alt=""</code>, Name steht im Link</> },
    ],
  },
};


const LAYER_OPTIONS = (Object.keys(LAYERS) as Layer[]).map((k) => ({ value: k, label: LAYERS[k].label }));

export function AnnotationPlayground() {
  const [layer, setLayer] = useState<Layer>('landmarks');
  const l = LAYERS[layer];
  const marked = new Set(l.items.map((it) => it.spot));

  return (
    <Mini>
      <Playground
        title="Ein Entwurf mit Annotationen"
        task={<p>Wähl eine Ebene. Die Nummern im Entwurf gehören zur Liste darunter.</p>}
        onReset={() => setLayer('landmarks')}
        previewLabel="Entwurf"
        controls={<Segmented label="Ebene" value={layer} options={LAYER_OPTIONS} onChange={setLayer} />}
        preview={
          <div className="a11ystd-anno">
            <div className="a11ystd-wire" aria-hidden="true">
              {DRAW.map((s) => {
                const [top, left, width, height] = BOX[s];
                return (
                  <span
                    key={s}
                    className={`a11ystd-box a11ystd-box-${s}${marked.has(s) ? ' a11ystd-box-hit' : ''}`}
                    style={{ top: pct(top), left: pct(left), width: pct(width), height: pct(height) }}
                  />
                );
              })}
              {l.items.map((it, i) => {
                const [top, left] = BOX[it.spot];
                return (
                  <span key={i} className="a11ystd-pin" style={{ top: pct(top + 1), left: pct(left + 1) }}>
                    {i + 1}
                  </span>
                );
              })}
            </div>
            <ol className="a11ystd-anno-list" aria-label={`Annotationen: ${l.label}`}>
              {l.items.map((it, i) => (
                <li key={i}>
                  <span className="a11ystd-pin-static" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span>{it.text}</span>
                </li>
              ))}
            </ol>
          </div>
        }
      />
    </Mini>
  );
}
