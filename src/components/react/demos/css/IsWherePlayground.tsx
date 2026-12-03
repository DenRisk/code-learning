'use client';

import { useCallback, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { compareSpec, formatSpec, specificityList, type Spec, type SpecItem } from './SpecificityPlayground';
import '../../../../styles/demos/is-where.css';

/* ------------------------------------------------------------------ Testseite */

const LINKS = ['Artikel', 'Abschnitt', 'Randnotiz', 'Footer'] as const;

// Vier Links an vier Orten. Alle haben die Klasse .link, damit die Komponentenregel überall greifen kann.
const HTML = `<main id="page">
  <article class="card">
    <h2>Artikel</h2>
    <p>Text mit <a class="link" href="#" data-k="0">Link im Artikel</a>.</p>
  </article>
  <section class="card">
    <h2>Abschnitt</h2>
    <p>Text mit <a class="link" href="#" data-k="1">Link im Abschnitt</a>.</p>
  </section>
  <aside id="sidebar" class="note">
    <h2>Randnotiz</h2>
    <p>Text mit <a class="link" href="#" data-k="2">Link in der Randnotiz</a>.</p>
  </aside>
  <footer>
    <p><a class="link" href="#" data-k="3">Link im Footer</a></p>
  </footer>
</main>`;

const MAIN_COLOR = '#b0125b';
const RIVAL_COLOR = '#1d5fb8';
const BASE_COLOR = '#1e1226';

// Nur zur Darstellung. Die Grundfarbe der Links steht in :where(a) und hat damit (0, 0, 0):
// Jede Regel, die einen Link trifft, schlägt sie.
const VISUAL_CSS = `body{font-size:15px;color:${BASE_COLOR}}
main{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
article,section,aside,footer{padding:8px 10px;border-radius:10px;background:#f6f2f8}
aside{background:#fdf3e6}
footer{background:#eef2f6}
h2{margin:0 0 4px;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:#5b4a63}
p{margin:0}
:where(a){color:${BASE_COLOR};font-weight:700;text-decoration-thickness:2px;text-underline-offset:2px}`;

/* ------------------------------------------------------------------ Beispiele */

type Wrap = 'list' | 'is' | 'where' | 'notAnc' | 'not';
type ArgKey = 'typen' | 'klassen' | 'id' | 'komplex' | 'ungueltig';
type Rival = 'off' | 'link' | 'card';

const ARGS: Record<ArgKey, { label: string; args: string[] }> = {
  typen: { label: 'Typen', args: ['article', 'section', 'aside'] },
  klassen: { label: 'Klassen', args: ['.card', '.note'] },
  id: { label: 'Mit ID (#sidebar)', args: ['.card', '#sidebar'] },
  komplex: { label: 'Komplexe Selektoren', args: ['main > .card', 'aside p'] },
  ungueltig: { label: 'Mit ungültigem Selektor', args: ['article', 'section', 'aside:unsupported'] },
};

const WRAPS: Record<Wrap, string> = {
  list: 'Selektorliste',
  is: ':is()',
  where: ':where()',
  notAnc: ':not(…) a (Falle)',
  not: 'a:not(… a)',
};

const RIVALS: Record<Rival, { label: string; sel: string | null }> = {
  off: { label: 'Aus', sel: null },
  link: { label: '.link – (0, 1, 0)', sel: '.link' },
  card: { label: '.card .link – (0, 2, 0)', sel: '.card .link' },
};

/** Baut den Selektor der Hauptregel. sep trennt die Teile einer Selektorliste. */
function buildSelector(wrap: Wrap, args: string[], sep = ', '): string {
  const withA = args.map((x) => `${x} a`);
  switch (wrap) {
    case 'list':
      return withA.join(sep);
    case 'is':
      return `:is(${args.join(', ')}) a`;
    case 'where':
      return `:where(${args.join(', ')}) a`;
    case 'notAnc':
      return `:not(${args.join(', ')}) a`;
    case 'not':
      return `a:not(${withA.join(', ')})`;
  }
}

const START = { wrap: 'is' as Wrap, args: 'klassen' as ArgKey, rival: 'link' as Rival };

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};
const maxSpec = (items: SpecItem[]): Spec | null =>
  items.length ? items.reduce<Spec>((b, x) => (compareSpec(x.spec, b) > 0 ? x.spec : b), [0, 0, 0]) : null;

const subscribe = () => () => {};

/** Prüft einen Selektor mit der Selector-Engine des Browsers (dieselbe wie in der Vorschau) */
function browserAccepts(sel: string): boolean {
  try {
    document.createDocumentFragment().querySelector(sel);
    return true;
  } catch {
    return false;
  }
}

interface SelInfo {
  selector: string;
  valid: boolean;
  /** Teile der Selektorliste mit Spezifität. Bei :is()/:where() sind ungültige Argumente schon entfernt. */
  items: SpecItem[];
}

function analyse(selector: string, isClient: boolean): SelInfo {
  const valid = isClient ? browserAccepts(selector) : true;
  // :not() erlaubt dieselben Argumente wie :is(), ist aber nicht forgiving. So prüft der Browser jedes Argument einzeln.
  const validArg = isClient ? (t: string) => browserAccepts(`:not(${t})`) : undefined;
  try {
    return { selector, valid, items: specificityList(selector, validArg) };
  } catch {
    return { selector, valid: false, items: [] };
  }
}

type Winner = 'main' | 'rival' | 'base';

interface LinkResult {
  color: string;
  /** Wirksame Spezifität der Hauptregel für diesen Link (null = trifft nicht) */
  mainSpec: Spec | null;
  rivalHit: boolean;
  measured: Winner | null;
}

interface Measured {
  key: string;
  links: LinkResult[];
}

/** Dieselbe Regel als Liste, mit :is(), :where() und :not(). Wer gewinnt, misst der Browser. */
export default function IsWherePlayground() {
  const [s, setS] = useState(START);
  const [measuredRaw, setM] = useState<Measured | null>(null);
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);

  const args = ARGS[s.args].args;
  const main = useMemo(() => analyse(buildSelector(s.wrap, args), isClient), [s.wrap, args, isClient]);
  const rival = RIVALS[s.rival];
  const rivalSpec: Spec | null = rival.sel ? (rival.sel === '.link' ? [0, 1, 0] : [0, 2, 0]) : null;

  // Alle Schreibweisen mit denselben Argumenten, für die Vergleichstabelle
  const all = useMemo(
    () => (Object.keys(WRAPS) as Wrap[]).map((w) => ({ wrap: w, info: analyse(buildSelector(w, args), isClient) })),
    [args, isClient],
  );

  const specComment = main.items.map((x) => formatSpec(x.spec)).join(' / ');
  const css = [
    `/* Hauptregel (Basis-CSS): ${main.valid ? specComment : 'ungültig, der Browser verwirft sie'} */`,
    `${buildSelector(s.wrap, args, ',\n')} {`,
    `  color: ${MAIN_COLOR}; /* magenta */`,
    '}',
    ...(rival.sel
      ? ['', `/* Komponente, steht später im CSS: ${formatSpec(rivalSpec!)} */`, `${rival.sel} {`, `  color: ${RIVAL_COLOR}; /* blau */`, '}']
      : []),
  ].join('\n');

  const key = `${css}\n${HTML}`;
  const m = measuredRaw?.key === key ? measuredRaw : null;

  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView!;
      const links = Array.from(doc.querySelectorAll<HTMLAnchorElement>('a[data-k]')).map((el): LinkResult => {
        const safe = (sel: string) => {
          try {
            return el.matches(sel);
          } catch {
            return false;
          }
        };
        const hits = main.valid ? main.items.filter((it) => safe(it.text)) : [];
        const color = win.getComputedStyle(el).color;
        const measured: Winner | null =
          color === hexToRgb(MAIN_COLOR) ? 'main' : color === hexToRgb(RIVAL_COLOR) ? 'rival' : color === hexToRgb(BASE_COLOR) ? 'base' : null;
        return { color, mainSpec: maxSpec(hits), rivalHit: rival.sel ? safe(rival.sel) : false, measured };
      });
      setM({ key, links });
    },
    [main, rival.sel, key],
  );

  // Erwarteter Gewinner: Hauptregel steht zuerst, die Komponente danach. Bei Gleichstand gewinnt also die Komponente.
  const expected: Winner[] =
    m?.links.map((l) => {
      if (l.mainSpec && l.rivalHit) return compareSpec(l.mainSpec, rivalSpec!) > 0 ? 'main' : 'rival';
      if (l.mainSpec) return 'main';
      if (l.rivalHit) return 'rival';
      return 'base';
    }) ?? [];

  const count = (w: Winner) => m?.links.filter((l) => l.measured === w).length ?? 0;
  const mainHits = m?.links.filter((l) => l.mainSpec).length ?? 0;
  const mainMax = main.valid ? maxSpec(main.items) : null;

  const computed: ComputedValue[] = m
    ? [
        { label: 'Selektor gültig', value: main.valid ? 'ja' : 'nein', hint: 'Selector-Engine des Browsers' },
        { label: 'Hauptregel trifft', value: `${mainHits} von ${LINKS.length} Links`, hint: 'element.matches()' },
        { label: 'Spezifität', value: mainMax ? formatSpec(mainMax) : '–', hint: 'höchster Teil, berechnet' },
        { label: 'magenta / blau / Grundfarbe', value: `${count('main')} / ${count('rival')} / ${count('base')}`, hint: 'getComputedStyle(a).color' },
      ]
    : [];

  return (
    <Playground
      title=":is(), :where() und :not() im Vergleich"
      task={
        <p>
          Die Hauptregel färbt Links magenta. Schreib sie als Selektorliste, mit <code>:is()</code>, <code>:where()</code> oder{' '}
          <code>:not()</code>. Wechsle die Argumente und schalte die blaue Komponentenregel dazu. Welche Links bleiben magenta?
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Schreibweise"
            value={s.wrap}
            options={(Object.keys(WRAPS) as Wrap[]).map((w) => ({ value: w, label: WRAPS[w] }))}
            onChange={(w) => setS((p) => ({ ...p, wrap: w }))}
          />
          <Select
            label="Argumente"
            value={s.args}
            options={(Object.keys(ARGS) as ArgKey[]).map((k) => ({ value: k, label: ARGS[k].label }))}
            onChange={(k) => setS((p) => ({ ...p, args: k }))}
          />
          <p className="iw-args">
            Aktuell: <code>{args.join(', ')}</code>
          </p>
          <Select
            label="Konkurrierende Regel (blau, steht später)"
            value={s.rival}
            options={(Object.keys(RIVALS) as Rival[]).map((r) => ({ value: r, label: RIVALS[r].label }))}
            onChange={(r) => setS((p) => ({ ...p, rival: r }))}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: :is(), :where() und :not()" html={HTML} css={`${VISUAL_CSS}\n${css}`} minHeight={150} onRender={onRender} />}
      aside={
        <div className="pg-diagram iw-tables">
          <LinkTable m={m} expected={expected} rivalOn={!!rival.sel} rivalSpec={rivalSpec} />
          <NotationTable all={all} current={s.wrap} />
        </div>
      }
      computed={computed}
      result={<Explain wrap={s.wrap} argKey={s.args} main={main} rival={rival.sel} rivalSpec={rivalSpec} m={m} expected={expected} />}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: HTML },
      ]}
      note="Farben und Treffer misst dein Browser live in der Vorschau (getComputedStyle und element.matches). Die Spezifität rechnet ein kleiner Rechner dieser Seite nach Selectors Level 4 aus. Ob ein Selektor gültig ist, entscheidet die Selector-Engine deines Browsers. Die Hintergrundfarben der Kästen dienen nur der Darstellung."
    />
  );
}

/* ------------------------------------------------------------------ Tabellen */

const WINNER_LABEL: Record<Winner, { text: string; color: string }> = {
  main: { text: 'magenta', color: MAIN_COLOR },
  rival: { text: 'blau', color: RIVAL_COLOR },
  base: { text: 'Grundfarbe', color: BASE_COLOR },
};

/** Kurzform ohne Leerzeichen, damit die Tabelle auf schmale Bildschirme passt */
const compact = (x: Spec) => `(${x.join(',')})`;

function LinkTable({ m, expected, rivalOn, rivalSpec }: { m: Measured | null; expected: Winner[]; rivalOn: boolean; rivalSpec: Spec | null }) {
  return (
    <div className="iw-table-wrap">
      <table className="iw-table">
        <caption>Pro Link: Spezifität der Regeln, die treffen, und gemessene Farbe</caption>
        <thead>
          <tr>
            <th scope="col">Link</th>
            <th scope="col">Haupt&shy;regel</th>
            <th scope="col">Kompo&shy;nente</th>
            <th scope="col">Farbe</th>
          </tr>
        </thead>
        <tbody>
          {LINKS.map((name, i) => {
            const l = m?.links[i];
            const mismatch = l && l.measured !== expected[i];
            return (
              <tr key={name} className={mismatch ? 'is-mismatch' : undefined}>
                <th scope="row">{name}</th>
                <td>{l ? l.mainSpec ? <span className="iw-spec">{compact(l.mainSpec)}</span> : <span className="iw-muted">trifft nicht</span> : '…'}</td>
                <td>
                  {!rivalOn ? (
                    <span className="iw-muted">aus</span>
                  ) : l ? (
                    l.rivalHit ? (
                      <span className="iw-spec">{compact(rivalSpec!)}</span>
                    ) : (
                      <span className="iw-muted">trifft nicht</span>
                    )
                  ) : (
                    '…'
                  )}
                </td>
                <td className="iw-color">
                  {l ? (
                    l.measured ? (
                      <>
                        <span className="iw-dot" style={{ background: WINNER_LABEL[l.measured].color }} aria-hidden="true" />
                        {WINNER_LABEL[l.measured].text}
                      </>
                    ) : (
                      l.color
                    )
                  ) : (
                    '…'
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function NotationTable({ all, current }: { all: { wrap: Wrap; info: SelInfo }[]; current: Wrap }) {
  return (
    <div className="iw-table-wrap">
      <table className="iw-table">
        <caption>Dieselben Argumente in jeder Schreibweise</caption>
        <thead>
          <tr>
            <th scope="col">Selektor</th>
            <th scope="col">Spezifität</th>
          </tr>
        </thead>
        <tbody>
          {all.map(({ wrap, info }) => (
            <tr key={wrap} className={wrap === current ? 'is-current' : undefined}>
              <td>
                <code>{info.selector}</code>
                {wrap === current && <span className="iw-muted"> (aktiv)</span>}
              </td>
              <td>
                {info.valid ? (
                  info.items.map((x, j) => (
                    <span key={j}>
                      {j > 0 && ' / '}
                      <span className="iw-spec">{formatSpec(x.spec)}</span>
                    </span>
                  ))
                ) : (
                  <span className="iw-bad">ungültig</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ Erklärung */

function Explain({
  wrap,
  argKey,
  main,
  rival,
  rivalSpec,
  m,
  expected,
}: {
  wrap: Wrap;
  argKey: ArgKey;
  main: SelInfo;
  rival: string | null;
  rivalSpec: Spec | null;
  m: Measured | null;
  expected: Winner[];
}) {
  if (!m) return <p>Die Vorschau wird gemessen …</p>;
  const out: ReactNode[] = [];
  const max = maxSpec(main.items);
  const hits = m.links.filter((l) => l.mainSpec).length;

  if (!main.valid) {
    out.push(
      <p key="invalid">
        <code>aside:unsupported</code> kennt der Browser nicht.{' '}
        {wrap === 'list'
          ? 'In einer normalen Selektorliste macht ein ungültiger Teil die ganze Liste ungültig.'
          : 'Das Argument von :not() ist keine forgiving selector list. Ein ungültiges Argument macht den ganzen Selektor ungültig.'}{' '}
        Der Browser verwirft die komplette Regel, kein Link wird magenta. Mit <code>:is()</code> oder <code>:where()</code> fiele nur
        der ungültige Teil weg.
      </p>,
    );
  } else {
    if (argKey === 'ungueltig') {
      out.push(
        <p key="forgiving">
          <code>aside:unsupported</code> kennt der Browser nicht. <code>{wrap === 'is' ? ':is()' : ':where()'}</code> nimmt aber eine{' '}
          <strong>forgiving selector list</strong>: Nur dieses Argument fällt weg. Die Links in <code>article</code> und{' '}
          <code>section</code> werden weiter getroffen, der in der Randnotiz nicht.
        </p>,
      );
    }
    if (wrap === 'list') {
      out.push(
        <p key="w">
          Jeder Teil der Liste wirkt wie eine eigene Regel mit eigener Spezifität. Für einen Link zählt nur der spezifischste Teil,
          der ihn <em>trifft</em>.{' '}
          {argKey === 'id' && 'Darum hat der Link in der Randnotiz (1, 0, 1), die Links in den Karten nur (0, 1, 1).'}
        </p>,
      );
    } else if (wrap === 'is') {
      out.push(
        <p key="w">
          <code>:is()</code> zählt wie sein <strong>spezifischstes Argument</strong>. Zusammen mit <code>a</code> ergibt das{' '}
          <code>{max ? formatSpec(max) : '–'}</code> für jeden getroffenen Link, egal über welches Argument er passt.{' '}
          {argKey === 'id' && (
            <>
              Auch die Links in <code>.card</code> zählen deshalb wie mit einer ID. Vergleiche mit der Selektorliste.
            </>
          )}
        </p>,
      );
    } else if (wrap === 'where') {
      out.push(
        <p key="w">
          <code>:where()</code> zählt immer <strong>(0, 0, 0)</strong>, auch mit IDs darin. Übrig bleibt nur <code>a</code> mit (0, 0,
          1). Getroffen werden dieselben Links wie mit <code>:is()</code>, aber jede Klasse kann die Regel überschreiben.
        </p>,
      );
    } else if (wrap === 'notAnc') {
      out.push(
        <p key="w">
          <code>{main.selector}</code> heißt: ein Link, der <em>irgendeinen</em> Vorfahren hat, der keines der Argumente trifft.{' '}
          Hier erfüllen das schon <code>main</code>, <code>body</code> und <code>html</code>. Deshalb trifft die Regel{' '}
          {hits} von {LINKS.length} Links. Gemeint war meist <code>{buildSelector('not', ARGS[argKey].args)}</code>.
        </p>,
      );
    } else {
      out.push(
        <p key="w">
          <code>a:not(…)</code> prüft den Link selbst: Er darf keinen der komplexen Selektoren in der Klammer treffen. Komplexe
          Selektoren und Listen in <code>:not()</code> gibt es seit Selectors Level 4. Die Spezifität ist die des spezifischsten
          Arguments plus <code>a</code>: <code>{max ? formatSpec(max) : '–'}</code>.
        </p>,
      );
    }
  }

  if (!rival) {
    out.push(
      <p key="r">
        Schalte die konkurrierende Regel ein. Dann siehst du, ob die Spezifität der Hauptregel reicht, um die spätere Regel zu
        schlagen.
      </p>,
    );
  } else {
    out.push(
      <div key="r" className="iw-result">
        <p>
          Gegen <code>{rival}</code> mit <code>{formatSpec(rivalSpec!)}</code>, die später im CSS steht:
        </p>
        <ul>
          {m.links.map((l, i) => {
            const name = LINKS[i];
            if (l.mainSpec && l.rivalHit) {
              const c = compareSpec(l.mainSpec, rivalSpec!);
              return (
                <li key={name}>
                  {name}: {formatSpec(l.mainSpec)}{' '}
                  {c > 0 ? 'ist höher, magenta gewinnt.' : c === 0 ? 'ist gleich. Bei Gleichstand gewinnt die spätere Regel: blau.' : 'ist niedriger, blau gewinnt.'}
                </li>
              );
            }
            if (l.mainSpec) return <li key={name}>{name}: Nur die Hauptregel trifft, magenta.</li>;
            if (l.rivalHit) return <li key={name}>{name}: Nur die Komponente trifft, blau.</li>;
            return <li key={name}>{name}: Keine Regel trifft, Grundfarbe.</li>;
          })}
        </ul>
      </div>,
    );
  }

  if (m.links.some((l, i) => l.measured !== expected[i])) {
    out.push(
      <p key="mismatch">
        Achtung: Bei mindestens einem Link misst der Browser eine andere Farbe, als der Rechner erwartet. Die Zeile ist in der Tabelle
        markiert.
      </p>,
    );
  }
  return <>{out}</>;
}
