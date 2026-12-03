'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/labels.css';

// Welches Feld gehört zu welchem Label? Die Lern-Seite liest label.control und .labels live aus dem
// Vorschau-iframe (sandbox ohne allow-scripts und ohne allow-forms, im iframe läuft kein Skript).
// Klicks auf Labels löst die Lern-Seite selbst aus (dispatchEvent) und beobachtet, was der Browser daraus macht.
// Nichts verlässt den Browser: kein fetch, kein Speichern, kein Logging.

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Realm-Grenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type El = any;

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

/** Kurzbeschreibung eines Elements wie in den DevTools: input#email[name="email"] */
function desc(el: El): string {
  if (!el) return 'null';
  const tag = String(el.tagName ?? el.nodeName).toLowerCase();
  let s = tag;
  if (el.id) s += `#${el.id}`;
  const name = el.getAttribute?.('name');
  if (name && tag !== 'fieldset') s += `[name="${name}"]`;
  return s;
}

function labelText(l: El): string {
  return String(l.textContent ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** .labels so anzeigen, wie die Konsole es zeigt */
function fmtLabels(el: El): string {
  const v = el.labels;
  if (v === undefined) return 'undefined (keine labels-Property)';
  if (v === null) return 'null';
  const arr = Array.from(v as ArrayLike<El>);
  return `NodeList(${arr.length}) [${arr.map((l) => `label „${labelText(l)}“`).join(', ')}]`;
}

/* ------------------------------------------------------------------ */
/* Beispiele                                                           */
/* ------------------------------------------------------------------ */

interface LabelSpec {
  id: string;
  kind: 'label';
  label: string;
  html: string;
  /** Elemente, deren .labels wir zeigen */
  targets: string[];
  /** Erwartetes labeled control pro label laut Spezifikation (desc oder 'null') */
  expect: string[];
  intro: ReactNode;
  /** Erklärung des Ergebnisses laut Spezifikation */
  why: ReactNode;
  /** Was die Accessible Name Computation daraus macht (nicht gemessen) */
  name: ReactNode;
}

interface FieldsetSpec {
  id: string;
  kind: 'fieldset';
  label: string;
  html: string;
  intro: ReactNode;
}

interface WidthSpec {
  id: string;
  kind: 'width';
  label: string;
  html: string;
  intro: ReactNode;
}

type Spec = LabelSpec | FieldsetSpec | WidthSpec;

const NAME_SRC = (
  <>
    laut <a href="https://www.w3.org/TR/html-aam-1.0/">HTML-AAM</a> und{' '}
    <a href="https://www.w3.org/TR/accname-1.2/">Accessible Name Computation (accname)</a>, nicht gemessen
  </>
);

const SPECS: Spec[] = [
  {
    id: 'explicit',
    kind: 'label',
    label: 'Explizit: for und id',
    html: `<label for="email">E-Mail</label>
<input id="email" name="email" type="email">`,
    targets: ['#email'],
    expect: ['input#email[name="email"]'],
    intro: (
      <p>
        Das <C>for</C>-Attribut nennt die <C>id</C> des Felds. Löse den Klick aufs Label aus und schau, wo der Fokus landet.
      </p>
    ),
    why: (
      <p>
        Laut Spezifikation ist das labeled control das <strong>erste Element im Baum</strong> mit der id aus <C>for</C>,
        sofern es labelable ist. Hier ist das eindeutig <C>#email</C>.
      </p>
    ),
    name: <>Name des Felds: „E-Mail“ ({NAME_SRC}).</>,
  },
  {
    id: 'implicit',
    kind: 'label',
    label: 'Implizit: Feld im label',
    html: `<label>
  <input type="checkbox" name="news">
  Newsletter abonnieren
</label>`,
    targets: ['input[name="news"]'],
    expect: ['input[name="news"]'],
    intro: (
      <p>
        Kein <C>for</C>, keine <C>id</C>: Die Checkbox steckt im Label. Klick auch direkt auf den Text in der Vorschau.
      </p>
    ),
    why: (
      <p>
        Ohne <C>for</C> ist das labeled control der <strong>erste labelable Nachfahre</strong> des Labels in Baumreihenfolge.
      </p>
    ),
    name: <>Name der Checkbox: „Newsletter abonnieren“ ({NAME_SRC}).</>,
  },
  {
    id: 'both',
    kind: 'label',
    label: 'Beides, aber verschiedene Felder',
    html: `<label for="agb">
  <input type="checkbox" id="news" name="news">
  AGB gelesen
</label>
<input type="checkbox" id="agb" name="agb">`,
    targets: ['#news', '#agb'],
    expect: ['input#agb[name="agb"]'],
    intro: (
      <p>
        Im Label steckt <C>#news</C>, aber <C>for</C> zeigt auf <C>#agb</C>. Welche Checkbox schaltet der Klick auf den
        Text um? Probier auch einen direkten Klick auf die Checkbox im Label.
      </p>
    ),
    why: (
      <>
        <p>
          <strong>for gewinnt.</strong> Laut Spezifikation zählt der Nachfahre nur, wenn <C>for</C> fehlt. <C>#news</C> steckt
          zwar im Label, hat aber kein Label: <C>news.labels</C> ist leer.
        </p>
        <p>
          Das Markup ist außerdem ungültig. Das Content-Modell von <C>label</C> erlaubt keine labelable Nachfahren außer
          dem eigenen labeled control. Ein direkter Klick auf <C>#news</C> schaltet nur <C>#news</C> um: Für Klicks auf
          interaktive Nachfahren tut das Label laut Spezifikation nichts.
        </p>
      </>
    ),
    name: (
      <>
        <C>#agb</C> bekommt den Text des Labels als Namen. <C>#news</C> hat kein zugeordnetes Label und bekommt daraus keinen
        Namen ({NAME_SRC}).
      </>
    ),
  },
  {
    id: 'non-labelable',
    kind: 'label',
    label: 'for zeigt auf div bzw. progress',
    html: `<label for="status">Status</label>
<div id="status" tabindex="0">Offen</div>

<label for="fortschritt">Fortschritt</label>
<progress id="fortschritt" value="0.3"></progress>`,
    targets: ['#status', '#fortschritt'],
    expect: ['null', 'progress#fortschritt'],
    intro: (
      <p>
        Ein <C>div</C> mit <C>tabindex</C> ist fokussierbar, aber nicht <strong>labelable</strong>. <C>progress</C> ist
        labelable, aber nicht fokussierbar. Löse beide Klicks aus.
      </p>
    ),
    why: (
      <p>
        <C>for</C> auf ein Element, das nicht labelable ist, hat keine Wirkung: <C>label.control</C> ist <C>null</C>. Ein{' '}
        <C>div</C> hat nicht einmal eine <C>labels</C>-Property. <C>progress</C> steht dagegen in der Liste der labelable
        elements, genau wie <C>meter</C> und <C>output</C>.
      </p>
    ),
    name: (
      <>
        Das Label „Status“ benennt das <C>div</C> nicht. <C>progress</C> bekommt den Namen „Fortschritt“ ({NAME_SRC}).
      </>
    ),
  },
  {
    id: 'duplicate',
    kind: 'label',
    label: 'Doppelte id',
    html: `<label for="name">Name</label>
<input id="name" name="vorname">
<input id="name" name="nachname">`,
    targets: ['input[name="vorname"]', 'input[name="nachname"]'],
    expect: ['input#name[name="vorname"]'],
    intro: <p>Zwei Felder mit derselben id. Zu welchem gehört das Label?</p>,
    why: (
      <p>
        Das <strong>erste</strong> Element im Baum mit dieser id gewinnt. Das zweite Feld hat kein Label. Wäre das erste
        Element mit der id gar nicht labelable (z.B. ein <C>span</C>), hätte das Label laut Spezifikation überhaupt kein
        Control, auch wenn danach ein passendes <C>input</C> kommt.
      </p>
    ),
    name: (
      <>
        Das erste Feld heißt „Name“, das zweite hat keinen Namen aus einem Label ({NAME_SRC}).
      </>
    ),
  },
  {
    id: 'two-inside',
    kind: 'label',
    label: 'Zwei Felder im label',
    html: `<label>
  Telefon
  <input name="vorwahl" size="6">
  <input name="nummer" size="12">
</label>`,
    targets: ['input[name="vorwahl"]', 'input[name="nummer"]'],
    expect: ['input[name="vorwahl"]'],
    intro: <p>Ein Label, zwei Felder darin. Wohin springt der Fokus?</p>,
    why: (
      <p>
        Nur der <strong>erste</strong> labelable Nachfahre wird labeled control. Das zweite Feld steckt im Label, gehört aber
        nicht dazu. Laut Content-Modell ist das Markup ungültig. Für zusammengehörige Felder nimm ein <C>fieldset</C> mit{' '}
        <C>legend</C> und gib jedem Feld ein eigenes Label.
      </p>
    ),
    name: (
      <>
        „Vorwahl“ ist nirgends Text: Das erste Feld heißt „Telefon“, das zweite hat keinen Namen aus einem Label ({NAME_SRC}).
      </>
    ),
  },
  {
    id: 'labelledby',
    kind: 'label',
    label: 'aria-labelledby und label',
    html: `<span id="hinweis">Name laut Ausweis</span>
<label for="kunde">Name</label>
<input id="kunde" name="kunde" aria-labelledby="hinweis">`,
    targets: ['#kunde'],
    expect: ['input#kunde[name="kunde"]'],
    intro: (
      <p>
        Das Feld hat ein <C>label</C> und zusätzlich <C>aria-labelledby</C>. Was ändert ARIA am DOM-Verhalten?
      </p>
    ),
    why: (
      <p>
        Am DOM <strong>nichts</strong>: <C>label.control</C>, <C>.labels</C> und der Klick funktionieren wie ohne ARIA.{' '}
        <C>aria-labelledby</C> wirkt nur auf den zugänglichen Namen. Mehr dazu in{' '}
        <Link href="/accessibility/aria/">ARIA richtig einsetzen</Link>.
      </p>
    ),
    name: (
      <>
        Name: „Name laut Ausweis“. <C>aria-labelledby</C> kommt in der Berechnung vor dem nativen Label (accname Schritt 2B
        vor 2E), das Label „Name“ fließt nicht ein ({NAME_SRC}). Sichtbarer Text und Name passen dann nicht zusammen.
      </>
    ),
  },
  {
    id: 'fieldset',
    kind: 'fieldset',
    label: 'fieldset: disabled und die erste legend',
    html: `<form id="bestellung">
  <fieldset id="club" name="club" disabled>
    <legend>
      <label><input type="checkbox" id="use" name="use"> Clubkarte nutzen</label>
    </legend>
    <label for="nr">Kartennummer</label>
    <input id="nr" name="nr" value="4711">
    <fieldset id="art">
      <legend>
        <label><input type="radio" id="digital" name="art" value="digital" checked> Digitale Karte</label>
      </legend>
      <label for="app">App-ID</label>
      <input id="app" name="app" value="A-12">
    </fieldset>
    <button id="ok" name="aktion" value="ok">Übernehmen</button>
  </fieldset>
  <label for="mail">E-Mail</label>
  <input id="mail" name="mail" value="anna@example.com">
</form>`,
    intro: (
      <p>
        Wie im Beispiel der Spezifikation: Die Checkbox in der ersten <C>legend</C> schaltet die Gruppe frei. Hak sie in der
        Vorschau an oder nutze die Schalter.
      </p>
    ),
  },
  {
    id: 'width',
    kind: 'width',
    label: 'fieldset: min-inline-size auf schmalem Bildschirm',
    html: `<div id="phone" class="phone" tabindex="0" role="region" aria-label="Schmaler Container, 220 Pixel breit">
  <fieldset id="profil">
    <legend>Profil</legend>
    <p id="url">https://example.com/profile/anna-mustermann-beispiel</p>
  </fieldset>
</div>`,
    intro: (
      <p>
        Der gestrichelte Rahmen ist 220 px breit, wie eine schmale Spalte auf dem Handy. Darin steht ein <C>fieldset</C> mit
        einer langen URL ohne Umbruchstelle.
      </p>
    ),
  },
];

const CSS_BASE = `label{margin-right:6px}input,button,select{font:inherit}input:not([type]),input[type=email]{padding:3px 6px;border:1px solid #8a7895;border-radius:6px}
fieldset{margin-bottom:10px}#mail,#nr,#app{margin-bottom:6px}
.phone{width:220px;max-width:100%;overflow:auto;outline:2px dashed #8a7895;outline-offset:2px}
.phone:focus-visible{outline:3px solid #c21366}
#url{margin:0;font-family:ui-monospace,monospace;font-size:14px}`;

/* ------------------------------------------------------------------ */
/* Messungen                                                           */
/* ------------------------------------------------------------------ */

interface LabelView {
  kind: 'label';
  labels: { text: string; htmlFor: string; control: string; expected: string }[];
  targets: { sel: string; desc: string; labels: string; checked?: string }[];
}

interface FsRow {
  id: string;
  where: string;
  disabled: boolean;
  prop: string;
  fd: string;
  inFd: boolean;
}

interface FsView {
  kind: 'fieldset';
  rows: FsRow[];
  clubElements: string;
  formElements: string;
  entries: string;
  named: string;
}

interface WidthView {
  kind: 'width';
  minInline: string;
  fsWidth: number;
  boxWidth: number;
  scrollWidth: number;
  overflow: boolean;
}

type View = LabelView | FsView | WidthView;

const FS_PLACES: [string, string][] = [
  ['club', 'äußeres fieldset'],
  ['use', 'in der ersten legend von #club'],
  ['nr', 'in #club'],
  ['art', 'inneres fieldset in #club'],
  ['digital', 'in der ersten legend von #art'],
  ['app', 'in #art'],
  ['ok', 'in #club (Submit-Button)'],
  ['mail', 'außerhalb der fieldsets'],
];

function measureLabels(doc: Document, spec: LabelSpec): LabelView {
  const labels = Array.from(doc.querySelectorAll('label')).map((l: El, i) => ({
    text: labelText(l),
    htmlFor: JSON.stringify(l.htmlFor),
    control: desc(l.control),
    expected: spec.expect[i] ?? '',
  }));
  const targets = spec.targets.map((sel) => {
    const el: El = doc.querySelector(sel);
    return {
      sel,
      desc: desc(el),
      labels: el ? fmtLabels(el) : '–',
      checked: el && el.type === 'checkbox' ? String(el.checked) : undefined,
    };
  });
  return { kind: 'label', labels, targets };
}

function measureFieldset(doc: Document): FsView | null {
  const form: El = doc.getElementById('bestellung');
  const club: El = doc.getElementById('club');
  if (!form || !club) return null;
  const w = doc.defaultView as El;
  const entries: [string, string][] = Array.from(new w.FormData(form) as Iterable<[string, string]>);
  const rows = FS_PLACES.map(([id, where]) => {
    const el: El = doc.getElementById(id);
    const disabled = el.matches(':disabled');
    const name = el.getAttribute('name');
    const inFd = el.tagName !== 'FIELDSET' && entries.some(([k, v]) => k === name && (el.type !== 'radio' || v === el.value));
    let fd: string;
    if (el.tagName === 'FIELDSET') fd = 'nie (nicht submittable)';
    else if (inFd) fd = `ja: ${name}=${el.value}`;
    else if (disabled) fd = 'nein: disabled';
    else if (el.tagName === 'BUTTON') fd = 'nein: nicht der Submitter';
    else if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) fd = 'nein: nicht angehakt';
    else fd = 'nein';
    return { id, where, disabled, prop: String(el.disabled), fd, inFd };
  });
  return {
    kind: 'fieldset',
    rows,
    clubElements: `[${Array.from(club.elements as ArrayLike<El>).map(desc).join(', ')}]`,
    formElements: `[${Array.from(form.elements as ArrayLike<El>).map(desc).join(', ')}]`,
    entries: entries.length ? entries.map(([k, v]) => `${k}=${v}`).join(' & ') : '(leer)',
    named: String(form.elements.namedItem('club') === club),
  };
}

function measureWidth(doc: Document): WidthView | null {
  const fs: El = doc.getElementById('profil');
  const box: El = doc.getElementById('phone');
  if (!fs || !box) return null;
  const cs = doc.defaultView!.getComputedStyle(fs);
  return {
    kind: 'width',
    minInline: cs.minInlineSize,
    fsWidth: fs.offsetWidth,
    boxWidth: box.clientWidth,
    scrollWidth: box.scrollWidth,
    overflow: box.scrollWidth > box.clientWidth,
  };
}

/* ------------------------------------------------------------------ */
/* Komponente                                                          */
/* ------------------------------------------------------------------ */

function fieldsetHtml(outer: boolean, inner: boolean, html: string): string {
  let out = html.replace('<fieldset id="club" name="club" disabled>', `<fieldset id="club" name="club"${outer ? ' disabled' : ''}>`);
  out = out.replace('<fieldset id="art">', `<fieldset id="art"${inner ? ' disabled' : ''}>`);
  out = out.replace('<input type="checkbox" id="use" name="use">', `<input type="checkbox" id="use" name="use"${outer ? '' : ' checked'}>`);
  return out;
}

function widthCss(minZero: boolean, wrap: boolean): string {
  const lines = ['/* Browser-Stylesheet laut WHATWG (Rendering) */', 'fieldset { min-inline-size: min-content; }'];
  if (minZero || wrap) lines.push('', '/* deine Regeln */');
  if (minZero) lines.push('#profil { min-inline-size: 0; }');
  if (wrap) lines.push('#url { overflow-wrap: anywhere; }');
  return lines.join('\n');
}

export default function LabelPlayground() {
  const [specId, setSpecId] = useState(SPECS[0].id);
  const spec = SPECS.find((s) => s.id === specId) ?? SPECS[0];
  const [view, setView] = useState<View | null>(null);
  const [last, setLast] = useState<ReactNode>(null);
  const [outer, setOuter] = useState(true);
  const [inner, setInner] = useState(false);
  const [minZero, setMinZero] = useState(false);
  const [wrap, setWrap] = useState(false);

  const docRef = useRef<Document | null>(null);
  const specRef = useRef(spec);
  specRef.current = spec;
  const hooked = useRef(new WeakSet<Document>());
  /** true, solange die Lern-Seite selbst einen Klick auslöst */
  const dispatching = useRef(false);
  /** Gesammelte Events eines echten Klicks in der Vorschau */
  const userEvents = useRef<string[] | null>(null);

  const measure = useCallback((): View | null => {
    const doc = docRef.current;
    const s = specRef.current;
    if (!doc) return null;
    let v: View | null = null;
    if (s.kind === 'label') v = doc.querySelector('label') ? measureLabels(doc, s) : null;
    else if (s.kind === 'fieldset') v = measureFieldset(doc);
    else v = measureWidth(doc);
    setView(v);
    return v;
  }, []);

  /** Zustand der Ziel-Felder: Fokus und checked */
  const snapshot = (doc: Document) => {
    const s = specRef.current;
    const checks: Record<string, boolean> = {};
    if (s.kind === 'label') {
      for (const sel of s.targets) {
        const el: El = doc.querySelector(sel);
        if (el && el.type === 'checkbox') checks[desc(el)] = el.checked;
      }
    }
    return { active: desc(doc.activeElement), checks };
  };

  const describeClick = (
    title: ReactNode,
    label: El,
    events: string[],
    before: ReturnType<typeof snapshot> | null,
    after: ReturnType<typeof snapshot>,
  ): ReactNode => {
    const control = label?.control ?? null;
    const forwarded = control ? events.some((e) => e.startsWith(`click → ${desc(control)}`)) : false;
    const changed = Object.keys(after.checks).filter((k) => before && before.checks[k] !== after.checks[k]);
    const focused = after.active === desc(control);
    return (
      <>
        <p>
          <strong>{title}</strong>
        </p>
        <p>Diese click-Events hat die Lern-Seite im iframe gesehen (Capture-Listener am Dokument):</p>
        <ul>
          {events.map((e, i) => (
            <li key={i}>
              <code>{e}</code>
            </li>
          ))}
        </ul>
        <p>
          Fokus im iframe: {before && <><C>{before.active}</C> → </>}
          <C>{after.active}</C>
          {Object.keys(after.checks).map((k) => (
            <span key={k}>
              {' '}
              · <C>{k}.checked</C>: {before && <>{String(before.checks[k])} → </>}
              {String(after.checks[k])}
            </span>
          ))}
        </p>
        {!control ? (
          <p>
            <C>label.control</C> ist <C>null</C>. Es gibt nichts, wohin der Browser den Klick weiterreichen könnte. Außer dem
            Event am Label passiert nichts.
          </p>
        ) : forwarded ? (
          <p>
            Gemessen: Dein Browser hat die Aktivierung ans labeled control <C>{desc(control)}</C> weitergereicht und dort ein
            zweites click-Event gefeuert.
            {changed.length > 0 && <> Dadurch hat sich <C>checked</C> geändert, wie bei einem Klick auf die Checkbox selbst.</>}
            {focused ? <> Der Fokus liegt jetzt im Feld.</> : <> Den Fokus hat das Feld nicht bekommen.</>}
            {!focused && control.tagName === 'PROGRESS' && <> Ein <C>progress</C> ist nicht fokussierbar.</>}
          </p>
        ) : (
          <p>
            Gemessen: Dein Browser hat den Klick <strong>nicht</strong> ans Feld weitergereicht. Die Spezifikation erlaubt
            das: Das Verhalten soll dem der Plattform entsprechen.
          </p>
        )}
      </>
    );
  };

  /** Klick aufs Label von der Lern-Seite aus auslösen */
  const clickLabel = (index: number, button: HTMLButtonElement) => {
    const doc = docRef.current;
    if (!doc) return;
    const w = doc.defaultView as El;
    const label: El = doc.querySelectorAll('label')[index];
    if (!label) return;
    // Sauberer Ausgangszustand: Fokus im iframe lösen
    (doc.activeElement as El)?.blur?.();
    const before = snapshot(doc);
    const events: string[] = [];
    const rec = (e: Event) => events.push(`click → ${desc(e.target)} (isTrusted: ${e.isTrusted})`);
    dispatching.current = true;
    doc.addEventListener('click', rec, true);
    label.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, view: w }));
    doc.removeEventListener('click', rec, true);
    dispatching.current = false;
    const after = snapshot(doc);
    // Der Fokus kann ins iframe gewandert sein: zurück auf den Button der Lern-Seite
    button.focus();
    measure();
    setLast(describeClick(<>label „{labelText(label)}“.dispatchEvent(new MouseEvent(&apos;click&apos;))</>, label, events, before, after));
  };

  // Echte Klicks und Änderungen in der Vorschau beobachten. Die Listener hängt die Lern-Seite an.
  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!hooked.current.has(doc)) {
        hooked.current.add(doc);
        doc.addEventListener(
          'click',
          (e) => {
            if (dispatching.current) return;
            if (specRef.current.kind !== 'label') return;
            if (!userEvents.current) {
              if (!e.isTrusted) return;
              const target = e.target as El;
              const label = target?.closest?.('label') ?? null;
              // Klick direkt auf ein Feld (auch eins im Label): Das Label reicht dann nichts weiter
              const onControl = !!target?.closest?.('input, button, select, textarea, a, progress, meter, output');
              userEvents.current = [];
              window.setTimeout(() => {
                const events = userEvents.current ?? [];
                userEvents.current = null;
                const d = docRef.current;
                if (!d) return;
                measure();
                if (!label || onControl) {
                  setLast(
                    <>
                      <p>
                        <strong>Echter Klick in der Vorschau</strong> auf <C>{desc(target)}</C>
                      </p>
                      <ul>
                        {events.map((ev, i) => (
                          <li key={i}>
                            <code>{ev}</code>
                          </li>
                        ))}
                      </ul>
                      <p>
                        {!label ? (
                          <>Das Ziel liegt in keinem Label. Hier ist kein Label im Spiel.</>
                        ) : (
                          <>
                            Du hast direkt auf ein interaktives Element im Label geklickt. Laut Spezifikation tut das Label
                            in diesem Fall nichts und reicht den Klick nicht weiter. Darum schaltet eine Checkbox im Label
                            genau einmal um.{' '}
                            {label.control && label.control !== target && (
                              <>
                                Das labeled control <C>{desc(label.control)}</C> bleibt unberührt.
                              </>
                            )}
                          </>
                        )}
                      </p>
                    </>,
                  );
                } else {
                  setLast(describeClick('Echter Klick auf das Label in der Vorschau', label, events, null, snapshot(d)));
                }
              }, 0);
            }
            userEvents.current?.push(`click → ${desc(e.target)} (isTrusted: ${e.isTrusted})`);
          },
          true,
        );
        doc.addEventListener('change', (e) => {
          const t = e.target as El;
          if (specRef.current.kind !== 'fieldset') return;
          if (t?.id === 'use') {
            const club: El = doc.getElementById('club');
            club.disabled = !t.checked;
            setOuter(!t.checked);
            measure();
            setLast(
              <p>
                Du hast die Checkbox in der ersten <C>legend</C> umgeschaltet. Die Lern-Seite setzt daraufhin{' '}
                <C>club.disabled = {String(!t.checked)}</C>, wie das Skript im Beispiel der Spezifikation.
              </p>,
            );
          } else {
            measure();
          }
        });
        doc.addEventListener('input', () => {
          if (specRef.current.kind === 'fieldset') measure();
        });
        // Abschicken ist in der Sandbox ohnehin gesperrt. Sicher ist sicher.
        doc.addEventListener('submit', (e) => e.preventDefault());
      }
      measure();
    },
    // describeClick und snapshot lesen nur Refs, deshalb reicht measure als Abhängigkeit
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [measure],
  );

  const applyFieldset = (o: boolean, i: boolean) => {
    const doc = docRef.current;
    const club: El = doc?.getElementById('club');
    const art: El = doc?.getElementById('art');
    const use: El = doc?.getElementById('use');
    if (!club || !art || !use) return;
    club.disabled = o;
    art.disabled = i;
    use.checked = !o;
    measure();
  };

  const applyWidth = (z: boolean, wr: boolean) => {
    const doc = docRef.current;
    const fs: El = doc?.getElementById('profil');
    const url: El = doc?.getElementById('url');
    if (!fs || !url) return;
    fs.style.minInlineSize = z ? '0' : '';
    url.style.overflowWrap = wr ? 'anywhere' : '';
    if (!fs.getAttribute('style')) fs.removeAttribute('style');
    if (!url.getAttribute('style')) url.removeAttribute('style');
    measure();
  };

  const reset = useCallback(() => {
    setLast(null);
    setOuter(true);
    setInner(false);
    setMinZero(false);
    setWrap(false);
    const doc = docRef.current;
    if (doc) {
      doc.body.innerHTML = specRef.current.html;
      measure();
    }
  }, [measure]);

  // Beispiel wechseln: LivePreview setzt das neue HTML und ruft onRender auf
  useEffect(() => {
    setLast(null);
    setOuter(true);
    setInner(false);
    setMinZero(false);
    setWrap(false);
    setView(null);
  }, [specId]);

  /* ---------- Ausgabe ---------- */

  let controls: ReactNode = null;
  let aside: ReactNode = null;
  let result: ReactNode = null;
  let code: { lang: 'css' | 'html'; code: string; label?: string }[] = [];

  if (spec.kind === 'label') {
    const v = view?.kind === 'label' ? view : null;
    const mismatch = v ? v.labels.some((l) => l.expected && l.control !== l.expected) : false;
    controls = (
      <fieldset className="pg-field lb-actions">
        <legend className="pg-field-head">Klick auslösen</legend>
        <p className="lb-hint">
          Die Lern-Seite ruft <C>dispatchEvent(new MouseEvent(&apos;click&apos;))</C> am Label im iframe auf.
        </p>
        {(v?.labels ?? []).map((l, i) => (
          <button key={i} type="button" className="lb-act" onClick={(e) => clickLabel(i, e.currentTarget)}>
            Klick auf label „{l.text}“
          </button>
        ))}
      </fieldset>
    );
    aside = (
      <div className="lb-measure">
        <h4 className="pg-sub">Live aus dem iframe gelesen</h4>
        {v ? (
          <ul className="lb-cards">
            {v.labels.map((l, i) => (
              <li key={`l${i}`} className={`lb-card${l.expected && l.control !== l.expected ? ' is-warn' : ''}`}>
                <p className="lb-card-head">label „{l.text}“</p>
                <dl className="lb-kv">
                  <div>
                    <dt>.htmlFor</dt>
                    <dd>{l.htmlFor}</dd>
                  </div>
                  <div>
                    <dt>.control</dt>
                    <dd>{l.control}</dd>
                  </div>
                </dl>
              </li>
            ))}
            {v.targets.map((t) => (
              <li key={t.sel} className="lb-card">
                <p className="lb-card-head">
                  <code>{t.desc}</code>
                </p>
                <dl className="lb-kv">
                  <div>
                    <dt>.labels</dt>
                    <dd>{t.labels}</dd>
                  </div>
                  {t.checked !== undefined && (
                    <div>
                      <dt>.checked</dt>
                      <dd>{t.checked}</dd>
                    </div>
                  )}
                </dl>
              </li>
            ))}
          </ul>
        ) : (
          <p className="lb-hint">Die Werte erscheinen, sobald die Vorschau geladen ist.</p>
        )}
      </div>
    );
    result = (
      <div className="lb-result">
        <div aria-live="polite" className="lb-result">
          {last ?? spec.intro}
        </div>
        {spec.why}
        {mismatch && (
          <p>
            <strong>Achtung:</strong> Dein Browser liefert hier ein anderes <C>control</C>, als die Spezifikation vorsieht.
          </p>
        )}
        <p className="lb-name">
          <strong>Zugänglicher Name:</strong> {spec.name}
        </p>
      </div>
    );
    code = [{ lang: 'html', code: spec.html, label: 'HTML in der Vorschau' }];
  } else if (spec.kind === 'fieldset') {
    const v = view?.kind === 'fieldset' ? view : null;
    controls = (
      <>
        <Toggle
          label="disabled am äußeren fieldset"
          hint="#club, hakt #use passend an oder ab"
          checked={outer}
          onChange={(c) => {
            setOuter(c);
            applyFieldset(c, inner);
            setLast(null);
          }}
        />
        <Toggle
          label="disabled am inneren fieldset"
          hint="#art"
          checked={inner}
          onChange={(c) => {
            setInner(c);
            applyFieldset(outer, c);
            setLast(null);
          }}
        />
      </>
    );
    aside = (
      <div className="lb-measure">
        <h4 className="pg-sub">Live aus dem iframe gelesen</h4>
        {v ? (
          <>
            <ul className="lb-cards">
              {v.rows.map((r) => (
                <li key={r.id} className="lb-card">
                  <p className="lb-card-head">
                    <code>#{r.id}</code> · {r.where}
                  </p>
                  <dl className="lb-kv">
                    <div>
                      <dt>matches(&apos;:disabled&apos;)</dt>
                      <dd>
                        <span className={`lb-flag ${r.disabled ? 'lb-yes' : 'lb-no'}`}>{String(r.disabled)}</span>
                      </dd>
                    </div>
                    <div>
                      <dt>.disabled</dt>
                      <dd>{r.prop}</dd>
                    </div>
                    <div>
                      <dt>in FormData</dt>
                      <dd>{r.fd}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
            <div className="lb-card">
              <dl className="lb-kv">
                <div>
                  <dt>club.elements</dt>
                  <dd>{v.clubElements}</dd>
                </div>
                <div>
                  <dt>form.elements</dt>
                  <dd>{v.formElements}</dd>
                </div>
                <div>
                  <dt>form.elements.namedItem(&apos;club&apos;) === club</dt>
                  <dd>{v.named}</dd>
                </div>
                <div>
                  <dt>new URLSearchParams(new FormData(form))</dt>
                  <dd>{v.entries}</dd>
                </div>
              </dl>
            </div>
          </>
        ) : (
          <p className="lb-hint">Die Werte erscheinen, sobald die Vorschau geladen ist.</p>
        )}
      </div>
    );
    result = (
      <div className="lb-result">
        <div aria-live="polite" className="lb-result">
          {last ?? spec.intro}
        </div>
        {outer ? (
          <p>
            <C>#club</C> ist disabled. Alle Formularfelder darin passen auf <C>:disabled</C>, <strong>außer</strong> denen in
            der <strong>ersten legend</strong> von <C>#club</C>: <C>#use</C> bleibt bedienbar. Das Radio <C>#digital</C>{' '}
            steckt zwar auch in einer legend, aber in der von <C>#art</C>. Die Ausnahme gilt nur für die erste legend des
            fieldset, das <C>disabled</C> trägt.
          </p>
        ) : inner ? (
          <p>
            Nur <C>#art</C> ist disabled. <C>#app</C> ist gesperrt, <C>#digital</C> in der ersten legend von <C>#art</C> bleibt
            bedienbar. <C>#art</C> selbst passt auf <C>:disabled</C>.
          </p>
        ) : (
          <p>Kein fieldset ist disabled. Alle Felder sind bedienbar und landen in FormData, wenn sie einen Wert haben.</p>
        )}
        <p>
          <C>.disabled</C> der Felder bleibt <C>false</C>: Die Property spiegelt nur das eigene <C>disabled</C>-Attribut. Ob
          ein Feld wirklich gesperrt ist, prüfst du mit <C>matches(&apos;:disabled&apos;)</C>. Gesperrte Felder fehlen in
          FormData. Der Button fehlt immer, weil <C>new FormData(form)</C> ohne Submitter gebaut wird (siehe{' '}
          <Link href="/html/formdata-buttons/">FormData und Button-Typen</Link>).
        </p>
      </div>
    );
    code = [{ lang: 'html', code: fieldsetHtml(outer, inner, spec.html), label: 'HTML in der Vorschau (Attribute live)' }];
  } else {
    const v = view?.kind === 'width' ? view : null;
    controls = (
      <>
        <Toggle
          label="min-inline-size: 0 am fieldset"
          checked={minZero}
          onChange={(c) => {
            setMinZero(c);
            applyWidth(c, wrap);
          }}
        />
        <Toggle
          label="overflow-wrap: anywhere für die URL"
          checked={wrap}
          onChange={(c) => {
            setWrap(c);
            applyWidth(minZero, c);
          }}
        />
      </>
    );
    aside = (
      <div className="lb-measure">
        <h4 className="pg-sub">Im Browser gemessen</h4>
        {v ? (
          <div className="lb-card">
            <dl className="lb-kv">
              <div>
                <dt>getComputedStyle(fieldset).minInlineSize</dt>
                <dd>{v.minInline}</dd>
              </div>
              <div>
                <dt>fieldset.offsetWidth</dt>
                <dd>{v.fsWidth}px</dd>
              </div>
              <div>
                <dt>Container clientWidth</dt>
                <dd>{v.boxWidth}px</dd>
              </div>
              <div>
                <dt>Container scrollWidth</dt>
                <dd>{v.scrollWidth}px</dd>
              </div>
              <div>
                <dt>seitlich scrollbar?</dt>
                <dd>
                  <span className={`lb-flag ${v.overflow ? 'lb-yes' : 'lb-no'}`}>{v.overflow ? 'ja' : 'nein'}</span>
                </dd>
              </div>
            </dl>
          </div>
        ) : (
          <p className="lb-hint">Die Werte erscheinen, sobald die Vorschau geladen ist.</p>
        )}
      </div>
    );
    const fsTooWide = v ? v.fsWidth > v.boxWidth : false;
    result = (
      <div className="lb-result">
        {spec.intro}
        <div aria-live="polite">
          {!v ? null : fsTooWide ? (
            <p>
              Das fieldset ist {v.fsWidth}px breit, der Container nur {v.boxWidth}px. Grund: Das Browser-Stylesheet setzt{' '}
              <C>min-inline-size: min-content</C>. Das fieldset wird nie schmaler als sein breitestes unteilbares Stück, hier die
              URL. Auf dem Handy scrollt dann die ganze Seite seitlich.
            </p>
          ) : v.overflow ? (
            <p>
              Das fieldset passt jetzt in den Container ({v.fsWidth}px). Die URL ragt aber noch über den Rand hinaus und
              erzeugt den Überlauf. Erlaube zusätzlich Umbrüche mit <C>overflow-wrap: anywhere</C>.
            </p>
          ) : minZero ? (
            <p>
              Kein Überlauf mehr: <C>min-inline-size: 0</C> hebt die Mindestbreite auf, und die URL darf überall umbrechen.
            </p>
          ) : (
            <p>
              Kein Überlauf: Die URL bricht um, und damit sinkt auch ihre min-content-Breite. Das fieldset hat aber weiter{' '}
              <C>min-inline-size: min-content</C>. Ein anderes breites Kind (Tabelle, <C>pre</C>, festes Bild) würde es wieder
              aufdrücken. Robuster ist beides.
            </p>
          )}
        </div>
      </div>
    );
    code = [
      { lang: 'css', code: widthCss(minZero, wrap), label: 'Wirksames CSS' },
      { lang: 'html', code: spec.html, label: 'HTML in der Vorschau' },
    ];
  }

  return (
    <div className="lb-play">
      <Playground
        title="Welches Feld gehört zu welchem Label?"
        previewLabel="Echtes HTML in der Vorschau"
        task={
          <p>
            Wähle ein Beispiel. Die Lern-Seite liest <C>label.control</C>, <C>.labels</C>, <C>:disabled</C> und FormData live
            aus der Vorschau. Löse Klicks auf Labels aus oder klick selbst in die Vorschau.
          </p>
        }
        onReset={reset}
        controls={
          <>
            <Select label="Beispiel" value={spec.id} options={SPECS.map((s) => ({ value: s.id, label: s.label }))} onChange={setSpecId} />
            {controls}
          </>
        }
        preview={<LivePreview title={`Vorschau: ${spec.label}`} html={spec.html} css={CSS_BASE} minHeight={90} onRender={onRender} />}
        aside={aside}
        result={result}
        code={code}
        note={
          <>
            Alle Werte liest die Lern-Seite live aus dem iframe. Die Klicks löst sie per <C>dispatchEvent</C> aus. Solche Events
            haben <C>isTrusted: false</C>, laut DOM-Standard läuft die Aktivierung bei <C>click</C> trotzdem. Ob und wie ein
            Label den Klick weiterreicht, ist laut HTML-Spezifikation plattformabhängig: Du siehst das Verhalten deines
            Browsers. Die Vorschau schickt nie etwas ab. Die Sandbox ohne <C>allow-forms</C> bricht das Absenden laut
            Spezifikation ab, bevor das <C>submit</C>-Event feuert. FormData berechnet die Lern-Seite selbst. Die Angaben zum
            zugänglichen Namen sind nicht gemessen, sondern aus HTML-AAM und accname abgeleitet.
          </>
        }
      />
    </div>
  );
}
