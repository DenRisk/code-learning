'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground, MiniViews } from '@/components/playground/MiniPlayground';
import { buildTree, getName, getRole, type A11yNode } from '../../../../lib/a11y';
import '../../../../styles/demos/html-interviewfragen.css';

/*
 * Markup-Check: eine feste Aufgabe, ein Startcode, eine Checkliste.
 * - Die Eingabe wird mit DOMParser in ein eigenes, inertes Dokument geparst (Skripte laufen dort nicht).
 *   Daraus lesen wir DOCTYPE/compatMode, lang und title.
 * - Der Inhalt von body geht in LivePreview (iframe ohne allow-scripts). Alle übrigen Prüfungen lesen
 *   den echten DOM im iframe: labels, button.type, getClientRects, getComputedStyle des iframes.
 * - Rollen, Namen, Landmarks und Überschriften kommen aus src/lib/a11y.ts (vereinfacht berechnet).
 * Es gibt keine Punkte und keine Wertung. Die Prüfung zeigt immer nur einen offenen Punkt auf einmal.
 */

type TaskId = 'formular' | 'navigation' | 'produkt';

interface Task {
  id: TaskId;
  label: string;
  goal: string;
  start: string;
  solution: string;
}

const TASKS: Task[] = [
  {
    id: 'formular',
    label: 'Kontaktformular',
    goal: 'Labels für alle Felder, „Senden“ als Button. „Abbrechen“ schickt nichts ab. Sprache und Überschrift fehlen auch.',
    start: `<!DOCTYPE html>
<html>
<head>
  <title>Kontakt</title>
</head>
<body>
  <main>
    <div class="title">Kontakt</div>
    <form action="/kontakt" method="post">
      <input name="name" placeholder="Name">
      <input name="email" type="email" placeholder="E-Mail">
      <textarea name="nachricht" placeholder="Deine Nachricht"></textarea>
      <label><input type="checkbox" name="kopie"> Kopie an mich</label>
      <button>Abbrechen</button>
      <div class="btn" onclick="senden()">Senden</div>
    </form>
  </main>
</body>
</html>`,
    solution: `<!DOCTYPE html>
<html lang="de">
<head>
  <title>Kontakt</title>
</head>
<body>
  <main>
    <h1>Kontakt</h1>
    <form action="/kontakt" method="post">
      <label for="name">Name</label>
      <input id="name" name="name" autocomplete="name">
      <label for="email">E-Mail</label>
      <input id="email" name="email" type="email" autocomplete="email">
      <label for="nachricht">Nachricht</label>
      <textarea id="nachricht" name="nachricht"></textarea>
      <label><input type="checkbox" name="kopie"> Kopie an mich</label>
      <button type="submit">Senden</button>
      <button type="button">Abbrechen</button>
    </form>
  </main>
</body>
</html>`,
  },
  {
    id: 'navigation',
    label: 'Navigation',
    goal: 'Bau einen Seitenkopf mit benannter Navigation aus echten Links. „Suche“ ist eine Aktion. Ordne auch Inhalt und Überschriften.',
    start: `<!DOCTYPE html>
<html lang="de">
<head>
  <title>Frontend-Notizen</title>
</head>
<body>
  <div class="header">
    <div class="logo" onclick="go('/')">Frontend-Notizen</div>
    <div class="nav">
      <div class="nav-item" onclick="go('/html')">HTML</div>
      <div class="nav-item" onclick="go('/css')">CSS</div>
      <a class="nav-item">Accessibility</a>
      <a class="nav-item" href="#" onclick="openSearch()">Suche</a>
    </div>
  </div>
  <div class="content">
    <h1>Willkommen</h1>
    <h3>Neue Artikel</h3>
    <p>Container Queries in der Praxis.</p>
  </div>
</body>
</html>`,
    solution: `<!DOCTYPE html>
<html lang="de">
<head>
  <title>Frontend-Notizen</title>
</head>
<body>
  <header>
    <a class="logo" href="/">Frontend-Notizen</a>
    <nav aria-label="Hauptmenü">
      <ul class="nav">
        <li><a class="nav-item" href="/html">HTML</a></li>
        <li><a class="nav-item" href="/css">CSS</a></li>
        <li><a class="nav-item" href="/accessibility">Accessibility</a></li>
      </ul>
    </nav>
    <button type="button">Suche</button>
  </header>
  <main>
    <h1>Willkommen</h1>
    <h2>Neue Artikel</h2>
    <p>Container Queries in der Praxis.</p>
  </main>
</body>
</html>`,
  },
  {
    id: 'produkt',
    label: 'Produktseite',
    goal: 'Gib den Bildern Alt-Texte und ordne die Überschriften. Warenkorb und „Merken“ sind Aktionen, „Alle Tassen“ führt woandershin.',
    start: `<!DOCTYPE html>
<html lang="de">
<head>
  <title>Tasse Morgengrau</title>
</head>
<body>
  <main>
    <h1>Tasse „Morgengrau“</h1>
    <img src="tasse.svg" width="160" height="120">
    <h4>Details</h4>
    <p>350 ml, spülmaschinenfest.</p>
    <p><b>Lieferung</b></p>
    <p>In 2 bis 3 Werktagen.</p>
    <a class="btn" onclick="addToCart()">In den Warenkorb</a>
    <button onclick="location.href='/tassen'">Alle Tassen</button>
    <button><img src="herz.svg" width="24" height="24"></button>
  </main>
</body>
</html>`,
    solution: `<!DOCTYPE html>
<html lang="de">
<head>
  <title>Tasse Morgengrau</title>
</head>
<body>
  <main>
    <h1>Tasse „Morgengrau“</h1>
    <img src="tasse.svg" width="160" height="120"
         alt="Graue Tasse mit breitem Henkel">
    <h2>Details</h2>
    <p>350 ml, spülmaschinenfest.</p>
    <h2>Lieferung</h2>
    <p>In 2 bis 3 Werktagen.</p>
    <button type="button" class="btn">In den Warenkorb</button>
    <a href="/tassen">Alle Tassen</a>
    <button type="button">
      <img src="herz.svg" width="24" height="24" alt="Merken">
    </button>
  </main>
</body>
</html>`,
  },
];

const TASK_OPTS = TASKS.map((t) => ({ value: t.id, label: t.label }));

/* ------------------------------------------------------------------ Bilder (fest, selbst gezeichnet) */

const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const ASSETS: Record<string, string> = {
  'tasse.svg': svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="#f3eef5"/><path d="M45 30h60v52a14 14 0 0 1-14 14H59a14 14 0 0 1-14-14z" fill="#8a8f98"/><path d="M105 44h10a14 14 0 0 1 0 28h-10" fill="none" stroke="#8a8f98" stroke-width="8"/><ellipse cx="75" cy="30" rx="30" ry="6" fill="#6b7079"/></svg>',
  ),
  'herz.svg': svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.1 1.8-1.9 3.3-3.1 5.4-3.1 3.6 0 5.8 3.7 4.2 7.3C19.5 16.4 12 21 12 21z" fill="none" stroke="#a3135a" stroke-width="2"/></svg>',
  ),
};
// Alle anderen Bildquellen ersetzen wir durch einen neutralen Platzhalter: keine fremden URLs aus der Vorschau.
const PLACEHOLDER = svgUrl(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 60"><rect width="80" height="60" fill="#e9e3ec"/><path d="M10 50l18-22 14 16 10-10 18 16z" fill="#b9aec0"/></svg>',
);

// Kompakt: Jede Aufgabe ist am Handy ohne Scrollen zu sehen
const PREVIEW_CSS = `body { padding: 10px 12px; font-size: 14px; line-height: 1.4; }
h1, h2, h3, h4, h5, h6, p { margin: 4px 0; }
h1, .title { font-size: 19px; font-weight: 700; } h2 { font-size: 16px; } h3, h4 { font-size: 14px; }
form { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; max-width: 340px; }
form > label:not(:has(input)) { flex: 0 0 72px; }
form > input, form > textarea { flex: 1 0 calc(100% - 82px); box-sizing: border-box; min-width: 0; }
form > label:has(input) { flex: 1 0 100%; }
input, textarea, button, select { font: inherit; }
input:not([type=checkbox]):not([type=radio]), textarea { padding: 4px 8px; border: 1px solid #8a7895; border-radius: 6px; }
button, .btn { display: inline-block; padding: 4px 12px; border: 0; border-radius: 6px; background: #b8105c; color: #fff; font-weight: 600; cursor: pointer; }
button[type=button], form button:not([type]) { background: #fff; color: #1e1226; box-shadow: inset 0 0 0 1px #8a7895; }
.header, header { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; padding: 4px 0 8px; border-bottom: 1px solid #ddd; }
.logo { font-weight: 700; color: #1e1226; text-decoration: none; cursor: pointer; }
.nav { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0; padding: 0; list-style: none; }
.nav-item { color: #a3135a; text-decoration: underline; cursor: pointer; }
a { color: #a3135a; }
main > img { float: right; width: 88px; height: auto; margin: 0 0 4px 8px; }
button:has(img) { background: #fff; box-shadow: inset 0 0 0 1px #8a7895; }
button img { vertical-align: middle; }`;

/* ------------------------------------------------------------------ Parsen der Eingabe */

interface Parsed {
  /** Inhalt von body für die Vorschau, Bildquellen ersetzt */
  body: string;
  doctype: boolean;
  compatMode: string;
  lang: string;
  title: string;
}

function parseInput(src: string): Parsed {
  // DOMParser: eigenes Dokument, Skripte werden nicht ausgeführt, Event-Handler nicht aufgerufen (MDN).
  const doc = new DOMParser().parseFromString(src, 'text/html');
  doc.querySelectorAll('img').forEach((img) => {
    const file = (img.getAttribute('src') ?? '').trim();
    img.setAttribute('src', ASSETS[file] ?? PLACEHOLDER);
    img.removeAttribute('srcset');
  });
  // iframes, object und embed in der Vorschau nicht laden
  doc.querySelectorAll('iframe[src], object, embed').forEach((el) => el.removeAttribute(el.localName === 'object' ? 'data' : 'src'));
  return {
    body: doc.body.innerHTML,
    doctype: doc.doctype !== null,
    compatMode: doc.compatMode,
    lang: (doc.documentElement.getAttribute('lang') ?? '').trim(),
    title: doc.title.trim(),
  };
}

/* ------------------------------------------------------------------ Checkliste */

type Status = 'ok' | 'offen' | 'hinweis' | 'na';

interface LessonRef {
  href: string;
  label: string;
}

interface Check {
  id: string;
  status: Status;
  title: string;
  detail: string;
  /** Einzelne Fundstellen */
  items?: string[];
  links: LessonRef[];
}

const L = {
  doc: { href: '/html/dokumentaufbau/', label: 'Aufbau eines Dokuments' },
  struktur: { href: '/html/seitenstruktur/', label: 'Seitenstruktur und Landmarks' },
  semHtml: { href: '/accessibility/semantic-html/', label: 'Semantisches HTML (Barrierefreiheit)' },
  semantik: { href: '/html/semantik/', label: 'Was Semantik bedeutet' },
  labels: { href: '/html/labels-gruppen/', label: 'Labels, fieldset und legend' },
  formulare: { href: '/accessibility/formulare/', label: 'Barrierefreie Formulare' },
  formdata: { href: '/html/formdata-buttons/', label: 'FormData und Button-Typen' },
  links: { href: '/html/links-buttons/', label: 'Links und Buttons' },
  nativ: { href: '/html/native-statt-js/', label: 'Native Elemente statt JavaScript' },
  aria: { href: '/accessibility/aria/', label: 'ARIA richtig einsetzen' },
  alt: { href: '/accessibility/bilder-alt-texte/', label: 'Bilder, Icons und Alt-Texte' },
} satisfies Record<string, LessonRef>;

const LANDMARK_ROLES = new Set(['banner', 'navigation', 'main', 'contentinfo', 'complementary', 'region', 'search', 'form']);
const FIELD_SEL =
  'input:not([type=hidden i]):not([type=submit i]):not([type=button i]):not([type=reset i]):not([type=image i]), select, textarea';

const short = (s: string, n = 40) => {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

/** Kurze Bezeichnung eines Elements für die Liste, z.B. div „Senden“ */
function describe(el: Element): string {
  const text = short(el.textContent ?? '');
  const name = el.getAttribute('name');
  if (text) return `${el.localName} „${text}“`;
  if (name) return `${el.localName} name="${name}"`;
  const src = el.localName === 'img' ? el.getAttribute('src') ?? '' : '';
  if (src.startsWith('data:')) return 'img (Bild)';
  return el.localName;
}

/** Gerendert? Ein Element in einem Teilbaum mit display: none hat keine Boxen (gemessen). */
const rendered = (el: Element) => el.getClientRects().length > 0 && !el.closest('[hidden], [aria-hidden="true"]');

interface Heading {
  level: number;
  name: string;
}
interface Landmark {
  role: string;
  name: string;
}

function walk(nodes: A11yNode[], headings: Heading[], landmarks: Landmark[]) {
  for (const n of nodes) {
    if (n.role === 'heading') headings.push({ level: n.level ?? 2, name: n.name });
    if (LANDMARK_ROLES.has(n.role)) landmarks.push({ role: n.role, name: n.name });
    walk(n.children, headings, landmarks);
  }
}

interface Analysis {
  checks: Check[];
  headings: Heading[];
  landmarks: Landmark[];
  fields: number;
  fieldsNamed: number;
  submitTypes: string[];
}

const NATIVE_INTERACTIVE = (el: Element) =>
  ['button', 'input', 'select', 'textarea', 'summary'].includes(el.localName) || (el.localName === 'a' && el.hasAttribute('href'));

function analyse(doc: Document, p: Parsed, task: TaskId): Analysis {
  const view = doc.defaultView;
  const body = doc.body;
  const checks: Check[] = [];
  const tree = buildTree(body);
  const headings: Heading[] = [];
  const landmarks: Landmark[] = [];
  walk(tree, headings, landmarks);

  /* ---- Dokument (aus dem DOMParser-Dokument) */
  checks.push({
    id: 'doctype',
    status: p.compatMode === 'CSS1Compat' ? 'ok' : 'offen',
    title: 'DOCTYPE und Standards-Modus',
    detail:
      p.compatMode === 'CSS1Compat'
        ? 'document.compatMode ist CSS1Compat: kein Quirks-Modus.'
        : `document.compatMode ist ${p.compatMode}: ${p.doctype ? 'Der DOCTYPE löst den Quirks-Modus aus.' : 'Ohne DOCTYPE parst der Browser im Quirks-Modus.'}`,
    links: [L.doc],
  });
  checks.push({
    id: 'lang',
    status: p.lang ? 'ok' : 'offen',
    title: 'Sprache am html-Element',
    detail: p.lang
      ? `lang="${p.lang}" ist gesetzt. Ob der Wert zur Sprache des Textes passt, prüft diese Liste nicht.`
      : 'Kein lang am html-Element. Screenreader wissen dann nicht sicher, wie sie den Text aussprechen sollen.',
    links: [L.doc],
  });
  checks.push({
    id: 'title',
    status: p.title ? 'ok' : 'offen',
    title: 'Seitentitel',
    detail: p.title ? `title ist „${short(p.title)}“.` : 'Kein oder ein leerer title.',
    links: [L.doc],
  });

  /* ---- Landmarks und Überschriften (a11y.ts, vereinfacht berechnet) */
  const mains = landmarks.filter((l) => l.role === 'main').length;
  checks.push({
    id: 'main',
    status: mains === 1 ? 'ok' : 'offen',
    title: 'Genau ein main-Landmark',
    detail:
      mains === 1
        ? 'Es gibt genau ein main. Screenreader können direkt zum Hauptinhalt springen.'
        : mains === 0
          ? 'Kein main-Landmark. Der Hauptinhalt ist für Screenreader kein Sprungziel.'
          : `${mains} main-Landmarks. Sichtbar soll es nur eins geben.`,
    links: [L.struktur, L.semHtml],
  });

  const h1 = headings.filter((h) => h.level === 1).length;
  checks.push({
    id: 'h1',
    status: h1 === 1 ? 'ok' : h1 === 0 ? 'offen' : 'hinweis',
    title: 'Eine h1 als Titel der Seite',
    detail:
      h1 === 1
        ? 'Eine h1 vorhanden.'
        : h1 === 0
          ? 'Keine h1. Wer sich die Überschriften auflisten lässt, findet keinen Seitentitel.'
          : `${h1} h1. Erlaubt, aber üblich ist eine h1 als Titel der Seite.`,
    links: [L.semHtml],
  });

  const jumps: string[] = [];
  let prev = 0;
  headings.forEach((h) => {
    // Jede folgende Überschrift darf höchstens eine Ebene tiefer liegen als die vorige.
    if (prev > 0 && h.level > prev + 1) jumps.push(`h${prev} → h${h.level} „${short(h.name, 30)}“`);
    prev = h.level;
  });
  checks.push({
    id: 'order',
    status: headings.length === 0 ? 'na' : jumps.length ? 'offen' : 'ok',
    title: 'Überschriften ohne Sprünge',
    detail:
      headings.length === 0
        ? 'Keine Überschriften im Accessibility Tree.'
        : jumps.length
          ? 'Eine Ebene ist übersprungen. Erlaubt ist höchstens eine Ebene tiefer als die vorige Überschrift. Zurückspringen darfst du.'
          : `Gliederung: ${headings.map((h) => `h${h.level}`).join(' → ')}.`,
    items: jumps,
    links: [L.semHtml, L.semantik],
  });

  // Heuristik: Text, der nur wie eine Überschrift aussieht
  const fake: string[] = [];
  body.querySelectorAll('p, div, span').forEach((el) => {
    if (!rendered(el) || el.closest('h1, h2, h3, h4, h5, h6, [role="heading"], button, a, label')) return;
    const cls = el.getAttribute('class') ?? '';
    const text = (el.textContent ?? '').trim();
    if (!text || text.length > 60) return;
    if (/title|heading|headline|ueberschrift/i.test(cls) && !el.querySelector('*')) {
      fake.push(`${el.localName}.${cls.split(/\s+/)[0]} „${short(text, 30)}“`);
      return;
    }
    const only = el.children.length === 1 ? el.children[0] : null;
    if (el.localName === 'p' && only && ['b', 'strong'].includes(only.localName) && (only.textContent ?? '').trim() === text) {
      const weight = Number(view?.getComputedStyle(only).fontWeight ?? 400);
      if (weight >= 600) fake.push(`p > ${only.localName} „${short(text, 30)}“ (font-weight ${weight})`);
    }
  });
  checks.push({
    id: 'fake',
    status: fake.length ? 'hinweis' : 'ok',
    title: 'Keine nachgemachten Überschriften',
    detail: fake.length
      ? 'Vermutung: Diese Elemente sehen nach Überschrift aus, sind aber keine. Leiten sie einen Abschnitt ein, nimm h1 bis h6.'
      : 'Keine fett gesetzten Absätze und keine Klassen wie „title“ ohne Überschrift gefunden.',
    items: fake,
    links: [L.semHtml],
  });

  /* ---- Formularfelder: zugänglicher Name aus dem iframe-DOM (labels) */
  const fields = Array.from(body.querySelectorAll(FIELD_SEL)).filter(rendered);
  const fieldItems: string[] = [];
  let fieldsNamed = 0;
  let fieldsWeak = 0;
  fields.forEach((f) => {
    const { name, source } = getName(f);
    const weak = source.startsWith('placeholder') || source === 'title';
    const label = f.getAttribute('name') ?? f.localName;
    if (!name) fieldItems.push(`${label}: kein Name`);
    else if (weak) {
      fieldsWeak++;
      fieldItems.push(`${label}: „${short(name, 30)}“ nur aus ${source.replace(/ \(.*/, '')}`);
    } else {
      fieldsNamed++;
      fieldItems.push(`${label}: „${short(name, 30)}“ aus ${source}`);
    }
  });
  const missing = fields.length - fieldsNamed;
  checks.push({
    id: 'fields',
    status: fields.length === 0 ? 'na' : missing === 0 ? 'ok' : 'offen',
    title: 'Jedes Feld hat ein Label',
    detail:
      fields.length === 0
        ? 'Keine Formularfelder im Markup.'
        : missing === 0
          ? 'Alle Felder haben einen Namen aus label, aria-label oder aria-labelledby.'
          : `${missing} von ${fields.length} Feldern ohne echtes Label.${fieldsWeak ? ' placeholder und title sind nur Notlösungen.' : ''}`,
    items: fieldItems,
    links: [L.labels, L.formulare],
  });

  // button.type ist eine gemessene Property: ein button ohne type ist im Formular "submit"
  const forms = Array.from(body.querySelectorAll('form'));
  const submitItems: string[] = [];
  const submitTypes: string[] = [];
  let cancelSubmits = false;
  let multiSubmit = false;
  forms.forEach((form) => {
    const buttons = Array.from(form.querySelectorAll('button, input[type=submit i], input[type=button i], input[type=reset i]')).filter(rendered);
    const submits = buttons.filter((b) => (b as HTMLButtonElement).type === 'submit');
    if (submits.length > 1) multiSubmit = true;
    buttons.forEach((b) => {
      const type = (b as HTMLButtonElement).type;
      const name = getName(b).name;
      submitTypes.push(`${short(name, 20) || b.localName}: ${type}`);
      const isCancel = /abbrech|cancel|zurück|schließen/i.test(name);
      if (isCancel && type === 'submit') {
        cancelSubmits = true;
        submitItems.push(`„${short(name, 20)}“ hat type ${type}${b.hasAttribute('type') ? '' : ' (kein type-Attribut)'}: Ein Klick schickt das Formular ab.`);
      }
    });
  });
  checks.push({
    id: 'submit',
    status: forms.length === 0 ? 'na' : cancelSubmits ? 'offen' : multiSubmit ? 'hinweis' : 'ok',
    title: 'Nur der richtige Button schickt ab',
    detail:
      forms.length === 0
        ? 'Kein form im Markup.'
        : cancelSubmits
          ? 'Ein Button ohne type ist im Formular ein Submit-Button.'
          : multiSubmit
            ? 'Mehrere Submit-Buttons. Bei Enter im Feld klickt der Browser den ersten. Ist das gewollt?'
            : 'Kein Abbrechen- oder Zurück-Button schickt das Formular ab.',
    items: submitItems,
    links: [L.formdata],
  });

  /* ---- Buttons und Links */
  const clickable: string[] = [];
  let clickableHalf = false;
  body.querySelectorAll('[onclick]').forEach((el) => {
    if (!rendered(el) || NATIVE_INTERACTIVE(el)) return;
    const role = getRole(el);
    if (role === 'button' || role === 'link') {
      clickableHalf = true;
      clickable.push(`${describe(el)}: role="${role}", Tasten fehlen`);
    } else clickable.push(`${describe(el)}: kein Tab-Stopp`);
  });
  checks.push({
    id: 'clickable',
    status: clickable.length === 0 ? 'ok' : clickableHalf && clickable.every((c) => c.includes('role=')) ? 'hinweis' : 'offen',
    title: 'Klickbares ist button oder a mit href',
    detail: clickable.length
      ? 'Diese Elemente haben einen Klick-Handler, sind aber kein natives Bedienelement.'
      : 'Kein onclick auf div, span oder a ohne href.',
    items: clickable,
    links: [L.links, L.nativ],
  });

  const noHref = Array.from(body.querySelectorAll('a:not([href])')).filter(rendered).map((a) => `${describe(a)}: kein Link, nicht fokussierbar`);
  const fakeHref = Array.from(body.querySelectorAll('a[href]'))
    .filter((a) => rendered(a) && /^\s*(#\s*$|javascript:)/i.test(a.getAttribute('href') ?? ''))
    .map((a) => `${describe(a)}: href="${a.getAttribute('href')}" führt nirgendwohin`);
  const navButtons = Array.from(body.querySelectorAll('button[onclick]'))
    .filter((b) => rendered(b) && /location|navigate|router|window\.open/i.test(b.getAttribute('onclick') ?? ''))
    .map((b) => `${describe(b)}: navigiert im Klick-Handler`);
  const roleItems = [...noHref, ...fakeHref, ...navButtons];
  checks.push({
    id: 'roles',
    status: noHref.length ? 'offen' : roleItems.length ? 'hinweis' : 'ok',
    title: 'Links navigieren, Buttons handeln',
    detail: roleItems.length
      ? 'Prüfe bei jedem Fund: Navigation oder Aktion? Navigation ist a mit echtem href, eine Aktion ein button.'
      : 'Keine Links ohne Ziel und keine Buttons, die navigieren.',
    items: roleItems,
    links: [L.links],
  });

  const controls = Array.from(body.querySelectorAll('button, a[href], [role="button"], [role="link"], input[type=submit i], input[type=button i]')).filter(rendered);
  const unnamed = controls.filter((c) => !getName(c).name).map((c) => `${c.localName}${c.querySelector('img, svg') ? ' mit Bild' : ''}: kein Name`);
  checks.push({
    id: 'names',
    status: controls.length === 0 ? 'na' : unnamed.length ? 'offen' : 'ok',
    title: 'Jeder Button und Link hat einen Namen',
    detail:
      controls.length === 0
        ? 'Keine Buttons oder Links.'
        : unnamed.length
          ? 'Ohne Namen sagt der Screenreader nur „Schalter“ oder „Link“. Bei Icon-Buttons kommt der Name aus alt, aria-label oder verstecktem Text.'
          : `Alle ${controls.length} Buttons und Links haben einen Namen.`,
    items: unnamed,
    links: [L.aria, L.alt],
  });

  /* ---- Bilder */
  const imgs = Array.from(body.querySelectorAll('img')).filter(rendered);
  const imgItems = imgs.map((img) => {
    const alt = img.getAttribute('alt');
    const where = img.closest('button, a[href]') ? ` (in ${img.closest('button') ? 'button' : 'Link'})` : '';
    if (alt === null) return `img${where}: kein alt`;
    if (alt.trim() === '') return `img${where}: alt="" (Deko, wird übersprungen)`;
    return `img${where}: alt="${short(alt, 40)}"`;
  });
  const noAlt = imgs.filter((img) => !img.hasAttribute('alt')).length;
  checks.push({
    id: 'alt',
    status: imgs.length === 0 ? 'na' : noAlt ? 'offen' : 'ok',
    title: 'Jedes Bild hat ein alt-Attribut',
    detail:
      imgs.length === 0
        ? 'Keine Bilder.'
        : noAlt
          ? 'Ohne alt weiß der Screenreader nicht, ob das Bild wichtig ist, und liest eventuell den Dateinamen vor.'
          : 'Alle Bilder haben alt. Ob der Text passt, entscheidest du: Was würdest du hinschreiben, wenn das Bild fehlt?',
    items: imgItems,
    links: [L.alt],
  });

  /* ---- Aufgabe: Inhalt erhalten und Ziel erreicht */
  const named = (re: RegExp) => controls.concat(Array.from(body.querySelectorAll('[onclick]'))).filter((el) => re.test(getName(el).name || el.textContent || ''));
  const isNativeButton = (el: Element) => getRole(el) === 'button' && ['button', 'input'].includes(el.localName);
  if (task === 'formular') {
    const send = named(/senden/i);
    checks.push({
      id: 't-fields',
      status: fields.length >= 4 ? 'ok' : 'offen',
      title: 'Alle vier Felder sind noch da',
      detail: `${fields.length} sichtbare Formularfelder gefunden.`,
      links: [L.labels],
    });
    checks.push({
      id: 't-send',
      status: send.some(isNativeButton) ? 'ok' : 'offen',
      title: '„Senden“ ist ein echter Button',
      detail: send.some(isNativeButton) ? 'Ein button oder input mit dem Namen „Senden“ ist da.' : 'Kein natives Bedienelement mit dem Namen „Senden“.',
      links: [L.formdata, L.links],
    });
  } else if (task === 'navigation') {
    const navs = landmarks.filter((l) => l.role === 'navigation');
    const navLinks = Array.from(body.querySelectorAll('nav a[href], [role="navigation"] a[href]')).filter(
      (a) => rendered(a) && !/^\s*(#\s*$|javascript:)/i.test(a.getAttribute('href') ?? ''),
    );
    checks.push({
      id: 't-nav',
      status: navs.length ? (navs.every((n) => n.name) ? 'ok' : 'hinweis') : 'offen',
      title: 'Ein navigation-Landmark mit Namen',
      detail: navs.length
        ? navs.map((n) => `navigation${n.name ? ` „${n.name}“` : ' ohne Namen'}`).join(', ')
        : 'Kein nav-Element und keine Rolle navigation.',
      links: [L.struktur],
    });
    checks.push({
      id: 't-links',
      status: navLinks.length >= 3 ? 'ok' : 'offen',
      title: 'Drei echte Links in der Navigation',
      detail: `HTML, CSS und Accessibility gehören als Links hinein. Gefunden: ${navLinks.length}.`,
      links: [L.links],
    });
    checks.push({
      id: 't-banner',
      status: landmarks.some((l) => l.role === 'banner') ? 'ok' : 'offen',
      title: 'Der Seitenkopf ist ein banner',
      detail: landmarks.some((l) => l.role === 'banner') ? 'Ein header auf Seitenebene ist da.' : 'Kein header auf Seitenebene.',
      links: [L.struktur],
    });
    checks.push({
      id: 't-search',
      status: named(/^suche$/i).some(isNativeButton) ? 'ok' : 'offen',
      title: '„Suche“ ist ein Button',
      detail: named(/^suche$/i).some(isNativeButton) ? 'Die Suche öffnet sich über einen echten Button.' : '„Suche“ ist noch kein button.',
      links: [L.links],
    });
  } else {
    const cart = named(/warenkorb/i);
    const all = named(/alle tassen/i);
    checks.push({
      id: 't-cart',
      status: cart.some(isNativeButton) ? 'ok' : 'offen',
      title: '„In den Warenkorb“ ist ein Button',
      detail: cart.some(isNativeButton) ? 'Eine Aktion, ein button.' : 'Noch kein natives Bedienelement mit diesem Namen.',
      links: [L.links],
    });
    checks.push({
      id: 't-all',
      status: all.some((el) => el.localName === 'a' && el.hasAttribute('href')) ? 'ok' : 'offen',
      title: '„Alle Tassen“ ist ein Link mit href',
      detail: all.some((el) => el.localName === 'a' && el.hasAttribute('href')) ? 'Navigation, also a mit href.' : 'Noch kein a mit href.',
      links: [L.links],
    });
    checks.push({
      id: 't-img',
      status: imgs.length >= 2 ? 'ok' : 'offen',
      title: 'Produktbild und Herz-Icon sind noch da',
      detail: `${imgs.length} sichtbare Bilder gefunden.`,
      links: [L.alt],
    });
  }

  return { checks, headings, landmarks, fields: fields.length, fieldsNamed, submitTypes };
}

/* ------------------------------------------------------------------ Komponente */

const STATUS_LABEL: Record<Status, string> = { ok: 'Erfüllt', offen: 'Offen', hinweis: 'Hinweis', na: 'Entfällt' };

/** Stand vor dem ersten Parsen */
const EMPTY: Parsed = { body: '', doctype: false, compatMode: '', lang: '', title: '' };

type View = 'html' | 'check' | 'bild';

/** Übung: drei Aufgaben, immer nur eine sichtbar. Editor, Prüfung und Vorschau teilen sich einen Platz. */
export function MarkupCheckDemo() {
  const editorId = useId();
  const [taskId, setTaskId] = useState<TaskId>('formular');
  const task = TASKS.find((t) => t.id === taskId) ?? TASKS[0];
  const [src, setSrc] = useState(task.start);
  // Das Parsen läuft im Effekt: Beim statischen Export gibt es kein DOMParser
  const [parsed, setParsed] = useState<Parsed>(EMPTY);
  const [a, setA] = useState<Analysis | null>(null);
  const [view, setView] = useState<View>('html');
  const [step, setStep] = useState(0);
  const docRef = useRef<Document | null>(null);

  // Kurz warten, bis das Tippen pausiert: weniger Neuberechnungen
  useEffect(() => {
    const t = window.setTimeout(() => setParsed(parseInput(src)), 300);
    return () => window.clearTimeout(t);
  }, [src]);

  const onRender = useCallback(
    (doc: Document) => {
      // Klicks auf Links würden das Vorschau-iframe selbst navigieren
      const marked = doc as Document & { __hiqNoNav?: boolean };
      if (!marked.__hiqNoNav) {
        marked.__hiqNoNav = true;
        doc.addEventListener(
          'click',
          (e) => {
            const t = e.target as Element | null;
            if (t && t.nodeType === 1 && t.closest('a[href]')) e.preventDefault();
          },
          true,
        );
      }
      docRef.current = doc;
      if (parsed !== EMPTY) setA(analyse(doc, parsed, taskId));
    },
    [parsed, taskId],
  );

  // Ändert sich nur der Kopf (lang, title), bleibt der body gleich und LivePreview meldet sich nicht.
  // Dann hier neu auswerten. Kind-Effekte (LivePreview setzt den body) laufen vor diesem Effekt.
  useEffect(() => {
    if (docRef.current && parsed !== EMPTY) setA(analyse(docRef.current, parsed, taskId));
  }, [parsed, taskId]);

  const load = (text: string, id: TaskId = taskId) => {
    setTaskId(id);
    setSrc(text);
    setParsed(parseInput(text));
    setStep(0);
  };

  const open = a?.checks.filter((c) => c.status === 'offen') ?? [];
  const hints = a?.checks.filter((c) => c.status === 'hinweis') ?? [];
  const todo = [...open, ...hints];
  const at = Math.min(step, Math.max(0, todo.length - 1));
  const current = todo[at];

  return (
    <MiniPlayground
      title="Markup-Check"
      task={task.goal}
      onReset={() => {
        load(task.start);
        setView('html');
      }}
      controls={<Select label="Aufgabe" value={taskId} options={TASK_OPTS} onChange={(id) => load(TASKS.find((t) => t.id === id)!.start, id)} />}
      result={
        !a
          ? 'Wird geprüft.'
          : open.length
            ? `Noch offen: ${open.length} von ${a.checks.filter((c) => c.status !== 'na').length} Punkten.`
            : `Kein Punkt ist mehr offen${hints.length ? `, ${hints.length === 1 ? 'ein Hinweis bleibt' : `${hints.length} Hinweise bleiben`}` : ''}. Ob Labels und Alt-Texte passen, entscheidest du.`
      }
      details={[
        {
          label: 'Lösung',
          content: (
            <>
              <MiniCode lang="html" code={task.solution} label={`Musterlösung: ${task.label}`} />
              <button
                type="button"
                className="btn btn-ghost hiq-load"
                onClick={() => {
                  load(task.solution);
                  setView('html');
                }}
              >
                In den Editor laden
              </button>
            </>
          ),
        },
        {
          label: 'Alle Punkte',
          content: a ? (
            <ul className="hiq-all">
              {a.checks
                .filter((c) => c.status !== 'na')
                .map((c) => (
                  <li key={c.id}>
                    <Flag status={c.status} /> {c.title}
                  </li>
                ))}
            </ul>
          ) : null,
        },
        {
          label: 'Werte',
          content: a ? (
            <>
              <Facts
                items={[
                  { label: 'document.compatMode', value: parsed.compatMode },
                  { label: 'Landmarks', value: a.landmarks.map((l) => l.role).join(', ') || 'keine' },
                  { label: 'Überschriften', value: a.headings.map((h) => `h${h.level}`).join(' → ') || 'keine' },
                  { label: 'button.type im form', value: a.submitTypes.join(', ') || 'kein Formular' },
                ]}
              />
              <p>
                Gelesen aus dem DOM der Vorschau. Rollen, Namen, Landmarks und Überschriften sind vereinfacht berechnet. Skripte
                laufen in der Vorschau nicht, fremde Bilder ersetzt ein Platzhalter.
              </p>
            </>
          ) : null,
        },
      ]}
    >
      <MiniViews
        label="Ansicht"
        value={view}
        onChange={setView}
        views={[
          {
            id: 'html',
            label: 'Editor',
            content: (
              <>
                <label htmlFor={editorId} className="sr-only">
                  Dein HTML (ganzes Dokument)
                </label>
                <textarea
                  id={editorId}
                  className="hiq-editor"
                  value={src}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  onChange={(e) => setSrc(e.target.value)}
                />
              </>
            ),
          },
          {
            id: 'check',
            label: 'Prüfung',
            content: current ? (
              <div className="hiq-step">
                <div className="hiq-step-text">
                  <p className="hiq-title">
                    <Flag status={current.status} /> {current.title}
                  </p>
                  <p>{current.detail}</p>
                  {current.items && current.items.length > 0 && (
                    <ul className="hiq-finds">
                      {current.items.map((it, i) => (
                        <li key={i}>{it}</li>
                      ))}
                    </ul>
                  )}
                  <p className="hiq-links">
                    Lektion: <Link href={current.links[0].href}>{current.links[0].label}</Link>
                  </p>
                </div>
                <div className="hiq-nav">
                  <button type="button" className="btn btn-ghost" aria-disabled={at === 0} onClick={() => at > 0 && setStep(at - 1)}>
                    Zurück
                  </button>
                  <span>
                    {at + 1} von {todo.length}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    aria-disabled={at === todo.length - 1}
                    onClick={() => at < todo.length - 1 && setStep(at + 1)}
                  >
                    Weiter
                  </button>
                </div>
              </div>
            ) : (
              <p className="hiq-done">{a ? 'Alle prüfbaren Punkte sind erfüllt.' : 'Wird geprüft.'}</p>
            ),
          },
          {
            id: 'bild',
            label: 'Vorschau',
            content: <LivePreview title="Vorschau: dein Markup" html={parsed.body} css={PREVIEW_CSS} minHeight={180} onRender={onRender} />,
          },
        ]}
      />
    </MiniPlayground>
  );
}

function Flag({ status }: { status: Status }) {
  return <span className={`hiq-flag is-${status}`}>{STATUS_LABEL[status]}</span>;
}
