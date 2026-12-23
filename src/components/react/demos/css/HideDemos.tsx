'use client';

import { useCallback, useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground, type Fact } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „verstecken“. Platz, Sichtbarkeit und Klick misst der Browser in der Vorschau.
// Ob Tab den Button erreicht, ist abgeleitet. Den Accessibility Tree kann eine Webseite nicht auslesen.

const LOOK = `.row{display:flex;font-size:15px;line-height:1.4}
.row>*{padding:12px}
.a{background:#bfe0ff}.b{background:#fde7c8}.c{background:#c8efdc}
button{font:inherit;padding:4px 10px;border:1px solid #5b4a63;border-radius:6px;background:#fff;color:#1e1226}`;

/** Hat das Element eine Box, ist es nicht visibility: hidden und kein Vorfahre ganz durchsichtig? */
function isVisible(el: Element, win: Window): boolean {
  if (el.getClientRects().length === 0 || win.getComputedStyle(el).visibility !== 'visible') return false;
  for (let n: Element | null = el; n; n = n.parentElement) if (win.getComputedStyle(n).opacity === '0') return false;
  return true;
}

/** Trifft ein Klick in die Mitte des Buttons auch den Button? */
function isHit(btn: Element, doc: Document): boolean {
  if (btn.getClientRects().length === 0) return false;
  const r = btn.getBoundingClientRect();
  const hit = doc.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return !!hit && btn.contains(hit);
}

/** Näherung für „per Tab erreichbar“: gerendert, visibility: visible und nicht inert */
function isTabbable(btn: Element, win: Window): boolean {
  return btn.getClientRects().length > 0 && win.getComputedStyle(btn).visibility === 'visible' && !btn.closest('[inert]');
}

const yesNo = (v: boolean | undefined) => (v === undefined ? '…' : v ? 'ja' : 'nein');
const tone = (v: boolean | undefined): Fact['tone'] => (v === undefined ? undefined : v ? 'good' : 'bad');
const fact = (label: string, v: boolean | undefined): Fact => ({ label, value: yesNo(v), tone: tone(v) });

function Origin({ measured }: { measured: string }) {
  return (
    <p>
      {measured} misst dein Browser in der Vorschau. Ob <kbd>Tab</kbd> den Button erreicht, ist daraus abgeleitet. Den Accessibility
      Tree kann eine Webseite nicht auslesen. „Wird vorgelesen“ folgt deshalb der Tabelle in der Lektion.
    </p>
  );
}

/* ---------- 1. Drei Techniken ---------- */

type Tech = 'nichts' | 'none' | 'visibility' | 'opacity';
const TECH_OPTIONS = [
  { value: 'nichts' as const, label: 'nichts (sichtbar)' },
  { value: 'none' as const, label: 'display: none' },
  { value: 'visibility' as const, label: 'visibility: hidden' },
  { value: 'opacity' as const, label: 'opacity: 0' },
];
const TECH_RESULT: Record<Tech, string> = {
  nichts: 'B ist für alle da. Versteck es jetzt.',
  none: 'B hat keine Box mehr. C rückt an A heran.',
  visibility: 'Die Lücke bleibt. Ein Klick geht durch B hindurch.',
  opacity: 'B ist nur durchsichtig. Der Button darin fängt weiter Klicks ab.',
};

export function HideTechniqueDemo() {
  const [tech, setTech] = useState<Tech>('nichts');
  const [m, setM] = useState<{ space: number; hit: boolean; tab: boolean } | null>(null);
  const decl = tech === 'nichts' ? '/* nichts gesetzt */' : `${TECH_OPTIONS.find((o) => o.value === tech)?.label};`;
  const css = `.b {
  ${decl}
}`;
  const html = `<div class="row">
  <div class="a">A</div>
  <div class="b">B <button type="button">Kaufen</button></div>
  <div class="c">C</div>
</div>`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const a = doc.querySelector('.a');
    const c = doc.querySelector('.c');
    const btn = doc.querySelector('button');
    if (!win || !a || !c || !btn) return;
    // Zwischen A und C steht nur B. Der Abstand ist also genau der Platz von B.
    const space = c.getBoundingClientRect().left - a.getBoundingClientRect().right;
    setM({ space: Math.round(space), hit: isHit(btn, doc), tab: isTabbable(btn, win) });
  }, []);

  return (
    <MiniPlayground
      title="Drei Techniken im Vergleich"
      task="Versteck B. Wann rückt C nach, und wann trifft ein Klick noch den Button?"
      onReset={() => setTech('nichts')}
      controls={<Select label="B verstecken mit" value={tech} options={TECH_OPTIONS} onChange={setTech} />}
      result={TECH_RESULT[tech]}
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
        { label: 'Woher die Werte kommen', content: <Origin measured="Platz und Klick" /> },
      ]}
    >
      <LivePreview title="Vorschau: A, B und C nebeneinander" html={html} css={`${LOOK}\n${css}`} minHeight={86} onRender={onRender} />
      <Facts
        items={[
          { label: 'Platz von B', value: m ? `${m.space} px` : '…' },
          fact('Klick trifft den Button', m?.hit),
          fact('Tab erreicht den Button', m?.tab),
          fact('Wird vorgelesen', tech === 'nichts' || tech === 'opacity'),
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Kind wieder sichtbar machen ---------- */

type Parent = 'visibility' | 'none' | 'opacity';
const PARENT_OPTIONS = [
  { value: 'visibility' as const, label: 'visibility: hidden' },
  { value: 'none' as const, label: 'display: none' },
  { value: 'opacity' as const, label: 'opacity: 0' },
];
const CHILD_DECL: Record<Parent, string> = {
  visibility: 'visibility: visible',
  none: 'display: block',
  opacity: 'opacity: 1',
};
const CHILD_RESULT: Record<Parent, { off: string; on: string }> = {
  visibility: {
    off: 'Der Button erbt hidden von der Toolbar. Gib ihm jetzt einen eigenen Wert.',
    on: 'Der eigene Wert ersetzt den geerbten. Der Button ist wieder da, mitten in der unsichtbaren Toolbar.',
  },
  none: {
    off: 'Die Toolbar hat keine Box, also auch der Button nicht.',
    on: 'Das hilft nicht. Unter display: none bekommt kein Nachfahre eine Box.',
  },
  opacity: {
    off: 'Die Toolbar ist als Ganzes durchsichtig, samt Button.',
    on: 'Das hilft nicht. Der Browser macht die ganze Gruppe durchsichtig.',
  },
};

export function HideChildDemo() {
  const [parent, setParent] = useState<Parent>('visibility');
  const [child, setChild] = useState(false);
  const [visible, setVisible] = useState<boolean>();
  const css = `.toolbar {
  ${PARENT_OPTIONS.find((o) => o.value === parent)?.label};
}${child ? `\n\n.toolbar .save {\n  ${CHILD_DECL[parent]};\n}` : ''}`;
  const html = `<div class="toolbar row a">
  <button>Fett</button>
  <button class="save">Speichern</button>
</div>
<p>Text unter der Toolbar</p>`;

  const onRender = useCallback((doc: Document) => {
    const save = doc.querySelector('.save');
    if (save && doc.defaultView) setVisible(isVisible(save, doc.defaultView));
  }, []);

  return (
    <MiniPlayground
      title="Kommt der Button zurück?"
      task="Die Toolbar ist versteckt. Bei welcher Technik kannst du „Speichern“ zurückholen?"
      onReset={() => {
        setParent('visibility');
        setChild(false);
      }}
      controls={
        <>
          <Select label="Toolbar verstecken mit" value={parent} options={PARENT_OPTIONS} onChange={setParent} />
          <Toggle label={`.save { ${CHILD_DECL[parent]} }`} checked={child} onChange={setChild} />
        </>
      }
      result={CHILD_RESULT[parent][child ? 'on' : 'off']}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode
                lang="html"
                code={`<div class="toolbar">
  <button>Fett</button>
  <button class="save">Speichern</button>
</div>
<p>Text unter der Toolbar</p>`}
              />
            </>
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: versteckte Toolbar mit Button Speichern"
        html={html}
        css={`${LOOK}\n.toolbar{gap:8px}\n.toolbar>button{padding:4px 10px}\np{margin:10px 0 0}\n${css}`}
        minHeight={130}
        onRender={onRender}
      />
      <Facts items={[fact('„Speichern“ ist zu sehen (gemessen)', visible)]} />
    </MiniPlayground>
  );
}

/* ---------- 3. hidden, aria-hidden, inert ---------- */

type Attr = 'hidden' | 'aria-hidden' | 'inert';
const ATTR_OPTIONS = [
  { value: 'aria-hidden' as const, label: 'aria-hidden' },
  { value: 'inert' as const, label: 'inert' },
  { value: 'hidden' as const, label: 'hidden' },
];
const ATTR_RESULT: Record<Attr, string> = {
  hidden: 'Der Bereich ist für alle weg. Der Browser setzt display: none.',
  'aria-hidden': 'Für Maus und Tastatur ist alles wie vorher. Der Fokus landet aber auf einem Button, den der Screenreader nicht kennt.',
  inert: 'Der Bereich ist zu sehen, aber gesperrt. Das sieht man ihm nicht an.',
};

export function HideAttributeDemo() {
  const [attr, setAttr] = useState<Attr>('aria-hidden');
  const [m, setM] = useState<{ visible: boolean; hit: boolean; tab: boolean } | null>(null);
  const html = `<div class="b" ${attr === 'aria-hidden' ? 'aria-hidden="true"' : attr}>
  <button type="button">Kaufen</button>
</div>`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const btn = doc.querySelector('button');
    if (win && btn) setM({ visible: isVisible(btn, win), hit: isHit(btn, doc), tab: isTabbable(btn, win) });
  }, []);

  return (
    <MiniPlayground
      title="Was sperrt welches Attribut?"
      task="Wechsle das Attribut. Klick auch selbst auf „Kaufen“ oder nimm die Tab-Taste."
      onReset={() => setAttr('aria-hidden')}
      controls={<Segmented label="Attribut am Bereich" value={attr} options={ATTR_OPTIONS} onChange={setAttr} />}
      result={ATTR_RESULT[attr]}
      details={[
        { label: 'Code', content: <MiniCode lang="html" code={html} /> },
        { label: 'Woher die Werte kommen', content: <Origin measured="Sichtbarkeit und Klick" /> },
      ]}
    >
      <LivePreview title="Vorschau: Bereich mit Button Kaufen" html={html} css={`${LOOK}\n.b{padding:12px}`} minHeight={90} onRender={onRender} />
      <Facts
        items={[
          fact('Ist zu sehen', m?.visible),
          fact('Klick trifft den Button', m?.hit),
          fact('Tab erreicht den Button', m?.tab),
          fact('Wird vorgelesen', false),
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. hidden gegen eigenes display ---------- */

export function HiddenBugDemo() {
  const [flex, setFlex] = useState(false);
  const [guard, setGuard] = useState(false);
  const [display, setDisplay] = useState<string | null>(null);
  const rules = [
    ...(flex ? ['.panel {\n  display: flex;\n}'] : []),
    ...(guard ? ['[hidden] {\n  display: none !important;\n}'] : []),
  ];
  const css = rules.join('\n\n') || '/* noch keine eigene Regel */';
  const html = `<div class="panel" hidden>Panel mit hidden</div>
<p>Text unter dem Panel</p>`;

  const onRender = useCallback((doc: Document) => {
    const panel = doc.querySelector('.panel');
    if (panel && doc.defaultView) setDisplay(doc.defaultView.getComputedStyle(panel).display);
  }, []);

  let result = 'hidden wirkt: Der Browser setzt display: none. Gib dem Panel jetzt ein eigenes display.';
  if (flex && guard) result = 'Die Zeile mit !important gewinnt. hidden versteckt das Panel wieder.';
  else if (flex) result = 'Das Panel ist trotz hidden zu sehen. Deine Regel schlägt die Regel des Browsers.';
  else if (guard) result = 'hidden wirkt auch ohne diese Zeile. Sie schützt dich vor eigenen display-Regeln.';

  return (
    <MiniPlayground
      title="Trotz hidden zu sehen"
      task="Schalte zuerst das Flex-Layout ein und dann den Schutz."
      onReset={() => {
        setFlex(false);
        setGuard(false);
      }}
      controls={
        <>
          <Toggle label=".panel { display: flex }" checked={flex} onChange={setFlex} />
          <Toggle label="[hidden] { display: none !important }" checked={guard} onChange={setGuard} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode lang="html" code={html} />
            </>
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: Panel mit dem Attribut hidden"
        html={html}
        css={`.panel{margin-bottom:10px;padding:10px;background:#fde7c8}\np{margin:0}\n${css}`}
        minHeight={112}
        onRender={onRender}
      />
      <Facts items={[{ label: 'Berechnetes display des Panels', value: display ?? '…' }]} />
    </MiniPlayground>
  );
}
