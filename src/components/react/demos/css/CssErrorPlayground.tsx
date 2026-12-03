'use client';

import Link from 'next/link';
import { useCallback, useId, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/css-syntax.css';

/* ------------------------------------------------------------------ Testseite */

const HTML = `<h1 class="title">Überschrift</h1>
<p class="intro">Ein Absatz mit Einleitung.</p>
<div class="box">Eine Box mit Rahmen</div>`;

// Bausteine für die Beispiele. Jedes Beispiel baut daraus ein Stylesheet mit genau einem Fehler.
const TITLE = `.title {
  color: #c21366;
  font-size: 28px;
}`;
const INTRO = `.intro {
  color: #1e1226;
  background-color: #fde7c8;
  padding: 8px;
}`;
const BOX = `.box {
  border: 3px solid #2f6fb0;
  padding: 12px;
}`;
const sheet = (...parts: string[]) => parts.join('\n\n') + '\n';

const MAX_LEN = 4000;

/** Eigenschaften, die die Beispiele prüfen (getPropertyValue im CSSOM) */
const PROPS = ['color', 'font-size', 'background-color', 'padding', 'border', 'transform', 'text-decoration-line'] as const;
type Prop = (typeof PROPS)[number];

/** Was laut Erklärung im CSSOM stehen muss. Pfad: Selektoren von außen nach innen, getrennt durch „ › “ */
interface Expect {
  path: string;
  keep: Prop[];
  drop?: Prop[];
}

interface Preset {
  label: string;
  css: string;
  /** Kurzer Hinweis in der Bedienspalte: Wo steckt der Fehler? */
  hint: ReactNode;
  /** Erklärung: Was hat der Parser verworfen und warum? */
  text: ReactNode;
  expect: Expect[];
}

const ALL_OK: Expect[] = [
  { path: '.title', keep: ['color', 'font-size'] },
  { path: '.intro', keep: ['color', 'background-color', 'padding'] },
  { path: '.box', keep: ['border', 'padding'] },
];

const PRESETS = {
  ok: {
    label: 'Alles gültig',
    css: sheet(TITLE, INTRO, BOX),
    hint: <>Kein Fehler. So sieht das Stylesheet aus, wenn alles stimmt. Vergleiche die anderen Beispiele damit.</>,
    text: (
      <p>
        Drei Regeln, sieben Deklarationen. Der Browser übernimmt alles ins CSSOM. Wähle oben ein Beispiel mit Fehler und vergleiche,
        was danach noch übrig ist.
      </p>
    ),
    expect: ALL_OK,
  },
  semikolon: {
    label: 'Semikolon fehlt',
    css: sheet(TITLE, INTRO.replace('color: #1e1226;', 'color: #1e1226'), BOX),
    hint: (
      <>
        Zeile 7: Nach <code>color: #1e1226</code> fehlt das Semikolon.
      </>
    ),
    text: (
      <>
        <p>
          Der Parser liest einen Wert immer bis zum nächsten <code>;</code> oder bis zur schließenden Klammer. Für <code>color</code>{' '}
          bekommt er deshalb diesen Wert: <code>#1e1226 background-color: #fde7c8</code>.
        </p>
        <p>
          Das ist keine gültige Farbe. Also verwirft der Browser die ganze Deklaration, und mit ihr die Zeile darunter. Es fehlen{' '}
          <strong>zwei</strong> Deklarationen, obwohl nur ein Zeichen fehlt. <code>padding</code> überlebt, denn nach dem nächsten{' '}
          <code>;</code> geht es normal weiter.
        </p>
      </>
    ),
    expect: [ALL_OK[0], { path: '.intro', keep: ['padding'], drop: ['color', 'background-color'] }, ALL_OK[2]],
  },
  eigenschaft: {
    label: 'Unbekannte Eigenschaft',
    css: sheet(TITLE.replace('color:', 'colr:'), INTRO, BOX),
    hint: (
      <>
        Zeile 2: <code>colr</code> statt <code>color</code>.
      </>
    ),
    text: (
      <>
        <p>
          Eine Eigenschaft, die der Browser nicht kennt, ist eine ungültige Deklaration. Er verwirft genau diese eine Deklaration und
          liest nach dem <code>;</code> weiter. <code>font-size</code> wirkt also, die Überschrift bleibt aber schwarz.
        </p>
        <p>
          Das ist Absicht: So kann ein alter Browser neue Eigenschaften überspringen, ohne den Rest zu verlieren. Eine Fehlermeldung
          gibt es nicht, auch nicht in der Konsole.
        </p>
      </>
    ),
    expect: [{ path: '.title', keep: ['font-size'], drop: ['color'] }, ALL_OK[1], ALL_OK[2]],
  },
  wert: {
    label: 'Ungültiger Wert',
    css: sheet(TITLE, INTRO, BOX.replace('padding: 12px;', 'padding: -12px;')),
    hint: (
      <>
        Zeile 14: <code>padding</code> darf nicht negativ sein.
      </>
    ),
    text: (
      <>
        <p>
          Die Eigenschaft ist bekannt, aber der Wert passt nicht zu ihrer Grammatik. Für <code>padding</code> sind negative Längen
          nicht erlaubt. Der Browser verwirft die Deklaration so, als stünde sie gar nicht da. Er setzt nicht etwa <code>0</code> ein.
        </p>
        <p>
          Der Rahmen bleibt, nur der Innenabstand fehlt. Gleiches passiert bei <code>28 px</code> mit Leerzeichen oder bei{' '}
          <code>color: 45deg</code>.
        </p>
      </>
    ),
    expect: [ALL_OK[0], ALL_OK[1], { path: '.box', keep: ['border'], drop: ['padding'] }],
  },
  klammer: {
    label: 'Klammer } fehlt',
    css: sheet(TITLE.replace(/\n\}$/, ''), INTRO, BOX),
    hint: (
      <>
        Nach Zeile 3 fehlt die schließende <code>{'}'}</code> der ersten Regel.
      </>
    ),
    text: (
      <>
        <p>
          Der Block von <code>.title</code> ist nie zu Ende. Alles danach landet <strong>in</strong> diesem Block. Seit es CSS
          Nesting gibt, liest der Parser <code>.intro {'{ … }'}</code> dort als verschachtelte Regel. Sie gilt dann nur noch für{' '}
          <code>.intro</code> innerhalb von <code>.title</code>. Im CSSOM steht sie als <code>&amp; .intro</code> unter{' '}
          <code>.title</code>.
        </p>
        <p>
          Am Ende der Datei schließt der Parser alle offenen Blöcke automatisch. Deshalb wirkt <code>.title</code> selbst noch.
          Einleitung und Box verlieren dagegen ihre Styles, weil sie nicht in der Überschrift stehen.
        </p>
      </>
    ),
    expect: [
      ALL_OK[0],
      { path: '.title › .intro', keep: ['color', 'background-color', 'padding'] },
      { path: '.title › .box', keep: ['border', 'padding'] },
    ],
  },
  selektor: {
    label: 'Tippfehler in Selektorliste',
    css: sheet(TITLE.replace('.title {', '.title,\nh2:hovr {'), INTRO, BOX),
    hint: (
      <>
        Zeile 2: <code>:hovr</code> statt <code>:hover</code>, in einer Liste mit <code>.title</code>.
      </>
    ),
    text: (
      <>
        <p>
          <code>:hovr</code> ist keine Pseudoklasse. Damit ist <code>h2:hovr</code> ungültig, und ein ungültiger Teil macht die{' '}
          <strong>ganze Selektorliste</strong> ungültig. Der Browser verwirft die komplette Regel mit ihrem Block, auch für{' '}
          <code>.title</code>.
        </p>
        <p>
          Danach geht es mit der nächsten Regel weiter. Mehr dazu und die Ausnahme <code>:is()</code> in der Lektion{' '}
          <Link href="/css/selektoren/">Selektoren</Link>.
        </p>
      </>
    ),
    expect: [ALL_OK[1], ALL_OK[2]],
  },
  atregel: {
    label: 'Unbekannte At-Regel',
    css: sheet(TITLE, '@medai (min-width: 1px) {\n  .title {\n    text-decoration: underline;\n  }\n}', INTRO, BOX),
    hint: (
      <>
        Zeile 6: <code>@medai</code> statt <code>@media</code>.
      </>
    ),
    text: (
      <>
        <p>
          Der Browser kennt keine At-Regel <code>@medai</code>. Er liest sie trotzdem bis zum Ende ihres Blocks, damit er weiß, wo
          sie aufhört. Dann verwirft er sie mit allem, was darin steht. Die Überschrift wird nicht unterstrichen.
        </p>
        <p>
          Die Regeln danach wirken normal. Genauso überspringen ältere Browser At-Regeln, die erst später erfunden wurden.
        </p>
      </>
    ),
    expect: [{ path: '.title', keep: ['color', 'font-size'], drop: ['text-decoration-line'] }, ALL_OK[1], ALL_OK[2]],
  },
  important: {
    label: '!important falsch geschrieben',
    css: sheet(TITLE.replace('color: #c21366;', 'color: #c21366 !importnt;'), INTRO, BOX),
    hint: (
      <>
        Zeile 2: <code>!importnt</code> statt <code>!important</code>.
      </>
    ),
    text: (
      <>
        <p>
          Der Parser erkennt <code>!important</code> nur, wenn am Ende des Werts ein <code>!</code> und das Wort{' '}
          <code>important</code> stehen. Groß- und Kleinschreibung ist egal, Leerzeichen nach dem <code>!</code> auch.
        </p>
        <p>
          <code>!importnt</code> erkennt er nicht. Dann gehört es zum Wert, und <code>#c21366 !importnt</code> ist keine Farbe. Die
          Deklaration fällt ganz weg. Sie wird also nicht nur „normal statt wichtig“, sondern verschwindet.
        </p>
      </>
    ),
    expect: [{ path: '.title', keep: ['font-size'], drop: ['color'] }, ALL_OK[1], ALL_OK[2]],
  },
  kommentar: {
    label: 'Kommentar nicht geschlossen',
    css: sheet(TITLE, '/* Einleitung', INTRO, BOX),
    hint: (
      <>
        Zeile 6: <code>/*</code> ohne passendes <code>*/</code>.
      </>
    ),
    text: (
      <>
        <p>
          Ein Kommentar endet erst beim nächsten <code>*/</code>. Hier kommt keins mehr, also ist alles bis zum Ende der Datei
          Kommentar. <code>.intro</code> und <code>.box</code> sind für den Browser einfach weg.
        </p>
        <p>
          Der Teil davor ist nicht betroffen. Ein offener Kommentar macht das CSS nicht ungültig, er schluckt nur alles, was folgt.
        </p>
      </>
    ),
    expect: [ALL_OK[0]],
  },
  zeilenkommentar: {
    label: '// als Kommentar',
    css: sheet(TITLE.replace('  color:', '  // Hauptfarbe\n  color:'), INTRO, BOX),
    hint: (
      <>
        Zeile 2: <code>//</code> ist in CSS kein Kommentar.
      </>
    ),
    text: (
      <>
        <p>
          CSS kennt nur <code>/* … */</code>. Für den Parser beginnt in Zeile 2 eine Deklaration mit <code>/</code>. Das ist
          ungültig. Wie immer überspringt er bis zum nächsten <code>;</code>, und das steht erst am Ende von Zeile 3.
        </p>
        <p>
          Der „Kommentar“ reißt also die Deklaration darunter mit. Die Überschrift ist groß, aber nicht farbig. In Sass oder Less ist{' '}
          <code>//</code> erlaubt, in normalem CSS nicht.
        </p>
      </>
    ),
    expect: [{ path: '.title', keep: ['font-size'], drop: ['color'] }, ALL_OK[1], ALL_OK[2]],
  },
  vendor: {
    label: 'Vendor-Präfixe',
    css: sheet(
      TITLE,
      INTRO,
      BOX.replace(
        'padding: 12px;',
        'padding: 12px;\n  -o-transform: rotate(-2deg);\n  -moz-transform: rotate(-2deg);\n  -webkit-transform: rotate(-2deg);\n  transform: rotate(-2deg);',
      ),
    ),
    hint: (
      <>
        Zeilen 15 bis 18: dieselbe Drehung mit drei Präfixen und ohne Präfix.
      </>
    ),
    text: (
      <>
        <p>
          Präfixe wie <code>-o-</code>, <code>-moz-</code> und <code>-webkit-</code> stammen aus der Zeit, als Browser neue Features
          unter eigenem Namen eingeführt haben. Was dein Browser nicht kennt, behandelt er wie jede unbekannte Eigenschaft und
          verwirft es.
        </p>
        <p>
          Laut den Kompatibilitätsdaten von MDN kennen Chrome, Edge, Safari und Firefox <code>-webkit-transform</code>,{' '}
          <code>-moz-transform</code> nur Firefox und <code>-o-transform</code> kein aktueller Browser. Bekannte Präfixe sind Aliase
          für <code>transform</code>. In Chrome steht im CSSOM deshalb nur noch <code>transform</code>. Die Version ohne Präfix gehört
          ans Ende, damit sie gewinnt.
        </p>
      </>
    ),
    expect: [ALL_OK[0], ALL_OK[1], { path: '.box', keep: ['border', 'padding', 'transform'] }],
  },
  import: {
    label: '@import an falscher Stelle',
    css: sheet(TITLE, '@import url("theme.css");', INTRO, BOX),
    hint: (
      <>
        Zeile 6: <code>@import</code> steht hinter einer Regel.
      </>
    ),
    text: (
      <>
        <p>
          <code>@import</code> muss vor allen anderen Regeln stehen. Erlaubt sind davor nur <code>@charset</code> und{' '}
          <code>@layer</code>-Anweisungen. Hier steht <code>.title</code> davor, also ignoriert der Browser das <code>@import</code>.
          Er lädt <code>theme.css</code> gar nicht erst.
        </p>
        <p>
          Die Regeln davor und danach wirken normal. Verschiebst du das <code>@import</code> nach oben, taucht es im CSSOM auf.
          Die Datei gibt es hier allerdings nicht.
        </p>
      </>
    ),
    expect: ALL_OK,
  },
} satisfies Record<string, Preset>;

type PresetKey = keyof typeof PRESETS;
const PRESET_KEYS = Object.keys(PRESETS) as PresetKey[];
const START = { preset: 'semikolon' as PresetKey | 'eigen', css: PRESETS.semikolon.css };

/* ------------------------------------------------------------------ CSSOM lesen */

interface RuleInfo {
  /** Anzeige: Selektor oder Kopf der At-Regel */
  label: string;
  /** Pfad zum Vergleichen, z.B. ".title › .intro" */
  path: string;
  /** Art der Regel für Menschen */
  kind: string;
  depth: number;
  decls: string[];
  props: Partial<Record<Prop, string>>;
}

interface Measured {
  css: string;
  rules: RuleInfo[];
  pretty: string;
}

/** Teilt cssText einer Deklarationsliste an den Semikolons (außerhalb von Anführungszeichen) */
function splitDecls(text: string): string[] {
  return text
    .split(/;(?=(?:[^"']*["'][^"']*["'])*[^"']*$)/)
    .map((d) => d.trim())
    .filter(Boolean);
}

const KIND: Record<string, string> = {
  CSSStyleRule: 'Style-Regel',
  CSSNestedDeclarations: 'Deklarationen nach verschachtelter Regel',
  CSSMediaRule: '@media',
  CSSSupportsRule: '@supports',
  CSSImportRule: '@import',
  CSSLayerBlockRule: '@layer-Block',
  CSSLayerStatementRule: '@layer-Anweisung',
  CSSFontFaceRule: '@font-face',
  CSSKeyframesRule: '@keyframes',
  CSSContainerRule: '@container',
  CSSPageRule: '@page',
  CSSNamespaceRule: '@namespace',
  CSSPropertyRule: '@property',
  CSSScopeRule: '@scope',
  CSSStartingStyleRule: '@starting-style',
};

// Nur lesend: die Objekte stammen aus dem iframe, deshalb Duck Typing statt instanceof
type AnyRule = CSSRule & {
  selectorText?: string;
  style?: CSSStyleDeclaration;
  cssRules?: CSSRuleList;
};

function headOf(rule: CSSRule): string {
  const t = rule.cssText;
  const i = t.indexOf('{');
  return (i >= 0 ? t.slice(0, i) : t).trim().replace(/;$/, '');
}

function collect(list: CSSRuleList, parentPath: string, depth: number, out: RuleInfo[], pretty: string[]) {
  const pad = '  '.repeat(depth);
  for (const raw of Array.from(list)) {
    const r = raw as AnyRule;
    const type = r.constructor?.name ?? 'CSSRule';
    let label: string;
    let pathPart: string;
    if (typeof r.selectorText === 'string') {
      label = r.selectorText;
      pathPart = r.selectorText.replace(/^&\s+/, '');
    } else if (type === 'CSSNestedDeclarations') {
      label = '(Deklarationen)';
      pathPart = '(Deklarationen)';
    } else {
      label = headOf(r);
      pathPart = label;
    }
    const path = parentPath ? `${parentPath} › ${pathPart}` : pathPart;
    const decls = r.style ? splitDecls(r.style.cssText) : [];
    const props: Partial<Record<Prop, string>> = {};
    if (r.style) for (const p of PROPS) props[p] = r.style.getPropertyValue(p);
    out.push({ label, path, kind: KIND[type] ?? type, depth, decls, props });

    // Lesbare Fassung für die Code-Ansicht
    const children = r.cssRules && r.cssRules.length > 0 ? r.cssRules : null;
    if (r.style || children) {
      const head = type === 'CSSNestedDeclarations' ? null : `${pad}${label} {`;
      if (head) pretty.push(head);
      const inner = head ? pad + '  ' : pad;
      for (const d of decls) pretty.push(`${inner}${d};`);
      if (children) collect(children, path, head ? depth + 1 : depth, out, pretty);
      if (head) pretty.push(`${pad}}`);
    } else {
      pretty.push(`${pad}${r.cssText}`);
    }
  }
}

function readSheet(doc: Document): { rules: RuleInfo[]; pretty: string } | null {
  const style = doc.getElementById('pg-css') as HTMLStyleElement | null;
  const s = style?.sheet;
  if (!s) return null;
  const rules: RuleInfo[] = [];
  const pretty: string[] = [];
  try {
    collect(s.cssRules, '', 0, rules, pretty);
  } catch {
    return null;
  }
  return { rules, pretty: pretty.join('\n') };
}

/** Stimmt das Ergebnis im CSSOM mit der Erklärung überein? */
function agrees(rules: RuleInfo[], expect: Expect[]): boolean {
  if (rules.length !== expect.length) return false;
  return expect.every((e) => {
    const r = rules.find((x) => x.path === e.path);
    if (!r) return false;
    return e.keep.every((p) => !!r.props[p]) && (e.drop ?? []).every((p) => !r.props[p]);
  });
}

/** Die Vorschau bekommt das CSS nur als Text in ein <style>. Ohne „<“ kann nichts aus dem Element ausbrechen. */
function sanitize(css: string): { css: string; stripped: boolean; cut: boolean } {
  const cut = css.length > MAX_LEN;
  const short = cut ? css.slice(0, MAX_LEN) : css;
  const clean = short.replace(/</g, '');
  return { css: clean, stripped: clean !== short, cut };
}

/* ------------------------------------------------------------------ Playground */

/** Fehler-Playground: eigenes CSS tippen und sehen, welche Regeln und Deklarationen der Parser übernimmt */
export default function CssErrorPlayground() {
  const [s, setS] = useState(START);
  const [measuredRaw, setMeasured] = useState<Measured | null>(null);
  const editorId = useId();

  const { css, stripped, cut } = sanitize(s.css);
  const m = measuredRaw?.css === css ? measuredRaw : null;

  const onRender = useCallback(
    (doc: Document) => {
      const res = readSheet(doc);
      if (!res) return;
      setMeasured((prev) =>
        prev && prev.css === css && prev.pretty === res.pretty ? prev : { css, rules: res.rules, pretty: res.pretty },
      );
    },
    [css],
  );

  const preset = s.preset !== 'eigen' && PRESETS[s.preset].css === s.css ? PRESETS[s.preset] : null;
  const declCount = m ? m.rules.reduce((n, r) => n + r.decls.length, 0) : 0;
  const mismatch = preset && m ? !agrees(m.rules, preset.expect) : false;

  const statusText = m
    ? `Im CSSOM: ${m.rules.length} ${m.rules.length === 1 ? 'Regel' : 'Regeln'}, ${declCount} ${declCount === 1 ? 'Deklaration' : 'Deklarationen'}.`
    : ' ';

  const computed: ComputedValue[] = m
    ? [
        { label: 'cssRules', value: String(m.rules.length), hint: 'Regeln im CSSOM, verschachtelte mitgezählt' },
        { label: 'Deklarationen', value: String(declCount), hint: 'aus style.cssText der Regeln' },
      ]
    : [];

  const result = (
    <>
      {preset ? (
        preset.text
      ) : (
        <p>
          Eigenes CSS. Vergleiche deinen Text mit der Liste „Vom Browser übernommen“: Was dort fehlt, hat der Parser verworfen.
        </p>
      )}
      {mismatch && (
        <p className="cs-warn" role="status">
          Achtung: Dein Browser hat dieses Beispiel anders gelesen als hier beschrieben. Maßgeblich ist die Liste der übernommenen
          Regeln.
        </p>
      )}
    </>
  );

  const rulesList = (
    <div className="cs-rules-box">
      <h4 className="cs-rules-title">Vom Browser übernommen (CSSOM)</h4>
      {m && m.rules.length > 0 ? (
        <ol className="cs-rules">
          {m.rules.map((r, i) => (
            <li key={i} className="cs-rule" data-depth={Math.min(r.depth, 2)}>
              <p className="cs-rule-head">
                <code className="cs-path">{r.label}</code>
                <span className="cs-kind">
                  {r.kind}
                  {r.depth > 0 && r.label !== '(Deklarationen)' ? ', verschachtelt' : ''}
                </span>
              </p>
              {r.decls.length > 0 && (
                <ul className="cs-decls">
                  {r.decls.map((d, j) => (
                    <li key={j}>
                      <code>{d}</code>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="cs-empty">{m ? 'Keine einzige Regel. Der Browser hat alles verworfen.' : 'Wird gelesen …'}</p>
      )}
    </div>
  );

  return (
    <Playground
      title="Wie der Browser fehlerhaftes CSS liest"
      task={
        <p>
          Wähle ein Beispiel mit einem typischen Fehler oder ändere das CSS selbst. Dein Browser parst es live. Rechts bzw. unten
          siehst du, welche Regeln und Deklarationen er wirklich übernommen hat. Die Liste liest die Seite direkt aus{' '}
          <code>sheet.cssRules</code>.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Beispiel"
            value={s.preset}
            options={[
              ...PRESET_KEYS.map((k) => ({ value: k as PresetKey | 'eigen', label: PRESETS[k].label })),
              { value: 'eigen' as PresetKey | 'eigen', label: 'Eigenes CSS' },
            ]}
            onChange={(k) => setS((p) => (k === 'eigen' ? { ...p, preset: k } : { preset: k, css: PRESETS[k].css }))}
          />
          <p className="cs-hint">{preset ? preset.hint : 'Eigenes CSS: Du kannst alles ändern. Zurücksetzen holt das erste Beispiel zurück.'}</p>
        </>
      }
      previewLabel="Editor und Vorschau"
      preview={
        <>
          <div className="cs-field">
            <label htmlFor={editorId} className="cs-label">
              Dein CSS
            </label>
            <textarea
              id={editorId}
              className="cs-editor"
              value={s.css}
              rows={16}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-describedby={`${editorId}-status`}
              onChange={(e) => {
                const v = e.target.value;
                const match = PRESET_KEYS.find((k) => PRESETS[k].css === v);
                setS({ preset: match ?? 'eigen', css: v });
              }}
            />
            <p id={`${editorId}-status`} className={stripped || cut ? 'cs-status cs-status-warn' : 'cs-status'} role="status">
              {statusText}
              {stripped && ' Das Zeichen < wird für die Vorschau entfernt.'}
              {cut && ` Nur die ersten ${MAX_LEN} Zeichen werden gelesen.`}
            </p>
          </div>
          <LivePreview title="Vorschau: dein CSS" html={HTML} css={css} minHeight={190} onRender={onRender} />
        </>
      }
      aside={rulesList}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: m?.pretty || '/* leer: keine Regel übernommen */', label: 'So hat der Browser dein CSS verstanden (aus dem CSSOM)' },
        { lang: 'html', code: HTML },
      ]}
      note="Die Liste und der Code „So hat der Browser dein CSS verstanden“ kommen live aus dem CSSOM deines Browsers (sheet.cssRules, rule.style.cssText). Der Browser schreibt Werte dabei normalisiert zurück, z.B. Hex-Farben als rgb(). Die Erklärungen zu den Beispielen sind fest geschrieben und werden mit dem CSSOM verglichen. Die Vorschau läuft in einem iframe ohne JavaScript."
    />
  );
}
