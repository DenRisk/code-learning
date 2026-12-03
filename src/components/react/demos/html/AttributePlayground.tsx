'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-attributes.css';

// Attribut gegen Property: Die Lern-Seite ändert per setAttribute/removeAttribute bzw. über Properties
// das DOM im Vorschau-iframe (sandbox ohne allow-scripts, im iframe läuft kein Skript).
// Danach liest sie Attribut und Property aus und zeigt beides nebeneinander.

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Realm-Grenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type El = any;

interface Row {
  key: string;
  attrLabel?: string;
  /** Formatierter Wert. Fehlt er, gibt es auf der Attribut-Seite nichts (nur Property). */
  attr?: string;
  propLabel: string;
  prop: string;
  explain: ReactNode;
}

interface Pre {
  /** Unser Wissen über das dirty flag vor der Aktion */
  dirty: boolean;
  /** Alle Attribute vor der Aktion */
  attrs: Record<string, string>;
}

interface Action {
  id: string;
  /** Der Code, der ausgeführt wird (steht so auf dem Button) */
  code: string;
  run: (el: El) => void;
  /** Setzt unser Wissen über das dirty flag (nur Textfeld und Checkbox) */
  dirty?: boolean;
  explain: (pre: Pre, el: El, doc: Document) => ReactNode;
}

interface Spec {
  id: string;
  label: string;
  /** Name der Variablen im angezeigten Code */
  varName: string;
  targetId: string;
  html: string;
  css: string;
  intro: ReactNode;
  actions: Action[];
  rows: (el: El, doc: Document, dirty: boolean) => Row[];
  frameworks: ReactNode;
  /** Echte Nutzereingabe im iframe (input/change). Liefert die Erklärung oder null. */
  onUser?: (type: string) => ReactNode | null;
}

/** Werte so anzeigen, wie die Konsole sie zeigt: Strings in Anführungszeichen, null, undefined, true/false */
function fmt(v: unknown): string {
  if (v === undefined) return 'undefined';
  if (v === null) return 'null';
  if (typeof v === 'string') return JSON.stringify(v);
  return String(v);
}

function attrsOf(el: El): Record<string, string> {
  const out: Record<string, string> = {};
  for (const a of Array.from(el.attributes as ArrayLike<Attr>)) out[a.name] = a.value;
  return out;
}

/** Umbruchstellen nach ( und . für schmale Bildschirme (nur Anzeige) */
const breakable = (s?: string) => s?.replace(/([(.])/g, '$1\u200B');

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

const FORM_CSS = `label{margin-right:8px}input{font:inherit}input:not([type]){padding:4px 8px;border:1px solid #8a7895;border-radius:6px}`;

const SPECS: Spec[] = [
  {
    id: 'text',
    label: 'Textfeld: value und defaultValue',
    varName: 'input',
    targetId: 'name',
    html: '<form><label for="name">Name</label><input id="name" name="name" value="Anna"></form>',
    css: FORM_CSS,
    intro: (
      <p>
        Das Attribut <C>value</C> ist nur der <strong>Startwert</strong>. Der aktuelle Wert steckt in der Property{' '}
        <C>.value</C>. Probier die Aktionen in verschiedener Reihenfolge, oder tipp direkt in das Feld der Vorschau.
      </p>
    ),
    actions: [
      {
        id: 'type',
        code: "input.value = 'Ben'",
        run: (el) => {
          el.value = 'Ben';
        },
        dirty: true,
        explain: () => (
          <p>
            Der Setter von <C>.value</C> ändert nur den aktuellen Wert. Laut Spezifikation setzt er dabei das{' '}
            <strong>dirty value flag</strong>, genau wie echtes Tippen. Das Attribut bleibt, wie es war.
          </p>
        ),
      },
      {
        id: 'set',
        code: "input.setAttribute('value', 'Carla')",
        run: (el) => el.setAttribute('value', 'Carla'),
        explain: (pre) =>
          pre.dirty ? (
            <p>
              Attribut und <C>defaultValue</C> sind jetzt „Carla“. Der aktuelle Wert bleibt aber: Das dirty value flag ist
              gesetzt. Ab dem ersten Tippen (oder <C>.value =</C>) ignoriert das Feld Änderungen am Attribut.
            </p>
          ) : (
            <p>
              Das dirty value flag ist nicht gesetzt. Deshalb übernimmt das Feld die Änderung am Attribut auch als aktuellen
              Wert.
            </p>
          ),
      },
      {
        id: 'remove',
        code: "input.removeAttribute('value')",
        run: (el) => el.removeAttribute('value'),
        explain: (pre) =>
          pre.dirty ? (
            <p>
              Das Attribut ist weg, <C>defaultValue</C> ist leer. Der aktuelle Wert bleibt, weil das dirty value flag gesetzt
              ist.
            </p>
          ) : (
            <p>
              Ohne Attribut ist der Startwert ein leerer String. Weil das dirty value flag nicht gesetzt ist, wird auch der
              aktuelle Wert leer.
            </p>
          ),
      },
      {
        id: 'reset',
        code: 'input.form.reset()',
        run: (el) => el.form.reset(),
        dirty: false,
        explain: () => (
          <p>
            Reset setzt das dirty value flag zurück und übernimmt den Wert des <C>value</C>-Attributs (fehlt es: leerer
            String). Darum heißt die Property <C>defaultValue</C>.
          </p>
        ),
      },
    ],
    rows: (el, _doc, dirty) => [
      {
        key: 'value',
        attrLabel: "getAttribute('value')",
        attr: fmt(el.getAttribute('value')),
        propLabel: '.value',
        prop: fmt(el.value),
        explain: (
          <>
            <C>.value</C> ist der <strong>aktuelle</strong> Wert, das Attribut der Startwert.{' '}
            {dirty
              ? 'Das Feld ist „dirty“: Änderungen am Attribut ändern den aktuellen Wert nicht mehr.'
              : 'Das Feld ist noch nicht „dirty“: Ändert sich das Attribut, ändert sich der aktuelle Wert mit.'}
          </>
        ),
      },
      {
        key: 'default',
        attrLabel: "getAttribute('value')",
        attr: fmt(el.getAttribute('value')),
        propLabel: '.defaultValue',
        prop: fmt(el.defaultValue),
        explain: (
          <>
            <C>defaultValue</C> <strong>reflektiert</strong> das Attribut: Lesen liefert das Attribut, Schreiben setzt es.
            Fehlt das Attribut, liefert die Property <C>&quot;&quot;</C> statt <C>null</C>.
          </>
        ),
      },
    ],
    onUser: (type) =>
      type === 'input' ? (
        <p>
          Du hast im Feld getippt. Das ändert <C>.value</C> und setzt das dirty value flag. Das Attribut bleibt, wie es war.
        </p>
      ) : null,
    frameworks: (
      <>
        <p>
          <strong>React:</strong> <C>defaultValue</C> setzt nur den Startwert (unkontrolliertes Feld). <C>value</C> mit{' '}
          <C>onChange</C> macht das Feld kontrolliert: React hält den angezeigten Wert auf deinem State. <C>value</C> ohne{' '}
          <C>onChange</C> ergibt laut React-Doku ein Feld, in das man nicht tippen kann.
        </p>
        <p>
          <strong>Angular:</strong> <C>[value]=&quot;name&quot;</C> ist eine Property-Bindung und setzt <C>.value</C>.{' '}
          <C>[attr.value]=&quot;name&quot;</C> setzt per <C>setAttribute</C> nur den Startwert. Nach dem ersten Tippen
          sieht der Nutzer davon nichts mehr (Folgerung aus dem dirty value flag).
        </p>
      </>
    ),
  },
  {
    id: 'checkbox',
    label: 'Checkbox: checked und defaultChecked',
    varName: 'box',
    targetId: 'agb',
    html: '<form><label><input type="checkbox" id="agb" name="agb" checked> AGB gelesen</label></form>',
    css: FORM_CSS,
    intro: (
      <p>
        Bei Checkboxen gilt dasselbe Prinzip: Das Attribut <C>checked</C> ist der Startzustand, die Property{' '}
        <C>.checked</C> der aktuelle Zustand. Du kannst auch direkt in der Vorschau klicken.
      </p>
    ),
    actions: [
      {
        id: 'toggle',
        code: 'box.checked = !box.checked',
        run: (el) => {
          el.checked = !el.checked;
        },
        dirty: true,
        explain: () => (
          <p>
            Der Setter ändert den aktuellen Zustand und setzt laut Spezifikation das <strong>dirty checkedness flag</strong>.
            Das Attribut bleibt, wie es war.
          </p>
        ),
      },
      {
        id: 'add',
        code: "box.setAttribute('checked', '')",
        run: (el) => el.setAttribute('checked', ''),
        explain: (pre) =>
          'checked' in pre.attrs ? (
            <p>Das Attribut war schon da. Am Zustand ändert sich nichts.</p>
          ) : pre.dirty ? (
            <p>
              Attribut da, <C>defaultChecked</C> ist <C>true</C>. Der Haken ändert sich nicht, weil das dirty checkedness flag
              gesetzt ist.
            </p>
          ) : (
            <p>Das dirty checkedness flag ist nicht gesetzt. Darum setzt das neue Attribut auch den Haken.</p>
          ),
      },
      {
        id: 'remove',
        code: "box.removeAttribute('checked')",
        run: (el) => el.removeAttribute('checked'),
        explain: (pre) =>
          !('checked' in pre.attrs) ? (
            <p>Das Attribut war schon weg. Am Zustand ändert sich nichts.</p>
          ) : pre.dirty ? (
            <p>
              <C>defaultChecked</C> ist jetzt <C>false</C>. Der aktuelle Zustand bleibt, weil das dirty checkedness flag
              gesetzt ist.
            </p>
          ) : (
            <p>Das dirty checkedness flag ist nicht gesetzt. Darum nimmt das Entfernen des Attributs auch den Haken weg.</p>
          ),
      },
      {
        id: 'reset',
        code: 'box.form.reset()',
        run: (el) => el.form.reset(),
        dirty: false,
        explain: () => (
          <p>
            Reset setzt das dirty checkedness flag zurück. Der Haken folgt wieder dem Attribut: an, wenn <C>checked</C> da
            ist, sonst aus.
          </p>
        ),
      },
    ],
    rows: (el, _doc, dirty) => [
      {
        key: 'checked',
        attrLabel: "hasAttribute('checked')",
        attr: fmt(el.hasAttribute('checked')),
        propLabel: '.checked',
        prop: fmt(el.checked),
        explain: (
          <>
            <C>.checked</C> ist der aktuelle Zustand, das Attribut nur der Startzustand.{' '}
            {dirty
              ? 'Der Zustand ist „dirty“: Attribut-Änderungen wirken nicht mehr auf den Haken.'
              : 'Noch nicht „dirty“: Kommt das Attribut hinzu oder fällt es weg, folgt der Haken.'}
          </>
        ),
      },
      {
        key: 'default',
        attrLabel: "getAttribute('checked')",
        attr: fmt(el.getAttribute('checked')),
        propLabel: '.defaultChecked',
        prop: fmt(el.defaultChecked),
        explain: (
          <>
            <C>defaultChecked</C> reflektiert das boolesche Attribut: <C>true</C>, sobald es existiert. Sein Wert ist dabei
            egal, meist ist es ein leerer String.
          </>
        ),
      },
    ],
    onUser: (type) =>
      type === 'change' ? (
        <p>
          Du hast die Checkbox umgeschaltet. Das ändert <C>.checked</C> und setzt das dirty checkedness flag. Das Attribut
          bleibt, wie es war.
        </p>
      ) : null,
    frameworks: (
      <p>
        <strong>React:</strong> <C>defaultChecked</C> ist der Startzustand, <C>checked</C> mit <C>onChange</C> macht die
        Checkbox kontrolliert. Den neuen Zustand liest du in <C>onChange</C> aus <C>e.target.checked</C>, nicht aus{' '}
        <C>e.target.value</C>. <strong>Angular:</strong> <C>[checked]=&quot;ok&quot;</C> bindet an die Property.
      </p>
    ),
  },
  {
    id: 'button',
    label: 'Boolesches Attribut: disabled',
    varName: 'btn',
    targetId: 'btn',
    html: '<button type="button" id="btn" disabled="false">Speichern</button>',
    css: 'button{font:inherit;padding:6px 14px}',
    intro: (
      <p>
        Der Button startet mit <C>disabled=&quot;false&quot;</C>. Bei einem <strong>booleschen Attribut</strong> zählt nur,
        ob es da ist. Der Wert spielt keine Rolle.
      </p>
    ),
    actions: [
      {
        id: 'prop-false',
        code: 'btn.disabled = false',
        run: (el) => {
          el.disabled = false;
        },
        explain: () => (
          <p>
            <C>.disabled</C> reflektiert das Attribut. Bei <C>false</C> entfernt der Setter das Attribut ganz. Nur so wird ein
            boolesches Attribut „aus“.
          </p>
        ),
      },
      {
        id: 'prop-true',
        code: 'btn.disabled = true',
        run: (el) => {
          el.disabled = true;
        },
        explain: () => (
          <p>
            Bei <C>true</C> setzt der Setter das Attribut auf den leeren String: <C>disabled=&quot;&quot;</C>.
          </p>
        ),
      },
      {
        id: 'attr-false',
        code: "btn.setAttribute('disabled', 'false')",
        run: (el) => el.setAttribute('disabled', 'false'),
        explain: () => (
          <p>
            Das Attribut existiert, also ist der Button gesperrt. Der Wert <C>&quot;false&quot;</C> ist laut Spezifikation
            bei booleschen Attributen nicht einmal erlaubt.
          </p>
        ),
      },
      {
        id: 'remove',
        code: "btn.removeAttribute('disabled')",
        run: (el) => el.removeAttribute('disabled'),
        explain: () => <p>Attribut weg, Button aktiv. Entfernen ist der einzige Weg, ein boolesches Attribut auszuschalten.</p>,
      },
      {
        id: 'toggle',
        code: "btn.toggleAttribute('disabled')",
        run: (el) => el.toggleAttribute('disabled'),
        explain: (pre) =>
          'disabled' in pre.attrs ? (
            <p>
              <C>toggleAttribute()</C> hat das Attribut entfernt, weil es da war.
            </p>
          ) : (
            <p>
              <C>toggleAttribute()</C> hat das Attribut mit leerem Wert hinzugefügt, weil es fehlte.
            </p>
          ),
      },
    ],
    rows: (el) => [
      {
        key: 'disabled',
        attrLabel: "getAttribute('disabled')",
        attr: fmt(el.getAttribute('disabled')),
        propLabel: '.disabled',
        prop: fmt(el.disabled),
        explain: el.hasAttribute('disabled') ? (
          <>
            Das Attribut existiert, also ist <C>.disabled</C> <C>true</C>, egal ob der Wert <C>&quot;&quot;</C>,{' '}
            <C>&quot;disabled&quot;</C> oder <C>&quot;false&quot;</C> ist.
          </>
        ) : (
          <>
            Kein Attribut: <C>getAttribute</C> liefert <C>null</C>, <C>.disabled</C> ist <C>false</C>.
          </>
        ),
      },
      {
        key: 'css',
        attrLabel: "hasAttribute('disabled')",
        attr: fmt(el.hasAttribute('disabled')),
        propLabel: "matches(':disabled')",
        prop: fmt(el.matches(':disabled')),
        explain: (
          <>
            Auch CSS sieht nur die Anwesenheit: <C>:disabled</C> und <C>[disabled]</C> treffen bei jedem Wert.
          </>
        ),
      },
    ],
    frameworks: (
      <p>
        <strong>Angular:</strong> <C>[disabled]=&quot;busy&quot;</C> bindet an die Property. Über die Reflexion setzt bzw.
        entfernt der Browser dann das Attribut. <strong>React:</strong> Du übergibst <C>disabled</C> als boolesche Prop. Im
        reinen HTML gilt: Für „aus“ das Attribut weglassen.
      </p>
    ),
  },
  {
    id: 'link',
    label: 'Link: href und aufgelöste URL',
    varName: 'a',
    targetId: 'link',
    html: '<p><a id="link" href="../kurse/?seite=2#teil">Weiter</a></p>',
    css: 'a{color:#b8105c}',
    intro: (
      <p>
        <C>getAttribute(&apos;href&apos;)</C> liefert, was im HTML steht. Die Property <C>.href</C> liefert die{' '}
        <strong>aufgelöste, absolute URL</strong>. Klicks auf den Link in der Vorschau sind hier abgeschaltet.
      </p>
    ),
    actions: [
      {
        id: 'abs-path',
        code: "a.setAttribute('href', '/start')",
        run: (el) => el.setAttribute('href', '/start'),
        explain: () => (
          <p>
            Ein Pfad mit <C>/</C> am Anfang wird gegen den Ursprung der Basis-URL aufgelöst. Das Attribut bleibt{' '}
            <C>&quot;/start&quot;</C>.
          </p>
        ),
      },
      {
        id: 'prop',
        code: "a.href = 'kapitel-3'",
        run: (el) => {
          el.href = 'kapitel-3';
        },
        explain: () => (
          <p>
            Der Setter schreibt deinen String unverändert ins Attribut. Erst beim Lesen von <C>.href</C> löst der Browser ihn
            gegen die Basis-URL auf.
          </p>
        ),
      },
      {
        id: 'space',
        code: "a.setAttribute('href', 'https://example.com/a b')",
        run: (el) => el.setAttribute('href', 'https://example.com/a b'),
        explain: () => (
          <p>
            Der Getter liefert die <strong>serialisierte</strong> URL: Aus dem Leerzeichen wird <C>%20</C>. Im Attribut
            steht weiter das Leerzeichen.
          </p>
        ),
      },
      {
        id: 'remove',
        code: "a.removeAttribute('href')",
        run: (el) => el.removeAttribute('href'),
        explain: () => (
          <p>
            Ohne Attribut liefert <C>getAttribute</C> <C>null</C>, <C>.href</C> dagegen einen leeren String.
          </p>
        ),
      },
    ],
    rows: (el, doc) => [
      {
        key: 'href',
        attrLabel: "getAttribute('href')",
        attr: fmt(el.getAttribute('href')),
        propLabel: '.href',
        prop: fmt(el.href),
        explain: (
          <>
            Das Attribut ist der Text aus dem HTML. <C>.href</C> ist die gegen die Basis-URL aufgelöste URL.
          </>
        ),
      },
      {
        key: 'pathname',
        propLabel: '.pathname',
        prop: fmt(el.pathname),
        explain: (
          <>
            URL-Teile wie <C>pathname</C>, <C>search</C> und <C>hash</C> gibt es nur als Property. Sie lesen die aufgelöste
            URL.
          </>
        ),
      },
      {
        key: 'hash',
        propLabel: '.hash',
        prop: fmt(el.hash),
        explain: <>Der Fragment-Teil mit <C>#</C>. Ohne Fragment ist er ein leerer String.</>,
      },
      {
        key: 'base',
        propLabel: 'document.baseURI',
        prop: fmt(doc.baseURI),
        explain: (
          <>
            Gegen diese Basis-URL löst der Browser relative URLs auf. Die Vorschau ist ein <C>srcdoc</C>-iframe und übernimmt
            die URL dieser Seite.
          </>
        ),
      },
    ],
    frameworks: (
      <p>
        <strong>Angular:</strong> Interpolation in einem Attribut, z.B. <C>href=&quot;{'{{'} url {'}}'}&quot;</C>, behandelt
        Angular laut Doku als Property-Bindung. <strong>Tests:</strong> Wer <C>link.href</C> mit einem relativen Pfad
        vergleicht, wundert sich. Für den Wert aus dem Markup nimm <C>getAttribute(&apos;href&apos;)</C>.
      </p>
    ),
  },
  {
    id: 'data',
    label: 'data-* und class',
    varName: 'card',
    targetId: 'card',
    html: '<div id="card" class="card neu" data-user-id="42" data-is-admin>Karte</div>',
    css: `.card{padding:8px 12px;border:1px solid #b9a5c4;border-radius:8px}.card::before{content:"Nutzer " attr(data-user-id) ": "}
.neu{background:#fde7c8}.aktiv{outline:3px solid #c21366;outline-offset:2px}[data-is-admin]::after{content:" (Admin)"}`,
    intro: (
      <p>
        <C>dataset</C> ist eine Live-Sicht auf alle <C>data-*</C>-Attribute. Das CSS der Vorschau liest{' '}
        <C>attr(data-user-id)</C> und reagiert auf <C>[data-is-admin]</C>.
      </p>
    ),
    actions: [
      {
        id: 'ds-set',
        code: "card.dataset.lastSeen = 'heute'",
        run: (el) => {
          el.dataset.lastSeen = 'heute';
        },
        explain: () => (
          <p>
            Beim Schreiben wird aus camelCase ein Attribut mit Bindestrich: <C>lastSeen</C> wird zu <C>data-last-seen</C>.
          </p>
        ),
      },
      {
        id: 'attr-set',
        code: "card.setAttribute('data-user-id', '43')",
        run: (el) => el.setAttribute('data-user-id', '43'),
        explain: () => (
          <p>
            <C>dataset</C> zeigt den neuen Wert sofort. Auch das CSS mit <C>attr(data-user-id)</C> in der Vorschau
            aktualisiert sich.
          </p>
        ),
      },
      {
        id: 'number',
        code: 'card.dataset.userId = 7',
        run: (el) => {
          el.dataset.userId = 7;
        },
        explain: () => (
          <p>
            Alles wird zum String: Aus der Zahl <C>7</C> wird <C>&quot;7&quot;</C>. Zahlen musst du beim Lesen selbst
            umwandeln.
          </p>
        ),
      },
      {
        id: 'delete',
        code: 'delete card.dataset.isAdmin',
        run: (el) => {
          delete el.dataset.isAdmin;
        },
        explain: (pre) =>
          'data-is-admin' in pre.attrs ? (
            <p>
              <C>delete</C> auf einem Eintrag entfernt das Attribut <C>data-is-admin</C>. Der Selektor{' '}
              <C>[data-is-admin]</C> trifft nicht mehr.
            </p>
          ) : (
            <p>Das Attribut war schon weg. Es ändert sich nichts.</p>
          ),
      },
      {
        id: 'toggle',
        code: "card.classList.toggle('aktiv')",
        run: (el) => el.classList.toggle('aktiv'),
        explain: () => (
          <p>
            <C>classList</C> ändert einzelne Klassen. Der Browser schreibt das Ergebnis ins <C>class</C>-Attribut.
          </p>
        ),
      },
      {
        id: 'classname',
        code: "card.className = 'card'",
        run: (el) => {
          el.className = 'card';
        },
        explain: () => (
          <p>
            <C>className</C> ersetzt das ganze <C>class</C>-Attribut. Alle anderen Klassen sind weg.
          </p>
        ),
      },
    ],
    rows: (el) => {
      const hasAdmin = el.hasAttribute('data-is-admin');
      return [
        {
          key: 'userId',
          attrLabel: "getAttribute('data-user-id')",
          attr: fmt(el.getAttribute('data-user-id')),
          propLabel: 'dataset.userId',
          prop: fmt(el.dataset.userId),
          explain: (
            <>
              Aus <C>data-user-id</C> wird <C>userId</C>: Bindestrich plus Kleinbuchstabe wird zum Großbuchstaben. Der Wert
              ist immer ein String.
            </>
          ),
        },
        {
          key: 'isAdmin',
          attrLabel: "getAttribute('data-is-admin')",
          attr: fmt(el.getAttribute('data-is-admin')),
          propLabel: 'dataset.isAdmin',
          prop: fmt(el.dataset.isAdmin),
          explain: hasAdmin ? (
            <>
              Ohne Wert liefert <C>dataset</C> einen <strong>leeren String</strong>. Der ist in JavaScript falsy:{' '}
              <C>if (card.dataset.isAdmin)</C> wäre hier falsch. Prüf mit <C>hasAttribute</C> oder{' '}
              <C>card.dataset.isAdmin !== undefined</C>.
            </>
          ) : (
            <>
              Ohne Attribut liefert <C>getAttribute</C> <C>null</C>, <C>dataset</C> dagegen <C>undefined</C>.
            </>
          ),
        },
        {
          key: 'all',
          propLabel: '{ ...card.dataset }',
          prop: JSON.stringify({ ...el.dataset }),
          explain: <>Alle <C>data-*</C>-Attribute als Objekt, die Schlüssel in camelCase.</>,
        },
        {
          key: 'class',
          attrLabel: "getAttribute('class')",
          attr: fmt(el.getAttribute('class')),
          propLabel: '.className',
          prop: fmt(el.className),
          explain: (
            <>
              <C>className</C> reflektiert das <C>class</C>-Attribut 1:1. Laut MDN heißt es so, weil <C>class</C> in vielen
              Sprachen ein Schlüsselwort ist.
            </>
          ),
        },
        {
          key: 'classList',
          propLabel: '.classList',
          prop: JSON.stringify(Array.from(el.classList as ArrayLike<string>)),
          explain: (
            <>
              Eine Live-Liste der Klassen mit <C>add</C>, <C>remove</C>, <C>toggle</C> und <C>contains</C>.
            </>
          ),
        },
      ];
    },
    frameworks: (
      <p>
        <strong>React:</strong> <C>className</C> statt <C>class</C>, <C>data-*</C> schreibst du wie in HTML.{' '}
        <strong>Angular:</strong> Für <C>data-*</C> gibt es keine Property, deshalb <C>[attr.data-user-id]=&quot;id&quot;</C>.
        Einzelne Klassen setzt du mit <C>[class.aktiv]=&quot;isActive&quot;</C>.
      </p>
    ),
  },
  {
    id: 'hidden',
    label: 'hidden und until-found',
    varName: 'box',
    targetId: 'box',
    html: '<p>Text davor.</p><div id="box" hidden>Inhalt von #box</div><p>Text danach.</p>',
    css: 'p{margin:0 0 8px}#box{margin:0 0 8px;padding:6px 10px;border:2px dashed #4f8fcf}',
    intro: (
      <p>
        <C>hidden</C> ist kein boolesches, sondern ein <strong>aufgezähltes</strong> Attribut mit den Werten{' '}
        <C>hidden</C> (auch leer) und <C>until-found</C>. Der gestrichelte Rahmen gehört zu <C>#box</C>.
      </p>
    ),
    actions: [
      {
        id: 'prop-false',
        code: 'box.hidden = false',
        run: (el) => {
          el.hidden = false;
        },
        explain: () => <p>Bei <C>false</C> entfernt der Setter das Attribut. Die Box ist sichtbar.</p>,
      },
      {
        id: 'prop-true',
        code: 'box.hidden = true',
        run: (el) => {
          el.hidden = true;
        },
        explain: () => (
          <p>
            Bei <C>true</C> setzt der Setter das Attribut auf den leeren String. Das Browser-Stylesheet versteckt die Box mit{' '}
            <C>display: none</C>.
          </p>
        ),
      },
      {
        id: 'attr-false',
        code: "box.setAttribute('hidden', 'false')",
        run: (el) => el.setAttribute('hidden', 'false'),
        explain: () => (
          <p>
            <C>&quot;false&quot;</C> ist kein gültiger Wert. Ungültige Werte fallen laut Spezifikation auf den Zustand
            „versteckt“ zurück.
          </p>
        ),
      },
      {
        id: 'until',
        code: "box.setAttribute('hidden', 'until-found')",
        run: (el) => el.setAttribute('hidden', 'until-found'),
        explain: (_pre, el, doc) =>
          doc.defaultView?.getComputedStyle(el).display === 'none' ? (
            <p>
              Dein Browser behandelt <C>until-found</C> hier wie <C>hidden</C> (<C>display: none</C>). Er unterstützt den
              Wert offenbar noch nicht.
            </p>
          ) : (
            <p>
              Versteckt, aber für die Suche im Browser (Strg+F) und für Links auf ein Fragment auffindbar. Der Browser nutzt{' '}
              <C>content-visibility: hidden</C> statt <C>display: none</C>. Deshalb bleibt der Rahmen sichtbar, der Inhalt
              nicht. Findet die Suche Text darin, entfernt der Browser das Attribut.
            </p>
          ),
      },
      {
        id: 'css',
        code: "box.style.display = 'block'",
        run: (el) => {
          el.style.display = 'block';
        },
        explain: (_pre, el, doc) =>
          doc.defaultView?.getComputedStyle(el).contentVisibility === 'hidden' ? (
            <p>
              Das Element erzeugt eine Box im Layout, aber bei <C>until-found</C> versteckt der Browser den Inhalt
              über <C>content-visibility: hidden</C>. Eine <C>display</C>-Regel ändert daran nichts.
            </p>
          ) : el.hasAttribute('hidden') ? (
            <p>
              Das Attribut ist noch da, trotzdem ist die Box sichtbar: <C>hidden</C> wirkt über das Browser-Stylesheet, und
              eine eigene <C>display</C>-Regel gewinnt. Das passiert auch mit <C>.box {'{'} display: flex {'}'}</C> im
              eigenen CSS.
            </p>
          ) : (
            <p>
              Ohne <C>hidden</C>-Attribut ändert <C>display: block</C> hier nichts Sichtbares. Setz vorher wieder{' '}
              <C>hidden</C>.
            </p>
          ),
      },
    ],
    rows: (el, doc) => {
      const cs = doc.defaultView!.getComputedStyle(el);
      const prop = el.hidden as unknown;
      return [
        {
          key: 'hidden',
          attrLabel: "getAttribute('hidden')",
          attr: fmt(el.getAttribute('hidden')),
          propLabel: '.hidden',
          prop: fmt(prop),
          explain:
            typeof prop === 'string' ? (
              <>
                Für <C>until-found</C> liefert der Getter den String <C>&quot;until-found&quot;</C>, sonst <C>true</C> oder{' '}
                <C>false</C>.
              </>
            ) : prop ? (
              <>
                Das Attribut steht auf „versteckt“: leer, <C>&quot;hidden&quot;</C> oder ein ungültiger Wert wie{' '}
                <C>&quot;false&quot;</C>. Der Getter liefert <C>true</C>.
              </>
            ) : (
              <>
                Kein Attribut, also <C>false</C>.
              </>
            ),
        },
        {
          key: 'display',
          propLabel: 'getComputedStyle(box).display',
          prop: fmt(cs.display),
          explain:
            cs.display === 'none' ? (
              <>Gemessen: <C>none</C>. Das kommt aus dem Browser-Stylesheet für <C>[hidden]</C>.</>
            ) : (
              <>Gemessen: Die Box erzeugt eine Box im Layout.</>
            ),
        },
        {
          key: 'cv',
          propLabel: 'getComputedStyle(box).contentVisibility',
          prop: fmt(cs.contentVisibility ?? ''),
          explain:
            cs.contentVisibility === 'hidden' ? (
              <>Gemessen: Der Inhalt wird nicht gerendert, die Box selbst schon.</>
            ) : (
              <>
                Gemessen: <C>visible</C> ist der Normalwert. <C>until-found</C> ändert ihn auf <C>hidden</C>.
              </>
            ),
        },
      ];
    },
    frameworks: (
      <p>
        <strong>Typischer Fehler:</strong> Eine Komponente setzt <C>hidden</C>, aber das eigene CSS hat{' '}
        <C>display: flex</C>. Dann bleibt sie sichtbar. Abhilfe (eigene Empfehlung):{' '}
        <C>[hidden]:not([hidden=&apos;until-found&apos; i]) {'{'} display: none !important; {'}'}</C>. Ohne das{' '}
        <C>:not()</C> würde die Regel auch <C>until-found</C> mit <C>display: none</C> komplett verstecken.
      </p>
    ),
  },
];

interface Last {
  code: string;
  explain: ReactNode;
  changed: string[];
  same: string[];
}

interface View {
  rows: Row[];
  outer: string;
}

/** Playground: Attribut (HTML) gegen Property (DOM) an echten Elementen */
export default function AttributePlayground() {
  const [specId, setSpecId] = useState(SPECS[0].id);
  const spec = SPECS.find((s) => s.id === specId) ?? SPECS[0];
  const [view, setView] = useState<View | null>(null);
  const [last, setLast] = useState<Last | null>(null);
  const [changedKeys, setChangedKeys] = useState<Set<string>>(new Set());
  const docRef = useRef<Document | null>(null);
  const dirtyRef = useRef(false);
  const specRef = useRef(spec);
  specRef.current = spec;
  const viewRef = useRef<View | null>(null);
  const hooked = useRef(new WeakSet<Document>());
  const actionsId = useId();

  const target = useCallback((): El | null => docRef.current?.getElementById(specRef.current.targetId) ?? null, []);

  /** Liest alle Werte neu aus dem iframe */
  const measure = useCallback((): View | null => {
    const doc = docRef.current;
    const el = target();
    if (!doc || !el) return null;
    const v = { rows: specRef.current.rows(el, doc, dirtyRef.current), outer: el.outerHTML as string };
    viewRef.current = v;
    setView(v);
    return v;
  }, [target]);

  /** Vergleicht zwei Messungen: Welche Werte haben sich geändert? */
  const diff = (before: View | null, after: View | null) => {
    const changed: string[] = [];
    const same: string[] = [];
    const keys = new Set<string>();
    if (!before || !after) return { changed, same, keys };
    const seen = new Set<string>();
    for (const r of after.rows) {
      const b = before.rows.find((x) => x.key === r.key);
      const pairs: [string, string | undefined, string | undefined, string][] = [
        [r.attrLabel ?? '', b?.attr, r.attr, `${r.key}:a`],
        [r.propLabel, b?.prop, r.prop, `${r.key}:p`],
      ];
      for (const [label, was, now, k] of pairs) {
        if (!label || now === undefined) continue;
        if (was !== now) keys.add(k);
        // Gleiche Ausdrücke (z.B. getAttribute('value') in zwei Zeilen) nur einmal auflisten
        if (seen.has(label)) continue;
        seen.add(label);
        if (was !== now) changed.push(`${label}: ${was} → ${now}`);
        else same.push(label);
      }
    }
    return { changed, same, keys };
  };

  const finish = (code: string, explain: ReactNode, before: View | null) => {
    const after = measure();
    const d = diff(before, after);
    setChangedKeys(d.keys);
    setLast({ code, explain, changed: d.changed, same: d.same });
  };

  const runAction = (a: Action) => {
    const el = target();
    const doc = docRef.current;
    if (!el || !doc) return;
    const before = viewRef.current;
    const pre: Pre = { dirty: dirtyRef.current, attrs: attrsOf(el) };
    a.run(el);
    if (a.dirty !== undefined) dirtyRef.current = a.dirty;
    finish(a.code, a.explain(pre, el, doc), before);
  };

  // Echte Eingaben im iframe: Tippen und Klicken auf die Checkbox setzen das dirty flag.
  // Die Listener hängt die Lern-Seite an, im iframe selbst läuft kein Skript.
  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!hooked.current.has(doc)) {
        hooked.current.add(doc);
        const user = (e: Event) => {
          const node = e.target as El;
          if (!node || node.id !== specRef.current.targetId) return;
          const explain = specRef.current.onUser?.(e.type);
          if (!explain) return;
          const before = viewRef.current;
          dirtyRef.current = true;
          finish(e.type === 'input' ? 'Eingabe im Feld (echtes Tippen)' : 'Klick auf die Checkbox', explain, before);
        };
        doc.addEventListener('input', user);
        doc.addEventListener('change', user);
        // Links und Formulare in der Vorschau sollen das iframe nicht wegnavigieren
        doc.addEventListener('click', (e) => {
          if ((e.target as Element | null)?.closest?.('a')) e.preventDefault();
        });
        doc.addEventListener('submit', (e) => e.preventDefault());
      }
      // Beim ersten Rendern und nach Größenänderungen: nur messen
      if (doc.getElementById(specRef.current.targetId)) measure();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [measure],
  );

  const reset = useCallback(() => {
    dirtyRef.current = false;
    setLast(null);
    setChangedKeys(new Set());
    const doc = docRef.current;
    if (doc) {
      doc.body.innerHTML = specRef.current.html;
      measure();
    }
  }, [measure]);

  // Beispiel wechseln: LivePreview setzt neues HTML und ruft onRender auf
  useEffect(() => {
    dirtyRef.current = false;
    setLast(null);
    setChangedKeys(new Set());
    setView(null);
    viewRef.current = null;
  }, [specId]);

  const v = view;

  return (
    <div className="ha-attr">
      <Playground
        title="Attribut oder Property?"
        previewLabel="Echtes Element in der Vorschau"
        task={
          <p>
            Wähle ein Element und führe Aktionen aus. Die Lern-Seite ändert das Element im Vorschau-iframe und liest danach
            Attribut (<C>getAttribute</C>) und Property nebeneinander aus. Achte darauf, wann beide auseinanderlaufen.
          </p>
        }
        onReset={reset}
        controls={
          <>
            <Select label="Element" value={spec.id} options={SPECS.map((s) => ({ value: s.id, label: s.label }))} onChange={setSpecId} />
            <fieldset className="pg-field ha-actions" aria-describedby={`${actionsId}-hint`}>
              <legend className="pg-field-head">Aktion ausführen</legend>
              <p id={`${actionsId}-hint`} className="ha-hint">
                Jeder Button führt genau diesen Code auf dem Element <C>{spec.varName}</C> aus.
              </p>
              {spec.actions.map((a) => (
                <button key={a.id} type="button" className="ha-act" onClick={() => runAction(a)}>
                  <code>{a.code}</code>
                </button>
              ))}
            </fieldset>
          </>
        }
        preview={<LivePreview title={`Vorschau: ${spec.label}`} html={spec.html} css={spec.css} minHeight={80} onRender={onRender} />}
        aside={
          <div className="ha-compare">
            <h4 className="pg-sub">Attribut gegen Property (live gemessen)</h4>
            {v ? (
              <ul className="ha-rows">
                {v.rows.map((r) => (
                  <li key={r.key} className="ha-row">
                    <div className="ha-pair">
                      <div className={`ha-cell ha-cell-attr${changedKeys.has(`${r.key}:a`) ? ' is-changed' : ''}`}>
                        <span className="ha-side">Attribut</span>
                        {r.attrLabel ? (
                          <>
                            <code className="ha-k">{breakable(r.attrLabel)}</code>
                            <code className="ha-v">{r.attr}</code>
                          </>
                        ) : (
                          <span className="ha-none">nur als Property</span>
                        )}
                        {changedKeys.has(`${r.key}:a`) && <span className="ha-badge">geändert</span>}
                      </div>
                      <div className={`ha-cell ha-cell-prop${changedKeys.has(`${r.key}:p`) ? ' is-changed' : ''}`}>
                        <span className="ha-side">Property / DOM</span>
                        <code className="ha-k">{breakable(r.propLabel)}</code>
                        <code className="ha-v">{r.prop}</code>
                        {changedKeys.has(`${r.key}:p`) && <span className="ha-badge">geändert</span>}
                      </div>
                    </div>
                    <p className="ha-ex">{r.explain}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ha-hint">Die Werte erscheinen, sobald die Vorschau geladen ist.</p>
            )}
          </div>
        }
        result={
          <div className="ha-result">
            <div aria-live="polite">
              {last ? (
                <>
                  <p>
                    <strong>Letzte Aktion:</strong> <C>{last.code}</C>
                  </p>
                  {last.explain}
                  <p className="ha-diff">
                    <strong>Geändert:</strong>{' '}
                    {last.changed.length ? last.changed.map((c, i) => <code key={i}>{c}</code>) : 'nichts'}
                  </p>
                  {last.same.length > 0 && (
                    <p className="ha-diff">
                      <strong>Gleich geblieben:</strong>{' '}
                      {last.same.map((c, i) => (
                        <code key={i}>{c}</code>
                      ))}
                    </p>
                  )}
                </>
              ) : (
                spec.intro
              )}
            </div>
            <div className="ha-fw">{spec.frameworks}</div>
          </div>
        }
        code={v ? [{ lang: 'html', code: v.outer, label: `${spec.varName}.outerHTML (nur Attribute, keine Properties)` }] : []}
        note={
          <>
            Alle Werte liest die Lern-Seite live aus dem iframe, nach jeder Aktion neu. Das dirty flag selbst kann JavaScript
            nicht lesen. Die Texte dazu leiten wir aus deinen Aktionen ab: Tippen, Klicken und der Property-Setter setzen es,{' '}
            <C>form.reset()</C> löscht es. Wechselst du das Element, beginnt es wieder mit dem Ausgangs-HTML.
          </>
        }
      />
    </div>
  );
}
