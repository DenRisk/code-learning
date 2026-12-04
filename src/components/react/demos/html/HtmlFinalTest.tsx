'use client';

import Link from 'next/link';
import { Fragment, useId, useRef, useState, type ReactNode } from 'react';
import { CodeView } from '@/components/playground/CodeView';
import { Icon } from '@/components/react/Icon';
import { getName, getRole } from '../../../../lib/a11y';
import '../../../../styles/demos/html-abschlusstest.css';

/*
 * Abschließender Wissenstest HTML (Lektion html/html-abschlusstest).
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
  codeLang?: 'html' | 'text';
  options: string[];
  answer: number[];
  explain: string;
  /** Fester Messcode. Läuft erst nach dem Prüfen, also nur im Browser. */
  measure?: () => string;
  /** Wie der Wert entsteht, z.B. „gemessen“ oder „vereinfacht berechnet“ */
  measureLabel?: string;
}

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
  'accessibility/bilder-alt-texte': 'Bilder, Icons und Alt-Texte',
  'html/dialog': 'dialog und modale Dialoge',
  'accessibility/tastatur-fokus': 'Tastatur und Fokus',
  'html/parsing-dom': 'Parsing, DOM und die Fehlerkorrektur des Browsers',
  'html/script-laden': 'script, async, defer und Module',
  'html/lade-events': 'DOMContentLoaded und load',
  'html/ressourcen-laden': 'Ressourcen, Prioritäten und der Critical Rendering Path',
  'html/resource-hints': 'preload, prefetch, preconnect und fetchpriority',
  'html/native-statt-js': 'Native Elemente statt eigener JavaScript-Lösungen',
  'html/html-in-frameworks': 'HTML in Angular und React',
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
          'In `button` sind keine interaktiven Nachfahren erlaubt, also kein `a` mit `href`. `ul` erlaubt als Kinder nur `li` (plus `script` und `template`). `h2` erlaubt nur Phrasing Content, ein `p` gehört nicht hinein. Das Feld im `label` ist ein implizites Label und gültig. `a` ist transparent: In einem `div` ist Flow Content erlaubt, also auch das `div` im Link. Wichtig: Der Parser lässt alle drei ungültigen Fälle unverändert im DOM. Ungültig heißt nicht, dass er repariert. Solche Fehler findet nur ein Validator.',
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
        options: ['navigation', 'main', 'complementary (aus `aside`)', 'region (aus `section`)', 'contentinfo', 'banner'],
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
          'Das UA-Stylesheet gibt `fieldset` `min-inline-size: min-content`. Es wird mindestens so breit wie sein breitester nicht umbrechbarer Inhalt.',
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
  <input type="radio" id="karte" name="zahlung" value="karte" required>
  <label for="karte">Karte</label>
  <input type="radio" id="rechnung" name="zahlung" value="rechnung">
  <label for="rechnung">Rechnung</label>
</form>`,
        options: [
          '`false`, weil `rechnung` kein `required` hat. Nach der Wahl ist das Formular gültig.',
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
          'Ein `srcdoc`-Dokument hat die Herkunft der Eltern-Seite. `allow-same-origin` lässt ihm diese Herkunft, `allow-scripts` erlaubt Skripte. Zusammen kann das Dokument sein `sandbox`-Attribut entfernen und sich neu laden. Für fremde Inhalte also nie beide zusammen. Diese Lernseite trennt deshalb: Vorschauen ohne Skripte, Labore mit Skripten ohne `allow-same-origin`.',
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
        codeLang: 'text',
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
    <label for="mail">E-Mail</label>
    <input id="mail" name="mail" type="email" required>
    <button value="abbrechen">Abbrechen</button>
    <button value="ok">Speichern</button>
  </form>
</dialog>`,
        options: [
          '`<form method="dialog">` validiert vor dem Schließen. „Abbrechen“ braucht `formnovalidate`.',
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
        codeLang: 'text',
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
        codeLang: 'text',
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
        q: 'Der Validator meldet Fehler im gerenderten HTML dieser Angular-Liste. Warum, und was hilft?',
        code: `<!-- ListComponent -->
<ul>
  @for (item of items; track item.id) {
    <app-item [item]="item" />
  }
</ul>

<!-- ItemComponent, selector: 'app-item' -->
<li>{{ item.name }}</li>`,
        options: [
          'Jedes `app-item` bleibt als Host-Element im DOM und steht zwischen `ul` und `li`. Abhilfe: Attribut-Selektor `li[app-item]` und `<li app-item [item]="item">`.',
          '`@for` erzeugt pro Eintrag ein zusätzliches `div`.',
          'Angular entfernt das `ul` beim Kompilieren.',
          'Das passiert nur mit SSR. Ohne SSR ist der DOM gültig.',
        ],
        answer: [0],
        explain:
          'Angular rendert das Template einer Komponente in ihr Host-Element. `ul` erlaubt als Kinder aber nur `li`. Mit einem Attribut-Selektor ist das `li` selbst das Host-Element. Ohne SSR fällt der Fehler nicht als Hydration-Fehler auf, ungültig ist das Markup trotzdem.',
      },
    ],
  },
];

const ALL = AREAS.flatMap((a) => a.questions);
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
  const [picked, setPicked] = useState<Record<string, number[]>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [measured, setMeasured] = useState<Record<string, string>>({});
  const feedbackRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const summaryRef = useRef<HTMLHeadingElement>(null);
  const topRef = useRef<HTMLParagraphElement>(null);

  const isRight = (q: Question) => sameSet(picked[q.id] ?? [], q.answer);

  const runMeasure = (q: Question): [string, string] | null => {
    if (!q.measure) return null;
    try {
      return [q.id, q.measure()];
    } catch (err) {
      return [q.id, `Messung nicht möglich: ${err instanceof Error ? err.message : String(err)}`];
    }
  };

  const check = (ids: string[], focus: 'feedback' | 'summary') => {
    if (ids.length === 0) return;
    setChecked((c) => ({ ...c, ...Object.fromEntries(ids.map((id) => [id, true])) }));
    const results = ids.map((id) => runMeasure(ALL.find((q) => q.id === id)!)).filter((r): r is [string, string] => r !== null);
    if (results.length) setMeasured((m) => ({ ...m, ...Object.fromEntries(results) }));
    // Fokus erst nach dem Rendern verschieben, der Prüfen-Button verschwindet
    window.setTimeout(() => {
      if (focus === 'feedback') feedbackRefs.current[ids[0]]?.focus();
      else summaryRef.current?.focus();
    }, 0);
  };

  const choose = (q: Question, oi: number) => {
    const multiple = q.answer.length > 1;
    setPicked((p) => {
      const sel = p[q.id] ?? [];
      const next = !multiple ? [oi] : sel.includes(oi) ? sel.filter((x) => x !== oi) : [...sel, oi];
      return { ...p, [q.id]: next };
    });
  };

  const reset = () => {
    setPicked({});
    setChecked({});
    setMeasured({});
    window.setTimeout(() => topRef.current?.focus(), 0);
  };

  const checkedCount = ALL.filter((q) => checked[q.id]).length;
  const rightCount = ALL.filter((q) => checked[q.id] && isRight(q)).length;
  const pendingIds = ALL.filter((q) => !checked[q.id] && (picked[q.id]?.length ?? 0) > 0).map((q) => q.id);

  let number = 0;

  return (
    <div className="quiz hat">
      <p ref={topRef} tabIndex={-1} className="hat-intro">
        {ALL.length} Fragen in {AREAS.length} Bereichen. Prüf jede Antwort einzeln oder am Ende alle zusammen. Nichts wird gespeichert.
      </p>
      <nav aria-label="Bereiche des Tests" className="hat-nav">
        <ul>
          {AREAS.map((a) => (
            <li key={a.id}>
              <a href={`#hat-${a.id}`}>
                {a.title} <span className="hat-nav-count">({a.questions.length})</span>
              </a>
            </li>
          ))}
          <li>
            <a href="#hat-auswertung">Auswertung</a>
          </li>
        </ul>
      </nav>

      {AREAS.map((area) => {
        const start = number + 1;
        return (
          <section key={area.id} className="hat-area" aria-labelledby={`hat-${area.id}`}>
            <h3 id={`hat-${area.id}`} className="hat-area-title">
              {area.title}
            </h3>
            <ol className="hat-list" start={start}>
              {area.questions.map((q) => {
                number += 1;
                const n = number;
                const name = `${baseId}-${q.id}`;
                const multiple = q.answer.length > 1;
                const isChecked = Boolean(checked[q.id]);
                const sel = picked[q.id] ?? [];
                const right = isRight(q);
                return (
                  <li key={q.id} className="card hat-q">
                    <fieldset>
                      <legend className="hat-legend">
                        <span className="quiz-kind">{q.kind}</span>
                        <span className="hat-num">{n}.</span> <span className="quiz-q">{rich(q.q)}</span>
                        {multiple && <span className="hat-multi">Mehrere Antworten können richtig sein.</span>}
                      </legend>
                      {q.code && (
                        <div className="hat-code">
                          <CodeView code={q.code} lang={q.codeLang ?? 'html'} label={`Code zu Frage ${n}`} />
                        </div>
                      )}
                      <div className="hat-options">
                        {q.options.map((opt, oi) => {
                          const id = `${name}-o${oi}`;
                          const isPicked = sel.includes(oi);
                          const isAnswer = q.answer.includes(oi);
                          const state = !isChecked ? '' : isAnswer ? 'right' : isPicked ? 'wrong' : '';
                          return (
                            <label key={oi} htmlFor={id} className="quiz-option" data-state={state || undefined}>
                              <input
                                id={id}
                                type={multiple ? 'checkbox' : 'radio'}
                                name={name}
                                checked={isPicked}
                                disabled={isChecked}
                                onChange={() => choose(q, oi)}
                              />
                              <span className="quiz-opt flex-1">{rich(opt)}</span>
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
                      {!isChecked ? (
                        <div className="hat-actions">
                          <button type="button" className="btn btn-ghost" disabled={sel.length === 0} onClick={() => check([q.id], 'feedback')}>
                            Antwort prüfen
                          </button>
                        </div>
                      ) : (
                        <div
                          ref={(el) => {
                            feedbackRefs.current[q.id] = el;
                          }}
                          tabIndex={-1}
                          className={`quiz-feedback hat-feedback ${right ? 'is-right' : 'is-wrong'}`}
                        >
                          <p>
                            <strong>{right ? 'Richtig.' : 'Nicht ganz.'}</strong> {rich(q.explain)}
                          </p>
                          {measured[q.id] && (
                            <div className="hat-measure">
                              <p className="hat-measure-label">Nachgeprüft ({q.measureLabel ?? 'in deinem Browser gemessen'}):</p>
                              <pre>{measured[q.id]}</pre>
                            </div>
                          )}
                          <p className="hat-lesson">
                            Lektion: <Link href={href(q.lesson)}>{LESSONS[q.lesson]}</Link>
                          </p>
                        </div>
                      )}
                    </fieldset>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      <section className="card hat-summary" aria-labelledby="hat-auswertung">
        <h3 id="hat-auswertung" ref={summaryRef} tabIndex={-1} className="hat-area-title">
          Auswertung
        </h3>
        <p aria-live="polite" className="hat-total">
          {checkedCount === 0
            ? 'Noch keine Antwort geprüft.'
            : `${rightCount} von ${checkedCount} geprüften Fragen richtig. ${ALL.length - checkedCount} von ${ALL.length} noch offen.`}
        </p>
        <div className="hat-summary-actions">
          <button type="button" className="btn btn-ghost" disabled={pendingIds.length === 0} onClick={() => check(pendingIds, 'summary')}>
            Alle beantworteten Fragen prüfen{pendingIds.length > 0 ? ` (${pendingIds.length})` : ''}
          </button>
          {checkedCount > 0 && (
            <button type="button" className="btn btn-ghost" onClick={reset}>
              <Icon name="reset" size={16} /> Test zurücksetzen
            </button>
          )}
        </div>
        <ul className="hat-area-results">
          {AREAS.map((area) => {
            const done = area.questions.filter((q) => checked[q.id]);
            const ok = done.filter(isRight).length;
            const repeat = [...new Set(done.filter((q) => !isRight(q)).map((q) => q.lesson))];
            return (
              <li key={area.id} className="hat-area-result">
                <p className="hat-area-name">
                  <strong>{area.title}</strong>{' '}
                  <span className="hat-area-score">{done.length === 0 ? 'noch nicht geprüft' : `${ok} von ${done.length} richtig`}</span>
                </p>
                {repeat.length > 0 && (
                  <>
                    <p className="hat-repeat-label">Wiederholen lohnt sich:</p>
                    <ul className="hat-repeat">
                      {repeat.map((l) => (
                        <li key={l}>
                          <Link href={href(l)}>{LESSONS[l]}</Link>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {done.length > 0 && repeat.length === 0 && <p className="hat-repeat-label">Alle geprüften Fragen richtig.</p>}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
