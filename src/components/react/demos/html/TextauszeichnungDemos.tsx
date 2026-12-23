'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/textauszeichnung.css';

// Vier kleine Demos zur Lektion „Textauszeichnung“. Alle Stilwerte sind in der Vorschau gemessen.
// Rollen (HTML-AAM) und Screenreader-Ergebnisse (Steve Faulkner, 2023) stammen aus Tabellen, nicht aus dem Browser.

/* ---------- 1. Welches Element passt? ---------- */

type Tag = 'strong' | 'em' | 'b' | 'i' | 'mark' | 's' | 'del' | 'small' | 'span';

const TAG_OPTIONS: { value: Tag; label: string }[] = [
  { value: 'strong', label: '<strong>' },
  { value: 'em', label: '<em>' },
  { value: 'b', label: '<b>' },
  { value: 'i', label: '<i>' },
  { value: 'mark', label: '<mark>' },
  { value: 's', label: '<s>' },
  { value: 'del', label: '<del>' },
  { value: 'small', label: '<small>' },
  { value: 'span', label: '<span class="fett">' },
];

/** Was das Element sagt, passend zur Tabelle in der Lektion */
const MEANING: Record<Tag, string> = {
  strong: 'Das ist wichtig, ernst oder dringend.',
  em: 'Dieses Wort ist betont.',
  b: 'Das soll auffallen, mehr nicht.',
  i: 'Das ist eine andere Stimme.',
  mark: 'Das ist gerade relevant.',
  s: 'Das gilt nicht mehr.',
  del: 'Das wurde aus dem Text entfernt.',
  small: 'Das ist Kleingedrucktes.',
  span: 'Nichts. Das Fett kommt nur aus der CSS-Klasse.',
};

interface Scenario {
  id: string;
  label: string;
  intent: string;
  pre: string;
  key: string;
  post: string;
  lang?: string;
  best: Tag;
  why: string;
  wrong?: Partial<Record<Tag, string>>;
}

const SCENARIOS: Scenario[] = [
  {
    id: 'warn',
    label: 'Warnung vor Datenverlust',
    intent: 'Das ist wichtig.',
    pre: '',
    key: 'Achtung:',
    post: ' Das Update löscht alle Entwürfe.',
    best: 'strong',
    why: 'Eine Warnung ist wichtig und dringend.',
    wrong: {
      b: 'Sieht aus wie strong, sagt aber gerade nicht, dass es wichtig ist.',
      em: 'em verschiebt den Sinn des Satzes. Der soll gleich bleiben.',
      mark: 'mark heißt relevant, nicht wichtig.',
    },
  },
  {
    id: 'stress',
    label: 'Betonung beim Sprechen',
    intent: 'Heute, nicht morgen.',
    pre: 'Ich habe gesagt, du sollst ',
    key: 'heute',
    post: ' deployen.',
    best: 'em',
    why: 'Betonst du ein anderes Wort, sagt der Satz etwas anderes.',
    wrong: {
      i: 'Sieht aus wie em, ist aber eine andere Stimme und keine Betonung.',
      strong: 'strong macht wichtig, lässt den Sinn aber gleich. Gemeint ist die Betonung.',
    },
  },
  {
    id: 'search',
    label: 'Treffer einer Suche nach „Grid“',
    intent: 'Danach hat jemand gesucht.',
    pre: 'Mit CSS ',
    key: 'Grid',
    post: ' baust du zweidimensionale Layouts.',
    best: 'mark',
    why: 'Das Wort ist nur für diese Suche relevant.',
    wrong: {
      strong: 'Der Treffer ist nicht wichtiger als der Rest, nur relevant für die Suche.',
      b: 'Ginge zur Not. Für Suchtreffer gibt es aber ein genaueres Element.',
    },
  },
  {
    id: 'foreign',
    label: 'Fremdsprachige Wendung',
    intent: 'Abgesetzt, nicht betont.',
    pre: 'Die Entscheidung war ein ',
    key: 'fait accompli',
    post: '.',
    lang: 'fr',
    best: 'i',
    why: 'Eine andere Sprache ist eine andere Stimme. Dazu gehört lang="fr".',
    wrong: {
      em: 'Sieht aus wie i, wäre aber eine Betonung. Die Wendung ist nur abgesetzt.',
      span: 'Mit lang nicht falsch, wenn du gar nichts hervorheben willst. Zum Absetzen passt i.',
    },
  },
  {
    id: 'product',
    label: 'Produktname in einem Test',
    intent: 'Der Name soll auffallen.',
    pre: 'Im Test: Die ',
    key: 'Tastatur K7',
    post: ' tippt leise.',
    best: 'b',
    why: 'Der Name fällt auf, ohne wichtiger zu werden.',
    wrong: {
      strong: 'Sieht aus wie b, sagt aber: wichtiger als der Rest.',
      span: 'Geht, wenn es nur um die Optik geht. Mit b steht die Hervorhebung auch im HTML.',
    },
  },
  {
    id: 'price',
    label: 'Alter Preis',
    intent: 'Der alte Preis gilt nicht mehr.',
    pre: 'Sonderangebot: ',
    key: '49 €',
    post: ' jetzt 39 €.',
    best: 's',
    why: 'Die Information gilt nicht mehr.',
    wrong: { del: 'Sieht aus wie s, hält aber eine Änderung am Text fest. Der Preis gilt nur nicht mehr.' },
  },
  {
    id: 'edit',
    label: 'Korrektur im Text',
    intent: 'Der Raum wurde korrigiert.',
    pre: 'Treffen in ',
    key: 'Raum 3',
    post: ' <ins>Raum 5</ins>.',
    best: 'del',
    why: 'Eine Änderung am Text: del für das Alte, ins für das Neue.',
    wrong: { s: 'Sieht aus wie del, heißt aber nur: gilt nicht mehr. Zu ins gehört del.' },
  },
  {
    id: 'smallprint',
    label: 'Kleingedrucktes',
    intent: 'Ein rechtlicher Hinweis am Rand.',
    pre: 'Nur 39 € im Monat. ',
    key: 'Mindestlaufzeit 24 Monate.',
    post: '',
    best: 'small',
    why: 'Eine Randbemerkung. Unwichtig wird sie dadurch nicht.',
  },
];

const FETT = '.fett { font-weight: 700; }';
const WAHL_CSS = `body { padding: 12px 14px; font-size: 17px; }
p { margin: 0; }
${FETT}`;

export function TextauszeichnungWahlDemo() {
  const [id, setId] = useState('warn');
  const [tag, setTag] = useState<Tag>('b');
  const sc = SCENARIOS.find((x) => x.id === id) ?? SCENARIOS[0];
  const attrs = `${tag === 'span' ? ' class="fett"' : ''}${sc.lang ? ` lang="${sc.lang}"` : ''}`;
  const html = `<p>${sc.pre}<${tag}${attrs}>${sc.key}</${tag}>${sc.post}</p>`;
  const fits = tag === sc.best;

  return (
    <MiniPlayground
      title="Welches Element passt?"
      task="Finde zu jedem Satz das Element, das sagt, was gemeint ist."
      onReset={() => {
        setId('warn');
        setTag('b');
      }}
      controls={
        <>
          <Select label="Satz" value={id} options={SCENARIOS.map((x) => ({ value: x.id, label: x.label }))} onChange={setId} />
          <Select label="Element" value={tag} options={TAG_OPTIONS} onChange={setTag} />
        </>
      }
      result={
        <>
          <strong className={fits ? 'ta-good' : 'ta-bad'}>{fits ? 'Passt.' : 'Passt nicht.'}</strong>{' '}
          {fits ? sc.why : (sc.wrong?.[tag] ?? 'Das Element sagt etwas anderes, als gemeint ist.')}
        </>
      }
      details={[
        {
          label: 'Lösung',
          content: (
            <p>
              <code>{`<${sc.best}>`}</code> {sc.why}
            </p>
          ),
        },
        { label: 'Code', content: <MiniCode lang="html" code={html} /> },
      ]}
    >
      <LivePreview title="Vorschau: Satz mit Hervorhebung" html={html} css={WAHL_CSS} minHeight={76} />
      <Facts
        items={[
          { label: 'Gemeint', value: sc.intent },
          { label: 'Das Element sagt', value: MEANING[tag] },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. bolder rechnet relativ ---------- */

type NestTag = 'strong' | 'b' | 'em' | 'span';
const NEST_OPTIONS = [
  { value: 'strong' as const, label: 'strong' },
  { value: 'b' as const, label: 'b' },
  { value: 'em' as const, label: 'em' },
  { value: 'span' as const, label: '.fett' },
];
type Around = 'p' | 'h2';
const AROUND_OPTIONS = [
  { value: 'p' as const, label: 'Absatz' },
  { value: 'h2' as const, label: 'Überschrift' },
];

const NEST_CSS = `body { padding: 12px 14px; }
p, h2 { margin: 0; font-size: 19px; }
${FETT}`;

interface Look {
  weight: string;
  style: string;
}

export function TextauszeichnungBolderDemo() {
  const [tag, setTag] = useState<NestTag>('strong');
  const [around, setAround] = useState<Around>('p');
  const [m, setM] = useState<Look[] | null>(null);
  const open = tag === 'span' ? '<span class="fett">' : `<${tag}>`;
  const html = `<${around}>
  Umgebung
  ${open}außen
    ${open}innen</${tag}>
  </${tag}>
</${around}>`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const base = doc.body.firstElementChild;
    const outer = base?.firstElementChild;
    const inner = outer?.firstElementChild;
    if (!win || !base || !outer || !inner) return;
    setM(
      [base, outer, inner].map((el) => {
        const cs = win.getComputedStyle(el);
        return { weight: cs.fontWeight, style: cs.fontStyle };
      }),
    );
  }, []);

  const value = (i: number) => (m ? (tag === 'em' ? `${m[i].weight}, ${m[i].style === 'italic' ? 'kursiv' : 'nicht kursiv'}` : m[i].weight) : '…');

  let result: ReactNode;
  if (tag === 'em') result = 'Außen und innen sehen gleich aus. Innen ist die Betonung trotzdem stärker.';
  else if (tag === 'span')
    result = (
      <>
        Die Klasse setzt fest <code>700</code>. Eine feste Zahl steigert sich nicht.
      </>
    );
  else if (around === 'h2')
    result = (
      <>
        Die Überschrift ist schon fett. <code>bolder</code> landet sofort bei 900, dicker wird es nicht.
      </>
    );
  else
    result =
      tag === 'strong' ? (
        <>
          <code>bolder</code> legt jedes Mal nach. Innen ist es auch wirklich wichtiger.
        </>
      ) : (
        <>
          Innen wird auch <code>b</code> dicker. Bedeuten tut das nichts.
        </>
      );

  return (
    <MiniPlayground
      title="Dicker als dick"
      task="Das Element steckt in sich selbst. Sag vorher, wie dick „innen“ wird."
      onReset={() => {
        setTag('strong');
        setAround('p');
      }}
      controls={
        <>
          <Segmented label="Element" value={tag} options={NEST_OPTIONS} onChange={setTag} />
          <Segmented label="Umgebung" value={around} options={AROUND_OPTIONS} onChange={setAround} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="html" code={html} />
              {tag === 'span' && <MiniCode lang="css" code={FETT} />}
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: verschachteltes Element" html={html} css={NEST_CSS} minHeight={54} onRender={onRender} />
      <Facts
        items={[
          { label: 'Umgebung (gemessen)', value: value(0) },
          { label: 'außen', value: value(1) },
          { label: 'innen', value: value(2) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. CSS-Reset ---------- */

// Auszug aus „Reset CSS“ v2.0 von Eric Meyer (Public Domain), nur Textelemente
const RESET_CSS = `strong, em, small, code, mark, del {
  margin: 0;
  padding: 0;
  border: 0;
  font-size: 100%;
  font: inherit;
  vertical-align: baseline;
}`;
const RESTORE_CSS = `strong, b { font-weight: bolder; }
em, i { font-style: italic; }`;
const RESET_TAGS = ['strong', 'em', 'small', 'code', 'mark', 'del'];
const RESET_HTML = `<ul>\n${RESET_TAGS.map((t) => `  <li><${t}>${t}</${t}></li>`).join('\n')}\n</ul>`;
const LIST_CSS = `body { padding: 12px 14px; }
ul { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 0; padding: 0; list-style: none; font-size: 18px; }`;
const LOOK_PROPS = ['font-weight', 'font-style', 'font-size', 'font-family', 'text-decoration-line', 'background-color', 'color'];

export function TextauszeichnungResetDemo() {
  const [reset, setReset] = useState(false);
  const [restore, setRestore] = useState(false);
  const [visible, setVisible] = useState<string[] | null>(null);
  const css = [LIST_CSS, reset && RESET_CSS, restore && RESTORE_CSS].filter(Boolean).join('\n\n');

  // Gemessen: Unterscheidet sich das Element in mindestens einer Eigenschaft vom Text drumherum?
  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    if (!win) return;
    setVisible(
      Array.from(doc.querySelectorAll('li > *'))
        .filter((el) => {
          const a = win.getComputedStyle(el);
          const b = win.getComputedStyle(el.parentElement!);
          return LOOK_PROPS.some((p) => a.getPropertyValue(p) !== b.getPropertyValue(p));
        })
        .map((el) => el.localName),
    );
  }, []);
  const plain = visible ? RESET_TAGS.filter((t) => !visible.includes(t)) : [];

  return (
    <MiniPlayground
      title="Was der CSS-Reset wegnimmt"
      task="Schalte den Reset ein. Welche Elemente erkennst du noch?"
      onReset={() => {
        setReset(false);
        setRestore(false);
      }}
      controls={
        <>
          <Toggle label="CSS-Reset mit font: inherit" checked={reset} onChange={setReset} />
          <Toggle label="Fett und kursiv zurückholen" checked={restore} onChange={setRestore} />
        </>
      }
      result={
        !reset ? (
          restore ? (
            'Ohne Reset ändern diese Regeln nichts. Der Browser bringt sie schon mit.'
          ) : (
            'Jedes Element hat das Aussehen, das der Browser mitbringt.'
          )
        ) : restore ? (
          <>
            <code>strong</code> und <code>em</code> sind wieder zu sehen. <code>small</code> und <code>code</code> brauchen eigene Regeln.
          </>
        ) : (
          <>
            Übrig bleiben Gelb und Strich, denn sie gehören nicht zu <code>font</code>. Die Bedeutung aller Elemente bleibt.
          </>
        )
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={RESET_CSS} label="Reset (Auszug, Eric Meyer)" />
              <MiniCode lang="css" code={RESTORE_CSS} label="Zurückholen" />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: sechs Elemente" html={RESET_HTML} css={css} minHeight={88} onRender={onRender} />
      <Facts
        items={[
          { label: 'Sieht anders aus als Text', value: visible ? visible.join(', ') || 'keins' : '…' },
          { label: 'Sieht aus wie Text', value: visible ? plain.join(', ') || 'keins' : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Bildschirm und Accessibility Tree ---------- */

type Pair = 'strong' | 'em' | 's';
const PAIR_OPTIONS = [
  { value: 'strong' as const, label: 'strong, b' },
  { value: 'em' as const, label: 'em, i' },
  { value: 's' as const, label: 's, del' },
];
const PAIRS: Record<Pair, { tags: [string, string]; prop: string; result: ReactNode }> = {
  strong: {
    tags: ['strong', 'b'],
    prop: 'font-weight',
    result: 'Gleich fett, andere Rolle. Im Test von 2023 sagte trotzdem kein Screenreader eins davon an.',
  },
  em: {
    tags: ['em', 'i'],
    prop: 'font-style',
    result: 'Gleich kursiv, andere Rolle. Im Test von 2023 sagte trotzdem kein Screenreader eins davon an.',
  },
  s: {
    tags: ['s', 'del'],
    prop: 'text-decoration-line',
    result: 'Gleicher Strich, sogar dieselbe Rolle. Den Unterschied sagt nur das Element im HTML.',
  },
};
const ROLE: Record<string, string> = { strong: 'strong', b: 'generic', em: 'emphasis', i: 'generic', s: 'deletion', del: 'deletion' };
const SPOKEN: Record<string, string> = { strong: 'niemand', b: 'niemand', em: 'niemand', i: 'niemand', s: 'nur NVDA', del: 'JAWS, NVDA' };

export function TextauszeichnungRolleDemo() {
  const [pair, setPair] = useState<Pair>('strong');
  const [m, setM] = useState<string[]>([]);
  const { tags, prop, result } = PAIRS[pair];
  const html = tags.map((t) => `<p><${t}>Achtung</${t}></p>`).join('\n');
  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      if (win) setM(Array.from(doc.querySelectorAll('p > *'), (el) => win.getComputedStyle(el).getPropertyValue(prop)));
    },
    [prop],
  );

  return (
    <MiniPlayground
      title="Gleiches Aussehen, gleiche Rolle?"
      task="Vergleiche je zwei Elemente: Aussehen, Rolle und Ansage."
      onReset={() => setPair('strong')}
      controls={<Segmented label="Paar" value={pair} options={PAIR_OPTIONS} onChange={setPair} />}
      result={result}
      details={[
        {
          label: 'Woher die Werte kommen',
          content: (
            <p>
              Das Aussehen ist in der Vorschau gemessen. Die Rollen stehen in HTML-AAM, die Ansagen im Test von 2023 mit
              Standardeinstellungen. Dein
              Screenreader kann sich heute anders verhalten.
            </p>
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: zwei Elemente nebeneinander"
        html={html}
        css={'body { display: grid; grid-template-columns: 1fr 1fr; padding: 12px 14px; font-size: 18px; }\np { margin: 0; }'}
        minHeight={52}
        onRender={onRender}
      />
      <table className="ta-table">
        <thead>
          <tr>
            <td />
            {tags.map((t) => (
              <th key={t} scope="col">
                <code>{t}</code>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Aussehen</th>
            {tags.map((t, i) => (
              <td key={t}>{m[i] ?? '…'}</td>
            ))}
          </tr>
          <tr>
            <th scope="row">Rolle</th>
            {tags.map((t) => (
              <td key={t}>{ROLE[t]}</td>
            ))}
          </tr>
          <tr>
            <th scope="row">Sagt es an</th>
            {tags.map((t) => (
              <td key={t}>{SPOKEN[t]}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </MiniPlayground>
  );
}
