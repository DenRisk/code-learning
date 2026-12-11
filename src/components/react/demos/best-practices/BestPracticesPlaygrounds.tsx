'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/best-practices.css';

/*
 * Zwei kleine Playgrounds für accessibility/best-practices.
 * 1. Vorher/Nachher: vier typische Schnipsel, Schalter „bessere Version“. Die Werte misst die Seite
 *    im iframe (tabIndex, labels, getComputedStyle). Rolle und Name sind vereinfacht abgeleitet.
 *    Die schlechte Version liegt in einem Bereich mit data-a11y-demo="bad" (von axe ausgenommen).
 *    Im iframe läuft kein JavaScript, es gibt keine Tastaturfalle.
 * 2. Regel-Finder: Situation wählen, die passenden Regeln mit Links sehen. Nur Anzeige, keine Punkte.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="a11ybp-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* Hilfsfunktionen zum Messen                                                                  */
/* ------------------------------------------------------------------------------------------ */

const parseRgb = (s: string) => (s.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);

function luminance([r, g, b]: number[]) {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(fg: string, bg: string) {
  const a = luminance(parseRgb(fg));
  const b = luminance(parseRgb(bg));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Vereinfachter zugänglicher Name: aria-label, dann verknüpfte Labels, dann sichtbarer Text ohne aria-hidden */
function simpleName(el: Element): string {
  const aria = el.getAttribute('aria-label');
  if (aria) return aria.trim();
  const labels = (el as HTMLInputElement).labels;
  if (labels && labels.length > 0) return Array.from(labels, (l) => l.textContent ?? '').join(' ').trim();
  const clone = el.cloneNode(true) as Element;
  clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
}

const fmtRatio = (r: number) => `${(Math.floor(r * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2 })}:1`;

/* ------------------------------------------------------------------------------------------ */
/* 1. Vorher/Nachher                                                                           */
/* ------------------------------------------------------------------------------------------ */

type Case = 'button' | 'icon' | 'field' | 'contrast';

const BASE = `body{padding:12px}
.btn{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 16px;border:0;border-radius:20px;background:#c21366;color:#fff;font:600 15px system-ui,sans-serif;cursor:pointer}
.btn svg{width:20px;height:20px}
label{display:block;font-weight:600;margin-bottom:4px}
input{font:inherit;padding:6px 8px;border:1px solid #6b5a75;border-radius:6px;width:100%;max-width:240px;box-sizing:border-box}`;

const LENS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="M15 15l5 5"/></svg>`;
const LENS_BAD = LENS.replace(' aria-hidden="true"', '');

const CASES: Record<
  Case,
  {
    label: string;
    bad: { html: string; css?: string; show?: string };
    good: { html: string; css?: string; show?: string };
    lesson: { href: string; title: string };
    text: (good: boolean) => string;
  }
> = {
  button: {
    label: 'Klickbares',
    bad: {
      html: `<div class="btn" data-a11y-demo="bad" data-target>Speichern</div>`,
      show: `<div class="btn" onclick="save()">Speichern</div>`,
    },
    good: { html: `<button type="button" class="btn" data-target>Speichern</button>` },
    lesson: { href: '/accessibility/semantic-html/', title: 'Semantisches HTML' },
    text: (good) =>
      good
        ? 'Ein echter <button>: per Tab erreichbar, Enter und Leertaste gehen, Rolle gratis.'
        : 'Sieht aus wie ein Button, ist aber nicht per Tab erreichbar und hat keine Rolle.',
  },
  icon: {
    label: 'Icon-Button',
    bad: {
      html: `<button type="button" class="btn" data-a11y-demo="bad" data-target>${LENS_BAD}</button>`,
      show: `<button type="button">\n  <svg viewBox="0 0 24 24">…</svg>\n</button>`,
    },
    good: {
      html: `<button type="button" class="btn" aria-label="Suchen" data-target>${LENS}</button>`,
      show: `<button type="button" aria-label="Suchen">\n  <svg aria-hidden="true" …>…</svg>\n</button>`,
    },
    lesson: { href: '/accessibility/bilder-alt-texte/', title: 'Bilder, Icons & Alt-Texte' },
    text: (good) =>
      good
        ? 'Der Name „Suchen“ nennt die Aktion. Das Icon ist nur Deko.'
        : 'Kein Name: Der Screenreader sagt nur „Schalter“.',
  },
  field: {
    label: 'Formularfeld',
    bad: { html: `<input type="email" placeholder="E-Mail-Adresse" data-a11y-demo="bad" data-target>` },
    good: {
      html: `<label for="mail">E-Mail-Adresse</label>\n<input id="mail" type="email" autocomplete="email" data-target>`,
    },
    lesson: { href: '/accessibility/formulare/', title: 'Barrierefreie Formulare' },
    text: (good) =>
      good
        ? 'Das Label bleibt sichtbar und ist per for/id mit dem Feld verknüpft.'
        : 'Der Placeholder ist kein Label. Beim Tippen ist er weg.',
  },
  contrast: {
    label: 'Hinweistext',
    bad: {
      html: `<p class="hint" data-a11y-demo="bad" data-target>Passwort: mindestens 12 Zeichen</p>`,
      css: `.hint { color: #999999; }`,
    },
    good: {
      html: `<p class="hint" data-target>Passwort: mindestens 12 Zeichen</p>`,
      css: `.hint { color: #595959; }`,
    },
    lesson: { href: '/accessibility/farbe-kontrast/', title: 'Farbe und Kontrast' },
    text: (good) =>
      good
        ? 'Dunkleres Grau: deutlich über 4,5:1, auch in der Sonne lesbar.'
        : 'Hellgrau auf Weiß liegt unter 4,5:1. Zu wenig für normalen Text.',
  },
};

const CASE_OPTIONS = (Object.keys(CASES) as Case[]).map((k) => ({ value: k, label: CASES[k].label }));

function measure(c: Case, doc: Document): ComputedValue[] {
  const el = doc.querySelector('[data-target]');
  if (!el) return [];
  if (c === 'button') {
    const tab = (el as HTMLElement).tabIndex;
    return [
      { label: 'tabIndex', value: String(tab), hint: tab >= 0 ? 'per Tab erreichbar' : 'nicht per Tab erreichbar' },
      { label: 'Rolle (abgeleitet)', value: el.tagName === 'BUTTON' ? 'button' : 'keine', hint: 'aus dem Element' },
    ];
  }
  if (c === 'icon' || c === 'field') {
    const name = simpleName(el);
    const out: ComputedValue[] = [{ label: 'Name (vereinfacht)', value: name ? `„${name}“` : '(leer)' }];
    if (c === 'field') {
      const n = (el as HTMLInputElement).labels?.length ?? 0;
      out.push({ label: 'Verknüpfte Labels', value: String(n), hint: 'input.labels.length' });
    } else {
      out.push({ label: 'Sichtbarer Text', value: (el.textContent ?? '').trim() ? 'ja' : 'nein', hint: 'nur ein Bild' });
    }
    return out;
  }
  const view = doc.defaultView;
  if (!view) return [];
  const fg = view.getComputedStyle(el).color;
  // Hintergrund: erster nicht transparenter Vorfahr, sonst Weiß
  let bgSafe = 'rgb(255, 255, 255)';
  for (let n: Element | null = el; n; n = n.parentElement) {
    const bg = view.getComputedStyle(n).backgroundColor;
    if (!/^rgba\(.*,\s*0\)$/.test(bg) && bg !== 'transparent') {
      bgSafe = bg;
      break;
    }
  }
  const r = contrast(fg, bgSafe);
  return [
    { label: 'Kontrast', value: fmtRatio(r), hint: 'aus getComputedStyle' },
    { label: 'Ziel für normalen Text', value: r >= 4.5 ? 'erreicht' : 'verfehlt', hint: 'mindestens 4,5:1' },
  ];
}

/** Code für die Anzeige: ohne Test-Attribute, lange SVGs gekürzt */
function shownCode(v: { html: string; css?: string; show?: string }) {
  const html = (v.show ?? v.html).replace(/ data-a11y-demo="bad"| data-target/g, '');
  return v.css ? `<style>${v.css}</style>\n${html}` : html;
}

export function BeforeAfterPlayground() {
  const [which, setWhich] = useState<Case>('button');
  const [good, setGood] = useState(false);
  const [values, setValues] = useState<ComputedValue[]>([]);

  const c = CASES[which];
  const v = good ? c.good : c.bad;
  const css = `${BASE}\n${v.css ?? ''}`;

  const onRender = useCallback((doc: Document) => setValues(measure(which, doc)), [which]);

  const preview = (
    <LivePreview title={`Vorschau: ${c.label}, ${good ? 'bessere' : 'schlechte'} Version`} html={v.html} css={css} minHeight={64} onRender={onRender} />
  );

  return (
    <Mini>
      <Playground
        title="Vorher und nachher"
        task={<p>Beispiel wählen, „Besser“ einschalten.</p>}
        onReset={() => {
          setWhich('button');
          setGood(false);
        }}
        controls={
          <div className="a11ybp-ctl-row">
            <Select label="Beispiel" value={which} options={CASE_OPTIONS} onChange={setWhich} />
            <Toggle label="Besser" checked={good} onChange={setGood} />
          </div>
        }
        preview={good ? preview : <div data-a11y-demo="bad">{preview}</div>}
        computed={values}
        result={
          <p>
            <span className={good ? 'a11ybp-tag a11ybp-good' : 'a11ybp-tag a11ybp-bad'}>{good ? 'Besser' : 'Schlecht'}</span>{' '}
            {c.text(good)} Mehr dazu: <Link href={c.lesson.href}>{c.lesson.title}</Link>
          </p>
        }
        code={[{ lang: 'html', code: shownCode(v), label: 'Aktueller Code' }]}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Regel-Finder                                                                              */
/* ------------------------------------------------------------------------------------------ */

type Situation = 'click' | 'form' | 'dialog' | 'image' | 'motion' | 'status' | 'route';

interface Rule {
  text: ReactNode;
  href: string;
  title: string;
}

const SITUATIONS: { value: Situation; label: string; rules: Rule[] }[] = [
  {
    value: 'click',
    label: 'Button oder Link',
    rules: [
      { text: <>Aktion = <code>&lt;button&gt;</code>, Ziel = <code>&lt;a href&gt;</code>. Kein <code>div</code> mit Klick.</>, href: '/accessibility/semantic-html/', title: 'Semantisches HTML' },
      { text: <>Fokus sichtbar mit <code>:focus-visible</code> und <code>outline</code>.</>, href: '/accessibility/tastatur-fokus/', title: 'Tastatur und Fokus' },
      { text: <>Nur ein Icon? Name per <code>aria-label</code>, Icon mit <code>aria-hidden=&quot;true&quot;</code>.</>, href: '/accessibility/bilder-alt-texte/', title: 'Bilder, Icons & Alt-Texte' },
      { text: <>Klickfläche mindestens 24 × 24 px oder genug Abstand.</>, href: '/accessibility/formulare/', title: 'Barrierefreie Formulare' },
    ],
  },
  {
    value: 'form',
    label: 'Neues Formular',
    rules: [
      { text: <>Jedes Feld hat ein sichtbares <code>&lt;label for&gt;</code>. Placeholder nur als Beispiel.</>, href: '/accessibility/formulare/', title: 'Barrierefreie Formulare' },
      { text: <>Radio- und Checkbox-Gruppen in <code>&lt;fieldset&gt;</code> mit <code>&lt;legend&gt;</code>.</>, href: '/html/labels-gruppen/', title: 'Labels, fieldset und legend' },
      { text: <>Daten über die Person: passendes <code>autocomplete</code>.</>, href: '/accessibility/formulare/', title: 'Barrierefreie Formulare' },
      { text: <>Fehler als Text mit Lösung, <code>aria-invalid</code> und <code>aria-describedby</code> erst nach der Prüfung.</>, href: '/accessibility/formulare/', title: 'Barrierefreie Formulare' },
    ],
  },
  {
    value: 'dialog',
    label: 'Modaler Dialog',
    rules: [
      { text: <><code>&lt;dialog&gt;</code> mit <code>showModal()</code>: Hintergrund gesperrt, Escape schließt.</>, href: '/html/dialog/', title: 'dialog und modale Dialoge' },
      { text: <>Fokus geht hinein und nach dem Schließen zurück zum Auslöser.</>, href: '/accessibility/tastatur-fokus/', title: 'Tastatur und Fokus' },
      { text: <>Keine Tastaturfalle: Es gibt immer einen Weg hinaus.</>, href: '/accessibility/tastatur-fokus/', title: 'Tastatur und Fokus' },
    ],
  },
  {
    value: 'image',
    label: 'Bild oder Grafik',
    rules: [
      { text: <>Jedes <code>&lt;img&gt;</code> hat ein <code>alt</code>. Deko bekommt <code>alt=&quot;&quot;</code>.</>, href: '/accessibility/bilder-alt-texte/', title: 'Bilder, Icons & Alt-Texte' },
      { text: <>Zweck vor Aussehen: Im Link nennt das <code>alt</code> das Ziel.</>, href: '/accessibility/bilder-alt-texte/', title: 'Bilder, Icons & Alt-Texte' },
      { text: <>Diagramm: kurzes <code>alt</code> plus Langbeschreibung, z.B. eine Tabelle.</>, href: '/accessibility/bilder-alt-texte/', title: 'Bilder, Icons & Alt-Texte' },
      { text: <>Linien und Flächen, die man erkennen muss: mindestens 3:1 Kontrast.</>, href: '/accessibility/farbe-kontrast/', title: 'Farbe und Kontrast' },
    ],
  },
  {
    value: 'motion',
    label: 'Animation oder Karussell',
    rules: [
      { text: <>Bewegung nur unter <code>prefers-reduced-motion: no-preference</code>.</>, href: '/accessibility/bewegung/', title: 'Bewegung & Animation' },
      { text: <>Auch in JavaScript prüfen: <code>matchMedia</code> plus <code>change</code>-Listener.</>, href: '/accessibility/bewegung/', title: 'Bewegung & Animation' },
      { text: <>Läuft etwas länger als 5 s von selbst: sichtbarer Pause-Button.</>, href: '/accessibility/bewegung/', title: 'Bewegung & Animation' },
      { text: <>Nie mehr als 3 Blitze pro Sekunde.</>, href: '/accessibility/bewegung/', title: 'Bewegung & Animation' },
    ],
  },
  {
    value: 'status',
    label: 'Meldung oder Ladezustand',
    rules: [
      { text: <>Live-Region schon vorher ins DOM, später nur den Text ändern.</>, href: '/accessibility/live-regionen/', title: 'Dynamische Inhalte und Live-Regionen' },
      { text: <>Standard ist <code>role=&quot;status&quot;</code>. <code>role=&quot;alert&quot;</code> nur bei Dringendem.</>, href: '/accessibility/live-regionen/', title: 'Dynamische Inhalte und Live-Regionen' },
      { text: <><code>aria-busy=&quot;true&quot;</code> während des Ladens, danach <code>false</code>.</>, href: '/accessibility/live-regionen/', title: 'Dynamische Inhalte und Live-Regionen' },
      { text: <>Status nie nur über Farbe zeigen, immer auch als Text.</>, href: '/accessibility/farbe-kontrast/', title: 'Farbe und Kontrast' },
    ],
  },
  {
    value: 'route',
    label: 'Seitenwechsel in einer SPA',
    rules: [
      { text: <>Fokus auf die neue <code>&lt;h1 tabIndex=&#123;-1&#125;&gt;</code>.</>, href: '/accessibility/live-regionen/', title: 'Dynamische Inhalte und Live-Regionen' },
      { text: <><code>document.title</code> für jede Seite neu setzen.</>, href: '/accessibility/live-regionen/', title: 'Dynamische Inhalte und Live-Regionen' },
      { text: <>Ein <code>&lt;main&gt;</code> und Überschriften ohne Sprünge.</>, href: '/accessibility/semantic-html/', title: 'Semantisches HTML' },
    ],
  },
];

export function RuleFinderPlayground() {
  const [sit, setSit] = useState<Situation>('click');
  const current = SITUATIONS.find((s) => s.value === sit) ?? SITUATIONS[0];

  return (
    <Mini>
      <Playground
        title="Welche Regeln gelten hier?"
        task={<p>Wähl, was du gerade baust. Du siehst die Regeln, die du dabei zuerst prüfst.</p>}
        onReset={() => setSit('click')}
        previewLabel="Regeln"
        controls={
          <Select
            label="Ich baue gerade …"
            value={sit}
            options={SITUATIONS.map(({ value, label }) => ({ value, label }))}
            onChange={setSit}
          />
        }
        preview={
          <ol className="a11ybp-rules" aria-label={`Regeln für: ${current.label}`}>
            {current.rules.map((r, i) => (
              <li key={i}>
                <span className="a11ybp-rule-text">{r.text}</span>
                <span className="a11ybp-rule-link">
                  Mehr dazu: <Link href={r.href}>{r.title}</Link>
                </span>
              </li>
            ))}
          </ol>
        }
      />
    </Mini>
  );
}

