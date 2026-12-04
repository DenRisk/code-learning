'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { getName, getRole } from '@/lib/a11y';
import '../../../../styles/demos/links-buttons.css';

// Zehn „klickbare Dinge“ in einer Vorschau (sandbox="allow-same-origin", ohne allow-scripts).
// Die Lern-Seite liest DOM-Werte aus dem iframe und hängt eigene Listener an sein Dokument.
// Im iframe selbst läuft kein Skript. Nichts verlässt den Browser: kein fetch, kein Speichern.
//
// Wichtig: Die Sandbox verhindert NICHT, dass das iframe sich selbst navigiert. Deshalb ruft die
// Lern-Seite bei Klicks auf a[href] preventDefault() auf. Formulare schickt die Sandbox nie ab
// (kein allow-forms).

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Realm-Grenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type El = any;

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

type Key = 'Enter' | ' ';
const KEY_DE: Record<Key, string> = { Enter: 'Enter', ' ': 'Leertaste' };

interface Expect {
  focus: boolean;
  anyLink: boolean;
  disabled: boolean;
  click: boolean;
  role: string;
}

interface Item {
  id: string;
  label: string;
  /** Markup des Elements (ohne Formular-Hülle) */
  html: (formButton: boolean) => string;
  /** Erwartung laut Spezifikation (HTML, HTML-AAM) */
  expect: Expect;
  /** Erwartete Tasten laut APG bzw. nativem Verhalten. undefined: nicht fokussierbar, nicht testbar */
  keys?: { Enter: boolean; ' ': boolean };
  why: ReactNode;
}

const ITEMS: Item[] = [
  {
    id: 'k1',
    label: '1 · a mit href',
    html: () => `<a id="k1" data-k href="/kontakt">Kontakt</a>`,
    expect: { focus: true, anyLink: true, disabled: false, click: true, role: 'link' },
    keys: { Enter: true, ' ': false },
    why: (
      <p>
        Ein echter Hyperlink: fokussierbar, Rolle <C>link</C>, Name aus dem Inhalt. <kbd>Enter</kbd> löst <C>click</C> aus,
        die <kbd>Leertaste</kbd> nicht (laut APG-Link-Pattern nur Enter). Die Aktivierung würde dem Link folgen. Die
        Lern-Seite verhindert das mit <C>preventDefault()</C>.
      </p>
    ),
  },
  {
    id: 'k2',
    label: '2 · a ohne href',
    html: () => `<a id="k2" data-k>Beispiele</a>`,
    expect: { focus: false, anyLink: false, disabled: false, click: true, role: 'generic' },
    why: (
      <p>
        Laut Spezifikation ein <strong>Platzhalter</strong> für einen Link. Er ist nicht fokussierbar und hat die Rolle{' '}
        <C>generic</C>. Trotzdem liefert <C>tabIndex</C> den Wert <C>0</C>: Der Getter gibt für <C>a</C> immer 0 zurück, wenn
        kein <C>tabindex</C>-Attribut da ist. Die Spezifikation nennt das ein historisches Artefakt. Die Aktivierung endet
        sofort: „If element has no href attribute, then return.“
      </p>
    ),
  },
  {
    id: 'k3',
    label: '3 · a mit href="#"',
    html: () => `<a id="k3" data-k href="#">Mehr laden</a>`,
    expect: { focus: true, anyLink: true, disabled: false, click: true, role: 'link' },
    keys: { Enter: true, ' ': false },
    why: (
      <p>
        Für den Browser ein normaler Link auf den Seitenanfang. Er wird als <C>link</C> angesagt, obwohl er eine Aktion
        auslöst. Ohne <C>preventDefault()</C> springt die Seite nach oben und die URL bekommt ein <C>#</C>. Die{' '}
        <kbd>Leertaste</kbd> löst nichts aus.
      </p>
    ),
  },
  {
    id: 'k4',
    label: '4 · button type="button"',
    html: () => `<button id="k4" data-k type="button">Speichern</button>`,
    expect: { focus: true, anyLink: false, disabled: false, click: true, role: 'button' },
    keys: { Enter: true, ' ': true },
    why: (
      <p>
        Der Normalfall für eine Aktion: fokussierbar, Rolle <C>button</C>, <kbd>Enter</kbd> und <kbd>Leertaste</kbd> lösen{' '}
        <C>click</C> aus. <C>type=&quot;button&quot;</C> heißt: Die Aktivierung tut von sich aus nichts, dein Handler
        entscheidet.
      </p>
    ),
  },
  {
    id: 'k5',
    label: '5 · button im form',
    html: (typeButton) => `<form action="/bestellen">
    <button id="k5" data-k${typeButton ? ' type="button"' : ''}>Bestellen</button>
  </form>`,
    expect: { focus: true, anyLink: false, disabled: false, click: true, role: 'button' },
    keys: { Enter: true, ' ': true },
    why: (
      <p>
        Ohne <C>type</C> ist der Button im Auto-Zustand und damit ein <strong>Submit-Button</strong>. Ein Klick würde das
        Formular abschicken. Hier bricht die Sandbox das Abschicken ab (kein <C>allow-forms</C>). Schalte links{' '}
        <C>type=&quot;button&quot;</C> ein und vergleiche „sendet ab“. Mehr in{' '}
        <Link href="/html/formdata-buttons/">FormData und Button-Typen</Link>.
      </p>
    ),
  },
  {
    id: 'k6',
    label: '6 · div mit Button-Optik',
    html: () => `<div id="k6" data-k class="fake">Löschen</div>`,
    expect: { focus: false, anyLink: false, disabled: false, click: true, role: 'generic' },
    why: (
      <p>
        Sieht aus wie ein Button, ist aber ein <C>div</C>: nicht fokussierbar, Rolle <C>generic</C>, kein Name. Mit der Maus
        klappt ein <C>onClick</C>-Handler, mit der Tastatur erreichst du das Element gar nicht.
      </p>
    ),
  },
  {
    id: 'k7',
    label: '7 · div role="button" tabindex="0"',
    html: () => `<div id="k7" data-k class="fake" role="button" tabindex="0">Teilen</div>`,
    expect: { focus: true, anyLink: false, disabled: false, click: true, role: 'button' },
    keys: { Enter: false, ' ': false },
    why: (
      <p>
        Rolle und Fokus stimmen jetzt. Aber <kbd>Enter</kbd> und <kbd>Leertaste</kbd> lösen <strong>kein</strong>{' '}
        <C>click</C> aus: <C>role</C> ändert nur, was im Accessibility Tree steht, nicht das Verhalten. Die Tastatur müsstest
        du selbst bauen (siehe <Link href="/accessibility/semantic-html/">Semantisches HTML</Link>).
      </p>
    ),
  },
  {
    id: 'k8',
    label: '8 · button disabled',
    html: () => `<button id="k8" data-k type="button" disabled>Gesperrt</button>`,
    expect: { focus: false, anyLink: false, disabled: true, click: false, role: 'button' },
    why: (
      <p>
        <C>disabled</C> macht den Button laut Spezifikation „actually disabled“: Er ist kein Fokusziel mehr, matcht{' '}
        <C>:disabled</C>, und <C>click()</C> kehrt sofort zurück, ohne ein Event zu feuern. Tastatur-Nutzer finden ihn per
        Tab nicht. Den Grund für die Sperre sehen sie so nicht.
      </p>
    ),
  },
  {
    id: 'k9',
    label: '9 · a href aria-disabled',
    html: () => `<a id="k9" data-k href="/export" aria-disabled="true">Export</a>`,
    expect: { focus: true, anyLink: true, disabled: false, click: true, role: 'link' },
    keys: { Enter: true, ' ': false },
    why: (
      <p>
        <C>aria-disabled</C> sperrt <strong>nichts</strong>. Der Link bleibt fokussierbar, <kbd>Enter</kbd> löst{' '}
        <C>click</C> aus, die Aktivierung würde navigieren. Nur Hilfstechnik erfährt „nicht verfügbar“. ARIA in HTML rät
        von <C>aria-disabled=&quot;true&quot;</C> an einem <C>a</C> mit <C>href</C> ab.
      </p>
    ),
  },
  {
    id: 'k10',
    label: '10 · a ohne href, role="link" aria-disabled',
    html: () => `<a id="k10" data-k role="link" aria-disabled="true">Export</a>`,
    expect: { focus: false, anyLink: false, disabled: false, click: true, role: 'link' },
    why: (
      <p>
        So empfiehlt ARIA in HTML einen gesperrten Link: <C>href</C> entfernen. Ohne <C>href</C> navigiert nichts mehr,
        und <C>role=&quot;link&quot;</C> mit <C>aria-disabled</C> beschreibt den Zustand. Nachteil: nicht fokussierbar. Wer
        ihn per Tab finden soll, braucht zusätzlich <C>tabindex=&quot;0&quot;</C>.
      </p>
    ),
  },
];

const CSS_BASE = `ol{margin:0;padding-left:2em;display:grid;gap:10px}
li{padding-left:4px}
form{display:inline;margin:0}
button{font:inherit}
.fake{display:inline-block;padding:2px 10px;border:1px solid #767676;border-radius:4px;background:#efefef;cursor:pointer}
:focus-visible{outline:3px solid #c21366;outline-offset:2px}`;

const CSS_SAME = `
/* Alle zehn sehen gleich aus */
[data-k]{all:unset;display:inline-block;padding:6px 14px;border-radius:8px;
  background:#5b2a86;color:#fff;font-weight:600;cursor:pointer}
[data-k]:focus-visible{outline:3px solid #c21366;outline-offset:2px}`;

function buildHtml(typeButton: boolean): string {
  return `<ol>
${ITEMS.map((it) => `  <li>${it.html(typeButton)}</li>`).join('\n')}
</ol>`;
}

/* ------------------------------------------------------------------ */
/* Messen                                                              */
/* ------------------------------------------------------------------ */

interface Row {
  id: string;
  found: boolean;
  tabIndex: number;
  focus: boolean;
  tabOrder: boolean;
  link: boolean;
  anyLink: boolean;
  disabled: boolean;
  click: boolean;
  submits: string;
  role: string;
  name: string;
  nameSource: string;
  hrefAttr: string;
  hrefProp: string;
}

type KeyResults = Record<string, Partial<Record<Key, boolean>>>;

interface LogEntry {
  title: ReactNode;
  seq: string[];
  text: ReactNode;
}

const yesNo = (b: boolean) => <span className={`lkb-flag ${b ? 'lkb-yes' : 'lkb-no'}`}>{b ? 'ja' : 'nein'}</span>;

function mismatches(r: Row, e: Expect): string[] {
  const out: string[] = [];
  if (r.focus !== e.focus) out.push('focus()');
  if (r.anyLink !== e.anyLink) out.push(':any-link');
  if (r.disabled !== e.disabled) out.push(':disabled');
  if (r.click !== e.click) out.push('click()');
  if (r.role !== e.role) out.push('Rolle');
  return out;
}

export default function LinksButtonsPlayground() {
  const [look, setLook] = useState<'standard' | 'same'>('standard');
  const [typeButton, setTypeButton] = useState(false);
  const [selected, setSelected] = useState('k2');
  const [rows, setRows] = useState<Row[]>([]);
  const [keys, setKeys] = useState<KeyResults>({});
  const [log, setLog] = useState<LogEntry | null>(null);

  const docRef = useRef<Document | null>(null);
  const hooked = useRef(new WeakSet<Document>());
  /** true, solange die Lern-Seite selbst click() aufruft */
  const measuring = useRef(false);
  /** Laufende Tastenprobe: Taste gedrückt, wartet auf keyup */
  const pending = useRef<{ key: Key; id: string; seq: string[]; clicked: boolean } | null>(null);

  const html = buildHtml(typeButton);
  const css = look === 'same' ? CSS_BASE + CSS_SAME : CSS_BASE;

  const measure = useCallback(() => {
    const doc = docRef.current;
    if (!doc) return;
    const frame = doc.defaultView?.frameElement as HTMLElement | null;
    const outerPrev = document.activeElement as HTMLElement | null;
    const innerPrev = doc.activeElement as El;
    let clicks = 0;
    const count = () => clicks++;
    measuring.current = true;
    doc.addEventListener('click', count, true);
    const out: Row[] = ITEMS.map((it) => {
      const el: El = doc.getElementById(it.id);
      if (!el) {
        return { id: it.id, found: false } as Row;
      }
      // Fokussierbar? Echter Versuch, ohne zu scrollen
      el.focus({ preventScroll: true });
      const focus = doc.activeElement === el;
      if (focus) el.blur();
      // click(): feuert ein click-Event, außer bei gesperrten Form-Controls
      clicks = 0;
      el.click();
      const click = clicks > 0;
      const { name, source } = getName(el);
      const isButton = el.tagName === 'BUTTON';
      let submits = 'nein (kein Button)';
      if (isButton) {
        if (!el.form) submits = 'nein (kein Formular)';
        else if (el.type === 'submit') submits = `ja (form.action: ${el.form.getAttribute('action') ?? ''}, type="${el.type}")`;
        else submits = `nein (type="${el.type}")`;
      }
      return {
        id: it.id,
        found: true,
        tabIndex: el.tabIndex,
        focus,
        tabOrder: focus && el.tabIndex >= 0,
        link: el.matches(':link'),
        anyLink: el.matches(':any-link'),
        disabled: el.matches(':disabled'),
        click,
        submits,
        role: getRole(el),
        name,
        nameSource: source,
        hrefAttr: el.hasAttribute('href') ? JSON.stringify(el.getAttribute('href')) : 'null',
        hrefProp: el.tagName === 'A' ? JSON.stringify(el.href) : 'undefined',
      };
    });
    doc.removeEventListener('click', count, true);
    measuring.current = false;
    // Fokus wiederherstellen: entweder im iframe (jemand testet gerade Tasten) oder auf der Lern-Seite
    if (frame && outerPrev === frame) {
      if (innerPrev && innerPrev !== doc.body) innerPrev.focus?.({ preventScroll: true });
      else (doc.activeElement as El)?.blur?.();
    } else if (outerPrev && outerPrev !== document.body) {
      outerPrev.focus({ preventScroll: true });
    } else {
      // Vorher lag der Fokus nirgends: das iframe wieder verlassen, sonst startet Tab in der Vorschau
      (doc.activeElement as El)?.blur?.();
      frame?.blur();
    }
    setRows(out);
  }, []);

  const finishKey = useCallback(() => {
    const p = pending.current;
    pending.current = null;
    if (!p) return;
    const item = ITEMS.find((i) => i.id === p.id);
    const doc = docRef.current;
    const el: El = doc?.getElementById(p.id);
    const isLink = el?.tagName === 'A' && el.hasAttribute('href');
    setKeys((cur) => ({ ...cur, [p.id]: { ...cur[p.id], [p.key]: p.clicked } }));
    setLog({
      title: (
        <>
          {KEY_DE[p.key]} auf Element {item?.label}
        </>
      ),
      seq: p.seq,
      text: p.clicked ? (
        <>
          Die Taste hat ein <C>click</C>-Event ausgelöst (gemessen).
          {isLink && <> Die Lern-Seite hat die Navigation mit <C>preventDefault()</C> verhindert.</>}
          {el?.tagName === 'BUTTON' && el.form && el.type === 'submit' && (
            <> Das Abschicken bricht die Sandbox ab (kein <C>allow-forms</C>).</>
          )}
        </>
      ) : (
        <>
          Kein <C>click</C>-Event. Ohne eigenes Skript passiert bei dieser Taste hier nichts.
          {p.key === ' ' && el?.tagName !== 'BUTTON' && <> Das Scrollen durch die Leertaste hat die Lern-Seite unterdrückt.</>}
        </>
      ),
    });
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!hooked.current.has(doc)) {
        hooked.current.add(doc);
        doc.addEventListener(
          'click',
          (e) => {
            const target = e.target as El;
            // Navigation im iframe verhindern: Die Sandbox allein würde das nicht tun
            if (target?.closest?.('a[href]')) e.preventDefault();
            if (measuring.current) return;
            const tracked: El = target?.closest?.('[data-k]');
            const p = pending.current;
            if (p) {
              if (tracked && tracked.id === p.id) {
                p.clicked = true;
                p.seq.push(`click (detail: ${(e as MouseEvent).detail})`);
              }
              return;
            }
            if (!e.isTrusted || !tracked) return;
            const item = ITEMS.find((i) => i.id === tracked.id);
            setSelected(tracked.id);
            setLog({
              title: <>Klick mit Maus oder Finger auf Element {item?.label}</>,
              seq: [`click (detail: ${(e as MouseEvent).detail})`],
              text: (
                <>
                  Mit der Maus löst <strong>jedes</strong> dieser Elemente ein <C>click</C>-Event aus, außer dem gesperrten
                  Button. Den Unterschied siehst du erst mit der Tastatur.
                  {target.closest('a[href]') && <> Die Navigation hat die Lern-Seite verhindert.</>}
                </>
              ),
            });
          },
          true,
        );
        doc.addEventListener(
          'keydown',
          (e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const tracked: El = (e.target as El)?.closest?.('[data-k]');
            if (!tracked) return;
            // Leertaste scrollt sonst die Vorschau bzw. die Seite. Bei echten Buttons nicht eingreifen.
            if (e.key === ' ' && tracked.tagName !== 'BUTTON') e.preventDefault();
            if (e.repeat) return;
            if (pending.current) finishKey();
            pending.current = { key: e.key as Key, id: tracked.id, seq: [`keydown ${e.key === ' ' ? '" "' : e.key}`], clicked: false };
            setSelected(tracked.id);
          },
          true,
        );
        doc.addEventListener(
          'keyup',
          (e) => {
            const p = pending.current;
            if (!p || e.key !== p.key) return;
            p.seq.push(`keyup ${e.key === ' ' ? '" "' : e.key}`);
            // Kurz warten: Manche Aktivierungen feuern click erst nach keyup
            window.setTimeout(() => {
              if (pending.current === p) finishKey();
            }, 80);
          },
          true,
        );
        // Abschicken bricht die Sandbox ohnehin ab. Sicher ist sicher.
        doc.addEventListener('submit', (e) => e.preventDefault());
      }
      measure();
    },
    [measure, finishKey],
  );

  // Ergebnis von Element 5 gilt nur für den alten type
  useEffect(() => {
    setKeys((cur) => {
      const next = { ...cur };
      delete next.k5;
      return next;
    });
  }, [typeButton]);

  const reset = () => {
    setLook('standard');
    setTypeButton(false);
    setSelected('k2');
    setKeys({});
    setLog(null);
    pending.current = null;
  };

  const item = ITEMS.find((i) => i.id === selected) ?? ITEMS[0];
  const row = rows.find((r) => r.id === item.id && r.found);
  const miss = row ? mismatches(row, item.expect) : [];

  const computed: ComputedValue[] = row
    ? [
        { label: 'tabIndex', value: String(row.tabIndex), hint: 'Property, nicht das Attribut' },
        { label: 'focus() klappt', value: row.focus ? 'ja' : 'nein', hint: 'el.focus(), dann document.activeElement === el' },
        { label: 'in der Tab-Reihenfolge', value: row.tabOrder ? 'ja' : 'nein', hint: 'abgeleitet: fokussierbar und tabIndex ≥ 0' },
        { label: "matches(':any-link')", value: String(row.anyLink), hint: `:link: ${row.link}` },
        { label: "matches(':disabled')", value: String(row.disabled) },
        { label: 'click() feuert click-Event', value: row.click ? 'ja' : 'nein' },
        { label: 'würde Formular absenden', value: row.submits },
        { label: "getAttribute('href') / .href", value: `${row.hrefAttr} / ${row.hrefProp}` },
        {
          label: 'Rolle und Name (vereinfacht berechnet)',
          value: `${row.role}${row.name ? `, „${row.name}“` : ', kein Name'}`,
          hint: row.nameSource ? `Name aus: ${row.nameSource}` : 'src/lib/a11y.ts, angelehnt an HTML-AAM',
        },
      ]
    : [];

  const keyCell = (it: Item, k: Key) => {
    const measured = keys[it.id]?.[k];
    if (measured === undefined) {
      return <span className="lkb-open">{it.keys ? 'noch nicht getestet' : 'nicht erreichbar'}</span>;
    }
    const exp = it.keys?.[k];
    return (
      <>
        {yesNo(measured)}
        {exp !== undefined && exp !== measured && (
          <span className="lkb-warn" title="Weicht vom erwarteten Verhalten ab">
            {' '}
            ≠ erwartet
          </span>
        )}
      </>
    );
  };

  return (
    <Playground
      title="Zehn klickbare Dinge im Vergleich"
      task={
        <p>
          Wähle ein Element und lies, was der Browser misst. Dann klick in die Vorschau, geh mit <kbd>Tab</kbd> durch die
          Elemente und drück auf jedem <kbd>Enter</kbd> und die <kbd>Leertaste</kbd>. Die Tabelle zeigt, welche Taste
          wirklich ein <C>click</C>-Event auslöst.
        </p>
      }
      controls={
        <>
          <Select
            label="Element im Detail"
            value={selected}
            options={ITEMS.map((i) => ({ value: i.id, label: i.label }))}
            onChange={(v) => setSelected(v)}
          />
          <Segmented
            label="Aussehen"
            value={look}
            options={[
              { value: 'standard', label: 'Browser-Standard' },
              { value: 'same', label: 'alle gleich' },
            ]}
            onChange={setLook}
          />
          <Toggle
            label='type="button" an Element 5'
            hint="Button im form ohne type ist ein Submit-Button"
            checked={typeButton}
            onChange={setTypeButton}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: zehn klickbare Elemente" html={html} css={css} minHeight={420} onRender={onRender} />}
      aside={
        <div className="lkb-measure">
          <h4 className="pg-sub" id="lkb-table-h">
            Alle zehn, live aus dem iframe gelesen
          </h4>
          <div className="lkb-table-wrap" tabIndex={0} role="region" aria-labelledby="lkb-table-h">
            <table className="lkb-table">
              <thead>
                <tr>
                  <th scope="col">Nr.</th>
                  <th scope="col">Element</th>
                  <th scope="col">focus()</th>
                  <th scope="col">Tab</th>
                  <th scope="col">Rolle (vereinfacht)</th>
                  <th scope="col">Enter → click</th>
                  <th scope="col">Leertaste → click</th>
                </tr>
              </thead>
              <tbody>
                {ITEMS.map((it, i) => {
                  const r = rows.find((x) => x.id === it.id && x.found);
                  return (
                    <tr key={it.id} className={it.id === selected ? 'is-selected' : undefined}>
                      <td>{i + 1}</td>
                      <td>
                        <code>{it.label.replace(/^\d+ · /, '')}</code>
                      </td>
                      <td>{r ? yesNo(r.focus) : '–'}</td>
                      <td>{r ? yesNo(r.tabOrder) : '–'}</td>
                      <td>
                        <code>{r?.role ?? '–'}</code>
                      </td>
                      <td>{keyCell(it, 'Enter')}</td>
                      <td>{keyCell(it, ' ')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="lkb-log" aria-live="polite">
            {log ? (
              <>
                <p>
                  <strong>{log.title}</strong>
                </p>
                <ol className="lkb-seq" aria-label="Events in dieser Reihenfolge">
                  {log.seq.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
                <p>{log.text}</p>
              </>
            ) : (
              <p className="lkb-hint">
                Noch keine Taste getestet. Klick in die Vorschau und drück <kbd>Tab</kbd>.
              </p>
            )}
          </div>
        </div>
      }
      computed={computed}
      result={
        <div className="lkb-result">
          {item.why}
          {miss.length > 0 && (
            <p>
              <strong>Achtung:</strong> Dein Browser misst bei {miss.join(', ')} etwas anderes, als die Spezifikation bzw.
              HTML-AAM erwarten lässt.
            </p>
          )}
          {look === 'same' && (
            <p>
              Jetzt sehen alle zehn gleich aus. Die Messwerte ändern sich dadurch nicht: Fokus, Rolle und Tastatur hängen am
              Element, nicht am CSS.
            </p>
          )}
        </div>
      }
      code={[
        { lang: 'html', code: html, label: 'HTML in der Vorschau' },
        { lang: 'css', code: css, label: 'CSS in der Vorschau' },
      ]}
      note={
        <>
          Gemessen in deinem Browser: <C>tabIndex</C>, <C>focus()</C>, <C>matches()</C>, <C>click()</C> und die Tasten-Events.
          Die Rolle und der Name sind vereinfacht berechnet (angelehnt an HTML-AAM), nicht das, was ein Screenreader sagt.
          „Tab“ ist aus <C>focus()</C> und <C>tabIndex</C> abgeleitet. Ob Links per Tab erreichbar sind, ist laut Spezifikation
          plattformabhängig. Navigation passiert nie: Die Sandbox verhindert sie für das iframe selbst nicht, deshalb ruft
          die Lern-Seite bei Links <C>preventDefault()</C> auf. Die Ziele <C>/kontakt</C> und <C>/export</C> gibt es nicht.
        </>
      }
      onReset={reset}
    />
  );
}
