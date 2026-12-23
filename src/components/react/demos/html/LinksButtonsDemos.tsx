'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { getRole } from '@/lib/a11y';
import '../../../../styles/demos/links-buttons.css';

// Drei kleine Demos zur Lektion „Links und Buttons“. Im iframe läuft kein Skript (LivePreview). Die Lern-Seite
// hängt eigene Listener an sein Dokument und misst von außen.
// Wichtig: Die Sandbox verhindert NICHT, dass das iframe sich selbst navigiert. Deshalb ruft die Lern-Seite bei
// Klicks auf a[href] preventDefault() auf.

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Realm-Grenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type El = any;

const guarded = new WeakSet<Document>();

/** Hält Navigation und Absenden in der Vorschau auf. Mehrfacher Aufruf schadet nicht. */
function guardDocument(doc: Document) {
  if (guarded.has(doc)) return;
  guarded.add(doc);
  doc.addEventListener('click', (e) => (e.target as El)?.closest?.('a[href]') && e.preventDefault(), true);
  doc.addEventListener('submit', (e) => e.preventDefault(), true);
}

interface Probe {
  focus: boolean;
  click: boolean;
  tabIndex: number;
  hasHref: boolean;
  role: string;
}

/** Misst das Element #el: echter Fokus-Versuch und echtes click(). Danach liegt der Fokus wieder dort, wo er war. */
function probeElement(doc: Document): Probe | null {
  const el: El = doc.getElementById('el');
  if (!el) return null;
  const frame = doc.defaultView?.frameElement as HTMLElement | null;
  const outerPrev = document.activeElement as HTMLElement | null;
  const innerPrev = doc.activeElement as El;
  el.focus({ preventScroll: true });
  const focus = doc.activeElement === el;
  let clicks = 0;
  const count = () => clicks++;
  doc.addEventListener('click', count, true);
  el.click();
  doc.removeEventListener('click', count, true);
  if (innerPrev !== el) el.blur();
  if (outerPrev && outerPrev !== document.body && outerPrev !== frame) outerPrev.focus({ preventScroll: true });
  else if (outerPrev !== frame) frame?.blur();
  return { focus, click: clicks > 0, tabIndex: el.tabIndex, hasHref: el.matches(':any-link'), role: getRole(el) };
}

const yesNo = (b: boolean | undefined) => (b === undefined ? '…' : b ? 'ja' : 'nein');

const LOOK = `#el {
  all: unset;
  display: inline-block;
  padding: 8px 18px;
  border-radius: 8px;
  color: #fff;
  background: #5b2a86;
  cursor: pointer;
}

#el:focus-visible {
  outline: 3px solid #c21366;
  outline-offset: 2px;
}`;

/** Ids gehören zur Messung, nicht zum gezeigten Code */
const shown = (html: string) => html.replace(' id="el"', '');

/* ---------- 1. Fokus und Tasten ---------- */

type Key = 'Enter' | ' ';
type KeyId = 'a' | 'button' | 'div' | 'role';

interface KeyItem {
  html: string;
  /** Übliches Verhalten. null: per Tab nicht erreichbar */
  keys: Record<Key, boolean> | null;
  result: ReactNode;
}

const KEY_OPTIONS = [
  { value: 'div' as const, label: '<div>' },
  { value: 'role' as const, label: '<div role="button" tabindex="0">' },
  { value: 'button' as const, label: '<button type="button">' },
  { value: 'a' as const, label: '<a href="/hilfe">' },
];

const KEY_ITEMS: Record<KeyId, KeyItem> = {
  div: {
    html: '<div id="el">Hilfe</div>',
    keys: null,
    result: 'Mit der Maus klappt ein Klick-Handler. Per Tab kommst du gar nicht erst hin.',
  },
  role: {
    html: '<div id="el" role="button" tabindex="0">Hilfe</div>',
    keys: { Enter: false, ' ': false },
    result: (
      <>
        Rolle und Fokus stimmen. Die Tasten tun trotzdem nichts, denn <code>role</code> ändert nie das Verhalten.
      </>
    ),
  },
  button: {
    html: '<button id="el" type="button">Hilfe</button>',
    keys: { Enter: true, ' ': true },
    result: (
      <>
        Beide Tasten lösen ein <code>click</code> aus. Du brauchst keinen Tastatur-Handler.
      </>
    ),
  },
  a: {
    html: '<a id="el" href="/hilfe">Hilfe</a>',
    keys: { Enter: true, ' ': false },
    result: 'Enter öffnet den Link, die Leertaste nicht. Die Demo hält das Öffnen auf.',
  },
};

const keyName = (k: Key) => (k === 'Enter' ? 'Enter' : 'Leertaste');

export function LinkButtonKeysDemo() {
  const [id, setId] = useState<KeyId>('div');
  const [probe, setProbe] = useState<Probe | null>(null);
  const [keys, setKeys] = useState<Partial<Record<Key, boolean>>>({});
  const [seq, setSeq] = useState<string[]>([]);
  const hooked = useRef(new WeakSet<Document>());
  /** Laufende Tastenprobe: Taste gedrückt, wartet auf keyup */
  const pending = useRef<{ key: Key; el: El; seq: string[]; clicked: boolean } | null>(null);
  const item = KEY_ITEMS[id];

  const onRender = useCallback((doc: Document) => {
    guardDocument(doc);
    if (!hooked.current.has(doc)) {
      hooked.current.add(doc);
      doc.addEventListener(
        'keydown',
        (e) => {
          const el: El = (e.target as El)?.closest?.('#el');
          if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
          // Die Leertaste würde sonst die Seite scrollen. Bei echten Buttons nicht eingreifen.
          if (e.key === ' ' && el.localName !== 'button') e.preventDefault();
          if (e.repeat) return;
          pending.current = { key: e.key, el, seq: ['keydown'], clicked: false };
        },
        true,
      );
      doc.addEventListener(
        'click',
        (e) => {
          const p = pending.current;
          if (!p || !e.isTrusted) return;
          p.clicked = true;
          p.seq.push('click');
        },
        true,
      );
      doc.addEventListener(
        'keyup',
        (e) => {
          const p = pending.current;
          if (!p || e.key !== p.key) return;
          p.seq.push('keyup');
          // Kurz warten: Bei der Leertaste kommt click erst nach keyup
          window.setTimeout(() => {
            if (pending.current !== p) return;
            pending.current = null;
            if (!p.el.isConnected) return;
            setKeys((cur) => ({ ...cur, [p.key]: p.clicked }));
            setSeq([keyName(p.key), ...p.seq]);
          }, 80);
        },
        true,
      );
    }
    setProbe(probeElement(doc));
  }, []);

  const choose = (v: KeyId) => {
    setId(v);
    setKeys({});
    setSeq([]);
    pending.current = null;
  };

  const keyFact = (k: Key) => {
    const measured = keys[k];
    const label = `${keyName(k)} löst click aus`;
    if (measured !== undefined) return { label, value: `${yesNo(measured)} (gemessen)`, tone: measured ? ('good' as const) : ('bad' as const) };
    return { label, value: item.keys ? `${yesNo(item.keys[k])} (üblich)` : 'nicht erreichbar' };
  };

  return (
    <MiniPlayground
      title="Vier Elemente, eine Optik"
      task="Wähl ein Element. Mit Tastatur: Geh per Tab in die Vorschau und drück Enter und die Leertaste."
      onReset={() => choose('div')}
      controls={<Select label="Element" value={id} options={KEY_OPTIONS} onChange={choose} />}
      result={item.result}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="html" code={shown(item.html)} />
              <MiniCode lang="css" code={LOOK.replaceAll('#el', '.btn')} />
            </>
          ),
        },
        {
          label: 'Letzte Taste',
          content: seq.length ? (
            <p>
              {seq[0]}: <span className="lkb-seq">{seq.slice(1).join(' → ')}</span>
            </p>
          ) : (
            <p>Noch keine Taste gemessen. Danach steht dort, in welcher Reihenfolge die Events kamen.</p>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: ein Element mit dem Text Hilfe" html={item.html} css={LOOK} minHeight={72} onRender={onRender} />
      <Facts
        items={[
          { label: 'Bekommt Fokus (gemessen)', value: yesNo(probe?.focus), tone: probe ? (probe.focus ? 'good' : 'bad') : undefined },
          { label: 'Rolle (vereinfacht berechnet)', value: probe?.role ?? '…' },
          keyFact('Enter'),
          keyFact(' '),
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. tabIndex gegen focus() ---------- */

type FocusId = 'href' | 'nohref' | 'disabled' | 'div';
const FOCUS_OPTIONS = [
  { value: 'href' as const, label: '<a href="/news">' },
  { value: 'nohref' as const, label: '<a> ohne href' },
  { value: 'disabled' as const, label: '<button disabled>' },
  { value: 'div' as const, label: '<div>' },
];
const FOCUS_HTML: Record<FocusId, string> = {
  href: '<a id="el" href="/news">News</a>',
  nohref: '<a id="el">Beispiele</a>',
  disabled: '<button id="el" type="button" disabled>Senden</button>',
  div: '<div id="el">Text</div>',
};
const FOCUS_CSS = `button {
  font: inherit;
}`;

export function LinkButtonTabIndexDemo() {
  const [id, setId] = useState<FocusId>('href');
  const [probe, setProbe] = useState<Probe | null>(null);
  const onRender = useCallback((doc: Document) => {
    guardDocument(doc);
    setProbe(probeElement(doc));
  }, []);
  const trap = probe && probe.tabIndex >= 0 && !probe.focus;

  return (
    <MiniPlayground
      title="Sagt tabIndex die Wahrheit?"
      task="Wähl ein Element und vergleich die beiden Messwerte."
      onReset={() => setId('href')}
      controls={<Select label="Element" value={id} options={FOCUS_OPTIONS} onChange={setId} />}
      result={
        !probe ? (
          'Wird gemessen.'
        ) : trap ? (
          <>
            <code>tabIndex</code> klingt nach „erreichbar“. Der Versuch mit <code>focus()</code> zeigt: Das stimmt nicht.
          </>
        ) : (
          <>
            Beide Werte passen zusammen: Das Element ist {probe.focus ? '' : 'nicht '}fokussierbar.
          </>
        )
      }
      details={[
        {
          label: 'So wird gemessen',
          content: <MiniCode lang="text" code={'el.tabIndex;\n\nel.focus();\ndocument.activeElement === el;'} label="Messung" />,
        },
      ]}
    >
      <LivePreview title="Vorschau: das gewählte Element" html={FOCUS_HTML[id]} css={FOCUS_CSS} minHeight={60} onRender={onRender} />
      <Facts
        items={[
          { label: 'el.tabIndex', value: probe?.tabIndex ?? '…' },
          { label: 'focus() klappt', value: yesNo(probe?.focus), tone: probe ? (probe.focus ? 'good' : 'bad') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Was sperrt wirklich? ---------- */

type LockId = 'disabled' | 'aria' | 'ahref' | 'nohref';
const LOCK_OPTIONS = [
  { value: 'disabled' as const, label: 'Button mit disabled' },
  { value: 'aria' as const, label: 'Button mit aria-disabled' },
  { value: 'ahref' as const, label: 'Link mit href und aria-disabled' },
  { value: 'nohref' as const, label: 'Link ohne href' },
];
const LOCK_ITEMS: Record<LockId, { html: string; result: ReactNode }> = {
  disabled: {
    html: '<button id="el" type="button" disabled>Export</button>',
    result: 'Wirklich gesperrt. Per Tab findet den Button aber auch niemand.',
  },
  aria: {
    html: '<button id="el" type="button" aria-disabled="true">Export</button>',
    result: 'Nur die Ansage ändert sich. Jeder Klick kommt an, abbrechen musst du ihn selbst.',
  },
  ahref: {
    html: '<a id="el" href="/export" aria-disabled="true">Export</a>',
    result: 'Nichts ist gesperrt. Der Klick würde /export öffnen, nur die Demo hält ihn auf.',
  },
  nohref: {
    html: '<a id="el" role="link" aria-disabled="true">Export</a>',
    result: 'Der Klick kommt an, führt aber nirgendwohin. Per Tab erreichst du den Link nicht mehr.',
  },
};
const LOCK_CSS = `#el {
  all: unset;
  display: inline-block;
  padding: 8px 18px;
  border-radius: 8px;
  color: #3d3243;
  background: #ddd6e0;
}

#el:focus-visible {
  outline: 3px solid #c21366;
  outline-offset: 2px;
}`;

export function LinkButtonLockDemo() {
  const [id, setId] = useState<LockId>('disabled');
  const [probe, setProbe] = useState<Probe | null>(null);
  const [clicks, setClicks] = useState(0);
  const hooked = useRef(new WeakSet<Document>());
  const item = LOCK_ITEMS[id];

  const onRender = useCallback((doc: Document) => {
    guardDocument(doc);
    if (!hooked.current.has(doc)) {
      hooked.current.add(doc);
      // Nur echte Klicks zählen, nicht das click() der Messung
      doc.addEventListener('click', (e) => e.isTrusted && (e.target as El)?.closest?.('#el') && setClicks((n) => n + 1), true);
    }
    setProbe(probeElement(doc));
  }, []);

  const choose = (v: LockId) => {
    setId(v);
    setClicks(0);
  };

  return (
    <MiniPlayground
      title="Was sperrt wirklich?"
      task="Alle vier sehen gesperrt aus. Tipp in der Vorschau auf „Export“: Kommt dein Klick an?"
      onReset={() => choose('disabled')}
      controls={<Select label="Sperre" value={id} options={LOCK_OPTIONS} onChange={choose} />}
      result={item.result}
      details={[{ label: 'Code', content: <MiniCode lang="html" code={shown(item.html)} /> }]}
    >
      <LivePreview title="Vorschau: gesperrt aussehendes Export" html={item.html} css={LOCK_CSS} minHeight={72} onRender={onRender} />
      <Facts
        items={[
          { label: 'Deine Klicks, die ankamen', value: clicks },
          { label: 'click() löst ein Event aus', value: yesNo(probe?.click) },
          { label: 'Bekommt Fokus', value: yesNo(probe?.focus) },
          { label: 'Hat ein Ziel (href)', value: yesNo(probe?.hasHref) },
        ]}
      />
    </MiniPlayground>
  );
}
