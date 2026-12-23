'use client';

import Link from 'next/link';
import { Fragment, useId, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import { getName, getRole } from '../../../../lib/a11y';
import '../../../../styles/demos/html-abschlusstest.css';

/*
 * Abschließender Wissenstest HTML (Lektion html/html-abschlusstest).
 * Eine Frage pro Seite, Zurück/Weiter, am Ende eine Auswertung pro Bereich.
 * Nach dem Prüfen: umschaltbare Ansichten Aufgabe, Erklärung und (falls vorhanden) Messung.
 * Keine Punkte außer „x von y“, kein Timer, nichts wird gespeichert.
 * Manche Fragen messen nach dem Prüfen im Browser nach. Dafür laufen nur feste Code-Schnipsel
 * aus dieser Datei (DOMParser oder losgelöste Elemente). Eingaben der Besucher werden nie ausgeführt.
 */

type Kind = 'Einfachauswahl' | 'Mehrfachauswahl' | 'Richtig oder falsch' | 'Vorhersage' | 'Fehlersuche';

interface Question {
  id: string;
  lesson: string;
  kind: Kind;
  q: string;
  code?: string;
  options: string[];
  /** Kurze Antworten zweispaltig */
  columns?: boolean;
  answer: number[];
  explain: string;
  /** Fester Messcode. Läuft erst nach dem Prüfen, also nur im Browser. */
  measure?: () => string;
  /** Wie der Wert entsteht, z.B. „gemessen“ oder „vereinfacht berechnet“ */
  measureLabel?: string;
}

/** Nach dem Prüfen zeigt jede Frage eine dieser Ansichten, so passt alles auf einen Handy-Bildschirm */
type View = 'task' | 'explain' | 'measure';

interface Area {
  id: string;
  title: string;
  questions: Question[];
}

/** Titel der verlinkten Lektionen (Pfad ohne Schrägstriche) */
const LESSONS: Record<string, string> = {
  'html/html-im-browser': 'HTML und seine Rolle im Browser',
  'html/dokumentaufbau': 'Aufbau eines Dokuments, DOCTYPE und Rendering-Modi',
  'html/elemente-attribute': 'Elemente, Attribute, globale und data-Attribute',
  'html/content-modelle': 'Verschachtelung und Content-Modelle',
  'html/entities': 'Entities und Sonderzeichen',
  'html/semantik': 'Was Semantik bedeutet',
  'html/seitenstruktur': 'header, nav, main, section, article, aside und footer',
  'html/textauszeichnung': 'Textauszeichnung: strong, em, b, i, mark und mehr',
  'html/links-buttons': 'Links und Buttons',
  'html/ueberschriften': 'Überschriftenhierarchie',
  'html/listen': 'Listen und ihre Typen',
  'accessibility/semantic-html': 'Semantisches HTML (Barrierefreiheit)',
  'accessibility/aria': 'ARIA richtig einsetzen',
  'html/formular-grundlagen': 'Aufbau und Übermittlung: form, GET und POST',
  'html/input-typen': 'Input-Typen, autocomplete und inputmode',
  'html/labels-gruppen': 'Labels, fieldset und legend',
  'html/auswahlfelder': 'Checkboxen, Radio Buttons und select',
  'html/validierung': 'Native Validierung, required, disabled und readonly',
  'html/formdata-buttons': 'FormData und Button-Typen',
  'accessibility/formulare': 'Barrierefreie Formulare',
  'html/responsive-bilder': 'Responsive Bilder mit srcset und sizes',
  'html/iframes': 'iframes und ihre Sicherheitsattribute',
  'html/bilder': 'Bilder, ihre Attribute und Lazy Loading',
  'html/picture-formate': 'picture, Art Direction und Bildformate',
  'html/svg': 'SVG oder Rastergrafik?',
  'html/audio-video': 'Audio und Video',
  'accessibility/bilder-alt-texte': 'Bilder, Icons und Alt-Texte',
  'html/dialog': 'dialog und modale Dialoge',
  'html/details-summary': 'details und summary',
  'html/popover': 'Popover API',
  'html/progress-meter': 'progress und meter',
  'html/template-slot': 'template und slot',
  'html/contenteditable': 'contenteditable und seine Tücken',
  'accessibility/tastatur-fokus': 'Tastatur und Fokus',
  'html/parsing-dom': 'Parsing, DOM und die Fehlerkorrektur des Browsers',
  'html/script-laden': 'script, async, defer und Module',
  'html/lade-events': 'DOMContentLoaded und load',
  'html/ressourcen-laden': 'Ressourcen, Prioritäten und der Critical Rendering Path',
  'html/resource-hints': 'preload, prefetch, preconnect und fetchpriority',
  'html/title-meta-viewport': 'title, Meta Description und Viewport',
  'html/canonical-open-graph': 'Canonical URLs und Open Graph',
  'html/strukturierte-daten': 'Strukturierte Daten',
  'html/native-statt-js': 'Native Elemente statt eigener JavaScript-Lösungen',
  'html/html-in-frameworks': 'HTML in Angular und React',
  'html/valides-html': 'Valides HTML und häufige Antipatterns',
};

/** Kurze Namen für die Auswertung, dieselben wie in der Tabelle der Lektion */
const SHORT: Record<string, string> = {
  'html/html-im-browser': 'HTML im Browser',
  'html/dokumentaufbau': 'Dokumentaufbau',
  'html/elemente-attribute': 'Elemente und Attribute',
  'html/content-modelle': 'Content-Modelle',
  'html/entities': 'Entities',
  'html/semantik': 'Semantik',
  'html/seitenstruktur': 'Seitenstruktur',
  'html/ueberschriften': 'Überschriften',
  'html/textauszeichnung': 'Textauszeichnung',
  'html/listen': 'Listen',
  'html/links-buttons': 'Links und Buttons',
  'accessibility/semantic-html': 'Semantic HTML',
  'accessibility/aria': 'ARIA',
  'html/formular-grundlagen': 'Formular-Grundlagen',
  'html/input-typen': 'Input-Typen',
  'html/labels-gruppen': 'Labels',
  'html/auswahlfelder': 'Auswahlfelder',
  'html/validierung': 'Validierung',
  'html/formdata-buttons': 'FormData',
  'accessibility/formulare': 'Barrierefreie Formulare',
  'html/bilder': 'Bilder',
  'html/responsive-bilder': 'Responsive Bilder',
  'html/picture-formate': 'picture und Formate',
  'html/audio-video': 'Audio und Video',
  'html/iframes': 'iframes',
  'html/svg': 'SVG',
  'accessibility/bilder-alt-texte': 'Alt-Texte',
  'html/details-summary': 'details und summary',
  'html/dialog': 'dialog',
  'html/popover': 'Popover API',
  'html/progress-meter': 'progress und meter',
  'html/template-slot': 'template und slot',
  'html/contenteditable': 'contenteditable',
  'accessibility/tastatur-fokus': 'Tastatur und Fokus',
  'html/parsing-dom': 'Parsing und DOM',
  'html/script-laden': 'script-Laden',
  'html/lade-events': 'Lade-Events',
  'html/ressourcen-laden': 'Ressourcen laden',
  'html/title-meta-viewport': 'title und Viewport',
  'html/canonical-open-graph': 'Canonical und Open Graph',
  'html/strukturierte-daten': 'Strukturierte Daten',
  'html/resource-hints': 'Resource Hints',
  'html/valides-html': 'Valides HTML',
  'html/native-statt-js': 'Native statt JS',
  'html/html-in-frameworks': 'HTML in Frameworks',
};

const TRUE_FALSE = ['Richtig', 'Falsch'];

/** Parst einen festen Schnipsel wie ein Dokument mit DOCTYPE. Skripte laufen darin nicht. */
const parse = (html: string) => new DOMParser().parseFromString('<!DOCTYPE html>' + html, 'text/html');

/** Hängt feste Elemente kurz unsichtbar in die Seite, misst und räumt wieder auf */
function withHost<T>(html: string, fn: (host: HTMLDivElement) => T): T {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;';
  host.innerHTML = html;
  document.body.append(host);
  try {
    return fn(host);
  } finally {
    host.remove();
  }
}

const AREAS: Area[] = [
  {
    id: 'grundlagen',
    title: 'Grundlagen und Dokumentstruktur',
    questions: [
      {
        id: 'crp',
        lesson: 'html/html-im-browser',
        kind: 'Einfachauswahl',
        q: 'Welche Reihenfolge beschreibt den Critical Rendering Path, vereinfacht?',
        options: [
          'Bytes → Zeichen → Tokens → DOM, dazu CSS → CSSOM, dann Render Tree → Layout → Paint → Composite',
          'DOM → Layout → CSSOM → Paint → Render Tree → Composite',
          'Bytes → DOM → Paint → Layout → Render Tree',
          'Tokens → Zeichen → Bytes → DOM → Composite → Paint',
        ],
        answer: [0],
        explain:
          'Der Browser dekodiert Bytes mit dem Encoding zu Zeichen. Der Tokenizer macht daraus Tokens, die Tree Construction den DOM. Aus CSS entsteht das CSSOM. Beides zusammen ergibt den Render Tree. Danach berechnet der Browser die Geometrie (Layout), malt (Paint) und setzt die Ebenen zusammen (Composite).',
      },
      {
        id: 'charset',
        lesson: 'html/dokumentaufbau',
        kind: 'Richtig oder falsch',
        q: 'Nennen `<meta charset>` und der HTTP-Header `Content-Type` verschiedene Encodings, gewinnt das meta-Tag.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. Der `charset` im `Content-Type`-Header hat Vorrang. Das meta-Tag ist trotzdem sinnvoll, z.B. für lokal geöffnete Dateien. Es muss vollständig in den ersten 1024 Bytes stehen, am besten als erstes Element im `head`.',
      },
      {
        id: 'dataset',
        lesson: 'html/elemente-attribute',
        kind: 'Vorhersage',
        q: 'Was gibt die Konsole aus?',
        code: `<button id="b" data-count="0" data-user-id="42">+</button>
<script>
  const b = document.getElementById('b');
  console.log(b.dataset.userId + 1, typeof b.dataset.count);
</script>`,
        options: ['`43 "number"`', '`43 "string"`', '`undefined "undefined"`', '`421 "string"`'],
        answer: [3],
        explain:
          '`data-user-id` wird zu `dataset.userId`. Die Werte sind immer Strings. Deshalb hängt `+ 1` eine 1 an, das Ergebnis ist der String `"421"`. Für eine Zahl brauchst du `Number(b.dataset.userId)`.',
        measure: () => {
          const b = parse('<button id="b" data-count="0" data-user-id="42">+</button>').getElementById('b')!;
          return `${JSON.stringify(String(b.dataset.userId) + 1)} ${JSON.stringify(typeof b.dataset.count)}`;
        },
        measureLabel: 'mit DOMParser in deinem Browser gemessen',
      },
      {
        id: 'attr-dup',
        lesson: 'html/elemente-attribute',
        kind: 'Vorhersage',
        q: 'Was liefern `input.type` und `input.outerHTML`?',
        code: '<INPUT Type="email" type="number" Name="Mail">',
        options: [
          '`"number"` und `<input type="number" name="Mail">`',
          '`"email"` und `<INPUT Type="email" Name="Mail">`',
          '`"email"` und `<input type="email" name="Mail">`',
          'Der Parser bricht wegen des doppelten Attributs ab.',
        ],
        answer: [2],
        explain:
          'Tag- und Attributnamen sind in HTML case-insensitiv. Der Parser schreibt sie klein in den DOM. Bei doppelten Attributen behält er das erste und verwirft das zweite. Das ist ein Parse-Fehler, aber kein Abbruch. Attributwerte bleiben, wie sie sind: `Mail` behält das große M.',
        measure: () => {
          const i = parse('<INPUT Type="email" type="number" Name="Mail">').querySelector('input')!;
          return `type: ${JSON.stringify(i.type)}\nouterHTML: ${i.outerHTML}`;
        },
        measureLabel: 'mit DOMParser in deinem Browser gemessen',
      },
      {
        id: 'content-model',
        lesson: 'html/content-modelle',
        kind: 'Mehrfachauswahl',
        q: 'Welche Verschachtelungen sind laut Spezifikation ungültig?',
        options: [
          '`<button type="button"><a href="/hilfe">Hilfe</a></button>`',
          '`<label>Name <input name="name"></label>`',
          '`<ul><div><li>A</li></div></ul>`',
          '`<a href="/kurs"><div>Kurs-Karte</div></a>` in einem `div`',
          '`<h2><p>Untertitel</p></h2>`',
        ],
        answer: [0, 2, 4],
        explain:
          'In `button` sind keine interaktiven Nachfahren erlaubt, also kein `a` mit `href`. `ul` erlaubt als Kinder nur `li` (plus `script` und `template`). `h2` erlaubt nur Phrasing Content, ein `p` gehört nicht hinein. Das Feld im `label` ist ein implizites Label und gültig. `a` ist transparent: In einem `div` ist Flow Content erlaubt, also auch das `div` im Link. Der Parser repariert die drei ungültigen Fälle nicht. Das findet nur ein Validator.',
        measure: () =>
          ['<button type="button"><a href="/hilfe">Hilfe</a></button>', '<ul><div><li>A</li></div></ul>', '<h2><p>Untertitel</p></h2>']
            .map((s) => parse(s).body.innerHTML)
            .join('\n'),
        measureLabel: 'DOM nach DOMParser, in deinem Browser gemessen',
      },
      {
        id: 'raw-text',
        lesson: 'html/entities',
        kind: 'Vorhersage',
        q: 'Welche Werte haben `document.title` und `s`?',
        code: `<title>A &amp; B</title>
<script>const s = "A &amp; B";</script>`,
        options: ['`"A & B"` und `"A & B"`', '`"A &amp; B"` und `"A &amp; B"`', '`"A & B"` und `"A &amp; B"`', '`"A &amp; B"` und `"A & B"`'],
        answer: [2],
        explain:
          'In `title` und `textarea` (Escapable Raw Text) löst der Parser Zeichenreferenzen auf, Tags erkennt er aber nicht. In `script` und `style` (Raw Text) löst er gar nichts auf: `&amp;` bleibt `&amp;`. In JavaScript-Strings schreibst du das Zeichen deshalb direkt.',
        measure: () => {
          const d = parse('<title>A &amp; B</title><script>const s = "A &amp; B";</script>');
          return `title: ${JSON.stringify(d.title)}\nscript-Text: ${d.querySelector('script')!.textContent}`;
        },
        measureLabel: 'mit DOMParser in deinem Browser gemessen',
      },
    ],
  },
  {
    id: 'semantik',
    title: 'Semantisches HTML',
    questions: [
      {
        id: 'wrapper',
        lesson: 'html/semantik',
        kind: 'Einfachauswahl',
        q: 'Drei Karten sollen per Grid nebeneinander stehen. Du brauchst nur eine Hülle für das Layout. Welches Element passt?',
        options: ['`section`', '`article`', '`div`', '`aside`'],
        answer: [2],
        explain:
          '`section` ist ein thematischer Abschnitt mit Überschrift, kein Styling-Wrapper. `article` ist in sich abgeschlossen, `aside` ein Randbereich. Für eine reine Layout-Hülle ohne Bedeutung ist `div` richtig. Die Karten selbst können je ein `article` sein, wenn sie für sich allein verständlich sind.',
      },
      {
        id: 'landmarks',
        lesson: 'html/seitenstruktur',
        kind: 'Vorhersage',
        q: 'Welche Landmarks entstehen aus diesem Markup?',
        code: `<body>
  <nav aria-label="Hauptmenü">…</nav>
  <main>
    <aside>Tipps zum Kurs</aside>
    <section aria-labelledby="neu">
      <h2 id="neu">Neu im Kurs</h2>
    </section>
  </main>
  <footer>…</footer>
</body>`,
        options: ['navigation', 'main', 'complementary', 'region', 'contentinfo', 'banner'],
        columns: true,
        answer: [0, 1, 2, 3, 4],
        explain:
          '`aside` auf Seitenebene oder direkt in `main` wird complementary. Die `section` hat über `aria-labelledby` einen zugänglichen Namen und wird deshalb zur region. Ohne Namen wäre sie generic. `footer` auf Seitenebene wird contentinfo. banner fehlt, weil es keinen `header` gibt.',
        measure: () => {
          const d = parse(
            '<nav aria-label="Hauptmenü">x</nav><main><aside>Tipps zum Kurs</aside><section aria-labelledby="neu"><h2 id="neu">Neu im Kurs</h2></section></main><footer>x</footer>',
          );
          return ['nav', 'main', 'aside', 'section', 'footer'].map((t) => `${t} → ${getRole(d.querySelector(t)!)}`).join('\n');
        },
        measureLabel: 'vereinfacht berechnet mit der Rollenlogik dieser Lernseite',
      },
      {
        id: 'old-price',
        lesson: 'html/textauszeichnung',
        kind: 'Einfachauswahl',
        q: 'Ein Shop zeigt den alten Preis durchgestrichen neben dem neuen. Welches Element passt für den alten Preis?',
        options: ['`<del>`', '`<s>`', '`<small>`', '`<mark>`'],
        answer: [1],
        explain:
          '`s` steht für Inhalt, der nicht mehr zutrifft, z.B. einen alten Preis. `del` und `ins` beschreiben Änderungen am Dokument, optional mit `cite` und `datetime`. `small` ist Kleingedrucktes. `mark` markiert, was in einem anderen Zusammenhang relevant ist, z.B. Suchtreffer.',
      },
      {
        id: 'a-without-href',
        lesson: 'html/links-buttons',
        kind: 'Fehlersuche',
        q: 'Was stimmt an diesem „Button“ nicht? Er öffnet den Warenkorb als Seitenleiste.',
        code: '<a class="btn" onclick="openCart()">Warenkorb</a>',
        options: [
          'Ohne `href` ist das `a` nicht fokussierbar. Tab erreicht es nicht.',
          'Ohne `href` hat es die Rolle `generic` statt `link`.',
          'Es löst eine Aktion auf der Seite aus. Das gehört in ein `<button type="button">`.',
          'Die Klasse `btn` gibt ihm die Rolle `button`.',
        ],
        answer: [0, 1, 2],
        explain:
          '`<a>` ohne `href` ist laut Spezifikation ein Platzhalter: Rolle `generic`, nicht fokussierbar, die Aktivierung tut nichts. Klassennamen haben für den Browser keine Bedeutung. Die Seitenleiste öffnet sich auf derselben Seite, also ist es eine Aktion: `button`. Führte der Klick auf eine eigene Warenkorb-Seite, wäre `<a href="/warenkorb">` richtig.',
        measure: () => {
          const a = parse('<a class="btn" onclick="openCart()">Warenkorb</a>').querySelector('a')!;
          return `Rolle: ${getRole(a)}\nist Hyperlink (:any-link): ${a.matches(':any-link')}`;
        },
        measureLabel: 'Rolle vereinfacht berechnet, :any-link in deinem Browser gemessen',
      },
      {
        id: 'heading-level',
        lesson: 'accessibility/semantic-html',
        kind: 'Einfachauswahl',
        q: 'Unter der Überschrift `<h2>Kurse</h2>` folgen Karten. Die Kartentitel sollen klein aussehen. Welches Element nimmst du für die Titel?',
        options: ['`h3`, die Größe regelt CSS', '`h5`, weil sie klein aussieht', '`strong`, Überschriften sind für Karten zu viel', '`h2`, alle Titel auf einer Seite sind gleichrangig'],
        answer: [0],
        explain:
          'Die Ebene folgt der Struktur, nicht der Optik. Die Karten sind Unterabschnitte von „Kurse“, also `h3`. Ein Sprung von `h2` auf `h5` überspringt Ebenen. Wie groß die Überschrift aussieht, regelt CSS. Mit `strong` hätten die Titel keine Überschriften-Rolle, Screenreader-Nutzer fänden die Karten nicht über die Liste der Überschriften.',
      },
      {
        id: 'label-in-name',
        lesson: 'accessibility/aria',
        kind: 'Fehlersuche',
        q: 'Eine Nutzerin mit Sprachsteuerung sagt „Klicke Jetzt bestellen“. Nichts passiert. Warum?',
        code: '<button aria-label="Absenden">Jetzt bestellen</button>',
        options: [
          '`aria-label` überschreibt den sichtbaren Text. Der Name ist „Absenden“ und enthält „Jetzt bestellen“ nicht (WCAG 2.5.3).',
          'Sprachsteuerung funktioniert nur mit Links.',
          'Der Button braucht zusätzlich `role="button"`.',
          'Der Name ist „Jetzt bestellen Absenden“, und das ist zu lang.',
        ],
        answer: [0],
        explain:
          'Bei Buttons überschreibt `aria-label` den Inhalt. Der zugängliche Name ist „Absenden“. WCAG 2.5.3 *Beschriftung im Namen* verlangt, dass der Name den sichtbaren Text enthält, am besten am Anfang. Hier reicht es, `aria-label` zu streichen. `role="button"` wäre doppelt, `button` hat die Rolle schon.',
        measure: () => {
          const r = getName(parse('<button aria-label="Absenden">Jetzt bestellen</button>').querySelector('button')!);
          return `Name: ${JSON.stringify(r.name)} (Quelle: ${r.source})`;
        },
        measureLabel: 'vereinfacht berechnet mit der Namensberechnung dieser Lernseite',
      },
      {
        id: 'component-heading',
        lesson: 'html/ueberschriften',
        kind: 'Einfachauswahl',
        q: 'Eine Produktkarte hat fest eine `h3` eingebaut. Unter „Ähnliche Produkte“ (`h2`) passt das. Auf der Startseite steht die Karte direkt unter der `h1`. Was ist die beste Lösung?',
        options: [
          'Nichts. In einer `section` passt der Browser die Ebene selbst an.',
          'Die `h3` behalten und auf der Startseite per CSS größer machen.',
          'Die Stelle, die die Karte einbaut, gibt die Ebene vor. Eine Klasse regelt die Größe.',
          'Den Titel in der Karte nur fett setzen.',
        ],
        answer: [2],
        explain:
          'Die Karte kann nicht wissen, wo sie steht. Also bekommt sie die Ebene von außen, auf der Startseite `h2`. CSS und `section` ändern die Ebene nie, und fetter Text fehlt in der Gliederung.',
      },
      {
        id: 'hidden-item',
        lesson: 'html/listen',
        kind: 'Vorhersage',
        q: 'Ada liegt auf Platz 2, ein Filter blendet sie aus. Welche Nummer steht jetzt vor Kim?',
        code: `<ol>
  <li>Mia</li>
  <li hidden>Ada</li>
  <li>Kim</li>
</ol>`,
        options: ['Die 3, denn Ada steht noch im DOM', 'Die 2', 'Keine, die Zählung bricht an der Lücke ab'],
        answer: [1],
        explain:
          'Der Browser zählt versteckte Einträge nicht mit, Kim rückt auf die 2. Soll der Platz stimmen, schreib ihn fest dazu: `<li value="3">`. In Chromium nachgeprüft.',
      },
    ],
  },
  {
    id: 'formulare',
    title: 'Formulare',
    questions: [
      {
        id: 'get-query',
        lesson: 'html/formular-grundlagen',
        kind: 'Vorhersage',
        q: 'Welche URL ruft der Browser beim Klick auf „Suchen“ auf?',
        code: `<form action="/suche?seite=2">
  <input name="q" value="rote Schuhe">
  <input type="checkbox" name="sale">
  <input type="hidden" name="lang" value="de">
  <button>Suchen</button>
</form>`,
        options: [
          '`/suche?seite=2&q=rote+Schuhe&sale=&lang=de`',
          '`/suche?seite=2&q=rote%20Schuhe&lang=de`',
          '`/suche?q=rote+Schuhe&sale=off&lang=de`',
          '`/suche?q=rote+Schuhe&lang=de`',
        ],
        answer: [3],
        explain:
          'Ohne `method` gilt GET. Bei GET ersetzt der Browser die Query aus `action`, `seite=2` geht verloren. Die nicht angehakte Checkbox fehlt ganz, es gibt kein `off` und keinen leeren Wert. Das versteckte Feld wird mitgeschickt. Leerzeichen werden in `application/x-www-form-urlencoded` zu `+`. Der Button hat kein `name` und taucht deshalb nicht auf. In Chrome mit einem echten Absenden nachgemessen.',
        measure: () => {
          const form = parse(
            '<form action="/suche?seite=2"><input name="q" value="rote Schuhe"><input type="checkbox" name="sale"><input type="hidden" name="lang" value="de"><button>Suchen</button></form>',
          ).querySelector('form')!;
          const url = new URL(form.getAttribute('action')!, 'https://shop.example');
          url.search = new URLSearchParams(new FormData(form) as unknown as Record<string, string>).toString();
          return url.pathname + url.search;
        },
        measureLabel: 'Eintragsliste mit new FormData(form) gemessen, Query wie bei GET ersetzt',
      },
      {
        id: 'from-entries',
        lesson: 'html/formdata-buttons',
        kind: 'Vorhersage',
        q: 'Was gibt die Konsole aus?',
        code: `<form id="f">
  <input type="checkbox" name="tag" value="html" checked>
  <input type="checkbox" name="tag" value="css" checked>
  <input type="checkbox" name="tag" value="js">
</form>
<script>
  console.log(Object.fromEntries(new FormData(f)));
</script>`,
        options: ['`{ tag: "html" }`', '`{ tag: "css" }`', '`{ tag: ["html", "css"] }`', '`{ tag: ["html", "css", "js"] }`'],
        answer: [1],
        explain:
          'Die nicht angehakte Checkbox fehlt. Die Eintragsliste enthält zweimal `tag`. `Object.fromEntries` behält pro Schlüssel nur den letzten Wert. Für Listen nimmst du `fd.getAll(\'tag\')`, das liefert `["html", "css"]`.',
        measure: () => {
          const form = parse(
            '<form id="f"><input type="checkbox" name="tag" value="html" checked><input type="checkbox" name="tag" value="css" checked><input type="checkbox" name="tag" value="js"></form>',
          ).querySelector('form')!;
          const fd = new FormData(form);
          return `Object.fromEntries: ${JSON.stringify(Object.fromEntries(fd))}\ngetAll('tag'): ${JSON.stringify(fd.getAll('tag'))}`;
        },
        measureLabel: 'in deinem Browser gemessen',
      },
      {
        id: 'reset',
        lesson: 'html/formdata-buttons',
        kind: 'Vorhersage',
        q: 'Was gibt die Konsole aus?',
        code: `<form id="f">
  <input id="n" name="n" value="Anna">
  <button type="reset">Zurücksetzen</button>
</form>
<script>
  n.value = 'Cara';
  f.reset();
  console.log(n.value);
</script>`,
        options: ['`""`', '`"Anna"`', '`"Cara"`'],
        answer: [1],
        explain:
          '`reset` setzt jedes Feld auf seinen Startwert zurück, bei Textfeldern auf `defaultValue`, also das `value`-Attribut. `n.value = \'Cara\'` hat nur den aktuellen Wert geändert, nicht das Attribut. MDN rät von Reset-Buttons meist ab, weil man sie leicht aus Versehen drückt.',
        measure: () => {
          const form = document.createElement('form');
          form.innerHTML = '<input name="n" value="Anna"><button type="reset">Zurücksetzen</button>';
          const n = form.querySelector('input')!;
          n.value = 'Cara';
          form.reset();
          return `n.value nach reset(): ${JSON.stringify(n.value)}`;
        },
        measureLabel: 'in deinem Browser gemessen',
      },
      {
        id: 'plz',
        lesson: 'html/input-typen',
        kind: 'Einfachauswahl',
        q: 'Welches Markup passt am besten für eine deutsche Postleitzahl?',
        options: [
          '`<input type="text" name="plz" inputmode="numeric" pattern="[0-9]{5}" autocomplete="postal-code">`',
          '`<input type="number" name="plz" maxlength="5">`',
          '`<input type="tel" name="plz">`',
          '`<input type="text" name="plz" inputmode="numeric">`, weil `inputmode` das Format prüft',
        ],
        answer: [0],
        explain:
          '`type="number"` ist für Mengen mit Hoch/Runter-Sinn, und `maxlength` gilt dort nicht. `tel` prüft kein Format. `inputmode` ist nur ein Hinweis für virtuelle Tastaturen und prüft nichts. Die Prüfung macht `pattern`, das Ausfüllen hilft `autocomplete="postal-code"`.',
      },
      {
        id: 'fieldset-width',
        lesson: 'html/labels-gruppen',
        kind: 'Fehlersuche',
        q: 'Auf dem Handy ragt das `fieldset` über die 320 px hinaus, und die Seite scrollt seitlich. Warum?',
        code: `<div style="max-width: 320px">
  <fieldset>
    <legend>Bestellung</legend>
    <pre>ABC-123456789-XYZ-987654321-SEHR-LANGE-ZEILE</pre>
  </fieldset>
</div>`,
        options: [
          'Im UA-Stylesheet steht `min-inline-size: min-content`. Das `fieldset` wird nie schmaler als sein längstes unteilbares Stück.',
          '`legend` erzwingt eine Mindestbreite von `100vw`.',
          '`max-width` wirkt auf ein `div` nicht.',
          '`fieldset` ignoriert jedes CSS zur Breite.',
        ],
        answer: [0],
        explain:
          'Laut UA-Stylesheet hat `fieldset` `min-inline-size: min-content`. Die lange `pre`-Zeile bestimmt so die Mindestbreite. Abhilfe: `fieldset { min-inline-size: 0 }`. Diese Lernseite setzt das selbst für die Fragen in ihren Tests.',
        measure: () =>
          withHost(
            '<div style="width:320px"><fieldset><legend>Bestellung</legend><pre>ABC-123456789-XYZ-987654321-SEHR-LANGE-ZEILE</pre></fieldset></div>',
            (host) => {
              const fs = host.querySelector('fieldset')!;
              const w = Math.round(fs.getBoundingClientRect().width);
              return `min-inline-size: ${getComputedStyle(fs).minInlineSize}\nBreite des fieldset: ${w} px bei 320 px Platz`;
            },
          ),
        measureLabel: 'in deinem Browser gemessen',
      },
      {
        id: 'radio-required',
        lesson: 'html/auswahlfelder',
        kind: 'Vorhersage',
        q: 'Noch ist nichts gewählt. Was liefert `rechnung.validity.valueMissing`, und was gilt, wenn die Nutzerin „Rechnung“ wählt?',
        code: `<form>
  <label><input type="radio" id="karte" name="zahlung" value="karte" required> Karte</label>
  <label><input type="radio" id="rechnung" name="zahlung" value="rechnung"> Rechnung</label>
</form>`,
        options: [
          '`false`. Nach der Wahl ist das Formular gültig.',
          '`true`. Nach der Wahl ist das Formular gültig.',
          '`true`. Nach der Wahl bleibt `karte` ungültig, weil es selbst nicht gewählt ist.',
          '`false`. Das Formular bleibt ungültig, bis „Karte“ gewählt ist.',
        ],
        answer: [1],
        explain:
          '`required` an einem Radio macht die ganze Gruppe zur Pflicht. Laut Spezifikation fehlt ein Wert, solange ein Radio der Gruppe `required` ist und keins gewählt ist. Chrome meldet `valueMissing` dann an allen Radios der Gruppe. Sobald irgendein Radio der Gruppe gewählt ist, ist die Gruppe gültig.',
        measure: () => {
          const d = parse(
            '<form><input type="radio" id="karte" name="zahlung" value="karte" required><input type="radio" id="rechnung" name="zahlung" value="rechnung"></form>',
          );
          const [karte, rechnung] = [d.getElementById('karte') as HTMLInputElement, d.getElementById('rechnung') as HTMLInputElement];
          const before = `vorher: rechnung.valueMissing = ${rechnung.validity.valueMissing}, karte.valueMissing = ${karte.validity.valueMissing}`;
          rechnung.checked = true;
          return `${before}\nnach Wahl von „Rechnung“: form.checkValidity() = ${d.querySelector('form')!.checkValidity()}`;
        },
        measureLabel: 'in deinem Browser gemessen',
      },
      {
        id: 'pattern-tooshort',
        lesson: 'html/validierung',
        kind: 'Mehrfachauswahl',
        q: 'Direkt nach dem Laden, ohne Eingabe: Welche Aussagen stimmen?',
        code: '<input id="plz" pattern="\\d{5}" minlength="5" value="1234">',
        options: [
          '`plz.validity.patternMismatch` ist `true`.',
          '`plz.validity.tooShort` ist `true`.',
          "`plz.matches(':invalid')` ist `true`.",
          "`plz.matches(':user-invalid')` ist `true`.",
        ],
        answer: [0, 2],
        explain:
          '`pattern` prüft immer, auch einen Wert aus dem Attribut. Das Muster ist verankert, `1234` passt nicht auf genau fünf Ziffern. `tooShort` zählt dagegen nur nach einer Nutzereingabe. `:invalid` greift sofort, `:user-invalid` erst nach einer Interaktion oder einem Absende-Versuch.',
        measure: () => {
          const i = parse('<input id="plz" pattern="\\d{5}" minlength="5" value="1234">').querySelector('input')!;
          return `patternMismatch: ${i.validity.patternMismatch}\ntooShort: ${i.validity.tooShort}\n:invalid: ${i.matches(':invalid')}\n:user-invalid: ${i.matches(':user-invalid')}`;
        },
        measureLabel: 'in deinem Browser gemessen',
      },
      {
        id: 'angular-novalidate',
        lesson: 'html/validierung',
        kind: 'Einfachauswahl',
        q: 'In einem Angular-Formular mit `required`-Feld zeigt der Browser beim Absenden keine eigene Fehlerblase. Warum?',
        options: [
          'Angular entfernt `required` aus dem DOM.',
          'Fehlerblasen zeigt nur Firefox.',
          'Angular setzt automatisch `novalidate` am `form`. Mit `ngNativeValidate` holst du die native Prüfung zurück.',
          '`required` wirkt nur zusammen mit `type="email"`.',
        ],
        answer: [2],
        explain:
          'Angular setzt `novalidate` automatisch, die Anzeige der Fehler übernimmt dann das Framework. `novalidate` schaltet nur die Prüfung beim Absenden ab: `validity` und `:invalid` funktionieren weiter. Der Server prüft in jedem Fall selbst.',
      },
      {
        id: 'required-text',
        lesson: 'accessibility/formulare',
        kind: 'Einfachauswahl',
        q: 'Ein Pflichtfeld ist nur mit einem roten Sternchen markiert. Was ist besser?',
        options: [
          '`required` am Feld und die Pflicht auch in Text nennen, z.B. im Label.',
          'Nichts, das rote Sternchen ist eindeutig.',
          'Nur `aria-required="true"` ergänzen, sichtbar nichts ändern.',
          'Den Placeholder „Pflichtfeld“ setzen.',
        ],
        answer: [0],
        explain:
          'Ein Sternchen allein, noch dazu nur über Farbe, erklärt sich nicht von selbst. `required` meldet die Pflicht an Screenreader und schaltet die native Prüfung ein, der Text macht sie für alle sichtbar. Der Placeholder ist kein Label und verschwindet beim Tippen.',
      },
    ],
  },
  {
    id: 'medien',
    title: 'Bilder und Medien',
    questions: [
      {
        id: 'sizes-missing',
        lesson: 'html/responsive-bilder',
        kind: 'Vorhersage',
        q: 'Viewport 1200 px, `devicePixelRatio` 1. Das Bild ist per CSS 300 px breit. Welche Datei wählt der Browser?',
        code: `<img src="foto-600.jpg"
     srcset="foto-300.jpg 300w, foto-600.jpg 600w, foto-1200.jpg 1200w"
     style="width: 300px" alt="…">`,
        options: ['`foto-300.jpg`', '`foto-600.jpg`', '`foto-1200.jpg`', 'Keine, ohne `sizes` ist das `srcset` ungültig.'],
        answer: [2],
        explain:
          'Ohne `sizes` rechnet der Browser mit `100vw`, hier also mit 1200 px Slot-Breite. Die Dichten sind 0,25, 0,5 und 1. Gewählt wird die erste Datei mit Dichte ≥ `devicePixelRatio`: `foto-1200.jpg`, viermal breiter als nötig. Mit `sizes="300px"` wäre es `foto-300.jpg`. In Chrome nachgemessen.',
      },
      {
        id: 'next-image',
        lesson: 'html/responsive-bilder',
        kind: 'Richtig oder falsch',
        q: 'Im statischen Export von Next.js mit `images: { unoptimized: true }` erzeugt `next/image` trotzdem ein `srcset`.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. Mit `unoptimized` setzt `next/image` `srcSet` und `sizes` auf `undefined`. Es entsteht ein einfaches `<img src>`. Für responsive Bilder brauchst du einen eigenen Loader oder schreibst `srcset` selbst. `NgOptimizedImage` erzeugt ein `srcset` ebenfalls nur mit Loader.',
      },
      {
        id: 'sandbox-both',
        lesson: 'html/iframes',
        kind: 'Fehlersuche',
        q: 'Eine App zeigt HTML, das Nutzer eingeben, in diesem iframe an. Was ist das Sicherheitsproblem?',
        code: `<iframe sandbox="allow-scripts allow-same-origin"
        srcdoc="…HTML aus einem Eingabefeld…"></iframe>`,
        options: [
          'Keins, `sandbox` sperrt alles Gefährliche.',
          '`srcdoc` funktioniert nicht zusammen mit `sandbox`.',
          'Nur, dass Formulare im iframe nicht abgeschickt werden.',
          'Mit beiden Flags kann ein Skript im iframe das `sandbox`-Attribut entfernen und das iframe neu laden. Dann läuft es ohne Sandbox mit der Herkunft der App.',
        ],
        answer: [3],
        explain:
          'Ein `srcdoc`-Dokument hat die Herkunft der Eltern-Seite. `allow-same-origin` lässt ihm diese Herkunft, `allow-scripts` erlaubt Skripte. Zusammen kann das Dokument sein `sandbox`-Attribut entfernen und sich neu laden. Für fremde Inhalte also nie beide zusammen.',
      },
      {
        id: 'logo-link',
        lesson: 'accessibility/bilder-alt-texte',
        kind: 'Einfachauswahl',
        q: 'Welches `alt` passt hier für das Logo?',
        code: `<a href="/">
  <img src="logo.svg" alt="???"> Startseite
</a>`,
        options: ['`alt="Startseite"`', '`alt="Logo"`', '`alt=""`', 'Gar kein `alt`-Attribut'],
        answer: [2],
        explain:
          'Der Linktext „Startseite“ liefert schon den Namen. Das Logo ist hier Deko, mit `alt=""` überspringt der Screenreader es. Mit `alt="Startseite"` hört man „Startseite“ doppelt. Ein fehlendes `alt` ist ein Fehler (F65), manche Screenreader lesen dann den Dateinamen vor. Steht das Logo allein im Link, braucht es ein `alt`, das das Ziel nennt.',
      },
      {
        id: 'hero-lazy',
        lesson: 'html/bilder',
        kind: 'Mehrfachauswahl',
        q: 'Das Titelbild ganz oben erscheint spät, und der Text darunter springt. Woran liegt das?',
        code: `<img src="hero.jpg" alt="Stadtrad vor einem Café"
     loading="lazy" fetchpriority="high">`,
        options: [
          'Wegen `loading="lazy"` wartet der Browser erst auf CSS und Layout.',
          'Ohne `decoding="async"` lädt das Bild immer zuletzt.',
          'Ohne `width` und `height` ist kein Platz reserviert.',
          'Der `alt`-Text wird zuerst angezeigt und bremst den Download.',
        ],
        answer: [0, 2],
        explain:
          'Bei `lazy` muss der Browser erst wissen, wo das Bild steht. `fetchpriority="high"` hebt dieses Warten nicht auf. Mit `width` und `height` hält er den Platz frei, `decoding` betrifft nur das Entpacken nach dem Download.',
      },
      {
        id: 'picture-alt',
        lesson: 'html/picture-formate',
        kind: 'Fehlersuche',
        q: 'Das Bild ist zu sehen, aber sein Alternativtext fehlt. Warum?',
        code: `<picture>
  <source media="(min-width: 900px)"
          srcset="breit.jpg" alt="Leuchtturm">
  <img src="klein.jpg">
</picture>`,
        options: [
          'Das `alt` gilt erst ab 900 px Breite.',
          'Das `alt` gehört an das `picture`, dann gilt es für beide Dateien.',
          'Ein `picture` kann keinen Alternativtext haben.',
          'Das `alt` gehört an das `img`. Dort gilt es für jede Datei.',
        ],
        answer: [3],
        explain:
          'Auf der Seite steht nur das `img`. `picture` und `source` liefern ihm bloß Dateien. Darum gibt es genau einen Alternativtext, und er muss zu allen Ausschnitten passen.',
        measure: () => {
          const img = parse(
            '<picture><source media="(min-width: 900px)" srcset="breit.jpg" alt="Leuchtturm"><img src="klein.jpg"></picture>',
          ).querySelector('img')!;
          return `img.alt: ${JSON.stringify(img.alt)}\nimg.hasAttribute('alt'): ${img.hasAttribute('alt')}`;
        },
        measureLabel: 'mit DOMParser in deinem Browser gemessen',
      },
      {
        id: 'svg-size',
        lesson: 'html/svg',
        kind: 'Vorhersage',
        q: 'Es gibt kein CSS für das Icon. Wie breit wird es?',
        code: `<div style="width: 400px">
  <svg viewBox="0 0 24 24">…</svg>
</div>`,
        options: ['24 px, das steht in der `viewBox`', '400 px', '0 px, ohne `width` ist es unsichtbar'],
        answer: [1],
        explain:
          'Die `viewBox` sagt nur, welcher Teil der Zeichnung zu sehen ist, ihre Zahlen sind keine Pixel. Ohne `width` und `height` wird das Inline-SVG so breit wie sein Container. Setz die Maße deshalb als Attribute.',
        measure: () =>
          withHost('<div style="width:400px"><svg viewBox="0 0 24 24"></svg></div>', (host) => {
            const w = Math.round(host.querySelector('svg')!.getBoundingClientRect().width);
            return `Breite des svg: ${w} px bei 400 px Platz`;
          }),
        measureLabel: 'in deinem Browser gemessen',
      },
      {
        id: 'video-load',
        lesson: 'html/audio-video',
        kind: 'Fehlersuche',
        q: 'Ein Klick soll das Video wechseln, aber das alte bleibt stehen. Was fehlt?',
        code: `const source = video.querySelector('source');
source.src = 'zelt.mp4';`,
        options: [
          '`video.load()` danach, damit der Browser neu auswählt.',
          '`video.play()` danach, das lädt die neue Datei.',
          '`preload="auto"` am `video`.',
        ],
        answer: [0],
        explain:
          'Der Browser hat seine Quelle schon gewählt, erst `load()` startet die Auswahl neu. `play()` spielt nur das alte Video weiter, und `preload` ist bloß ein Hinweis zum Laden. In Chromium nachgeprüft.',
      },
    ],
  },
  {
    id: 'native-elemente',
    title: 'Native interaktive Elemente',
    questions: [
      {
        id: 'return-value',
        lesson: 'html/dialog',
        kind: 'Vorhersage',
        q: 'Was gibt die Konsole aus?',
        code: `dlg.showModal();
dlg.close('ok');
dlg.showModal();
dlg.close();
console.log(dlg.returnValue);`,
        options: ['`""`', '`"ok"`', '`undefined`', '`null`'],
        answer: [1],
        explain:
          '`close(v)` setzt `returnValue` nur, wenn du einen Wert übergibst. Sonst bleibt der alte Wert stehen. Leere ihn deshalb vor dem Öffnen: `dlg.returnValue = \'\'`. In Chrome nachgemessen.',
      },
      {
        id: 'show-modal',
        lesson: 'html/dialog',
        kind: 'Mehrfachauswahl',
        q: 'Was bringt `showModal()` mit, ohne dass du es selbst bauen musst?',
        options: [
          'Der Dialog liegt im Top Layer, über jedem `z-index`.',
          'Der Rest des Dokuments ist inert.',
          'Escape schließt den Dialog (über `cancel` und `close`).',
          'Die Seite dahinter scrollt nicht mehr.',
          'Beim Schließen geht der Fokus zurück zum vorher fokussierten Element.',
        ],
        answer: [0, 1, 2, 4],
        explain:
          'Top Layer mit `::backdrop`, inerter Hintergrund, Escape und die Rückgabe des Fokus kommen mit. Das Scrollen hinter dem Dialog sperrt der Browser nicht. Darum musst du dich selbst kümmern, solange der Dialog offen ist.',
      },
      {
        id: 'method-dialog',
        lesson: 'html/dialog',
        kind: 'Fehlersuche',
        q: '„Abbrechen“ schließt den Dialog nicht, solange das Feld leer ist. Warum?',
        code: `<dialog id="d">
  <form method="dialog">
    <label>E-Mail <input name="mail" type="email" required></label>
    <button value="abbrechen">Abbrechen</button>
    <button value="ok">Speichern</button>
  </form>
</dialog>`,
        options: [
          'Der Browser validiert vor dem Schließen. „Abbrechen“ braucht `formnovalidate`.',
          '`method="dialog"` gibt es nicht, der Browser nimmt GET.',
          'Buttons in einem `dialog` brauchen `commandfor`.',
          '`value` am Button verhindert das Schließen.',
        ],
        answer: [0],
        explain:
          'Ein Submit-Button in `<form method="dialog">` startet die normale Übermittlung: Validierung, `submit`-Event, dann schließt der Dialog mit dem `value` des Buttons als `returnValue`. Ein leeres Pflichtfeld stoppt das vor dem Schließen. `formnovalidate` am Abbrechen-Button überspringt die Prüfung. In Chrome nachgemessen: ohne `formnovalidate` bleibt der Dialog offen, mit schließt er mit `returnValue` „abbrechen“.',
      },
      {
        id: 'tab-order',
        lesson: 'accessibility/tastatur-fokus',
        kind: 'Vorhersage',
        q: 'Optisch steht „Zurück“ links von „Weiter“. In welcher Reihenfolge erreicht Tab die Buttons?',
        code: `<div style="display: flex">
  <button style="order: 2">Weiter</button>
  <button style="order: 1">Zurück</button>
</div>`,
        options: ['Erst „Weiter“, dann „Zurück“', 'Erst „Zurück“, dann „Weiter“', 'Das entscheidet jeder Browser anders.'],
        answer: [0],
        explain:
          'Die Tab-Reihenfolge folgt dem DOM, nicht der Optik. `order`, `row-reverse` oder Grid-Platzierung sortieren nur die Anzeige um. Dann springt der Fokus scheinbar hin und her (WCAG 2.4.3 Fokus-Reihenfolge). Besser das HTML umsortieren. In Chrome mit der Tab-Taste nachgemessen.',
      },
      {
        id: 'details-anchor',
        lesson: 'html/details-summary',
        kind: 'Richtig oder falsch',
        q: 'Das Element mit `id="rueckgabe"` steckt in einem geschlossenen `details`. Ein Link auf `#rueckgabe` zeigt es erst, wenn jemand den Bereich von Hand aufklappt.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. Der Browser setzt `open` selbst und springt zum Ziel. Ein geschlossenes `details` ist nicht dasselbe wie `display: none`: Dort müsste dein Skript den Bereich öffnen. In Chromium nachgeprüft.',
      },
      {
        id: 'popover-manual',
        lesson: 'html/popover',
        kind: 'Einfachauswahl',
        q: 'Nach dem Speichern erscheint kurz eine Meldung. Ein Klick irgendwo soll sie nicht schließen, und die Seite bleibt bedienbar. Was passt?',
        options: ['`<div popover>`', '`<div popover="hint">`', '`<div popover="manual">`', '`<dialog>` mit `showModal()`'],
        answer: [2],
        explain:
          'Nur `manual` bleibt beim Klick daneben offen, dein Skript schließt die Meldung. Ohne Wert gilt `auto`, und das schließt beim Klick daneben genauso wie `hint`. `showModal()` sperrt die Seite dahinter.',
      },
      {
        id: 'progress-unknown',
        lesson: 'html/progress-meter',
        kind: 'Mehrfachauswahl',
        q: 'Ein Upload wird vorbereitet. Wie lange das dauert, ist unbekannt. Welche Aussagen stimmen?',
        code: `<progress id="a" max="100"></progress>
<progress id="b" max="100" value="0"></progress>`,
        options: [
          '`a` passt: Es läuft etwas, die Dauer ist offen.',
          'Beide sagen dasselbe, denn der Startwert ist immer 0.',
          'Im Skript unterscheiden sich `a.value` und `b.value`.',
          'Im Skript unterscheiden sich `a.position` und `b.position`.',
        ],
        answer: [0, 3],
        explain:
          'Ohne `value` ist der Balken unbestimmt. `value="0"` heißt dagegen: Noch nichts ist geschafft. Die Property `value` liefert in beiden Fällen 0, nur `position` ist beim unbestimmten Balken `-1`.',
        measure: () => {
          const d = parse('<progress id="a" max="100"></progress><progress id="b" max="100" value="0"></progress>');
          return [...d.querySelectorAll('progress')].map((p) => `${p.id}: value ${p.value}, position ${p.position}`).join('\n');
        },
        measureLabel: 'mit DOMParser in deinem Browser gemessen',
      },
      {
        id: 'slot-css',
        lesson: 'html/template-slot',
        kind: 'Richtig oder falsch',
        q: 'Ein `<b slot="title">` erscheint im Shadow Root einer Karte. Das CSS der Seite kann dieses `b` trotzdem gestalten.',
        options: TRUE_FALSE,
        answer: [0],
        explain:
          'Richtig. Der Slot bestimmt nur, wo das `b` zu sehen ist, im DOM bleibt es ein Kind der Karte. Abgeschirmt ist nur, was selbst im Shadow Root steht.',
        measure: () =>
          withHost('<style>.hat-slot-messung { color: rgb(184, 16, 92); }</style><div><b class="hat-slot-messung" slot="title">x</b></div>', (host) => {
            host.querySelector('div')!.attachShadow({ mode: 'open' }).innerHTML = '<slot name="title"></slot>';
            const b = host.querySelector('b')!;
            return `im Slot: ${b.assignedSlot !== null}\ncolor aus dem CSS der Seite: ${getComputedStyle(b).color}`;
          }),
        measureLabel: 'in deinem Browser gemessen',
      },
      {
        id: 'growing-field',
        lesson: 'html/contenteditable',
        kind: 'Einfachauswahl',
        q: 'Ein Kommentarfeld im Formular nimmt nur reinen Text auf und soll beim Tippen mitwachsen. Was passt am besten?',
        options: [
          '`<div contenteditable="true">`, denn nur ein `div` wächst mit',
          '`<textarea>` mit `field-sizing: content`',
          '`<div contenteditable="plaintext-only">`, das wird wie ein Feld gesendet',
          '`<input type="text">` mit `height: auto`',
        ],
        answer: [1],
        explain:
          'Ein `textarea` bringt `name`, Label und Validierung mit. Das Mitwachsen erledigt eine Zeile CSS, ältere Browser lassen das Feld einfach gleich groß. Ein bearbeitbares `div` ist kein Formularfeld und wird nicht gesendet, auch nicht mit `plaintext-only`.',
      },
    ],
  },
  {
    id: 'browser',
    title: 'HTML und der Browser',
    questions: [
      {
        id: 'adoption',
        lesson: 'html/parsing-dom',
        kind: 'Vorhersage',
        q: 'Was steht danach im DOM?',
        code: '<p><b>1<i>2</b>3</i></p>',
        options: [
          '`<p><b>1<i>2</i></b><i>3</i></p>`',
          '`<p><b>1<i>23</i></b></p>`',
          '`<p><b>1</b><i>2</i>3</p>`',
          'Nichts, der Parser bricht ab.',
        ],
        answer: [0],
        explain:
          'Falsch verschachtelte Formatierung repariert der Adoption Agency Algorithm. `</b>` schließt `b` und damit auch das offene `i`. Weil `i` noch als Formatierung aktiv ist, öffnet der Parser für die `3` ein neues `i`.',
        measure: () => parse('<p><b>1<i>2</b>3</i></p>').body.innerHTML,
        measureLabel: 'mit DOMParser in deinem Browser gemessen',
      },
      {
        id: 'innerhtml-tr',
        lesson: 'html/parsing-dom',
        kind: 'Fehlersuche',
        q: 'In der Tabelle erscheint nur „Anna42“, ohne Zeile und Zellen. Warum?',
        code: `const tmp = document.createElement('div');
tmp.innerHTML = '<tr><td>Anna</td><td>42</td></tr>';
tbody.append(...tmp.childNodes);`,
        options: [
          '`innerHTML` parst mit dem `div` als Kontext. Dort passen `tr` und `td` nicht, der Parser verwirft die Tags und behält den Text.',
          '`append` mit Spread-Syntax kopiert nur Text.',
          '`tbody` nimmt nur Zeilen aus `insertRow()` an.',
          'Der Browser sperrt `innerHTML` für Tabellen aus Sicherheitsgründen.',
        ],
        answer: [0],
        explain:
          '`innerHTML` parst mit dem Element als Kontext. In einem `div` ignoriert der Parser `tr`- und `td`-Tags, übrig bleibt der Text. Nimm ein `<template>`: In dessen Inhalt bleiben `tr` und `td` erhalten. Oder gleich `tbody.insertRow()`.',
        measure: () => {
          const div = document.createElement('div');
          div.innerHTML = '<tr><td>Anna</td><td>42</td></tr>';
          const tpl = document.createElement('template');
          tpl.innerHTML = '<tr><td>Anna</td><td>42</td></tr>';
          return `div.innerHTML: ${div.innerHTML}\ntemplate.innerHTML: ${tpl.innerHTML}`;
        },
        measureLabel: 'in deinem Browser gemessen',
      },
      {
        id: 'script-order',
        lesson: 'html/script-laden',
        kind: 'Vorhersage',
        q: 'Jedes Skript schreibt seinen Buchstaben in die Konsole. In welcher Reihenfolge?',
        code: `<head>
  <script type="module" src="m.js"></script>
  <script defer src="d.js"></script>
  <script src="c.js"></script>
</head>`,
        options: ['m, d, c', 'c, m, d', 'c, d, m', 'm, c, d'],
        answer: [1],
        explain:
          'Das klassische `c.js` hält den Parser an und läuft, sobald es geladen ist. Module sind automatisch verzögert und landen in derselben Liste wie `defer`-Skripte. Diese Liste läuft nach dem Parsen in Dokumentreihenfolge: erst `m.js`, dann `d.js`. In Chrome nachgemessen.',
      },
      {
        id: 'late-listener',
        lesson: 'html/lade-events',
        kind: 'Fehlersuche',
        q: 'Das Widget startet manchmal und manchmal nicht. Warum?',
        code: `<script async src="widget.js"></script>
<!-- widget.js:
document.addEventListener('DOMContentLoaded', initWidget);
-->`,
        options: [
          '`async`-Skripte laufen, sobald sie geladen sind, auch nach `DOMContentLoaded`. Ein Listener für ein Event, das schon vorbei ist, läuft nie.',
          '`DOMContentLoaded` feuert nur am `window`.',
          '`async`-Skripte dürfen keine Event-Listener registrieren.',
          '`DOMContentLoaded` wartet auf alle Bilder, das dauert zu lange.',
        ],
        answer: [0],
        explain:
          'Ist das Skript schnell geladen, läuft es vor dem Event, sonst danach. Prüf zuerst `document.readyState`: Ist er nicht mehr `loading`, rufst du `initWidget()` direkt auf. Oder nimm `defer`, dann läuft das Skript immer vor `DOMContentLoaded`.',
      },
      {
        id: 'render-blocking',
        lesson: 'html/ressourcen-laden',
        kind: 'Mehrfachauswahl',
        q: 'Welche dieser Elemente im `head` blockieren standardmäßig das erste Rendern?',
        options: [
          '`<link rel="stylesheet" href="app.css">`',
          '`<script src="app.js"></script>` ohne `async` und `defer`',
          '`<script defer src="app.js"></script>`',
          '`<link rel="stylesheet" href="print.css" media="print">`',
        ],
        answer: [0, 1],
        explain:
          'Stylesheets mit passendem `media` sind render-blocking. Ein klassisches Skript im `head` hält den Parser an, und weil es noch keinen `body` gibt, malt der Browser in der Zeit auch nichts. `defer`-Skripte blockieren das erste Rendern nicht. `media="print"` lädt der Browser trotzdem, aber spät und ohne zu blockieren.',
      },
    ],
  },
  {
    id: 'metadaten',
    title: 'Metadaten, SEO und Performance',
    questions: [
      {
        id: 'prefetch',
        lesson: 'html/resource-hints',
        kind: 'Einfachauswahl',
        q: 'Die Seite, die Nutzer als Nächstes am wahrscheinlichsten öffnen, braucht `checkout.js`. Die aktuelle Seite braucht die Datei nicht. Welcher Hinweis passt?',
        options: [
          '`<link rel="preload" href="/checkout.js" as="script">`',
          '`<link rel="preconnect" href="/checkout.js">`',
          '`<link rel="dns-prefetch" href="/checkout.js">`',
          '`<link rel="prefetch" href="/checkout.js">`',
        ],
        answer: [3],
        explain:
          '`prefetch` ist für eine spätere Navigation: niedrige Priorität, der Browser darf die Anfrage verschieben. `preload` ist ein Pflicht-Download für die aktuelle Seite und würde hier mit ihr um Bandbreite konkurrieren. `preconnect` und `dns-prefetch` bereiten nur Verbindung bzw. DNS für eine Herkunft vor, sie laden keine Datei. Für ganze Seiten sind Speculation Rules der moderne Weg.',
      },
      {
        id: 'fetchpriority',
        lesson: 'html/resource-hints',
        kind: 'Richtig oder falsch',
        q: '`fetchpriority="high"` sorgt dafür, dass der Browser eine Ressource früher entdeckt.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. `fetchpriority` ist ein Hinweis zur Priorität, relativ zu Ressourcen derselben Destination. Beim Entdecken hilft es nicht. Steht ein Hero-Bild nur im CSS, findet der Preload Scanner es nicht. Dann hilft `<link rel="preload" as="image" href="…" fetchpriority="high">` im `head`.',
      },
      {
        id: 'two-titles',
        lesson: 'html/title-meta-viewport',
        kind: 'Fehlersuche',
        q: 'Im Tab steht auf jeder Seite nur „Bergladen“. Warum?',
        code: `<head>
  <!-- fest in der Vorlage -->
  <title>Bergladen</title>
  <!-- pro Seite ergänzt -->
  <title>Kuppelzelt – Bergladen</title>
</head>`,
        options: [
          'Der Browser kürzt den Titel auf die Marke.',
          'Der Gedankenstrich beendet den Titel.',
          'Der letzte `title` gilt, aber erst nach einem Neuladen.',
          'Der erste `title` gewinnt. Der feste aus der Vorlage muss weg.',
        ],
        answer: [3],
        explain:
          'Bei zwei `title` nimmt der Browser den ersten. Der zweite überschreibt ihn nicht, wie du es von CSS-Regeln kennst. Sorg dafür, dass nur eine Stelle den Titel schreibt.',
        measure: () =>
          `document.title: ${JSON.stringify(parse('<title>Bergladen</title><title>Kuppelzelt – Bergladen</title>').title)}`,
        measureLabel: 'mit DOMParser in deinem Browser gemessen',
      },
      {
        id: 'og-spa',
        lesson: 'html/canonical-open-graph',
        kind: 'Fehlersuche',
        q: 'Eine Single-Page-App setzt `og:title` und `og:image` per JavaScript. In den DevTools sind beide richtig, im Chat bleibt die Vorschau leer. Warum?',
        options: [
          'Viele Vorschau-Crawler führen kein JavaScript aus. Die Tags fehlen im HTML vom Server.',
          'Open Graph wirkt nur zusammen mit `rel="canonical"`.',
          'Die Tags müssen im `body` stehen.',
          'Der Chat liest nur die Meta Description.',
        ],
        answer: [0],
        explain:
          'Die DevTools zeigen das DOM nach deinem Skript. Der Crawler liest aber oft nur das erste HTML. Schau in den Seitenquelltext: Fehlen die Tags dort, brauchst du SSR oder Prerendering.',
      },
      {
        id: 'jsonld-escape',
        lesson: 'html/strukturierte-daten',
        kind: 'Vorhersage',
        q: 'So wird JSON-LD sicher ausgegeben. Welchen Namen liest ein Programm danach aus dem JSON?',
        code: `const data = { name: 'Helm <Tour>' };
const json = JSON.stringify(data)
  .replace(/</g, '\\\\u003c');
console.log(JSON.parse(json).name);`,
        options: ['`Helm \\u003cTour>`', '`Helm &lt;Tour>`', '`Helm <Tour>`', 'Keinen, das JSON ist jetzt ungültig'],
        answer: [2],
        explain:
          '`\\u003c` ist in JSON nur eine andere Schreibweise für `<`, der Name bleibt gleich. Aber der HTML-Parser sieht kein `</script>` mehr. `&lt;` wäre falsch: In einem `script` löst der Browser das nicht auf.',
        measure: () => {
          const json = JSON.stringify({ name: 'Helm <Tour>' }).replace(/</g, '\\u003c');
          return `json: ${json}\nname: ${JSON.parse(json).name}`;
        },
        measureLabel: 'in deinem Browser gemessen',
      },
    ],
  },
  {
    id: 'praxis-interview',
    title: 'Best Practices und Frameworks',
    questions: [
      {
        id: 'details-name',
        lesson: 'html/native-statt-js',
        kind: 'Vorhersage',
        q: 'Die Nutzerin klickt auf „Rückgabe“. Was gilt danach?',
        code: `<details name="faq" open id="a">
  <summary>Versand</summary>…
</details>
<details name="faq" id="b">
  <summary>Rückgabe</summary>…
</details>`,
        options: [
          '`a.open` ist `false`, `b.open` ist `true`.',
          '`a.open` ist `true`, `b.open` ist `true`.',
          '`a.open` ist `true`, `b.open` ist `false`.',
          'Ohne JavaScript öffnet sich `b` gar nicht.',
        ],
        answer: [0],
        explain:
          '`details`-Elemente mit gleichem `name` bilden eine Gruppe. Öffnest du eins, schließt der Browser die anderen, ohne Skript. Support laut MDN: Chrome 120, Firefox 130, Safari 17.2. Für Tabs passt das trotzdem nicht: Laut Spezifikation ist `details` dafür das falsche Element.',
        measure: () =>
          withHost(
            '<details name="hat-faq-messung" open><summary>Versand</summary>x</details><details name="hat-faq-messung"><summary>Rückgabe</summary>y</details>',
            (host) => {
              const [a, b] = host.querySelectorAll('details');
              b.open = true;
              return `a.open: ${a.open}\nb.open: ${b.open}`;
            },
          ),
        measureLabel: 'in deinem Browser gemessen (b.open = true statt Klick)',
      },
      {
        id: 'no-native',
        lesson: 'html/native-statt-js',
        kind: 'Einfachauswahl',
        q: 'Für welches Muster gibt es kein natives HTML-Element, sodass du das APG-Muster selbst umsetzt?',
        options: ['Akkordeon', 'Modaler Dialog', 'Tabs mit Pfeiltasten', 'Hinweis, der über dem Inhalt aufklappt'],
        answer: [2],
        explain:
          'Akkordeon: `details` mit `name`. Modaler Dialog: `dialog` mit `showModal()`. Ein Hinweis über dem Inhalt: die Popover API. Tabs gibt es nicht nativ. Die APG verlangt `tablist`, `tab`, `tabpanel`, `aria-selected` und Pfeiltasten.',
      },
      {
        id: 'jsx-attrs',
        lesson: 'html/html-in-frameworks',
        kind: 'Vorhersage',
        q: 'Was schreibt React für dieses Element ins DOM?',
        code: '<input disabled={false} aria-hidden={false} onClick={save} key="a" />',
        options: [
          '`<input disabled="false" aria-hidden="false">`',
          '`<input aria-hidden="false">`',
          '`<input>`',
          '`<input disabled="false" onclick="save" key="a">`',
        ],
        answer: [1],
        explain:
          '`disabled={false}` entfernt das Attribut, `disabled` ist ein boolesches Attribut. `aria-hidden={false}` schreibt dagegen den String `"false"`. `key` und `onClick` erscheinen nicht im DOM: `key` braucht nur React, Event-Handler registriert React selbst. Gemessen in der verlinkten Lektion.',
      },
      {
        id: 'host-element',
        lesson: 'html/html-in-frameworks',
        kind: 'Fehlersuche',
        q: 'Der Validator meldet Fehler im HTML dieser Angular-Liste. Warum?',
        code: `<!-- ListComponent -->
<ul>
  @for (item of items; track item.id) {
    <app-item [item]="item" />
  }
</ul>
<!-- ItemComponent, selector: 'app-item' -->
<li>{{ item.name }}</li>`,
        options: [
          '`app-item` bleibt als Host-Element im DOM und steht zwischen `ul` und `li`.',
          '`@for` erzeugt pro Eintrag ein zusätzliches `div`.',
          'Angular entfernt das `ul` beim Kompilieren.',
          'Nur SSR verursacht das.',
        ],
        answer: [0],
        explain:
          'Angular rendert das Template einer Komponente in ihr Host-Element. `ul` erlaubt als Kinder aber nur `li`. Die Abhilfe ist ein Attribut-Selektor wie `li[app-item]`. Dann ist das `li` selbst das Host-Element: `<li app-item [item]="item">`. Ohne SSR fällt der Fehler nicht als Hydration-Fehler auf, ungültig ist das Markup trotzdem.',
      },
      {
        id: 'duplicate-id',
        lesson: 'html/valides-html',
        kind: 'Mehrfachauswahl',
        q: 'Eine `id` kommt doppelt vor. Welche Aussagen stimmen?',
        code: `<style>#info { color: green; }</style>
<p id="info">Versand</p>
<p id="info">Rückgabe</p>`,
        options: [
          '`getElementById(\'info\')` liefert nur „Versand“.',
          'Das CSS färbt nur „Versand“.',
          'Das CSS färbt beide Absätze.',
          'Der Browser meldet die doppelte `id` in der Konsole.',
          'Ein Validator meldet die doppelte `id`.',
        ],
        answer: [0, 2, 4],
        explain:
          'Skripte, Labels und ARIA-Verweise nehmen das erste Element, CSS trifft beide. Darum sieht die Seite richtig aus, und der Fehler fällt erst beim Klicken auf. Der Browser sagt dazu nichts, das macht nur ein Validator.',
        measure: () => {
          const d = parse('<p id="info">Versand</p><p id="info">Rückgabe</p>');
          return `getElementById: ${d.getElementById('info')!.textContent}\nTreffer für #info: ${d.querySelectorAll('#info').length}`;
        },
        measureLabel: 'mit DOMParser in deinem Browser gemessen',
      },
    ],
  },
];

const ALL = AREAS.flatMap((a) => a.questions.map((q) => ({ ...q, areaId: a.id })));
const FIRST_OF_AREA: Record<string, number> = Object.fromEntries(AREAS.map((a) => [a.id, ALL.findIndex((q) => q.areaId === a.id)]));
const SUMMARY = ALL.length;
const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));
const href = (lesson: string) => `/${lesson}/`;

/** Mini-Markdown: `code` und *kursiv*. Nur für die festen Texte in dieser Datei. */
function rich(text: string): ReactNode {
  return text.split(/(`[^`]+`|\*[^*]+\*)/).map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 1) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export default function HtmlFinalTest() {
  const baseId = useId();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Record<string, number[]>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [measured, setMeasured] = useState<Record<string, string>>({});
  const [view, setView] = useState<View>('task');
  const [openArea, setOpenArea] = useState<string | null>(null);
  const posRef = useRef<HTMLParagraphElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLHeadingElement>(null);

  const isRight = (q: Question) => sameSet(picked[q.id] ?? [], q.answer);
  // Fokus erst nach dem Rendern verschieben
  const focusLater = (el: () => HTMLElement | null) => window.setTimeout(() => el()?.focus(), 0);

  const go = (next: number, focus = true) => {
    const target = Math.max(0, Math.min(SUMMARY, next));
    setIndex(target);
    setView('task');
    if (focus) focusLater(() => (target === SUMMARY ? summaryRef.current : posRef.current));
  };

  const choose = (q: Question, oi: number) => {
    const multiple = q.answer.length > 1;
    setPicked((p) => {
      const sel = p[q.id] ?? [];
      const next = !multiple ? [oi] : sel.includes(oi) ? sel.filter((x) => x !== oi) : [...sel, oi];
      return { ...p, [q.id]: next };
    });
  };

  const check = (q: Question) => {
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
    setView('explain');
    focusLater(() => feedbackRef.current);
  };

  const restart = () => {
    setPicked({});
    setChecked({});
    setMeasured({});
    setOpenArea(null);
    go(0);
  };

  const checkedCount = ALL.filter((q) => checked[q.id]).length;
  const rightCount = ALL.filter((q) => checked[q.id] && isRight(q)).length;
  const current = index < SUMMARY ? ALL[index] : null;
  const multiple = current !== null && current.answer.length > 1;
  const isDone = current !== null && Boolean(checked[current.id]);
  const views: [View, string][] = [
    ['task', 'Aufgabe'],
    ['explain', 'Erklärung'],
    ...(current && measured[current.id] ? [['measure', 'Messung'] as [View, string]] : []),
  ];
  const selectId = `${baseId}-area`;

  return (
    <section className="card hat not-prose" aria-label="Abschlusstest HTML">
      <div className="hat-top">
        <label htmlFor={selectId} className="sr-only">
          Bereich wählen
        </label>
        <select
          id={selectId}
          className="hat-select"
          value={current ? current.areaId : 'summary'}
          onChange={(e) => go(e.target.value === 'summary' ? SUMMARY : FIRST_OF_AREA[e.target.value], false)}
        >
          {AREAS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title}
            </option>
          ))}
          <option value="summary">Auswertung</option>
        </select>
        <p ref={posRef} tabIndex={-1} className="hat-pos">
          {current ? (
            <>
              <span aria-hidden="true">
                {index + 1}/{ALL.length}
              </span>
              <span className="sr-only">
                Frage {index + 1} von {ALL.length}
              </span>
            </>
          ) : null}
        </p>
      </div>

      {current ? (
        <Fragment key={current.id}>
          {isDone && (
            <div className="hat-views" role="group" aria-label="Ansicht">
              {views.map(([v, label]) => (
                <button key={v} type="button" className="hat-view" aria-pressed={view === v} onClick={() => setView(v)}>
                  {label}
                </button>
              ))}
            </div>
          )}

          {(!isDone || view === 'task') && (
            <fieldset className="hat-fieldset">
              <legend className="hat-q">
                <span className="hat-kind">
                  {current.kind}
                  {multiple && current.kind !== 'Mehrfachauswahl' ? ' (mehrere Antworten)' : ''}:
                </span>{' '}
                {rich(current.q)}
              </legend>
              {current.code && (
                <pre className="hat-code" tabIndex={0}>
                  <code>{current.code}</code>
                </pre>
              )}
              <div className={current.columns ? 'hat-options hat-options-2' : 'hat-options'}>
                {current.options.map((opt, oi) => {
                  const id = `${baseId}-${current.id}-o${oi}`;
                  const isPicked = (picked[current.id] ?? []).includes(oi);
                  const isAnswer = current.answer.includes(oi);
                  const state = !isDone ? '' : isAnswer ? 'right' : isPicked ? 'wrong' : '';
                  // Nach dem Prüfen bleiben nur die eigene Wahl und die richtige Antwort sichtbar
                  if (isDone && !state) return null;
                  return (
                    <label key={oi} htmlFor={id} className="quiz-option hat-option" data-state={state || undefined}>
                      <input
                        id={id}
                        type={multiple ? 'checkbox' : 'radio'}
                        name={`${baseId}-${current.id}`}
                        checked={isPicked}
                        disabled={isDone}
                        onChange={() => choose(current, oi)}
                      />
                      <span className="hat-opt">{rich(opt)}</span>
                      {state === 'right' && (
                        <span className="hat-mark hat-mark-good">
                          <Icon name="check" size={16} strokeWidth={2.5} />
                          <span className="sr-only">{isPicked ? 'richtig gewählt' : 'wäre richtig'}</span>
                        </span>
                      )}
                      {state === 'wrong' && (
                        <span className="hat-mark hat-mark-bad">
                          <Icon name="cross" size={16} strokeWidth={2.5} />
                          <span className="sr-only">deine Wahl, falsch</span>
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {isDone && view === 'explain' && (
            <div ref={feedbackRef} tabIndex={-1} className={`quiz-feedback hat-feedback ${isRight(current) ? 'is-right' : 'is-wrong'}`}>
              <p>
                <strong>{isRight(current) ? 'Richtig.' : 'Nicht ganz.'}</strong> {multiple ? 'Diese Antworten stimmen:' : 'Diese Antwort stimmt:'}
              </p>
              <ul className="hat-answers">
                {current.answer.map((oi) => (
                  <li key={oi}>{rich(current.options[oi])}</li>
                ))}
              </ul>
              <p>{rich(current.explain)}</p>
              <p className="hat-lesson">
                Lektion: <Link href={href(current.lesson)}>{LESSONS[current.lesson]}</Link>
              </p>
            </div>
          )}

          {isDone && view === 'measure' && measured[current.id] && (
            <div className="hat-measure">
              <p className="hat-measure-label">Nachgeprüft ({current.measureLabel ?? 'in deinem Browser gemessen'}):</p>
              <pre>{measured[current.id]}</pre>
            </div>
          )}

          <div className="hat-nav">
            <button type="button" className="btn btn-ghost hat-btn" disabled={index === 0} onClick={() => go(index - 1)}>
              Zurück
            </button>
            {!isDone && (
              <button
                type="button"
                className="btn btn-primary hat-btn"
                disabled={(picked[current.id]?.length ?? 0) === 0}
                onClick={() => check(current)}
              >
                Prüfen
              </button>
            )}
            <button
              type="button"
              className={`btn hat-btn ${isDone ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => go(index + 1)}
            >
              {index === ALL.length - 1 ? 'Auswertung' : 'Weiter'}
            </button>
          </div>
        </Fragment>
      ) : (
        <div className="hat-summary">
          <h3 ref={summaryRef} tabIndex={-1} className="hat-summary-title">
            Auswertung
          </h3>
          <p className="hat-total" aria-live="polite">
            {checkedCount === 0 ? 'Noch keine Antwort geprüft.' : `${rightCount} von ${checkedCount} geprüften Fragen richtig.${rightCount < checkedCount ? ' Tipp auf einen Bereich, um zu sehen, was du wiederholen solltest.' : ''}`}
          </p>
          <ul className="hat-areas">
            {AREAS.map((area) => {
              const done = area.questions.filter((q) => checked[q.id]);
              const ok = done.filter(isRight).length;
              const repeat = [...new Set(done.filter((q) => !isRight(q)).map((q) => q.lesson))];
              const score = done.length === 0 ? 'offen' : `${ok} von ${done.length}`;
              const listId = `${baseId}-rep-${area.id}`;
              const expanded = openArea === area.id;
              return (
                <li key={area.id} className="hat-area">
                  {repeat.length > 0 ? (
                    <button
                      type="button"
                      className="hat-row hat-row-btn"
                      aria-expanded={expanded}
                      aria-controls={expanded ? listId : undefined}
                      onClick={() => setOpenArea(expanded ? null : area.id)}
                    >
                      <span className="hat-area-name">{area.title}</span>
                      <span className="hat-score">{score}</span>
                      <Icon name="chevronDown" size={16} className={expanded ? 'hat-chev is-open' : 'hat-chev'} />
                    </button>
                  ) : (
                    <p className="hat-row">
                      <span className="hat-area-name">{area.title}</span>
                      <span className="hat-score">{score}</span>
                    </p>
                  )}
                  {repeat.length > 0 && expanded && (
                    <div id={listId} className="hat-repeat-box">
                      {repeat.map((l, i) => (
                        <Fragment key={l}>
                          {i > 0 && ' · '}
                          <Link href={href(l)}>{SHORT[l] ?? LESSONS[l]}</Link>
                        </Fragment>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="hat-nav">
            <button type="button" className="btn btn-ghost hat-btn" onClick={() => go(ALL.length - 1)}>
              Zurück
            </button>
            <button type="button" className="btn btn-ghost hat-btn" disabled={checkedCount === 0} onClick={restart}>
              <Icon name="reset" size={16} /> Neu starten
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
