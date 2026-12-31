'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import { Icon } from '@/components/react/Icon';
import { getName, getRole } from '@/lib/a11y';
import '../../../../styles/demos/testing-elemente-bedienen.css';

// Drei Demos zur Lektion „Elemente finden und bedienen“. Rolle und Name werden aus den echten Elementen berechnet.
// Meldungen und Event-Listen stammen (gekürzt) aus einem Lauf mit Vitest 5.1.2, jsdom, Testing Library und user-event.

const note = (text: string) => ({ label: 'Hinweis', content: <p className="tel-note">{text}</p> });

const clean = (text: string) => text.replace(/\s+/g, ' ').trim();

/* ---------- 1. Suche und Variante wählen ---------- */

type QueryId = 'apply' | 'remove' | 'buttons' | 'field' | 'alert' | 'text';
type Variant = 'getBy' | 'queryBy' | 'getAllBy';

interface Query {
  label: string;
  by: 'Role' | 'Text';
  value: string;
  name?: string;
}

const QUERIES: Record<QueryId, Query> = {
  apply: { label: 'Rolle button, Name „Apply“', by: 'Role', value: 'button', name: 'Apply' },
  remove: { label: 'Rolle button, Name „Remove“', by: 'Role', value: 'button', name: 'Remove' },
  buttons: { label: 'Rolle button, ohne Name', by: 'Role', value: 'button' },
  field: { label: 'Rolle textbox, Name „Coupon code“', by: 'Role', value: 'textbox', name: 'Coupon code' },
  alert: { label: 'Rolle alert', by: 'Role', value: 'alert' },
  text: { label: 'Text „Mug“', by: 'Text', value: 'Mug' },
};
const QUERY_OPTIONS = (Object.keys(QUERIES) as QueryId[]).map((value) => ({ value, label: QUERIES[value].label }));

/** Text, der direkt im Element steht, ohne Kinder. So sucht auch getByText. */
const ownText = (el: Element) =>
  clean(
    [...el.childNodes]
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent)
      .join(''),
  );

function findHits(root: Element, { by, value, name }: Query): string[] {
  return [...root.querySelectorAll('[data-el]')]
    .filter((el) => (by === 'Text' ? ownText(el) === value : getRole(el) === value && (!name || clean(getName(el).name) === name)))
    .map((el) => el.getAttribute('data-el')!);
}

function callOf(variant: Variant, { by, value, name }: Query) {
  return name ? `${variant}${by}('${value}', { name: '${name}' })` : `${variant}${by}('${value}')`;
}

function outcome(variant: Variant, query: Query, count: number): { ok: boolean; title: string; message?: string; text: ReactNode } {
  const wanted = query.by === 'Text' ? `the text: ${query.value}` : `the role "${query.value}"${query.name ? ` and name "${query.name}"` : ''}`;
  if (count === 0) {
    if (variant === 'queryBy')
      return { ok: true, title: 'null', text: <>Kein Treffer, kein Fehler. Damit zeigst du, dass etwas fehlt.</> };
    return {
      ok: false,
      title: 'wirft',
      message: `Unable to find an ${query.by === 'Role' ? 'accessible ' : ''}element with ${wanted}`,
      text: <>Kein Treffer, der Test ist rot. Soll das Element fehlen, passt <code>queryBy</code>.</>,
    };
  }
  if (variant === 'getAllBy')
    return {
      ok: true,
      title: `Array mit ${count} ${count === 1 ? 'Element' : 'Elementen'}`,
      text: <>Du bekommst immer ein Array, auch bei einem Treffer. Prüfe damit die Anzahl.</>,
    };
  if (count > 1)
    return {
      ok: false,
      title: 'wirft',
      message: `Found multiple elements with ${wanted}`,
      text: (
        <>
          {count} Treffer sind zu viele. Such genauer oder nimm <code>getAllBy</code>.
        </>
      ),
    };
  return { ok: true, title: 'das Element', text: <>Genau ein Treffer. Damit kann der Test weiterarbeiten.</> };
}

export function TrefferDemo() {
  const page = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<QueryId>('apply');
  const [variant, setVariant] = useState<Variant>('getBy');
  const [hits, setHits] = useState<string[]>(['apply']);
  const query = QUERIES[id];
  const out = outcome(variant, query, hits.length);
  const choose = (next: QueryId) => {
    setId(next);
    if (page.current) setHits(findHits(page.current, QUERIES[next]));
  };
  const mark = (key: string) => ({ 'data-el': key, 'data-hit': hits.includes(key) || undefined });
  return (
    <MiniPlayground
      title="Was findet die Suche?"
      task="Such „Remove“ und wechsle die Variante."
      onReset={() => {
        choose('apply');
        setVariant('getBy');
      }}
      controls={
        <>
          <Select label="Suche nach" value={id} options={QUERY_OPTIONS} onChange={choose} />
          <Segmented
            label="Variante"
            value={variant}
            options={[
              { value: 'getBy', label: 'getBy' },
              { value: 'queryBy', label: 'queryBy' },
              { value: 'getAllBy', label: 'getAllBy' },
            ]}
            onChange={setVariant}
          />
        </>
      }
      result={out.text}
      details={[note('Rolle und Name berechnet diese Seite vereinfacht aus den echten Elementen. Die Meldungen sind aus Testing Library übernommen und gekürzt. findBy verhält sich wie getBy, wartet aber.')]}
    >
      <div ref={page} className="tel-page" lang="en" inert>
        <ul>
          <li {...mark('mug')}>
            Mug{' '}
            <button type="button" {...mark('remove-1')}>
              Remove
            </button>
          </li>
          <li {...mark('poster')}>
            Poster{' '}
            <button type="button" {...mark('remove-2')}>
              Remove
            </button>
          </li>
        </ul>
        <div className="tel-form">
          <label>
            Coupon code <input type="text" {...mark('field')} />
          </label>
          <button type="button" {...mark('apply')}>
            Apply
          </button>
        </div>
      </div>
      <pre className="tel-code">
        <code>{callOf(variant, query)}</code>
      </pre>
      <p className="tel-out" data-ok={out.ok}>
        <Icon name={out.ok ? 'check' : 'cross'} size={14} strokeWidth={3} />
        <span>
          <b>Ergebnis: {out.title}</b>
          {out.message && (
            <span className="tel-msg" lang="en">
              {out.message}
            </span>
          )}
        </span>
      </p>
    </MiniPlayground>
  );
}

/* ---------- 2. Die rote Meldung lesen ---------- */

type BuildId = 'ok' | 'wrap' | 'label' | 'div' | 'name';

const BUILDS: Record<BuildId, { label: string; html: string; text: ReactNode }> = {
  ok: {
    label: 'Nichts',
    html: `<label>Coupon code <input name="code"></label>
<button>Apply</button>`,
    text: <>Beide Suchen treffen: Rolle und Name stehen genau so in der Liste.</>,
  },
  wrap: {
    label: 'Neue Klassen und ein div mehr',
    html: `<label class="field">Coupon code <input name="code"></label>
<div class="end">
  <button class="btn-new">Apply</button>
</div>`,
    text: <>Ein harmloser Umbau. Rollen und Namen sind gleich geblieben, die Tests auch.</>,
  },
  label: {
    label: 'Label wird zum Absatz',
    html: `<p>Coupon code</p> <input name="code">
<button>Apply</button>`,
    text: (
      <>
        <code>textbox</code> ist da, der Name ist leer. Dem Feld fehlt das Label.
      </>
    ),
  },
  div: {
    label: 'Knopf wird zum div',
    html: `<label>Coupon code <input name="code"></label>
<div class="btn">Apply</div>`,
    text: (
      <>
        Die Rolle <code>button</code> fehlt ganz. Das <code>div</code> sieht nur aus wie ein Knopf.
      </>
    ),
  },
  name: {
    label: 'Knopf heißt jetzt „Redeem“',
    html: `<label>Coupon code <input name="code"></label>
<button>Redeem</button>`,
    text: <>Die Rolle ist da, der Name ist neu. War das Absicht, passt du hier den Test an.</>,
  },
};
const BUILD_OPTIONS = (Object.keys(BUILDS) as BuildId[]).map((value) => ({ value, label: BUILDS[value].label }));

interface Found {
  role: string;
  name: string;
}

const SEARCHES = [
  { test: 'finds the coupon field', role: 'textbox', name: 'Coupon code' },
  { test: 'finds the apply button', role: 'button', name: 'Apply' },
];
const START: Found[] = SEARCHES.map(({ role, name }) => ({ role, name }));

const readRoles = (root: Element): Found[] =>
  [...root.querySelectorAll('*')].map((el) => ({ role: getRole(el), name: clean(getName(el).name) })).filter((f) => f.role !== 'generic');

function CouponForm({ build }: { build: BuildId }) {
  const field = <input type="text" />;
  const button =
    build === 'div' ? <div className="tel-btn">Apply</div> : <button type="button">{build === 'name' ? 'Redeem' : 'Apply'}</button>;
  return (
    <>
      {build === 'label' ? (
        <div className="tel-label">
          <p>Coupon code</p> {field}
        </div>
      ) : (
        <label>Coupon code {field}</label>
      )}
      {build === 'wrap' ? <div>{button}</div> : button}
    </>
  );
}

export function MeldungDemo() {
  const form = useRef<HTMLDivElement>(null);
  const [build, setBuild] = useState<BuildId>('ok');
  const [roles, setRoles] = useState<Found[]>(START);
  useEffect(() => {
    if (form.current) setRoles(readRoles(form.current));
  }, [build]);
  const tests: TestCase[] = SEARCHES.map(({ test, role, name }) => {
    const ok = roles.some((f) => f.role === role && f.name === name);
    return {
      name: test,
      status: ok ? 'pass' : 'fail',
      message: ok ? undefined : `Unable to find an accessible element with the role "${role}" and name "${name}"`,
    };
  });
  return (
    <MiniPlayground
      title="Die Meldung lesen"
      task="Bau um. Was merkt der Test davon?"
      onReset={() => setBuild('ok')}
      controls={<Select label="Was hat sich geändert?" value={build} options={BUILD_OPTIONS} onChange={setBuild} />}
      result={BUILDS[build].text}
      details={[
        { label: 'HTML', content: <MiniCode lang="html" code={BUILDS[build].html} label="Das Formular" /> },
        note('Vereinfachtes Modell: Die Testanzeige ist nachgebaut, die Meldungen sind aus Testing Library übernommen und gekürzt. Rollen und Namen berechnet diese Seite aus dem Formular darüber.'),
      ]}
    >
      <div ref={form} className="tel-page tel-form" lang="en" inert>
        <CouponForm build={build} />
      </div>
      <TestReport tests={tests} file="coupon.test.ts" />
      <div className="tel-roles">
        <p>Diese Rollen gibt es im Formular</p>
        <ul>
          {roles.map((f) => (
            <li key={f.role}>
              {f.role}, Name &quot;{f.name}&quot;
            </li>
          ))}
        </ul>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. fireEvent und user-event ---------- */

type ActionId = 'click' | 'disabled' | 'type' | 'locked' | 'submit';

interface Side {
  call: string;
  events: string[];
  /** Was danach gilt */
  after: string;
}

const HOVER = ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'pointermove', 'mousemove'];
const CLICK = [...HOVER, 'pointerdown', 'mousedown', 'focus', 'focusin', 'pointerup', 'mouseup', 'click'];

// Gemessen am Element selbst (beim leeren Pflichtfeld: Knopf, Feld und Formular)
const ACTIONS: Record<ActionId, { label: string; fire: Side; user: Side; text: ReactNode }> = {
  click: {
    label: 'Knopf klicken',
    fire: { call: 'fireEvent.click(button)', events: ['click'], after: 'Der Handler läuft einmal.' },
    user: { call: 'await user.click(button)', events: CLICK, after: 'Der Handler läuft einmal.' },
    text: (
      <>
        Nur <code>user.click</code> bewegt die Maus und setzt den Fokus.
      </>
    ),
  },
  disabled: {
    label: 'Deaktivierten Knopf klicken',
    fire: { call: 'fireEvent.click(button)', events: ['click'], after: 'Der Handler läuft trotzdem.' },
    user: { call: 'await user.click(button)', events: [...HOVER, 'pointerdown', 'pointerup'], after: 'Kein Klick, der Handler läuft nicht.' },
    text: (
      <>
        <code>fireEvent</code> tut hier etwas, das kein Nutzer kann.
      </>
    ),
  },
  type: {
    label: '„A“ in ein Feld tippen',
    fire: { call: 'fireEvent.input(field, …)', events: ['input'], after: 'Im Feld steht „A“.' },
    user: { call: "await user.type(field, 'A')", events: [...CLICK, 'keydown', 'keypress', 'beforeinput', 'input', 'keyup'], after: 'Im Feld steht „A“.' },
    text: (
      <>
        Code, der auf <code>keydown</code> hört, läuft nur mit <code>user.type</code>.
      </>
    ),
  },
  locked: {
    label: '„A“ in ein deaktiviertes Feld tippen',
    fire: { call: 'fireEvent.input(field, …)', events: ['input'], after: 'Im Feld steht „A“.' },
    user: { call: "await user.type(field, 'A')", events: [], after: 'Das Feld bleibt leer.' },
    text: (
      <>
        <code>user.type</code> tippt nichts, wirft aber keinen Fehler.
      </>
    ),
  },
  submit: {
    label: 'Formular mit leerem Pflichtfeld senden',
    fire: { call: 'fireEvent.submit(form)', events: ['submit'], after: 'Der Handler läuft mit leerem Code.' },
    user: { call: 'await user.click(button)', events: [...CLICK, 'invalid'], after: 'Das Feld ist ungültig, kein submit.' },
    text: (
      <>
        <code>fireEvent.submit</code> umgeht die Prüfung des Pflichtfelds.
      </>
    ),
  },
};
const ACTION_OPTIONS = (Object.keys(ACTIONS) as ActionId[]).map((value) => ({ value, label: ACTIONS[value].label }));

function EventBox({ side }: { side: Side }) {
  return (
    <div className="tel-side">
      <code className="tel-call">{side.call}</code>
      <div className="tel-row">
        {side.events.length > 0 ? (
          <ol className="tel-events" aria-label="Events in ihrer Reihenfolge" lang="en">
            {side.events.map((event) => (
              <li key={event}>{event}</li>
            ))}
          </ol>
        ) : (
          <p className="tel-none">Kein Event</p>
        )}
        <p className="tel-after">{side.after}</p>
      </div>
    </div>
  );
}

export function EreignisDemo() {
  const [id, setId] = useState<ActionId>('click');
  const action = ACTIONS[id];
  return (
    <MiniPlayground
      title="Welche Events kommen an?"
      task="Vergleiche die ersten beiden Aktionen."
      onReset={() => setId('click')}
      controls={<Select label="Aktion" value={id} options={ACTION_OPTIONS} onChange={setId} />}
      result={action.text}
      details={[note('Die Listen sind nicht live. Sie stammen aus einem echten Lauf mit user-event 14.6 in jsdom. Beim Formular sind die Events von Knopf, Feld und Formular gezeigt, ohne das Überfahren des Formulars.')]}
    >
      <div className="tel-sides">
        <EventBox side={action.fire} />
        <EventBox side={action.user} />
      </div>
    </MiniPlayground>
  );
}
