'use client';

import Link from 'next/link';
import { Fragment, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Icon } from '@/components/react/Icon';
import '../../../../styles/demos/a11y-abschlusstest.css';

/*
 * Abschließender Wissenstest Accessibility (Lektion accessibility/a11y-abschlusstest).
 * Eine Frage pro Ansicht, damit jede Ansicht auch am Handy kurz bleibt.
 * Keine Punkte außer „x von y“, kein Timer, nichts wird gespeichert (nur Komponenten-State).
 * Zwei Fragen messen nach dem Prüfen im Browser nach. Dafür läuft nur fester Code aus dieser Datei.
 * Eingaben der Besucher werden nie ausgeführt.
 */

type Kind = 'Einfachauswahl' | 'Mehrfachauswahl' | 'Richtig oder falsch' | 'Vorhersage' | 'Fehlersuche' | 'Szenario';

interface Question {
  id: string;
  lesson: string;
  kind: Kind;
  q: string;
  code?: string;
  codeLang?: 'html' | 'css' | 'text';
  options: string[];
  answer: number[];
  explain: string;
  /** Fester Messcode. Läuft erst nach dem Prüfen, also nur im Browser. */
  measure?: () => string;
}

interface Group {
  id: string;
  title: string;
  questions: Question[];
}

/** Titel der verlinkten Lektionen (Pfad ohne Schrägstriche), wie im Kursplan */
const LESSONS: Record<string, string> = {
  'accessibility/grundlagen': 'Grundlagen der Barrierefreiheit',
  'accessibility/wcag-verstehen': 'WCAG-Erfolgskriterien lesen und anwenden',
  'accessibility/semantic-html': 'Semantisches HTML',
  'accessibility/screenreader-accessibility-tree': 'Screenreader und der Accessibility Tree',
  'accessibility/aria': 'ARIA richtig einsetzen',
  'accessibility/verstecken': 'hidden, inert, aria-hidden und visuell versteckt',
  'accessibility/tastatur-fokus': 'Tastatur und Fokus',
  'accessibility/roving-tabindex': 'Roving Tabindex, aria-activedescendant und Tastenkürzel',
  'accessibility/farbe-kontrast': 'Farbe und Kontrast',
  'accessibility/bilder-alt-texte': 'Bilder, Icons und Alt-Texte',
  'accessibility/zoom-reflow': 'Zoom, Reflow, Textabstände und Typografie',
  'accessibility/bewegung': 'Bewegung und Animation',
  'accessibility/audio-video': 'Audio und Video',
  'accessibility/formulare': 'Barrierefreie Formulare',
  'accessibility/formulare-vertiefung': 'Fehlermeldungen, mehrstufige Formulare und Anmeldung',
  'accessibility/live-regionen': 'Dynamische Inhalte und Live-Regionen',
  'accessibility/navigation-seitentitel': 'Navigation, Seitentitel und Single-Page-Apps',
  'accessibility/lange-listen': 'Suchergebnisse, Infinite Scrolling und virtuelle Listen',
  'accessibility/native-oder-eigen': 'Native Elemente oder eigene Komponente?',
  'accessibility/dialoge-popover': 'Dialoge, Popover und Tooltips',
  'accessibility/tabs-carousel': 'Tabs und Carousels',
  'accessibility/menues': 'Navigationsmenüs und Menu Buttons',
  'accessibility/combobox-listbox': 'Select, Listbox und Combobox',
  'accessibility/tabellen-grids': 'Tabellen und Data Grids',
  'accessibility/slider-datum': 'Slider, Fortschritt und Datumsauswahl',
  'accessibility/tree-drag-drop': 'Tree View, Drag-and-drop und Alternativen',
  'accessibility/touch-gesten': 'Touch, Gesten und Zielgrößen',
  'accessibility/mobile-screenreader': 'VoiceOver, TalkBack und externe Tastaturen',
  'accessibility/kognitive-barrierefreiheit': 'Verständlich, vorhersehbar und fehlertolerant',
  'accessibility/testen': 'Barrierefreiheit testen',
  'accessibility/debugging-audits': 'DevTools, Audits und Tests in CI',
  'accessibility/recht-bewerbung': 'Recht und Bewerbung',
  'accessibility/standards-prozess': 'WAI-ARIA, APG und Barrierefreiheit im Entwicklungsprozess',
  'accessibility/best-practices': 'Best Practices für Barrierefreiheit',
  'accessibility/a11y-antipatterns': 'Antipatterns, Overlays und Mythen',
};

const TRUE_FALSE = ['Richtig', 'Falsch'];

/** Hängt ein festes Element kurz unsichtbar in die Seite, misst und räumt wieder auf */
function withHost<T>(html: string, fn: (host: HTMLDivElement) => T): T {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:absolute;left:-10000px;top:0;width:400px;visibility:hidden;';
  host.innerHTML = html; // fester Text aus dieser Datei, nie Eingaben der Besucher
  document.body.append(host);
  try {
    return fn(host);
  } finally {
    host.remove();
  }
}

const GROUPS: Group[] = [
  {
    id: 'grundlagen',
    title: 'Grundlagen',
    questions: [
      {
        id: 'stufe-aa',
        lesson: 'accessibility/grundlagen',
        kind: 'Szenario',
        q: 'Im Vertrag steht: „Die Website erfüllt WCAG 2.2 AA.“ Was muss dafür erfüllt sein?',
        options: [
          'Alle Kriterien der Stufen A und AA',
          'Nur die Kriterien der Stufe AA',
          'Alle AA-Kriterien und die Hälfte der AAA-Kriterien',
          'Nur die neuen Kriterien aus WCAG 2.2',
        ],
        answer: [0],
        explain:
          'Die Stufen bauen aufeinander auf: AA schließt alle A-Kriterien ein. AAA pauschal für ganze Websites zu verlangen, empfiehlt das W3C nicht.',
      },
      {
        id: 'parsing',
        lesson: 'accessibility/grundlagen',
        kind: 'Richtig oder falsch',
        q: 'Ein doppeltes Attribut im HTML verstößt in WCAG 2.2 noch gegen ein eigenes Erfolgskriterium.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. 4.1.1 Parsing wurde in WCAG 2.2 gestrichen. Browser und Hilfsmittel verarbeiten solche Markup-Fehler heute selbst robust.',
      },
      {
        id: 'nicht-anwendbar',
        lesson: 'accessibility/wcag-verstehen',
        kind: 'Szenario',
        q: 'Eine Seite hat weder Video noch Audio. Was ergibt die Prüfung für 1.2.2 Untertitel (aufgezeichnet)?',
        options: [
          'Erfüllt, weil es keinen Inhalt gibt, für den das Kriterium gilt',
          'Nicht erfüllt, weil Untertitel fehlen',
          'Nur auf Stufe AAA erfüllt',
          'Die Seite kann WCAG gar nicht erfüllen',
        ],
        answer: [0],
        explain:
          'Laut Understanding Conformance ist ein Kriterium erfüllt, wenn es keinen Inhalt gibt, für den es gilt. Greift eine Ausnahme, liegt ebenfalls kein Verstoß vor.',
      },
    ],
  },
  {
    id: 'semantik',
    title: 'Semantik',
    questions: [
      {
        id: 'landmarks',
        lesson: 'accessibility/semantic-html',
        kind: 'Vorhersage',
        q: 'Dieses Markup steht direkt im `<body>`. Wie viele Landmarks (Orientierungspunkte) entstehen?',
        code: `<header>Logo</header>
<main>
  <article><header>Titel</header>…</article>
</main>
<footer>Impressum</footer>`,
        codeLang: 'html',
        options: ['3', '4', '5', '2'],
        answer: [0],
        explain:
          '`header` und `footer` direkt im `body` werden zu banner und contentinfo, dazu kommt main. Der `header` im `article` ist nur generic, also kein Landmark.',
      },
      {
        id: 'fokusmodus',
        lesson: 'accessibility/screenreader-accessibility-tree',
        kind: 'Szenario',
        q: 'Eine Nutzerin schreibt: „In eurem Suchfeld springt NVDA mit H nicht zur nächsten Überschrift.“ Was ist los?',
        options: [
          'NVDA ist im Fokusmodus, die Tasten gehen ans Feld. Esc wechselt zurück in den Lesemodus.',
          'Die Seite hat keine Überschriften.',
          'Das Suchfeld blockiert die Taste H per JavaScript.',
          'H funktioniert nur in Firefox.',
        ],
        answer: [0],
        explain:
          'Im Fokusmodus (Focus Mode) landet das H als Buchstabe im Feld. Im Lesemodus (Browse Mode) gehen die Tasten an den Screenreader, dann springt H zur Überschrift.',
      },
      {
        id: 'name-reihenfolge',
        lesson: 'accessibility/aria',
        kind: 'Vorhersage',
        q: 'Welchen zugänglichen Namen bekommt das Feld?',
        code: `<label for="q">Suche</label>
<input id="q" title="Produkte durchsuchen"
       placeholder="z. B. Schuhe">`,
        codeLang: 'html',
        options: ['„Suche“', '„Produkte durchsuchen“', '„z. B. Schuhe“', '„Suche Produkte durchsuchen“'],
        answer: [0],
        explain:
          'Das verknüpfte `label` kommt in der Reihenfolge vor `title` und `placeholder`. Der `title` wird dann zur Beschreibung, weil er nicht schon der Name ist.',
      },
      {
        id: 'aria-hidden-links',
        lesson: 'accessibility/verstecken',
        kind: 'Fehlersuche',
        q: 'Das Menü ist geschlossen und per `transform` aus dem Bild geschoben. Was ist das Problem?',
        code: `<div class="offcanvas" aria-hidden="true">
  <a href="/konto/">Mein Konto</a>
  <a href="/abmelden/">Abmelden</a>
</div>`,
        codeLang: 'html',
        options: [
          'Tab erreicht die Links weiter, der Screenreader sagt dort aber nichts.',
          'Nichts. `aria-hidden` nimmt die Links auch aus der Tab-Reihenfolge.',
          'Die Links brauchen zusätzlich `aria-hidden="false"`.',
          '`aria-hidden` ist auf einem `div` nicht erlaubt.',
        ],
        answer: [0],
        explain:
          '`aria-hidden` wirkt nur auf den Accessibility Tree, `transform` nur auf die Optik. Geschlossen gehört das Menü auf `hidden`. Soll es sichtbar, aber gesperrt sein, nimm `inert`.',
      },
    ],
  },
  {
    id: 'tastatur',
    title: 'Tastatur und Fokus',
    questions: [
      {
        id: 'focus-visible',
        lesson: 'accessibility/tastatur-fokus',
        kind: 'Szenario',
        q: 'Das Design-Team stört der Fokusrahmen, wenn man Buttons mit der Maus anklickt. Was schlägst du vor?',
        options: [
          'Den Rahmen per `:focus-visible` zeigen: bei Tastatur ja, nach einem Mausklick auf einen Button meist nicht.',
          '`outline: none` für alle Buttons. Der Hover-Stil reicht.',
          'Den Fokus nur mit einer etwas dunkleren Schrift zeigen.',
          'Den Rahmen nur auf großen Bildschirmen zeigen.',
        ],
        answer: [0],
        explain:
          '`outline: none` ohne Ersatz verstößt gegen 2.4.7 Fokus sichtbar (AA). `:focus-visible` greift, wenn der Browser den Fokus zeigen sollte. Auch Tablets haben oft eine Tastatur.',
      },
      {
        id: 'show-modal',
        lesson: 'accessibility/tastatur-fokus',
        kind: 'Mehrfachauswahl',
        q: 'Ein Dialog ist mit `showModal()` geöffnet. Was stimmt?',
        options: [
          'Der Rest der Seite ist inert.',
          'Esc schließt den Dialog.',
          'Tab kann in die Bedienleiste des Browsers, aber nie in die Seite dahinter.',
          'Du musst selbst eine Fokusfalle in JavaScript bauen.',
        ],
        answer: [0, 1, 2],
        explain:
          '`showModal()` macht den Rest der Seite inert, Esc schließt. Dass der Fokus in die Browserleiste darf, ist gewollt. Eine eigene Fokusfalle brauchst du nicht.',
      },
      {
        id: 'zeichenkuerzel',
        lesson: 'accessibility/roving-tabindex',
        kind: 'Szenario',
        q: 'Eure Mail-App springt mit der Taste `j` zur nächsten Nachricht, überall auf der Seite. Was verlangt 2.1.4?',
        options: [
          'Man kann das Kürzel abschalten oder mit Strg, Alt und Co. umbelegen, oder es gilt nur bei Fokus.',
          'Nichts. Tastenkürzel sind immer erlaubt.',
          'Ein `aria-keyshortcuts="j"` am `body` reicht.',
          'Das Kürzel muss mit `accesskey` gebaut sein.',
        ],
        answer: [0],
        explain:
          'Spracheingabe kann gesprochene Wörter als Tastendrücke senden, dann löst ein „j“ im Satz das Kürzel aus. `aria-keyshortcuts` beschreibt ein Kürzel nur, bauen musst du es selbst.',
      },
    ],
  },
  {
    id: 'wahrnehmung',
    title: 'Wahrnehmung',
    questions: [
      {
        id: 'kontrast-fett',
        lesson: 'accessibility/farbe-kontrast',
        kind: 'Einfachauswahl',
        q: 'Ein Button-Text ist 14 px groß und fett, sein Kontrast ist 3,2:1. Reicht das für AA?',
        options: [
          'Nein. 14 px fett ist kein großer Text, es braucht 4,5:1.',
          'Ja. Fetter Text braucht nur 3:1.',
          'Ja. Für Bedienelemente gilt 3:1 nach 1.4.11.',
          'Nein. Es braucht 7:1.',
        ],
        answer: [0],
        explain:
          'Groß ist Text ab etwa 24 px oder ab etwa 18,66 px fett (14 pt). 1.4.11 gilt für Rahmen und Zustände des Buttons, sein Text fällt unter 1.4.3. 7:1 ist AAA.',
      },
      {
        id: 'diagramm',
        lesson: 'accessibility/bilder-alt-texte',
        kind: 'Szenario',
        q: 'Ein Balkendiagramm zeigt die Umsätze von vier Quartalen. Was ist die beste Textalternative?',
        options: [
          'Ein kurzes `alt` mit der Kernaussage, dazu die Zahlen als Tabelle',
          '`alt=""`, weil es eine Grafik ist',
          'Alle Zahlen in einem langen `alt`-Satz',
          '`alt="umsatz-q4.png"`',
        ],
        answer: [0],
        explain:
          'Komplexe Bilder bekommen ein kurzes `alt` plus eine Langbeschreibung, etwa als Tabelle. `alt=""` hieße Deko, die Information wäre weg. Dateinamen helfen niemandem.',
      },
      {
        id: 'feste-hoehe',
        lesson: 'accessibility/zoom-reflow',
        kind: 'Fehlersuche',
        q: 'Was ist an dieser Textbox riskant?',
        code: `.teaser {
  height: 120px;
  overflow: hidden;
}`,
        codeLang: 'css',
        options: [
          'Mit größeren Textabständen (1.4.12) oder größerer Schrift wird Text abgeschnitten.',
          'Nichts. Feste Höhen sind für Text die beste Wahl.',
          '`overflow: hidden` ist in WCAG verboten.',
          'Die Box verletzt 1.4.3 Kontrast.',
        ],
        answer: [0],
        explain:
          'Mit Zeilenhöhe 1,5 und mehr Abstand braucht der Text mehr Platz, die feste Höhe schneidet ihn ab. Nimm `min-height` statt `height` und kein `overflow: hidden` an Textboxen.',
      },
      {
        id: 'ticker',
        lesson: 'accessibility/bewegung',
        kind: 'Szenario',
        q: 'Ein Börsen-Ticker neben dem Artikel aktualisiert sich alle 10 Sekunden von selbst. Braucht er nach 2.2.2 eine Steuerung?',
        options: [
          'Ja. Für automatische Updates gibt es keine 5-Sekunden-Grenze.',
          'Nein. Jedes Update dauert nur einen Moment.',
          'Nein. 2.2.2 gilt nur für Animationen.',
          'Nur, wenn er blinkt.',
        ],
        answer: [0],
        explain:
          'Was sich automatisch aktualisiert, muss man pausieren, stoppen, ausblenden oder in der Häufigkeit einstellen können. Die 5-Sekunden-Grenze gilt für Bewegung, Blinken und Scrollen.',
      },
      {
        id: 'nur-transkript',
        lesson: 'accessibility/audio-video',
        kind: 'Szenario',
        q: 'Ein Produktvideo mit Sprecherin soll WCAG 2.2 AA erfüllen. Das Team liefert nur ein Transkript. Reicht das?',
        options: [
          'Nein. Es braucht Untertitel (1.2.2) und für AA eine Audiodeskription (1.2.5).',
          'Ja. Ein Transkript deckt alle Kriterien für Video ab.',
          'Ja, wenn das Transkript auf derselben Seite steht.',
          'Nein. Es braucht zusätzlich Gebärdensprache.',
        ],
        answer: [0],
        explain:
          'Das Transkript erfüllt allein nur 1.2.3. Untertitel braucht es schon auf A, die Audiodeskription auf AA, außer alles Sichtbare wird schon gesprochen. Gebärdensprache ist AAA.',
      },
    ],
  },
  {
    id: 'formulare',
    title: 'Formulare',
    questions: [
      {
        id: 'labels-length',
        lesson: 'accessibility/formulare',
        kind: 'Vorhersage',
        q: "Was liefert `document.getElementById('email').labels.length`?",
        code: `<label for="mail">E-Mail</label>
<input id="email" type="email">`,
        codeLang: 'html',
        options: ['0', '1', '2', '`undefined`'],
        answer: [0],
        explain:
          '`for` muss genau die `id` des Felds treffen. Hier zeigt es auf „mail“, das Feld heißt „email“. Das Feld hat also kein Label, und ein Klick auf den Text setzt keinen Fokus.',
        measure: () =>
          withHost('<label for="aat-mail">E-Mail</label><input id="aat-email" type="email">', (host) => {
            const input = host.querySelector('input')!;
            const wrong = input.labels?.length ?? 0;
            host.querySelector('label')!.htmlFor = 'aat-email';
            const right = input.labels?.length ?? 0;
            return `for zeigt daneben: labels.length = ${wrong}\nfor passt zur id:  labels.length = ${right}`;
          }),
      },
      {
        id: 'aria-invalid-frueh',
        lesson: 'accessibility/formulare-vertiefung',
        kind: 'Fehlersuche',
        q: 'So steht das Feld direkt nach dem Laden im HTML. Was ist falsch?',
        code: `<label for="plz">PLZ</label>
<input id="plz" aria-invalid="true"
       aria-describedby="plz-err">
<p id="plz-err" hidden>Bitte 5 Ziffern eingeben.</p>`,
        codeLang: 'html',
        options: [
          '`aria-invalid` steht vor jeder Prüfung, und der versteckte Fehlertext wird trotzdem mitgelesen.',
          '`aria-describedby` darf nicht auf versteckte Elemente zeigen.',
          'Es fehlt `aria-required="true"`.',
          'Nichts, so ist es richtig.',
        ],
        answer: [0],
        explain:
          '`aria-invalid` setzt du erst nach einem Prüfversuch. Ein verstecktes Element, auf das `aria-describedby` direkt zeigt, zählt laut accname mit. Darum den Fehlertext leeren, nicht nur verstecken.',
      },
      {
        id: 'redundant',
        lesson: 'accessibility/formulare',
        kind: 'Mehrfachauswahl',
        q: 'Der Checkout fragt in Schritt 3 die Rechnungsadresse ab. Die Lieferadresse kam schon in Schritt 1. Was erfüllt 3.3.7 Redundante Eingabe?',
        options: [
          'Die Felder vorausfüllen',
          'Checkbox „Gleich wie Lieferadresse“',
          'Auf das Autofill des Browsers vertrauen',
          'Hinweis: „Bitte wie oben eingeben“',
        ],
        answer: [0, 1],
        explain:
          'Schon Eingegebenes übernimmst du oder bietest es zur Auswahl an. Autofill des Browsers zählt laut W3C nicht, deine Seite muss die Daten selbst bereitstellen.',
      },
    ],
  },
  {
    id: 'dynamik',
    title: 'Dynamische Inhalte',
    questions: [
      {
        id: 'status-display-none',
        lesson: 'accessibility/live-regionen',
        kind: 'Fehlersuche',
        q: 'Die Meldung soll nur für Screenreader da sein. Ein Skript setzt später den Text. Warum hört man nichts?',
        code: `<div role="status" class="sr-status"></div>
<style>
  .sr-status { display: none; }
</style>`,
        codeLang: 'html',
        options: [
          '`display: none` nimmt die Region aus dem Accessibility Tree.',
          '`role="status"` liest nur Fehler vor.',
          'Die Region braucht `aria-live="off"`.',
          'Der Text muss schon beim Laden drinstehen.',
        ],
        answer: [0],
        explain:
          'Was nicht im Baum ist, kann nicht angesagt werden. Die leere Region vorher ins DOM zu setzen ist richtig. Versteck sie aber nur optisch, mit einer Visually-hidden-Klasse.',
      },
      {
        id: 'spa-route',
        lesson: 'accessibility/navigation-seitentitel',
        kind: 'Mehrfachauswahl',
        q: 'Eine Single-Page-App wechselt von „Warenkorb“ zu „Kasse“. Was gehört dazu?',
        options: [
          'Neuen `document.title` setzen',
          'Fokus auf die neue `<h1 tabindex="-1">`',
          'Fokus auf dem geklickten Link lassen',
          'Schon beim ersten Laden den Fokus verschieben',
        ],
        answer: [0, 1],
        explain:
          'Eine SPA bringt Titel und Fokus-Neustart nicht von selbst. Der alte Link verschwindet, der Fokus fiele auf `body`. Beim ersten Laden verschiebst du nichts.',
      },
      {
        id: 'suche-live',
        lesson: 'accessibility/lange-listen',
        kind: 'Szenario',
        q: 'Beim Tippen in die Suche filtert sich die Ergebnisliste sofort. Was ist die beste Rückmeldung?',
        options: [
          'Der Fokus bleibt im Feld. Eine vorhandene `role="status"`-Region sagt kurz verzögert „12 Treffer“.',
          'Der Fokus springt zum ersten Treffer.',
          'Die ganze Liste wird zur Live-Region.',
          '`role="alert"` bei jedem Tastendruck',
        ],
        answer: [0],
        explain:
          'Die Trefferzahl ist eine Statusmeldung nach 4.1.3, die Liste liest man bei Bedarf. Ein Fokus-Sprung beim Tippen wäre ein Kontextwechsel bei Eingabe (3.2.2).',
      },
    ],
  },
  {
    id: 'komponenten',
    title: 'Komponenten',
    questions: [
      {
        id: 'switch',
        lesson: 'accessibility/native-oder-eigen',
        kind: 'Einfachauswahl',
        q: 'Du brauchst einen An-aus-Schalter für „Dunkles Design“. Welches Markup ist robust?',
        options: [
          '`<input type="checkbox" role="switch">` mit Label',
          '`<input type="checkbox" switch>`, das geht in allen Browsern',
          '`<div role="switch" aria-checked="mixed">`',
          '`<button aria-checked="true">` ohne Rolle',
        ],
        answer: [0],
        explain:
          'Die native Checkbox bringt Fokus, Leertaste und Formularwert mit, `role="switch"` macht einen Schalter daraus. Das Attribut `switch` ist experimentell (Stand Dezember 2026 nur Safari). `mixed` ist beim Switch ungültig.',
      },
      {
        id: 'popover-modal',
        lesson: 'accessibility/dialoge-popover',
        kind: 'Mehrfachauswahl',
        q: 'Was unterscheidet ein `popover="auto"` von einem `<dialog>` mit `showModal()`?',
        options: [
          'Das Popover macht den Rest der Seite nicht inert.',
          'Das Popover hat keine eigene Rolle. Die setzt du selbst.',
          'Das Popover lässt sich nicht mit Esc schließen.',
          'Das Popover setzt den Fokus immer auf sein erstes Element.',
        ],
        answer: [0, 1],
        explain:
          'Ein Popover ist nie modal. Esc und ein Klick daneben schließen es. Den Fokus verschiebt es nur, wenn darin ein Element mit `autofocus` steht.',
      },
      {
        id: 'tabs-tabindex',
        lesson: 'accessibility/tabs-carousel',
        kind: 'Fehlersuche',
        q: 'Was fehlt für das Tabs-Muster der APG?',
        code: `<div role="tablist" aria-label="Produktinfos">
  <button role="tab" aria-selected="true">Details</button>
  <button role="tab" aria-selected="false">Maße</button>
</div>`,
        codeLang: 'html',
        options: [
          '`tabindex="-1"` am nicht gewählten Tab, Pfeiltasten und je ein `tabpanel`',
          '`role="tab"` darf nicht auf einem `button` stehen.',
          '`aria-selected` muss `aria-pressed` heißen.',
          'Nichts, das Muster ist vollständig.',
        ],
        answer: [0],
        explain:
          'Nur der gewählte Tab hat `tabindex="0"`, sonst ist jeder Tab ein Tab-Stopp. ← und → wechseln. Jedes Panel hat `role="tabpanel"`, der Tab zeigt per `aria-controls` darauf.',
      },
      {
        id: 'nav-menu',
        lesson: 'accessibility/menues',
        kind: 'Szenario',
        q: 'Die Hauptnavigation eures Shops hat Untermenüs mit Links. Jemand schlägt `role="menu"` und `menuitem` vor. Was sagst du?',
        options: [
          'Lieber nicht: `nav` mit Listen und Links, Untermenüs öffnet ein Button mit `aria-expanded`.',
          'Gute Idee, so sieht das APG-Muster für Website-Navigation aus.',
          'Ja, aber nur mit `aria-haspopup="true"` an jedem Link.',
          'Egal, die Rolle ändert für Screenreader nichts.',
        ],
        answer: [0],
        explain:
          'Mit `role="menu"` erwartet Hilfstechnik ein App-Menü: ein Tab-Stopp, Pfeiltasten, Type-ahead. Für Links passt das Disclosure-Muster. Tab geht dann durch alle Links.',
      },
      {
        id: 'combobox-fokus',
        lesson: 'accessibility/combobox-listbox',
        kind: 'Vorhersage',
        q: 'Wo liegt der DOM-Fokus, und welche Option meldet der Browser als aktiv?',
        code: `<input role="combobox" aria-expanded="true"
  aria-controls="lb" aria-activedescendant="o2">
<ul id="lb" role="listbox">
  <li id="o1" role="option">Berlin</li>
  <li id="o2" role="option">Bern</li>
</ul>`,
        codeLang: 'html',
        options: [
          'Fokus im Feld, aktiv ist „Bern“',
          'Fokus auf der Option „Bern“',
          'Fokus auf der Listbox, aktiv ist „Berlin“',
          'Fokus im Feld, aktiv ist „Berlin“',
        ],
        answer: [0],
        explain:
          'Bei einer Combobox bleibt der DOM-Fokus im Feld, damit man weitertippen kann. `aria-activedescendant` zeigt per `id` auf die aktive Option, hier `o2`. Die Markierung zeichnest du selbst.',
      },
      {
        id: 'tabelle-grid',
        lesson: 'accessibility/tabellen-grids',
        kind: 'Szenario',
        q: 'Eine Bestellübersicht hat pro Zeile einen Button „Stornieren“. Was passt?',
        options: [
          'Eine `<table>` mit echten Buttons, deren Name die Bestellung nennt',
          '`role="grid"`, weil Buttons darin stehen',
          '`role="grid"`, weil es wie ein Raster aussieht',
          'Ganze Zeilen per Klick bedienbar, ohne Buttons',
        ],
        answer: [0],
        explain:
          'Ein Grid passt nur, wenn man Zellen bedient wie in einer Tabellenkalkulation. Eine Tabelle mit Buttons bleibt eine Tabelle. Eine klickbare Zeile ersetzt nie einen echten Button.',
      },
      {
        id: 'progress-unbestimmt',
        lesson: 'accessibility/slider-datum',
        kind: 'Vorhersage',
        q: 'Was gibt die Konsole aus?',
        code: `<progress max="100">Lädt …</progress>
<script>
  const bar = document.querySelector('progress');
  console.log(bar.matches(':indeterminate'), bar.position);
</script>`,
        codeLang: 'html',
        options: ['`true -1`', '`false 0`', '`true 0`', '`false -1`'],
        answer: [0],
        explain:
          'Ohne `value` ist der Fortschritt unbestimmt. Dann trifft `:indeterminate` zu, und `position` ist laut HTML-Spezifikation −1. Für Messwerte wie Speicherplatz nimmst du `<meter>`.',
        measure: () =>
          withHost('<progress max="100">Lädt …</progress>', (host) => {
            const bar = host.querySelector('progress')!;
            return `matches(':indeterminate'): ${bar.matches(':indeterminate')}\nposition: ${bar.position}`;
          }),
      },
      {
        id: 'tree-links',
        lesson: 'accessibility/tree-drag-drop',
        kind: 'Vorhersage',
        q: 'In einem Tree nach APG steht der Fokus auf dem offenen Ordner „src“. Er liegt im Ordner „projekt“. Du drückst zweimal ←. Was passiert?',
        options: [
          'Das erste ← schließt „src“, das zweite setzt den Fokus auf „projekt“.',
          'Beide ← schließen „src“, der Fokus bleibt dort.',
          'Das erste ← springt zu „projekt“, das zweite schließt „projekt“.',
          'Der Fokus verlässt den Tree.',
        ],
        answer: [0],
        explain:
          'Auf einem offenen Knoten schließt ← ihn, der Fokus bleibt. Auf einem geschlossenen Knoten oder einer Datei geht ← zum Elternknoten. → macht das Gegenteil: öffnen, dann zum ersten Kind.',
      },
    ],
  },
  {
    id: 'mobil',
    title: 'Mobil und Touch',
    questions: [
      {
        id: 'zielgroesse',
        lesson: 'accessibility/touch-gesten',
        kind: 'Szenario',
        q: 'Zwei Icon-Buttons sind je 18 × 18 px groß und stehen ohne Abstand nebeneinander. Erfüllen sie 2.5.8 Zielgröße (Minimum)?',
        options: [
          'Nein. Die gedachten 24-px-Kreise um ihre Mitten überschneiden sich.',
          'Ja. Icon-Buttons sind ausgenommen.',
          'Ja. 2.5.8 ist ein AAA-Kriterium.',
          'Nein. Es braucht immer 44 × 44 px.',
        ],
        answer: [0],
        explain:
          'Die Mitten liegen nur 18 px auseinander, die Kreise mit 24 px Durchmesser schneiden sich. Ab 6 px Abstand lägen die Mitten 24 px auseinander. 44 × 44 px ist die AAA-Regel 2.5.5.',
      },
      {
        id: 'wischgeste',
        lesson: 'accessibility/mobile-screenreader',
        kind: 'Szenario',
        q: 'Eine Bildergalerie wechselt nur per Wischgeste. Mit aktivem VoiceOver kommt die Geste nicht an. Was hilft?',
        options: [
          'Sichtbare Buttons „Vorheriges Bild“ und „Nächstes Bild“',
          'Ein `aria-label`: „Wische nach links“',
          '`touch-action: none` auf der Galerie',
          'Die Galerie mit `aria-hidden` ausblenden',
        ],
        answer: [0],
        explain:
          'Eigene Wischgesten kommen bei aktivem Screenreader meist nicht an. Buttons gehen mit Doppeltippen, mit Tastatur und mit einem einfachen Zeiger. Das verlangt auch 2.5.1 Zeigergesten.',
      },
    ],
  },
  {
    id: 'kognitiv',
    title: 'Verständlichkeit',
    questions: [
      {
        id: 'zeitlimit',
        lesson: 'accessibility/kognitive-barrierefreiheit',
        kind: 'Mehrfachauswahl',
        q: 'Eine Sitzung läuft nach 15 Minuten ohne Eingabe ab. Was erfüllt 2.2.1 Zeiteinteilung anpassbar?',
        options: [
          'Vorher warnen, mindestens 20 s zum Verlängern',
          'Das Limit vorher abschalten lassen',
          'Das Limit aufs Zehnfache stellen lassen',
          'Hinweis im Footer: Sitzungen laufen ab',
        ],
        answer: [0, 1, 2],
        explain:
          'Jede der drei Lösungen reicht. Verlängern muss mindestens zehnmal gehen. Ein Hinweis ändert am Zeitlimit nichts.',
      },
      {
        id: 'telefon',
        lesson: 'accessibility/kognitive-barrierefreiheit',
        kind: 'Szenario',
        q: 'Jemand tippt die Telefonnummer als „030 1234 567“. Das Formular meldet „Ungültiges Format“. Was ist fehlertolerant?',
        options: [
          'Die Leerzeichen selbst entfernen und die Nummer annehmen',
          'Eine genauere Meldung: „Bitte ohne Leerzeichen“',
          'Leerzeichen beim Tippen per JavaScript blockieren',
          'Ein Beispiel im Placeholder zeigen',
        ],
        answer: [0],
        explain:
          'Fehlertolerant heißt: mehrere Schreibweisen annehmen und selbst bereinigen, statt einen Fehler zu melden. Eine genauere Meldung ist gut, aber nur die zweite Wahl.',
      },
    ],
  },
  {
    id: 'testen',
    title: 'Testen',
    questions: [
      {
        id: 'tools-grenzen',
        lesson: 'accessibility/testen',
        kind: 'Szenario',
        q: 'axe meldet keine Verstöße. Die Produktmanagerin fragt: „Ist die Seite jetzt barrierefrei?“ Was antwortest du?',
        options: [
          'Noch nicht sicher. Tools finden nur einen Teil. Tastatur, Screenreader und Zoom prüfe ich von Hand.',
          'Ja. axe prüft alle Kriterien von WCAG 2.2 AA.',
          'Ja, wenn Lighthouse auch 100 Punkte zeigt.',
          'Nein. axe findet nur Kontrastfehler.',
        ],
        answer: [0],
        explain:
          'In der GOV.UK-Studie von 2017 fanden alle zehn Tools zusammen 71 % der eingebauten Barrieren, 29 % fand keins. Lighthouse 100 heißt nur: alle automatischen Audits bestanden.',
      },
      {
        id: 'incomplete',
        lesson: 'accessibility/testen',
        kind: 'Einfachauswahl',
        q: 'axe listet einen Fund unter „incomplete“. Was heißt das?',
        options: [
          'axe ist sich nicht sicher. Du prüfst den Fall selbst.',
          'Der Test ist abgebrochen und muss neu laufen.',
          'Ein sicherer Verstoß, nur ohne Kriterium',
          'Ein Fall, den du ignorieren kannst',
        ],
        answer: [0],
        explain:
          'axe meldet neben klaren Verstößen auch unsichere Fälle. „Keine Verstöße“ heißt also noch nicht „fertig“. Die unsicheren Fälle schaust du dir selbst an.',
      },
      {
        id: 'fokus-body',
        lesson: 'accessibility/debugging-audits',
        kind: 'Szenario',
        q: 'Du löschst einen Eintrag aus einer Liste. Die Live Expression `document.activeElement` zeigt danach `<body>`. Was heißt das?',
        options: [
          'Der Fokus ist verloren, weil das fokussierte Element weg ist. Setz ihn gezielt neu.',
          'Alles in Ordnung, `body` ist der normale Startpunkt.',
          'Die DevTools haben den Fokus übernommen.',
          'Der Eintrag war `inert`.',
        ],
        answer: [0],
        explain:
          'Fokus auf `body` heißt: verloren. Ein Screenreader sagt nichts, und Tastatur-Nutzer wissen nicht, wo sie stehen. Setz den Fokus nach dem Löschen bewusst, etwa auf den nächsten Eintrag.',
      },
    ],
  },
  {
    id: 'recht',
    title: 'Recht und Standards',
    questions: [
      {
        id: 'bfsg-neu',
        lesson: 'accessibility/recht-bewerbung',
        kind: 'Szenario',
        q: 'Ein Online-Shop für Verbraucher mit 25 Beschäftigten geht 2026 neu online. Was gilt nach dem BFSG?',
        options: [
          'Das BFSG gilt sofort. Für neue Shops gibt es keine Übergangsfrist.',
          'Es gilt erst nach der Übergangsfrist 2030.',
          'Gar nicht. Das BFSG gilt nur für Behörden.',
          'Gar nicht. Es gilt erst ab 50 Beschäftigten.',
        ],
        answer: [0],
        explain:
          'Das BFSG gilt seit dem 28.06.2025. Ausgenommen sind nur Kleinstunternehmen mit Dienstleistungen: unter 10 Beschäftigte und höchstens 2 Mio. € Umsatz oder Bilanzsumme. Die Fristen bis 2030 betreffen Altes.',
      },
      {
        id: 'apg-pflicht',
        lesson: 'accessibility/standards-prozess',
        kind: 'Szenario',
        q: 'Im Review heißt es: „So steht es in der APG, also ist es WCAG-Pflicht.“ Stimmt das?',
        options: [
          'Nein. Die APG ist informativ. Verbindlich ist das Erfolgskriterium.',
          'Ja. Die APG ist ein Teil von WCAG 2.2.',
          'Ja, aber nur für Stufe AAA.',
          'Nein. Die APG wurde durch WAI-ARIA 1.3 ersetzt.',
        ],
        answer: [0],
        explain:
          'WCAG sagt, was erreicht sein muss. Die APG zeigt gute Muster und Lernbeispiele. Ein Tab-Stopp pro Toolbar ist zum Beispiel eine APG-Empfehlung, keine WCAG-Pflicht.',
      },
    ],
  },
  {
    id: 'praxis',
    title: 'Praxis',
    questions: [
      {
        id: 'review',
        lesson: 'accessibility/best-practices',
        kind: 'Fehlersuche',
        q: 'Was merkst du in diesem Code-Review an?',
        code: `<div class="btn" onclick="save()">Speichern</div>
<img src="/logo.svg">
<input type="email" placeholder="E-Mail">`,
        codeLang: 'html',
        options: [
          'Das `div` mit Klick sollte ein `<button>` sein.',
          'Dem `img` fehlt das `alt`.',
          'Das Feld hat nur einen Placeholder, kein Label.',
          '`onclick` ist in HTML verboten.',
        ],
        answer: [0, 1, 2],
        explain:
          'Das `div` ist weder per Tab erreichbar, noch hat es eine Rolle. Ein fehlendes `alt` ist der Fehler F65. Der Placeholder verschwindet beim Tippen. `onclick` selbst ist erlaubt.',
      },
      {
        id: 'overlay',
        lesson: 'accessibility/a11y-antipatterns',
        kind: 'Richtig oder falsch',
        q: 'Ein Overlay-Widget mit Barrierefreiheits-Menü macht eine Website konform mit europäischem Recht.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. Overlays ändern nichts am Quellcode. Laut EDF und IAAP machen sie eine Website nicht konform mit europäischem Recht.',
      },
    ],
  },
];

/**
 * Im Quelltext steht die richtige Antwort meist zuerst. Für die Anzeige wird jede Liste fest
 * (nicht zufällig, also gleich auf Server und Client) rotiert, damit die Position nichts verrät.
 * Richtig oder falsch behält seine Reihenfolge.
 */
let rotateIndex = 0;
for (const group of GROUPS) {
  group.questions = group.questions.map((q) => {
    const shift = (rotateIndex++ * 3 + 1) % q.options.length;
    if (q.options === TRUE_FALSE || shift === 0) return q;
    const n = q.options.length;
    const to = (i: number) => (i + shift) % n;
    const options: string[] = new Array(n);
    q.options.forEach((opt, i) => {
      options[to(i)] = opt;
    });
    return { ...q, options, answer: q.answer.map(to).sort((a, b) => a - b) };
  });
}

const ALL = GROUPS.flatMap((g) => g.questions.map((q) => ({ q, group: g })));
const TOTAL = ALL.length;
const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));
const href = (lesson: string) => `/${lesson}/`;
const plain = (text: string) => text.replace(/[`*]/g, '');

/** Mini-Markdown: `code` und *kursiv*. Nur für die festen Texte in dieser Datei. */
function rich(text: string): ReactNode {
  return text.split(/(`[^`]+`|\*[^*]+\*)/).map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 1) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

type GroupStatus = 'sicher' | 'wiederholen' | 'teilweise' | 'offen';
const STATUS_TEXT: Record<GroupStatus, string> = {
  sicher: 'sicher',
  wiederholen: 'wiederholen',
  teilweise: 'bisher richtig',
  offen: 'noch offen',
};

export default function A11yFinalTest() {
  const baseId = useId();
  const [view, setView] = useState<'test' | 'results'>('test');
  // Gruppe, deren Lektionen gerade angezeigt werden (eigene Ansicht statt Aufklappen, damit die Höhe bleibt)
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const groupRef = useRef<HTMLHeadingElement>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Record<string, number[]>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [measured, setMeasured] = useState<Record<string, string>>({});
  const [hint, setHint] = useState(false);
  const [announce, setAnnounce] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const resultsRef = useRef<HTMLHeadingElement>(null);

  const isRight = (q: Question) => sameSet(picked[q.id] ?? [], q.answer);
  const focusLater = (ref: RefObject<HTMLElement | null>) => window.setTimeout(() => ref.current?.focus(), 0);

  const goTo = (i: number) => {
    setIndex(Math.max(0, Math.min(TOTAL - 1, i)));
    setOpenGroup(null);
    setHint(false);
    setAnnounce('');
    setView('test');
    focusLater(headingRef);
  };

  const showResults = () => {
    setHint(false);
    setAnnounce('');
    setOpenGroup(null);
    setView('results');
    focusLater(resultsRef);
  };

  const openLessons = (id: string) => {
    setOpenGroup(id);
    focusLater(groupRef);
  };

  const closeLessons = (id: string) => {
    setOpenGroup(null);
    window.setTimeout(() => document.getElementById(`${baseId}-lb-${id}`)?.focus(), 0);
  };

  const { q, group } = ALL[index];
  const sel = picked[q.id] ?? [];
  const multiple = q.answer.length > 1;
  const isChecked = Boolean(checked[q.id]);
  const right = isRight(q);
  const last = index === TOTAL - 1;

  const choose = (oi: number) => {
    setHint(false);
    setPicked((p) => {
      const cur = p[q.id] ?? [];
      const next = !multiple ? [oi] : cur.includes(oi) ? cur.filter((x) => x !== oi) : [...cur, oi];
      return { ...p, [q.id]: next };
    });
  };

  const check = () => {
    if (sel.length === 0) {
      setHint(true);
      setAnnounce('Wähle zuerst eine Antwort.');
      return;
    }
    setChecked((c) => ({ ...c, [q.id]: true }));
    if (q.measure) {
      let value: string;
      try {
        value = q.measure();
      } catch (err) {
        value = `Messung nicht möglich: ${err instanceof Error ? err.message : String(err)}`;
      }
      setMeasured((m) => ({ ...m, [q.id]: value }));
    }
    const correct = q.answer.map((i) => plain(q.options[i])).join(', ');
    setAnnounce(
      `${isRight(q) ? 'Richtig.' : `Nicht ganz. Richtig ${q.answer.length > 1 ? 'sind' : 'ist'}: ${correct}.`} ${plain(q.explain)}`,
    );
    // Der Fokus bleibt auf dem Button, der jetzt „Nächste Frage“ heißt.
  };

  const reset = () => {
    setPicked({});
    setChecked({});
    setMeasured({});
    setIndex(0);
    setHint(false);
    setView('test');
    setAnnounce('Test zurückgesetzt. Frage 1.');
    focusLater(headingRef);
  };

  const checkedCount = ALL.filter(({ q: x }) => checked[x.id]).length;
  const name = `${baseId}-${q.id}`;
  const headId = `${baseId}-head`;
  const resId = `${baseId}-res`;

  return (
    <div className="quiz aat">
      <p className="sr-only" role="status">
        {announce}
      </p>

      {view === 'test' ? (
        <section className="card aat-card" aria-labelledby={headId}>
          <h3 id={headId} ref={headingRef} tabIndex={-1} className="aat-head">
            Frage {index + 1} von {TOTAL}
            <span className="aat-head-group">
              <span className="sr-only">, </span>
              {group.title}
            </span>
          </h3>

          <fieldset className="aat-fieldset">
            <legend className="aat-legend">
              <span className="aat-kind">{q.kind}:</span> <span className="aat-q">{rich(q.q)}</span>
              {multiple && <span className="aat-multi">Mehrere Antworten können richtig sein.</span>}
            </legend>
            {q.code &&
              (isChecked ? (
                // Nach dem Prüfen zugeklappt, damit Antwort und Erklärung in eine Ansicht passen
                <details className="aat-code-details">
                  <summary>Code zu Frage {index + 1} anzeigen</summary>
                  <pre className="aat-pre">
                    <code>{q.code}</code>
                  </pre>
                </details>
              ) : (
                <pre className="aat-pre">
                  <code>{q.code}</code>
                </pre>
              ))}
            <div className="aat-options">
              {q.options.map((opt, oi) => {
                const isPicked = sel.includes(oi);
                const isAnswer = q.answer.includes(oi);
                // Nach dem Prüfen bleiben nur die gewählten und die richtigen Antworten stehen
                if (isChecked && !isPicked && !isAnswer) return null;
                const id = `${name}-o${oi}`;
                const state = !isChecked ? '' : isAnswer ? 'right' : 'wrong';
                return (
                  <label key={oi} htmlFor={id} className="quiz-option" data-state={state || undefined}>
                    <input
                      id={id}
                      type={multiple ? 'checkbox' : 'radio'}
                      name={name}
                      checked={isPicked}
                      disabled={isChecked}
                      onChange={() => choose(oi)}
                    />
                    <span className="quiz-opt aat-opt">{rich(opt)}</span>
                    {state === 'right' && (
                      <span className="verdict verdict-good">
                        <Icon name="check" size={16} strokeWidth={2.5} /> {isPicked ? 'Richtig' : 'Wäre richtig'}
                      </span>
                    )}
                    {state === 'wrong' && (
                      <span className="verdict verdict-bad">
                        <Icon name="cross" size={16} strokeWidth={2.5} /> Deine Wahl
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>

          {isChecked && (
            <div className={`quiz-feedback aat-feedback ${right ? 'is-right' : 'is-wrong'}`}>
              <p>
                <strong>{right ? 'Richtig.' : 'Nicht ganz.'}</strong> {rich(q.explain)}{' '}
                <span className="aat-lesson">
                  Lektion: <Link href={href(q.lesson)}>{LESSONS[q.lesson]}</Link>
                </span>
              </p>
              {measured[q.id] && (
                <div className="aat-measure">
                  <p className="aat-measure-label">Nachgeprüft in deinem Browser:</p>
                  <pre>{measured[q.id]}</pre>
                </div>
              )}
            </div>
          )}
          {hint && !isChecked && <p className="aat-hint">Wähle zuerst eine Antwort.</p>}

          <div className="aat-actions">
            <button
              type="button"
              className="btn btn-primary aat-btn"
              onClick={isChecked ? (last ? showResults : () => goTo(index + 1)) : check}
            >
              {isChecked ? (last ? 'Zur Auswertung' : 'Nächste Frage') : 'Antwort prüfen'}
            </button>
            {index > 0 && (
              <button type="button" className="btn btn-ghost aat-btn" onClick={() => goTo(index - 1)}>
                <Icon name="arrowLeft" size={16} /> Zurück
              </button>
            )}
            {!isChecked && !last && (
              <button type="button" className="btn btn-ghost aat-btn" onClick={() => goTo(index + 1)}>
                Überspringen
              </button>
            )}
            <button type="button" className="aat-linkbtn aat-to-results" onClick={showResults}>
              Auswertung
            </button>
          </div>
        </section>
      ) : openGroup ? (
        (() => {
          const g = GROUPS.find((x) => x.id === openGroup)!;
          const done = g.questions.filter((x) => checked[x.id]);
          const wrong = done.filter((x) => !isRight(x));
          const repeat = [...new Set(wrong.map((x) => x.lesson))];
          const firstWrong = wrong[0] ?? g.questions[0];
          const target = ALL.findIndex(({ q: x }) => x.id === firstWrong.id);
          return (
            <section className="card aat-card" aria-labelledby={`${baseId}-grp`}>
              <h3 id={`${baseId}-grp`} ref={groupRef} tabIndex={-1} className="aat-head">
                {g.title}: wiederholen
              </h3>
              <p className="aat-total">
                {done.length - wrong.length} von {done.length} geprüften Fragen richtig. Diese Lektionen helfen dir:
              </p>
              <ul className="aat-repeat aat-repeat-full">
                {repeat.map((l) => (
                  <li key={l}>
                    <Link href={href(l)}>{LESSONS[l]}</Link>
                  </li>
                ))}
              </ul>
              <div className="aat-actions">
                <button type="button" className="btn btn-primary aat-btn" onClick={() => closeLessons(g.id)}>
                  Zurück zur Auswertung
                </button>
                <button type="button" className="btn btn-ghost aat-btn" onClick={() => goTo(target)}>
                  Fragen ansehen
                </button>
              </div>
            </section>
          );
        })()
      ) : (
        <section className="card aat-card" aria-labelledby={resId}>
          <h3 id={resId} ref={resultsRef} tabIndex={-1} className="aat-head">
            Auswertung
          </h3>
          <p className="aat-total">
            {checkedCount === 0
              ? 'Noch keine Antwort geprüft.'
              : `${checkedCount} von ${TOTAL} Fragen geprüft. Tippe bei „wiederholen“ auf die Gruppe, um passende Lektionen zu sehen.`}
          </p>
          <ul className="aat-results">
            {GROUPS.map((g) => {
              const done = g.questions.filter((x) => checked[x.id]);
              const wrong = done.filter((x) => !isRight(x));
              const status: GroupStatus =
                wrong.length > 0
                  ? 'wiederholen'
                  : done.length === g.questions.length
                    ? 'sicher'
                    : done.length > 0
                      ? 'teilweise'
                      : 'offen';
              const repeat = [...new Set(wrong.map((x) => x.lesson))];
              const firstOpen = g.questions.find((x) => !checked[x.id]) ?? g.questions[0];
              const target = ALL.findIndex(({ q: x }) => x.id === firstOpen.id);
              const statusLine = (
                <span className="aat-status">
                  {status === 'sicher' && <Icon name="check" size={15} strokeWidth={2.5} />}
                  {status === 'wiederholen' && <Icon name="reset" size={15} strokeWidth={2.2} />}
                  {STATUS_TEXT[status]}
                  {done.length > 0 && (
                    <span className="aat-count">
                      {' '}
                      ({done.length - wrong.length} von {done.length}<span className="sr-only"> richtig</span>)
                    </span>
                  )}
                </span>
              );
              const jump = (
                <button
                  type="button"
                  className="aat-linkbtn aat-jump"
                  aria-label={`Fragen zu ${g.title}`}
                  onClick={() => goTo(target)}
                >
                  Fragen
                </button>
              );
              return (
                <li key={g.id} className="aat-result" data-status={status}>
                  {repeat.length > 0 ? (
                    <p className="aat-result-line">
                      <button
                        type="button"
                        id={`${baseId}-lb-${g.id}`}
                        className="aat-group-btn aat-group-name"
                        onClick={() => openLessons(g.id)}
                      >
                        {g.title}
                        <span className="sr-only">: Lektionen zum Wiederholen anzeigen</span>
                      </button>{' '}
                      {statusLine}
                    </p>
                  ) : (
                    <p className="aat-result-line">
                      <span className="aat-group-name">{g.title}</span> {statusLine} {status !== 'sicher' && jump}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="aat-actions">
            <button type="button" className="btn btn-primary aat-btn" onClick={() => goTo(index)}>
              Zurück zum Test
            </button>
            {checkedCount > 0 && (
              <button type="button" className="btn btn-ghost aat-btn" onClick={reset}>
                <Icon name="reset" size={16} /> Test zurücksetzen
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
