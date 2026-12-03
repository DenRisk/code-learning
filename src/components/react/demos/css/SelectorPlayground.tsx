'use client';

import Link from 'next/link';
import { useCallback, useId, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/selectors.css';

/* ------------------------------------------------------------------ Testseite */

// Fester HTML-Ausschnitt: Navigation, Artikel und Formular mit vielen Attributen zum Ausprobieren
const HTML = `<nav class="site-nav" aria-label="Hauptmenü">
  <ul class="menu">
    <li class="menu-item"><a href="/" class="nav-link active" aria-current="page">Start</a></li>
    <li class="menu-item"><a href="/kurse/" class="nav-link">Kurse</a></li>
    <li class="menu-item"><a href="https://example.com/blog" class="nav-link external" target="_blank" rel="noopener noreferrer">Blog</a></li>
  </ul>
</nav>
<article id="post" class="post featured" lang="de">
  <h2>Selektoren im Alltag</h2>
  <p class="lead">Der erste Absatz steht direkt nach der Überschrift.</p>
  <p>Hier gibt es ein <a href="/files/Handout.PDF">Handout als PDF</a>.</p>
  <p lang="de-AT">Ein Absatz auf Österreichisch.</p>
  <p lang="en">An English paragraph with a <a href="mailto:team@example.com">mail link</a>.</p>
</article>
<form class="signup" action="/anmelden">
  <label for="mail">E-Mail</label>
  <input id="mail" type="email" name="email" placeholder="du@example.com" required>
  <label for="pw">Passwort</label>
  <input id="pw" type="password" name="password">
  <label><input type="checkbox" name="news" checked> Newsletter</label>
  <button type="submit" class="btn btn-primary">Anmelden</button>
</form>`;

// Nur zur Darstellung. Setzt bewusst weder outline noch background, damit die Markierung immer sichtbar ist.
const VISUAL_CSS = `body{font-size:15px}
.menu{display:flex;flex-wrap:wrap;gap:6px 16px;margin:0 0 14px;padding:0;list-style:none}
a{color:#9d0f50}
h2{margin:0 0 6px;font-size:18px;line-height:1.3}
p{margin:0 0 6px}
.lead{font-weight:600}
article{margin:0 0 14px}
form{display:grid;gap:6px;max-width:300px}
input[type=email],input[type=password]{font:inherit;padding:4px 8px;border:1px solid #b9a5c4;border-radius:6px}
button{justify-self:start;font:inherit;padding:4px 14px}`;

const MARK_COLOR = '#c21366';

/* ------------------------------------------------------------------ Beispiele */

interface Preset {
  label: string;
  sel: string;
  text: ReactNode;
}

const PRESETS = {
  typ: {
    label: 'Typ: p',
    sel: 'p',
    text: (
      <p>
        Ein <strong>Typselektor</strong> trifft jedes Element mit diesem Namen, egal wo es steht. Hier sind das alle Absätze im
        Artikel. In HTML ist der Elementname dabei nicht von Groß- und Kleinschreibung abhängig.
      </p>
    ),
  },
  klasse: {
    label: 'Klasse: .menu-item',
    sel: '.menu-item',
    text: (
      <p>
        Ein <strong>Klassenselektor</strong> trifft jedes Element, in dessen <code>class</code>-Attribut dieser Name als eigenes
        Wort steht. Die Groß- und Kleinschreibung zählt: <code>.Menu-Item</code> träfe nichts.
      </p>
    ),
  },
  id: {
    label: 'ID: #post',
    sel: '#post',
    text: (
      <p>
        Ein <strong>ID-Selektor</strong> trifft das Element mit <code>id=&quot;post&quot;</code>. IDs sollen im Dokument eindeutig
        sein. Für Styles sind IDs oft zu stark, siehe <Link href="/css/spezifitaet/">Spezifität</Link>.
      </p>
    ),
  },
  universal: {
    label: 'Universal: *',
    sel: '*',
    text: (
      <p>
        Der <strong>Universalselektor</strong> <code>*</code> trifft jedes Element. Schau in die Liste: Dazu gehören auch{' '}
        <code>html</code>, <code>head</code>, <code>body</code> und die <code>style</code>-Elemente der Vorschau. In einem
        Compound Selector wie <code>*.lead</code> ändert <code>*</code> nichts am Ergebnis.
      </p>
    ),
  },
  compound: {
    label: 'Compound: a.nav-link.active',
    sel: 'a.nav-link.active',
    text: (
      <p>
        Ein <strong>Compound Selector</strong> ist eine Kette ohne Leerzeichen. Alle Bedingungen gelten für dasselbe Element: Es
        muss ein <code>a</code> sein <em>und</em> beide Klassen haben.
      </p>
    ),
  },
  leerzeichen: {
    label: 'Falle: .nav-link .active',
    sel: '.nav-link .active',
    text: (
      <p>
        Ein Leerzeichen zu viel. <code>.nav-link .active</code> sucht ein Element mit <code>.active</code>, das{' '}
        <em>innerhalb</em> von <code>.nav-link</code> liegt. Der aktive Link hat aber beide Klassen selbst. Ohne Leerzeichen (
        <code>.nav-link.active</code>) passt es.
      </p>
    ),
  },
  nachfahre: {
    label: 'Nachfahre: article a',
    sel: 'article a',
    text: (
      <p>
        Der <strong>Nachfahrenkombinator</strong> (Leerzeichen) trifft jedes <code>a</code>, das irgendwo innerhalb von{' '}
        <code>article</code> liegt, egal wie tief. Die Links stecken hier in Absätzen und werden trotzdem getroffen.
      </p>
    ),
  },
  kind: {
    label: 'Kind: article > p',
    sel: 'article > p',
    text: (
      <p>
        Der <strong>Kindkombinator</strong> <code>&gt;</code> verlangt einen direkten Elternteil. Alle Absätze sind direkte Kinder
        von <code>article</code>. Probier <code>article &gt; a</code>: Das trifft nichts, weil die Links eine Ebene tiefer in den
        Absätzen liegen.
      </p>
    ),
  },
  nachbar: {
    label: 'Direkter Nachbar: h2 + p',
    sel: 'h2 + p',
    text: (
      <p>
        Der <strong>Next-Sibling-Kombinator</strong> <code>+</code> trifft ein <code>p</code>, das direkt nach einem{' '}
        <code>h2</code> kommt und denselben Elternteil hat. Nur der erste Absatz erfüllt das.
      </p>
    ),
  },
  label: {
    label: 'Direkter Nachbar: label + input',
    sel: 'label + input',
    text: (
      <p>
        Trifft die beiden Eingabefelder direkt nach ihrem <code>label</code>. Die Checkbox nicht: Sie steckt <em>im</em> Label,
        ist also ein Kind und kein Geschwister.
      </p>
    ),
  },
  geschwister: {
    label: 'Spätere Geschwister: .lead ~ p',
    sel: '.lead ~ p',
    text: (
      <p>
        Der <strong>Subsequent-Sibling-Kombinator</strong> <code>~</code> trifft jedes <code>p</code>, das irgendwann nach{' '}
        <code>.lead</code> kommt und denselben Elternteil hat. Der Absatz <code>.lead</code> selbst gehört nicht dazu. Elemente{' '}
        <em>vor</em> <code>.lead</code> erreichst du so nie.
      </p>
    ),
  },
  vorhanden: {
    label: 'Attribut vorhanden: [target]',
    sel: '[target]',
    text: (
      <p>
        <code>[target]</code> fragt nur, ob das Attribut da ist. Der Wert ist egal. Ohne Typselektor davor gilt das für jedes
        Element.
      </p>
    ),
  },
  gleich: {
    label: 'Exakt: input[type="email"]',
    sel: 'input[type="email"]',
    text: (
      <p>
        <code>=</code> vergleicht den ganzen Wert. Nur das E-Mail-Feld hat genau <code>type=&quot;email&quot;</code>.
      </p>
    ),
  },
  wort: {
    label: 'Wort in Liste: a[rel~="noopener"]',
    sel: 'a[rel~="noopener"]',
    text: (
      <p>
        <code>~=</code> behandelt den Wert als Liste von Wörtern, getrennt durch Leerzeichen. <code>rel</code> ist hier{' '}
        <code>&quot;noopener noreferrer&quot;</code>, eines der Wörter passt. Mit <code>[rel=&quot;noopener&quot;]</code> gäbe es
        keinen Treffer, weil der ganze Wert verglichen wird.
      </p>
    ),
  },
  sprache: {
    label: 'Sprachcode: [lang|="de"]',
    sel: '[lang|="de"]',
    text: (
      <p>
        <code>|=</code> trifft den Wert <code>de</code> genau oder einen Wert, der mit <code>de-</code> beginnt. Also{' '}
        <code>lang=&quot;de&quot;</code> am Artikel, <code>lang=&quot;de-AT&quot;</code> am Absatz und auch das{' '}
        <code>html</code>-Element der Vorschau, das <code>lang=&quot;de&quot;</code> trägt. Der Absatz mit{' '}
        <code>lang=&quot;en&quot;</code> fehlt. Die Absätze ohne eigenes <code>lang</code> fehlen auch, obwohl sie Deutsch sind. Der
        Attributselektor sieht nur das Attribut am Element selbst.
      </p>
    ),
  },
  anfang: {
    label: 'Beginnt mit: a[href^="https"]',
    sel: 'a[href^="https"]',
    text: (
      <p>
        <code>^=</code> prüft den Anfang des Werts. Nur der Blog-Link beginnt mit <code>https</code>. Typisch, um externe Links zu
        markieren.
      </p>
    ),
  },
  ende: {
    label: 'Endet mit: a[href$=".pdf"]',
    sel: 'a[href$=".pdf"]',
    text: (
      <p>
        <code>$=</code> prüft das Ende des Werts. Kein Treffer, obwohl es einen PDF-Link gibt: Er endet auf <code>.PDF</code>, und
        der Wert von <code>href</code> wird mit Groß- und Kleinschreibung verglichen. Wähle als Nächstes das Beispiel mit dem Flag{' '}
        <code>i</code>.
      </p>
    ),
  },
  flag: {
    label: 'Flag i: a[href$=".pdf" i]',
    sel: 'a[href$=".pdf" i]',
    text: (
      <p>
        Das <code>i</code> vor der schließenden Klammer vergleicht ohne Rücksicht auf Groß- und Kleinschreibung (für ASCII-Zeichen).
        Jetzt passt <code>Handout.PDF</code>.
      </p>
    ),
  },
  enthaelt: {
    label: 'Enthält: a[href*="example"]',
    sel: 'a[href*="example"]',
    text: (
      <p>
        <code>*=</code> sucht den Text irgendwo im Wert. Getroffen werden der Blog-Link und auch der <code>mailto:</code>-Link,
        weil <code>example</code> in der Mail-Adresse steckt. Teilstring-Suche trifft oft mehr als gedacht.
      </p>
    ),
  },
  liste: {
    label: 'Liste: h2, .lead, #mail',
    sel: 'h2, .lead, #mail',
    text: (
      <p>
        Eine <strong>Selektorliste</strong> fasst Selektoren mit Kommas zusammen. Ein Element passt, wenn es mindestens einen Teil
        trifft. Die Treffer stehen in Dokumentreihenfolge, nicht in der Reihenfolge der Liste.
      </p>
    ),
  },
  ungueltig: {
    label: 'Ungültige Liste: h2, p:unbekannt',
    sel: 'h2, p:unbekannt',
    text: (
      <p>
        <code>:unbekannt</code> gibt es nicht. Ein einziger ungültiger Teil macht die <strong>ganze Liste</strong> ungültig. Der
        Browser verwirft die Regel, auch <code>h2</code> wird nicht markiert.
      </p>
    ),
  },
  forgiving: {
    label: 'Forgiving: :is(h2, p:unbekannt)',
    sel: ':is(h2, p:unbekannt)',
    text: (
      <p>
        <code>:is()</code> und <code>:where()</code> nehmen eine <strong>forgiving selector list</strong>. Jeder Teil wird einzeln
        gelesen, ungültige Teile fallen weg. Übrig bleibt <code>h2</code>. Mehr dazu in{' '}
        <Link href="/css/is-where-not/">:is(), :where() und :not()</Link>.
      </p>
    ),
  },
} satisfies Record<string, Preset>;

type PresetKey = keyof typeof PRESETS | 'eigen';

const START = { preset: 'kind' as PresetKey, sel: PRESETS.kind.sel };

/* ------------------------------------------------------------------ Selektor zerlegen */

type Comb = ' ' | '>' | '+' | '~' | '||';

interface Complex {
  text: string;
  compounds: string[];
  /** combs[k] steht zwischen compounds[k] und compounds[k + 1] */
  combs: Comb[];
}

/**
 * Zerlegt eine Selektorliste in komplexe Selektoren und diese in Compound Selectors und Kombinatoren.
 * Klammern, Attributwerte und Escapes werden übersprungen. Gibt null zurück, wenn etwas nicht geschlossen wird.
 * Vereinfacht: Nur für die Anzeige gedacht. Ob der Selektor gültig ist, entscheidet vorher der Browser.
 */
function splitSelector(s: string): Complex[] | null {
  const list: Complex[] = [];
  let compounds: string[] = [];
  let combs: Comb[] = [];
  let cur = '';
  let start = 0;
  let pending: Comb | null = null;
  let depth = 0;
  let quote: string | null = null;

  const add = (text: string) => {
    if (cur === '' && compounds.length > 0) {
      combs.push(pending ?? ' ');
      pending = null;
    }
    cur += text;
  };
  const endCompound = () => {
    if (cur) compounds.push(cur);
    cur = '';
  };
  const endComplex = (end: number) => {
    endCompound();
    list.push({ text: s.slice(start, end).trim(), compounds, combs });
    compounds = [];
    combs = [];
    pending = null;
    start = end + 1;
  };

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\\') {
      if (i + 1 >= s.length) return null;
      add(ch + s[i + 1]);
      i++;
      continue;
    }
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      add(ch);
      continue;
    }
    if (ch === '[' || ch === '(') {
      add(ch);
      depth++;
      continue;
    }
    if (ch === ']' || ch === ')') {
      depth--;
      if (depth < 0) return null;
      cur += ch;
      continue;
    }
    // Innerhalb von [] und () gehört alles zum aktuellen Compound Selector
    if (depth > 0) {
      cur += ch;
      continue;
    }
    if (ch === ',') {
      endComplex(i);
      continue;
    }
    if (/\s/.test(ch)) {
      if (cur) endCompound();
      if (compounds.length && !pending) pending = ' ';
      continue;
    }
    if (ch === '>' || ch === '+' || ch === '~') {
      endCompound();
      pending = ch;
      continue;
    }
    if (ch === '|' && s[i + 1] === '|') {
      endCompound();
      pending = '||';
      i++;
      continue;
    }
    add(ch);
  }
  if (quote || depth !== 0) return null;
  endComplex(s.length);
  return list;
}

/** Prüft einen Selektor mit der Selector-Engine des Browsers */
function browserAccepts(sel: string): boolean {
  try {
    document.createDocumentFragment().querySelectorAll(sel);
    return true;
  } catch {
    return false;
  }
}

/** Kurzbeschreibung eines Elements: tag#id.klasse */
function describe(el: Element): string {
  let out = el.localName;
  if (el.id) out += `#${el.id}`;
  for (const c of Array.from(el.classList)) out += `.${c}`;
  // Ohne ID und Klasse: ein Attribut zum Unterscheiden (z.B. p[lang="de-AT"], a[href="/files/…"])
  if (out === el.localName && el.localName !== 'html') {
    const attr = ['lang', 'href', 'type', 'name'].find((a) => el.hasAttribute(a));
    if (attr) {
      const v = el.getAttribute(attr)!;
      out += `[${attr}="${v.length > 22 ? `${v.slice(0, 21)}…` : v}"]`;
    }
  }
  return out;
}

const subscribe = () => () => {};

interface Check {
  error: string | null;
  complexes: Complex[];
}

function check(sel: string, isClient: boolean): Check {
  const fail = (error: string): Check => ({ error, complexes: [] });
  if (!sel.trim()) return fail('Gib einen Selektor ein, zum Beispiel p oder .lead.');
  if (/[{};@<]/.test(sel)) return fail('Bitte nur den Selektor eingeben, ohne {, }, ;, @ oder <.');
  if (sel.length > 200) return fail('Der Selektor ist zu lang (höchstens 200 Zeichen).');
  const complexes = splitSelector(sel);
  if (!complexes) return fail('Eine Klammer oder ein Anführungszeichen wird nicht geschlossen, oder der Selektor endet mit \\.');
  if (!isClient) return { error: null, complexes };
  if (!browserAccepts(sel)) {
    // Welcher Teil der Liste ist schuld?
    const bad = complexes.filter((c) => !c.text || !browserAccepts(c.text)).map((c) => c.text || '(leer)');
    if (complexes.length > 1 && bad.length < complexes.length) {
      return fail(
        `Ungültig: ${bad.join(', ')}. Weil ein Teil der Liste ungültig ist, verwirft der Browser die ganze Regel. Nichts wird markiert.`,
      );
    }
    return fail('Dein Browser kann diesen Selektor nicht lesen. Er würde die ganze Regel verwerfen.');
  }
  return { error: null, complexes };
}

/* ------------------------------------------------------------------ Playground */

interface Measured {
  sel: string;
  matches: string[];
}

const MAX_LISTED = 14;

/** Selektor-Tester: Selektor eingeben, Treffer werden in der Vorschau markiert und vom Browser gezählt. */
export default function SelectorPlayground() {
  const [s, setS] = useState(START);
  const [measuredRaw, setM] = useState<Measured | null>(null);
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);
  const inputId = useId();

  const { error, complexes } = useMemo(() => check(s.sel, isClient), [s.sel, isClient]);
  const sel = s.sel.trim();

  // Die Regel mit deinem Selektor kommt erst ins Stylesheet, wenn der Browser ihn akzeptiert hat
  const rule = error
    ? '/* Kein gültiger Selektor: Der Browser würde diese Regel verwerfen. */'
    : `/* markiert jeden Treffer */
${sel} {
  outline: 3px solid ${MARK_COLOR};
  outline-offset: 2px;
  background-color: #fde3ee;
}`;

  const m = measuredRaw?.sel === (error ? null : sel) ? measuredRaw : null;

  const onRender = useCallback(
    (doc: Document) => {
      // Die Vorschau ist nur zum Anschauen: keine Klicks, kein Fokus, keine Navigation
      if (!doc.body.inert) doc.body.inert = true;
      if (error) return;
      let found: Element[] = [];
      try {
        found = Array.from(doc.querySelectorAll(sel));
      } catch {
        return;
      }
      const matches = found.map(describe);
      setM((prev) => (prev && prev.sel === sel && prev.matches.join() === matches.join() ? prev : { sel, matches }));
    },
    [error, sel],
  );

  const presetKeys = Object.keys(PRESETS) as (keyof typeof PRESETS)[];
  const preset = s.preset !== 'eigen' && PRESETS[s.preset].sel === s.sel ? PRESETS[s.preset] : null;

  const listed = m ? m.matches.slice(0, MAX_LISTED).join(', ') + (m.matches.length > MAX_LISTED ? ` … und ${m.matches.length - MAX_LISTED} weitere` : '') : '';
  const computed: ComputedValue[] = m
    ? [
        { label: 'Treffer', value: String(m.matches.length), hint: 'querySelectorAll(…).length' },
        { label: 'Elemente', value: m.matches.length ? listed : '–', hint: 'tag#id.klasse, in Dokumentreihenfolge' },
      ]
    : error
      ? [{ label: 'Treffer', value: '–', hint: 'kein gültiger Selektor' }]
      : [];

  const hasPseudoElement = /::|:(before|after|first-line|first-letter)\b/i.test(sel);

  const result = (
    <>
      {preset?.text}
      {!preset && !error && m && (
        <p>
          Dein Selektor trifft <strong>{m.matches.length}</strong> {m.matches.length === 1 ? 'Element' : 'Elemente'}.
          {complexes.length > 1 && ' Bei einer Liste reicht es, wenn ein Element einen der Teile trifft.'}
        </p>
      )}
      {!preset && error && <p>{error}</p>}
      {hasPseudoElement && !error && (
        <p>
          Pseudo-Elemente sind keine Elemente im DOM. <code>querySelectorAll</code> findet sie deshalb nie. Mehr dazu in{' '}
          <Link href="/css/pseudoklassen-pseudoelemente/">Pseudoklassen und Pseudoelemente</Link>.
        </p>
      )}
    </>
  );

  return (
    <Playground
      title="Selektor-Tester"
      task={
        <p>
          Wähle ein Beispiel oder schreib einen eigenen Selektor. Alles, was er trifft, wird in der Vorschau markiert. Der Browser
          zählt die Treffer mit <code>querySelectorAll</code>. Das HTML steht unten.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Beispiel"
            value={s.preset}
            options={[
              ...presetKeys.map((k) => ({ value: k as PresetKey, label: PRESETS[k].label })),
              { value: 'eigen' as PresetKey, label: 'Eigener Selektor' },
            ]}
            onChange={(k) => setS((p) => (k === 'eigen' ? { ...p, preset: k } : { preset: k, sel: PRESETS[k].sel }))}
          />
          <div className="pg-field">
            <label htmlFor={inputId} className="pg-field-head">
              Selektor
            </label>
            <input
              id={inputId}
              className="sel-input"
              type="text"
              value={s.sel}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-invalid={error ? true : undefined}
              aria-describedby={`${inputId}-status`}
              onChange={(e) => {
                const v = e.target.value;
                const match = presetKeys.find((k) => PRESETS[k].sel === v);
                setS({ preset: match ?? 'eigen', sel: v });
              }}
            />
            <p id={`${inputId}-status`} className={error ? 'sel-error' : 'sel-status'} role="status">
              {error ?? (m ? `${m.matches.length} Treffer` : ' ')}
            </p>
          </div>
        </>
      }
      preview={<LivePreview title="Vorschau: Selektor-Tester" html={HTML} css={`${VISUAL_CSS}\n${error ? '' : rule}`} minHeight={360} onRender={onRender} />}
      aside={!error && complexes.length > 0 ? <RightToLeft complexes={complexes} /> : null}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: rule },
        { lang: 'html', code: HTML },
      ]}
      note="Treffer misst dein Browser live mit querySelectorAll in der Vorschau. Die Zerlegung in Schritte ist ein vereinfachtes Modell. Die Gestaltung der Vorschau (Schrift, Abstände) steht nicht im gezeigten CSS."
    />
  );
}

/* ------------------------------------------------------------------ Rechts nach links */

const COMB_TEXT: Record<Comb, (c: ReactNode) => ReactNode> = {
  ' ': (c) => <>Ein Vorfahre davon muss {c} treffen. (Leerzeichen: Nachfahre)</>,
  '>': (c) => <>Sein Elternelement muss {c} treffen. (<code>&gt;</code>: Kind)</>,
  '+': (c) => <>Sein direkt vorheriges Geschwister muss {c} treffen. (<code>+</code>: direkter Nachbar)</>,
  '~': (c) => <>Ein früheres Geschwister muss {c} treffen. (<code>~</code>: späteres Geschwister)</>,
  '||': (c) => <>Seine Tabellenspalte muss {c} treffen. (<code>||</code>: Spalte)</>,
};

function RightToLeft({ complexes }: { complexes: Complex[] }) {
  const shown = complexes.slice(0, 4);
  return (
    <div className="pg-diagram sel-rtl">
      <p className="sel-rtl-title">Von rechts nach links gelesen</p>
      {shown.map((c, i) => {
        const n = c.compounds.length;
        return (
          <div key={i} className="sel-rtl-item">
            {complexes.length > 1 && (
              <p className="sel-rtl-part">
                Teil {i + 1}: <code>{c.text}</code>
              </p>
            )}
            <ol className="sel-rtl-steps">
              <li>
                Das Element selbst muss <code>{c.compounds[n - 1]}</code> treffen.
              </li>
              {c.compounds
                .slice(0, -1)
                .map((comp, k) => ({ comp, comb: c.combs[k] }))
                .reverse()
                .map(({ comp, comb }, k) => (
                  <li key={k}>{COMB_TEXT[comb](<code>{comp}</code>)}</li>
                ))}
            </ol>
          </div>
        );
      })}
      {complexes.length > shown.length && <p className="sel-rtl-more">… und {complexes.length - shown.length} weitere Teile.</p>}
    </div>
  );
}
