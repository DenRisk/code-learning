'use client';

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Playground } from '@/components/playground/Playground';
import { Segmented, Select } from '@/components/playground/controls';
import '../../../../styles/demos/mobile-screenreader.css';

/*
 * Demos für accessibility/mobile-screenreader (Präfix .msr-).
 *
 * Kein echter Screenreader läuft in der Seite. Alle drei Demos sind Simulationen, vereinfacht:
 * - Die Mini-Handys sind echtes HTML. Die Seite liest daraus mit einfachen Regeln (hidden, aria-hidden,
 *   display, visibility, Rolle aus Tag oder role, Name aus aria-label, Label oder Text) eine Elementliste.
 * - Die Mini-Handys sind inert: Echte Tastatur- und Screenreader-Nutzer landen nicht in der schlechten
 *   Vorlage. Bedient wird über die Gesten-Buttons, das Ergebnis steht als Text im Protokoll.
 * - Ob ein Element außerhalb des Bildschirms liegt, misst getBoundingClientRect.
 * - Eingaben im Sprachbefehl-Feld werden nie ausgeführt, nur als Text verglichen.
 */

/* ================================================================ Vereinfachter Baum */

type Kind = 'heading' | 'link' | 'button' | 'field' | 'text' | 'landmark';

interface Item {
  el: Element;
  kind: Kind;
  name: string;
  level?: number;
  expanded?: boolean;
  /** Liegt komplett außerhalb des Mini-Bildschirms (gemessen) */
  offscreen: boolean;
  /** Bedienelement ohne Namen */
  noName: boolean;
  landmarkRole?: string;
}

const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Für alle weg? Vereinfacht: hidden, aria-hidden, display: none, visibility: hidden */
function isHidden(el: Element): boolean {
  if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') return true;
  const cs = getComputedStyle(el);
  return cs.display === 'none' || cs.visibility === 'hidden';
}

/** Text eines Teilbaums, ohne versteckte Teile. Bilder zählen mit ihrem alt. */
function textOf(el: Element): string {
  let out = '';
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) out += node.textContent ?? '';
    else if (node instanceof Element && !isHidden(node)) {
      if (node.tagName === 'IMG') out += ` ${node.getAttribute('alt') ?? ''} `;
      else out += ` ${node.getAttribute('aria-label') ?? textOf(node)} `;
    }
  }
  return clean(out);
}

/** Vereinfachter Name: aria-label, dann Label (bei Feldern), dann Text */
function nameOf(el: Element): string {
  const label = el.getAttribute('aria-label');
  if (label) return clean(label);
  if (el instanceof HTMLInputElement) return clean(el.labels?.[0] ? textOf(el.labels[0]) : '');
  return textOf(el);
}

const LANDMARK_TAGS: Record<string, string> = { HEADER: 'Kopfbereich', NAV: 'Navigation', MAIN: 'Hauptbereich', FOOTER: 'Fußbereich' };

function roleOf(el: Element): Kind | null {
  const role = el.getAttribute('role');
  if (role === 'button') return 'button';
  if (role === 'link') return 'link';
  if (role === 'heading') return 'heading';
  const tag = el.tagName;
  if (/^H[1-6]$/.test(tag)) return 'heading';
  if (tag === 'A' && el.hasAttribute('href')) return 'link';
  if (tag === 'BUTTON') return 'button';
  if (tag === 'INPUT') return 'field';
  return null;
}

/** Läuft den Teilbaum in DOM-Reihenfolge ab und sammelt, was ein Screenreader (vereinfacht) anbietet */
function collect(root: HTMLElement): Item[] {
  const screen = root.getBoundingClientRect();
  const items: Item[] = [];
  const offscreen = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.right <= screen.left + 1 || r.left >= screen.right - 1 || r.bottom <= screen.top + 1 || r.top >= screen.bottom - 1;
  };
  const visit = (el: Element) => {
    if (isHidden(el)) return;
    const landmark = LANDMARK_TAGS[el.tagName];
    if (landmark) {
      const label = el.getAttribute('aria-label');
      items.push({ el, kind: 'landmark', name: label ? `${label}, ${landmark}` : landmark, offscreen: offscreen(el), noName: false, landmarkRole: landmark });
    }
    const kind = roleOf(el);
    if (kind) {
      const name = nameOf(el);
      const exp = el.getAttribute('aria-expanded');
      items.push({
        el,
        kind,
        name,
        level: kind === 'heading' ? Number(el.getAttribute('aria-level') ?? el.tagName.slice(1)) || 2 : undefined,
        expanded: exp === null ? undefined : exp === 'true',
        offscreen: offscreen(el),
        noName: !name,
      });
      return;
    }
    // Kein Bedienelement: Text direkt in diesem Element wird ein eigener Halt beim Wischen
    let ownText = '';
    for (const node of el.childNodes) if (node.nodeType === Node.TEXT_NODE) ownText += node.textContent ?? '';
    if (clean(ownText)) items.push({ el, kind: 'text', name: textOf(el), offscreen: offscreen(el), noName: false });
    else for (const child of el.children) if (child.tagName !== 'svg') visit(child);
  };
  for (const child of root.children) visit(child);
  return items;
}

/** Vereinfachte Ansage. Echte Screenreader formulieren anders und je nach Version verschieden. */
function speak(it: Item): string {
  const state = it.expanded === undefined ? '' : it.expanded ? ', ausgeklappt' : ', eingeklappt';
  switch (it.kind) {
    case 'heading':
      return `${it.name}, Überschrift Ebene ${it.level}`;
    case 'link':
      return `${it.name || '(kein Name)'}, Link`;
    case 'button':
      return it.name ? `${it.name}, Schalter${state}` : `Schalter${state} (kein Name)`;
    case 'field':
      return it.name ? `${it.name}, Textfeld` : 'Textfeld (kein Name)';
    case 'landmark':
      return it.name;
    default:
      return it.name;
  }
}

/** Markiert das aktuelle Element im Mini-Handy (rein optisch) */
function useCursorMark(root: React.RefObject<HTMLElement | null>, el: Element | null) {
  useLayoutEffect(() => {
    const box = root.current;
    if (!box) return;
    box.querySelectorAll('[data-msr-cursor]').forEach((n) => n.removeAttribute('data-msr-cursor'));
    if (el && box.contains(el)) el.setAttribute('data-msr-cursor', '');
  });
}

interface LogLine {
  id: number;
  text: string;
  warn?: boolean;
}

function Log({ lines, empty }: { lines: LogLine[]; empty: string }) {
  return (
    <div>
      <p className="msr-log-title">Ausgabe (vereinfacht)</p>
      <div role="log" aria-label="Ausgabe, vereinfacht">
        <ol className="msr-log">
          {lines.length === 0 && <li className="msr-dim">{empty}</li>}
          {lines.map((l) => (
            <li key={l.id} className={l.warn ? 'msr-warn' : undefined}>
              {l.text}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
const MENU = 'M4 6h16M4 12h16M4 18h16';
const HEART = 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z';

type Variant = 'bad' | 'good';
const VARIANTS = [
  { value: 'bad', label: 'Schlecht' },
  { value: 'good', label: 'Gut' },
] as const;

/* ================================================================ 1. Wischen durch die Seite */

/** Mini-Shopseite. Schlecht: div-Buttons, Icon ohne Namen, Off-Canvas-Menü nur weggeschoben. */
function ShopScreen({ variant, open }: { variant: Variant; open: boolean }) {
  if (variant === 'bad') {
    return (
      <>
        <div className="msr-bar">
          <div className="msr-iconbtn">
            <Icon d={MENU} />
          </div>
          <span className="msr-logo">Laden</span>
        </div>
        {/* Nur mit transform aus dem Bild geschoben: im Baum bleibt es */}
        <div className="msr-drawer msr-drawer--off">
          <a href="#start">Startseite</a>
          <a href="#angebote">Angebote</a>
          <a href="#konto">Konto</a>
        </div>
        <div className="msr-h1">Angebote</div>
        <p className="msr-p">Regenjacke, 49 €</p>
        <div className="msr-row">
          <button type="button" className="msr-iconbtn">
            <Icon d={HEART} />
          </button>
          <div className="msr-buy">Kaufen</div>
        </div>
      </>
    );
  }
  return (
    <>
      <header className="msr-bar">
        <button type="button" className="msr-iconbtn" aria-label="Menü" aria-expanded={open} aria-controls="msr-shop-nav">
          <Icon d={MENU} />
        </button>
        <span className="msr-logo">Laden</span>
      </header>
      <nav id="msr-shop-nav" aria-label="Hauptmenü" className="msr-drawer" hidden={!open}>
        <a href="#start">Startseite</a>
        <a href="#angebote">Angebote</a>
        <a href="#konto">Konto</a>
      </nav>
      <main>
        <h1 className="msr-h1">Angebote</h1>
        <p className="msr-p">Regenjacke, 49 €</p>
        <div className="msr-row">
          <button type="button" className="msr-iconbtn" aria-label="Merken">
            <Icon d={HEART} />
          </button>
          <button type="button" className="msr-buy">
            Kaufen
          </button>
        </div>
      </main>
    </>
  );
}

interface SwipeState {
  variant: Variant;
  open: boolean;
  pos: number;
  log: LogLine[];
  n: number;
}
const SWIPE_START: SwipeState = { variant: 'bad', open: false, pos: -1, log: [], n: 0 };

export function SwipeSimulator() {
  const [s, setS] = useState<SwipeState>(SWIPE_START);
  const [items, setItems] = useState<Item[]>([]);
  const screen = useRef<HTMLDivElement>(null);

  // Nach jedem Rendern die Elementliste aus dem echten DOM des Mini-Handys lesen
  useLayoutEffect(() => {
    if (!screen.current) return;
    const next = collect(screen.current).filter((i) => i.kind !== 'landmark');
    setItems((prev) => (prev.length === next.length && prev.every((p, i) => p.el === next[i].el && speak(p) === speak(next[i]) && p.offscreen === next[i].offscreen) ? prev : next));
  });

  const current = s.pos >= 0 ? items[s.pos] : undefined;
  useCursorMark(screen, current?.el ?? null);

  const add = (prev: SwipeState, text: string, patch: Partial<SwipeState> = {}, warn = false): SwipeState => ({
    ...prev,
    ...patch,
    n: prev.n + 1,
    log: [...prev.log, { id: prev.n, text, warn }].slice(-2),
  });

  const line = (it: Item) => `${speak(it)}${it.offscreen ? '  ⚠ außerhalb des Bildschirms' : ''}`;

  const swipe = (dir: 1 | -1) =>
    setS((prev) => {
      const i = prev.pos + dir;
      const label = dir === 1 ? 'Rechts' : 'Links';
      if (i < 0) return add(prev, `${label}: Anfang erreicht`, { pos: -1 });
      if (i >= items.length) return add(prev, `${label}: Ende erreicht`);
      const it = items[i];
      return add(prev, `${label}: ${line(it)}`, { pos: i }, it.offscreen || it.noName);
    });

  const doubleTap = () =>
    setS((prev) => {
      const it = prev.pos >= 0 ? items[prev.pos] : undefined;
      if (!it) return add(prev, 'Doppeltippen: Erst ein Element auswählen (nach rechts wischen).');
      if (it.kind === 'button' && it.expanded !== undefined) {
        const open = !prev.open;
        return add(prev, `Doppeltippen: Menü, Schalter, ${open ? 'ausgeklappt' : 'eingeklappt'}`, { open });
      }
      if (it.kind === 'button' && it.noName) return add(prev, 'Doppeltippen: Ein Schalter ohne Namen. Was er tut, weiß nur, wer ihn sieht.', {}, true);
      if (it.kind === 'button') return add(prev, `Doppeltippen: „${it.name}“ wird ausgelöst (Simulation, nichts passiert)`);
      if (it.kind === 'link') return add(prev, `Doppeltippen: Link „${it.name}“ (Simulation, keine Navigation)${it.offscreen ? '. Er liegt aber im unsichtbaren Menü!' : ''}`, {}, it.offscreen);
      if (it.el.className.includes('msr-buy')) return add(prev, 'Doppeltippen: „Kaufen“ hat keine Rolle, angesagt nur als Text. Ob der Klick ankommt, hängt vom Screenreader ab.', {}, true);
      return add(prev, 'Doppeltippen: Hier gibt es nichts zu bedienen.');
    });

  const offCount = items.filter((i) => i.offscreen).length;
  const noName = items.filter((i) => i.noName).length;

  return (
    <div className="msr-mini">
      <Playground
        title="Wisch-Simulator"
        task={<p>Wisch mehrmals nach rechts, dann schalte auf „Gut“.</p>}
        onReset={() => setS(SWIPE_START)}
        controls={
          <>
            <Segmented label="Markup" value={s.variant} options={VARIANTS} onChange={(v) => setS({ ...SWIPE_START, variant: v })} />
            <fieldset className="msr-gestures">
              <legend className="pg-field-head">Wischen oder doppeltippen (simuliert)</legend>
              <div className="msr-gesture-grid msr-gesture-grid--3">
                <button type="button" className="msr-gesture" onClick={() => swipe(-1)}>
                  ← Links
                </button>
                <button type="button" className="msr-gesture" onClick={() => swipe(1)}>
                  Rechts →
                </button>
                <button type="button" className="msr-gesture" onClick={doubleTap}>
                  Doppeltippen
                </button>
              </div>
            </fieldset>
          </>
        }
        preview={
          <div className="msr-phone-wrap" data-a11y-demo={s.variant}>
            <p className="sr-only">
              Mini-Handy als Bild. Bedienung über die Gesten-Buttons, das Ergebnis steht in der Ausgabe.
            </p>
            <div className="msr-phone" ref={screen} inert aria-hidden="true">
              <ShopScreen variant={s.variant} open={s.open} />
            </div>
            {current?.offscreen && (
              <p className="msr-offmark" aria-hidden="true">
                ← Cursor ist links außerhalb
              </p>
            )}
          </div>
        }
        computed={[
          { label: 'Halte', value: String(items.length) },
          { label: 'unsichtbar', value: String(offCount) },
          { label: 'ohne Namen', value: String(noName) },
        ]}
        result={<Log lines={s.log} empty="Noch nicht gewischt." />}
        note="Simulation, vereinfacht. Halte aus dem echten HTML, „unsichtbar“ per getBoundingClientRect."
      />
    </div>
  );
}

/* ================================================================ 2. Rotor und Lesesteuerung */

function ContactScreen({ variant }: { variant: Variant }) {
  if (variant === 'bad') {
    return (
      <>
        <div className="msr-bar">
          <span className="msr-logo">Laden</span>
          <span className="msr-fakelink">Hilfe</span>
        </div>
        <div className="msr-h1">Kontakt</div>
        <div className="msr-h2">Deine Nachricht</div>
        <div className="msr-field">
          <span>E-Mail</span>
          <input type="email" />
          <div className="msr-buy">Senden</div>
        </div>
        <div className="msr-foot">
          <span className="msr-fakelink">Impressum</span>
        </div>
      </>
    );
  }
  return (
    <>
      <header className="msr-bar">
        <span className="msr-logo">Laden</span>
        <nav aria-label="Service">
          <a href="#hilfe">Hilfe</a>
        </nav>
      </header>
      <main>
        <h1 className="msr-h1">Kontakt</h1>
        <h2 className="msr-h2">Deine Nachricht</h2>
        <div className="msr-field">
          <label htmlFor="msr-mail">E-Mail</label>
          <input id="msr-mail" type="email" autoComplete="email" />
          <button type="button" className="msr-buy">
            Senden
          </button>
        </div>
      </main>
      <footer className="msr-foot">
        <a href="#impressum">Impressum</a>
      </footer>
    </>
  );
}

type RotorKind = 'heading' | 'link' | 'control' | 'landmark';
const ROTOR = [
  { value: 'heading', label: 'Überschriften' },
  { value: 'link', label: 'Links' },
  { value: 'control', label: 'Formularsteuerelemente' },
  { value: 'landmark', label: 'Landmarks (nur VoiceOver)' },
] as const;

const matches = (it: Item, k: RotorKind) => (k === 'control' ? it.kind === 'button' || it.kind === 'field' : it.kind === k);

interface RotorState {
  variant: Variant;
  kind: RotorKind;
  pos: number;
  log: LogLine[];
  n: number;
}
const ROTOR_START: RotorState = { variant: 'bad', kind: 'heading', pos: -1, log: [], n: 0 };

export function RotorSimulator() {
  const [s, setS] = useState<RotorState>(ROTOR_START);
  const [all, setAll] = useState<Item[]>([]);
  const screen = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!screen.current) return;
    const next = collect(screen.current);
    setAll((prev) => (prev.length === next.length && prev.every((p, i) => p.el === next[i].el) ? prev : next));
  });

  const hits = all.filter((it) => matches(it, s.kind));
  const current = s.pos >= 0 ? hits[s.pos] : undefined;
  useCursorMark(screen, current?.el ?? null);
  const kindLabel = ROTOR.find((r) => r.value === s.kind)?.label ?? '';

  const move = (dir: 1 | -1) =>
    setS((prev) => {
      const i = prev.pos + dir;
      const word = dir === 1 ? 'Nach unten' : 'Nach oben';
      const log = (text: string, pos = prev.pos): RotorState => ({ ...prev, pos, n: prev.n + 1, log: [...prev.log, { id: prev.n, text }].slice(-2) });
      if (hits.length === 0) return log(`${word}: Keine ${kindLabel} gefunden.`);
      if (i < 0) return log(`${word}: Erstes Element erreicht.`, 0);
      if (i >= hits.length) return log(`${word}: Keine weiteren ${kindLabel}.`);
      return log(`${word}: ${speak(hits[i])}`, i);
    });

  return (
    <div className="msr-mini">
      <Playground
        title="Rotor-Simulator"
        task={<p>Wähl eine Rotor-Einstellung und wisch nach unten.</p>}
        onReset={() => setS(ROTOR_START)}
        controls={
          <>
            <Segmented label="Markup" value={s.variant} options={VARIANTS} onChange={(v) => setS((p) => ({ ...p, variant: v, pos: -1, log: [] }))} />
            <Select label="Rotor-Einstellung" value={s.kind} options={ROTOR} onChange={(k) => setS((p) => ({ ...p, kind: k, pos: -1, log: [] }))} />
            <div className="msr-gesture-grid">
              <button type="button" className="msr-gesture" onClick={() => move(-1)}>
                ↑ Nach oben
              </button>
              <button type="button" className="msr-gesture" onClick={() => move(1)}>
                Nach unten ↓
              </button>
            </div>
          </>
        }
        preview={
          <div className="msr-phone-wrap" data-a11y-demo={s.variant}>
            <p className="sr-only">
              Mini-Handy als Bild. Die Liste der Treffer steht unter der Ausgabe.
            </p>
            <div className="msr-phone msr-phone--short" ref={screen} inert aria-hidden="true">
              <ContactScreen variant={s.variant} />
            </div>
          </div>
        }
                result={
          <>
            <Log lines={s.log} empty="Noch nicht gewischt." />
            <p className="msr-hits">
              <strong>Treffer ({hits.length}):</strong> {hits.length ? hits.map((h) => h.name || '(kein Name)').join(' · ') : 'leer'}
            </p>
          </>
        }
        note="Simulation, vereinfacht. Bei TalkBack heißt das Lesesteuerung."
      />
    </div>
  );
}

/* ================================================================ 3. Sprachsteuerung und 2.5.3 */

type VoiceVariant = 'same' | 'other' | 'starts';
const VOICE_VARIANTS = [
  { value: 'same', label: 'Name = Text' },
  { value: 'other', label: 'Name anders' },
  { value: 'starts', label: 'Text am Anfang' },
] as const;

const VOICE_CODE: Record<VoiceVariant, string> = {
  same: '<button type="submit">Senden</button>',
  other: '<button type="submit" aria-label="Nachricht abschicken">Senden</button>',
  starts: '<button type="submit" aria-label="Senden an den Support">Senden</button>',
};

/** Normalisiert für den Vergleich: klein, ohne Satzzeichen (vereinfachte Regel) */
const norm = (s: string) =>
  ` ${s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()} `;

const PREFIXES = ['tippe auf', 'tipp auf', 'tippen auf', 'klicke auf', 'klick auf', 'tap', 'drücke', 'drück'];

function parseCommand(cmd: string): string | null {
  const n = norm(cmd).trim();
  for (const p of PREFIXES) if (n.startsWith(`${p} `)) return n.slice(p.length).trim();
  return null;
}

export function VoiceCommandCheck() {
  const [variant, setVariant] = useState<VoiceVariant>('other');
  const [cmd, setCmd] = useState('Tippe auf Senden');
  const [m, setM] = useState({ visible: '', name: '' });
  const btn = useRef<HTMLButtonElement>(null);
  const inputId = useId();

  useLayoutEffect(() => {
    const el = btn.current;
    if (!el) return;
    const next = { visible: clean(el.innerText), name: nameOf(el) };
    setM((p) => (p.visible === next.visible && p.name === next.name ? p : next));
  });

  const target = parseCommand(cmd);
  const hit = target !== null && target !== '' && norm(m.name).includes(` ${target} `);
  const contains = norm(m.name).includes(norm(m.visible));

  let verdict: ReactNode;
  if (target === null) verdict = <p>Kein Befehl erkannt. Fang mit „Tippe auf“ an.</p>;
  else if (!target) verdict = <p>Nach „Tippe auf“ fehlt der Name.</p>;
  else if (hit) verdict = <p className="msr-ok">✓ Trifft: „{target}“ steckt im Namen.</p>;
  else
    verdict = (
      <p className="msr-bad">
        ✗ Trifft nicht: „{target}“ fehlt im Namen.
        {!contains && ` Sichtbar ist „${m.visible}“.`}
      </p>
    );

  return (
    <div className="msr-mini">
      <Playground
        title="Sprachbefehl-Check"
        task={<p>Sag (tippe) „Tippe auf Senden“. Probier alle drei Varianten.</p>}
        onReset={() => {
          setVariant('other');
          setCmd('Tippe auf Senden');
        }}
        controls={
          <>
            <Segmented label="Button" value={variant} options={VOICE_VARIANTS} onChange={setVariant} />
            <div className="pg-field">
              <label htmlFor={inputId} className="pg-field-head">
                Sprachbefehl (als Text)
              </label>
              <input id={inputId} className="pg-select msr-input" value={cmd} maxLength={60} autoComplete="off" spellCheck={false} onChange={(e) => setCmd(e.target.value)} />
            </div>
          </>
        }
        preview={
          <div className="msr-voice-stage" data-a11y-demo={variant === 'other' ? 'bad' : 'good'}>
            <div inert className="msr-voice-inner">
              {variant === 'same' && (
                <button ref={btn} type="submit" className="msr-buy">
                  Senden
                </button>
              )}
              {variant === 'other' && (
                <button ref={btn} type="submit" className="msr-buy" aria-label="Nachricht abschicken">
                  Senden
                </button>
              )}
              {variant === 'starts' && (
                <button ref={btn} type="submit" className="msr-buy" aria-label="Senden an den Support">
                  Senden
                </button>
              )}
            </div>
            <code className="msr-voice-code">{VOICE_CODE[variant]}</code>
          </div>
        }
        computed={[
          { label: 'Name (vereinfacht)', value: `„${m.name}“` },
          { label: '2.5.3 erfüllt', value: contains ? 'ja' : 'nein' },
        ]}
        result={verdict}
        note="Simulation, vereinfacht: nur Textvergleich, nichts wird ausgeführt."
      />
    </div>
  );
}
