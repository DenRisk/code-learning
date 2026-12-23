'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { DemoKeys, KeyStage } from '@/components/playground/DemoKeys';
import { type Variant } from '@/components/playground/MiniGoodBad';
import { Facts, MiniPlayground } from '@/components/playground/MiniPlayground';
import { Segmented, Toggle } from '@/components/playground/controls';
import '../../../../styles/demos/roving-tabindex.css';

/*
 * Demos für accessibility/roving-tabindex. Alle Werte im Messbereich liest die Seite aus dem echten DOM
 * (tabIndex, document.activeElement, getBoundingClientRect). Kein Fokus wird festgehalten:
 * Tab und Shift + Tab führen immer aus den Demos hinaus. Tastatur-Handler hängen nur an der Demo selbst,
 * nie an document.
 */

/* ================================================================ Hilfen */

function textOf(el: Element): string {
  const label = el.getAttribute('aria-label');
  const raw = label ?? el.textContent ?? '';
  const t = raw.replace(/\s+/g, ' ').trim();
  return t.length > 18 ? `${t.slice(0, 17)}…` : t;
}

/** Sehr kurze Beschreibung für die kompakten Messwerte */
function short(el: Element | null): string {
  if (!el || el === document.body) return 'body';
  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute('role');
  if (role === 'listbox') return 'ul (listbox)';
  return `${tag}${role ? ` (${role})` : ''} „${textOf(el)}“`;
}

/* ================================================================ 1. Toolbar */

const TOOLS = [
  { id: 'bold', label: 'Fett' },
  { id: 'italic', label: 'Kursiv' },
  { id: 'quote', label: 'Zitat' },
  { id: 'list', label: 'Liste' },
] as const;
type ToolId = (typeof TOOLS)[number]['id'];

function Editor({ variant, barId }: { variant: Variant; barId: string }) {
  const roving = variant === 'good';
  const [pressed, setPressed] = useState<Record<ToolId, boolean>>({ bold: false, italic: false, quote: false, list: false });
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  // Nur in der guten Variante: Pfeiltasten, Home und End. Links und rechts laufen am Ende herum.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!roving) return;
    const last = TOOLS.length - 1;
    const found = refs.current.indexOf(document.activeElement as HTMLButtonElement);
    const current = found === -1 ? active : found;
    let next: number;
    if (e.key === 'ArrowRight') next = current === last ? 0 : current + 1;
    else if (e.key === 'ArrowLeft') next = current === 0 ? last : current - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    else return;
    e.preventDefault();
    setActive(next); // tabindex 0 wandert zum neuen Button
    refs.current[next]?.focus();
  };

  return (
    <div className="rov-editor">
      <div
        id={barId}
        className="rov-bar"
        {...(roving ? { role: 'toolbar', 'aria-label': 'Textformat' } : {})}
        onKeyDown={onKeyDown}
      >
        {TOOLS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            className="rov-tool"
            aria-pressed={pressed[t.id]}
            tabIndex={roving ? (i === active ? 0 : -1) : undefined}
            // Klick und Touch verschieben die 0 genauso wie die Pfeiltasten
            onFocus={() => setActive(i)}
            onClick={() => {
              setActive(i);
              setPressed((p) => ({ ...p, [t.id]: !p[t.id] }));
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <button type="button" className="rov-save">
        Speichern
      </button>
    </div>
  );
}

function ToolbarInspector({ variant, barId }: { variant: Variant; barId: string }) {
  const [stops, setStops] = useState<number | null>(null);
  const [chips, setChips] = useState<{ label: string; ti: string; stop: boolean }[]>([]);
  const [now, setNow] = useState('');

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      const bar = document.getElementById(barId);
      if (!bar) return;
      const btns = [...bar.querySelectorAll('button')];
      setStops(btns.filter((b) => b.tabIndex >= 0 && !b.disabled).length);
      setChips(
        btns.map((b) => ({
          label: b.textContent ?? '',
          ti: b.getAttribute('tabindex') ?? 'ohne',
          stop: b.tabIndex >= 0,
        })),
      );
      const ae = document.activeElement;
      setNow(ae && bar.contains(ae) ? short(ae) : `außerhalb: ${short(ae)}`);
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    const bar = document.getElementById(barId);
    const mo = new MutationObserver(later);
    if (bar) mo.observe(bar, { subtree: true, attributes: true, attributeFilter: ['tabindex'] });
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      document.removeEventListener('focusin', later);
      document.removeEventListener('focusout', later);
    };
  }, [variant, barId]);

  return (
    <div className="rov-foot">
      <p>
        <span className="rov-foot-title">Tab-Stopps (gemessen): </span>
        <span className="rov-big">{stops ?? '–'}</span>
      </p>
      <div>
        <ul className="rov-chips" aria-label="tabindex je Button, gemessen">
          {chips.map((c) => (
            <li key={c.label} className={c.stop ? 'is-stop' : undefined}>
              {c.label}: {c.ti}
            </li>
          ))}
        </ul>
      </div>
      <p>
        <span className="rov-foot-title">Fokus: </span>
        <span className="rov-mono">{now}</span>
      </p>
    </div>
  );
}

const TOOLBAR_KEYS = ['Tab', '←', '→', 'Pos1', 'Ende'] as const;

export function ToolbarDemo() {
  const barId = 'rov-toolbar-demo';
  const [variant, setVariant] = useState<Variant>('bad');
  const stage = useRef<HTMLDivElement>(null);
  return (
    <div className="rov-mini">
      <KeyStage
        title="Toolbar: Tab-Stopps zählen"
        task={
          <>
            Drück <kbd>Tab</kbd> bis „Speichern“ und zähl mit. Bei „Gut“ dann <kbd>←</kbd> und <kbd>→</kbd>.
          </>
        }
        variant={variant}
        onVariant={setVariant}
        stageRef={stage}
        keys={<DemoKeys stageRef={stage} keys={TOOLBAR_KEYS} />}
        bad={<Editor variant="bad" barId={barId} />}
        good={<Editor variant="good" barId={barId} />}
        badNote={
          <>
            Jeder Button ist ein Tab-Stopp. Kein WCAG-Verstoß, aber mühsam. Ohne <code>role=&quot;toolbar&quot;</code> fehlt auch
            die Gruppe.
          </>
        }
        goodNote={
          <>
            Ein Tab-Stopp. Die Pfeile verschieben <code>tabindex=&quot;0&quot;</code>. Kommst du zurück, landest du auf dem zuletzt
            benutzten Button.
          </>
        }
      >
        <ToolbarInspector variant={variant} barId={barId} />
      </KeyStage>
    </div>
  );
}

/* ================================================================ 2. Listbox */

const CITIES = ['Aachen', 'Berlin', 'Bonn', 'Bremen', 'Dresden', 'Essen', 'Hamburg', 'Köln', 'Leipzig', 'München', 'Potsdam', 'Stuttgart'];
const optId = (i: number) =>
  `rov-opt-${CITIES[i].toLowerCase().replace('ö', 'oe').replace('ü', 'ue')}`;
type Technique = 'ad' | 'roving';

/** Type-ahead: Buchstaben, die schnell hintereinander kommen, bilden ein Suchwort */
function useTypeAhead() {
  const state = useRef({ text: '', time: 0 });
  return (char: string, current: number): number => {
    const now = Date.now();
    const s = state.current;
    const c = char.toLowerCase();
    // Derselbe Buchstabe noch einmal: weiter zur nächsten Option damit, statt nach „bb“ zu suchen
    s.text = now - s.time > 500 || s.text === c ? c : s.text + c;
    s.time = now;
    // Ein einzelner Buchstabe sucht ab der nächsten Option, ein längeres Wort ab der aktuellen
    const start = s.text.length === 1 ? current + 1 : current;
    for (let k = 0; k < CITIES.length; k++) {
      const i = (start + k) % CITIES.length;
      if (CITIES[i].toLowerCase().startsWith(s.text)) return i;
    }
    return -1;
  };
}

export function ListboxPlayground() {
  const [technique, setTechnique] = useState<Technique>('ad');
  const [scroll, setScroll] = useState(true);
  const [active, setActive] = useState(0);
  const [focusNow, setFocusNow] = useState('');
  const [visible, setVisible] = useState('');
  const [attr, setAttr] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const interacted = useRef(false);
  const typeAhead = useTypeAhead();
  const ad = technique === 'ad';

  const go = (next: number) => {
    interacted.current = true;
    setActive(next);
    // Roving: echter Fokus auf die Option. Der Browser scrollt sie dabei selbst ins Bild.
    if (!ad) document.getElementById(optId(next))?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = CITIES.length - 1;
    let next = -1;
    if (e.key === 'ArrowDown') next = Math.min(active + 1, last);
    else if (e.key === 'ArrowUp') next = Math.max(active - 1, 0);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) next = typeAhead(e.key, active);
    if (next < 0) return;
    e.preventDefault();
    go(next);
  };

  // aria-activedescendant: Scrollen ist deine Aufgabe (wenn eingeschaltet)
  useEffect(() => {
    if (!interacted.current || !ad || !scroll) return;
    document.getElementById(optId(active))?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [active, ad, scroll]);

  // Messen: Fokus, Attribut, Sichtbarkeit der aktiven Option
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      const list = listRef.current;
      const opt = document.getElementById(optId(active));
      if (!list || !opt) return;
      const ae = document.activeElement;
      setFocusNow(ae && list.contains(ae) ? short(ae) : 'außerhalb der Liste');
      setAttr(list.getAttribute('aria-activedescendant') ?? 'nicht gesetzt');
      const lr = list.getBoundingClientRect();
      const or = opt.getBoundingClientRect();
      const inside = or.top >= lr.top - 1 && or.bottom <= lr.bottom + 1;
      setVisible(inside ? 'ja' : 'nein, außerhalb');
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    later();
    const list = listRef.current;
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    list?.addEventListener('scroll', later);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('focusin', later);
      document.removeEventListener('focusout', later);
      list?.removeEventListener('scroll', later);
    };
  }, [active, technique, scroll]);

  const reset = () => {
    interacted.current = false;
    setTechnique('ad');
    setScroll(true);
    setActive(0);
    listRef.current?.scrollTo({ top: 0 });
  };

  return (
    <div className="rov-mini">
    <MiniPlayground
      title="Wo ist der Fokus wirklich?"
      task={
        <>
          Geh mit <kbd>Tab</kbd> in die Liste, dann <kbd>↓</kbd> und <kbd>↑</kbd>. <kbd>b</kbd> springt zum nächsten Ort mit b.
        </>
      }
      controls={
        <>
          <Segmented<Technique>
            label="Technik"
            value={technique}
            options={[
              { value: 'ad', label: 'activedescendant' },
              { value: 'roving', label: 'Roving' },
            ]}
            onChange={(v) => {
              setTechnique(v);
              interacted.current = false;
            }}
          />
          {ad && <Toggle label="scrollIntoView()" checked={scroll} onChange={setScroll} />}
        </>
      }
      result={
        ad ? (
          <>
            Der Fokus bleibt auf der Liste{scroll ? ', nur das Attribut wandert.' : '. Drück Ende: Niemand scrollt mit.'}
          </>
        ) : (
          <>
            Der Fokus sitzt auf der Option. <code>focus()</code> scrollt sie selbst ins Bild.
          </>
        )
      }
      onReset={reset}
    >
        <div ref={stage} className="rov-preview">
          <p id="rov-city-label" className="rov-lbl">
            Stadt
          </p>
          <ul
            ref={listRef}
            role="listbox"
            aria-labelledby="rov-city-label"
            className="rov-list"
            tabIndex={ad ? 0 : undefined}
            aria-activedescendant={ad ? optId(active) : undefined}
            onKeyDown={onKeyDown}
          >
            {CITIES.map((c, i) => (
              <li
                key={c}
                id={optId(i)}
                role="option"
                aria-selected={i === active}
                tabIndex={ad ? undefined : i === active ? 0 : -1}
                className={`rov-opt ${i === active ? 'is-active' : ''}`}
                onClick={() => go(i)}
              >
                {c}
              </li>
            ))}
          </ul>
        </div>
        <DemoKeys stageRef={stage} keys={['Tab', '↓', '↑', 'b', 'Pos1', 'Ende']} />
        <Facts
          items={[
            { label: <code>activeElement</code>, value: focusNow },
            { label: <code>aria-activedescendant</code>, value: attr },
            { label: 'Option sichtbar?', value: visible },
          ]}
        />
    </MiniPlayground>
    </div>
  );
}

/* ================================================================ 3. Tastenkürzel (2.1.4) */

const MAILS = [
  { id: 1, from: 'Mia', subject: 'Treffen?' },
  { id: 2, from: 'Ben', subject: 'Rechnung' },
  { id: 3, from: 'Ada', subject: 'Fotos' },
];
type Scope = 'everywhere' | 'list';
const SPOKEN = 'alles klar';

/** Wo der Fokus beim Drücken war, kurz genug für eine Zeile */
function describePress(target: Element): string {
  const id = Number(target.closest('[data-mail]')?.getAttribute('data-mail'));
  const mail = MAILS.find((m) => m.id === id);
  return mail ? `„a“ in der Liste, bei ${mail.from}` : `„a“ auf „${textOf(target)}“`;
}

export function ShortcutPlayground() {
  const [enabled, setEnabled] = useState(true);
  const [scope, setScope] = useState<Scope>('everywhere');
  const [mails, setMails] = useState(MAILS);
  const [last, setLast] = useState('');
  const [fired, setFired] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLButtonElement>(null);
  const focusAfter = useRef<number | null>(null);

  // Nach dem Archivieren: Fokus auf die nächste Nachricht, sonst auf „Wiederherstellen“
  useEffect(() => {
    if (focusAfter.current === null) return;
    const btns = listRef.current?.querySelectorAll<HTMLButtonElement>('button');
    const target = btns && btns.length ? btns[Math.min(focusAfter.current, btns.length - 1)] : restoreRef.current;
    focusAfter.current = null;
    target?.focus();
  }, [mails]);

  /** Prüft eine Taste wie ein echtes Kürzel. Gibt zurück, ob archiviert wurde. */
  const press = (key: string, target: Element, list: typeof mails): { list: typeof mails; hit: boolean } => {
    if (key.toLowerCase() !== 'a' || !enabled) return { list, hit: false };
    const inList = !!target.closest('.rov-mails');
    if (scope === 'list' && !inList) return { list, hit: false };
    if (!list.length) return { list, hit: false };
    const mailId = Number(target.closest('[data-mail]')?.getAttribute('data-mail'));
    const idx = inList ? list.findIndex((m) => m.id === mailId) : 0;
    const at = idx < 0 ? 0 : idx;
    if (inList) focusAfter.current = at;
    return { list: list.filter((_, i) => i !== at), hit: true };
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    const target = e.target as Element;
    const r = press(e.key, target, mails);
    if (e.key.toLowerCase() === 'a') {
      setLast(target === e.currentTarget ? '„a“ ohne Fokus' : describePress(target));
      setFired((f) => f + (r.hit ? 1 : 0));
    }
    if (r.hit) {
      e.preventDefault();
      setMails(r.list);
    }
  };

  // Simulation: Manche Spracheingabe sendet gesprochene Wörter als einzelne Tastendrücke
  const simulate = (e: MouseEvent<HTMLButtonElement>) => {
    const target = e.currentTarget;
    let list = mails;
    let hits = 0;
    for (const ch of SPOKEN) {
      const r = press(ch, target, list);
      list = r.list;
      if (r.hit) hits++;
    }
    focusAfter.current = null;
    setMails(list);
    setFired((f) => f + hits);
    setLast(`Simulation, ${hits} Treffer`);
  };

  const reset = () => {
    setEnabled(true);
    setScope('everywhere');
    setMails(MAILS);
    setLast('');
    setFired(0);
  };

  const state = !enabled ? 'off' : scope === 'list' ? 'focus' : 'on';

  return (
    <div className="rov-mini">
    <MiniPlayground
      title="Kürzel aus einer Taste"
      task={
        <>
          <kbd>a</kbd> archiviert. „Sprache simulieren“ tippt <q>{SPOKEN}</q> Buchstabe für Buchstabe.
        </>
      }
      controls={
        <>
          <Toggle label="Kürzel a an" checked={enabled} onChange={setEnabled} />
          <Segmented<Scope>
            label="a wirkt"
            value={scope}
            options={[
              { value: 'everywhere', label: 'überall' },
              { value: 'list', label: 'nur in der Liste' },
            ]}
            onChange={setScope}
          />
        </>
      }
      result={
        <>
          {state === 'on' && 'Jedes „a“ im Satz archiviert. Erlaubt nur, weil es den Ausschalter gibt.'}
          {state === 'focus' && 'Wirkt nur mit Fokus in der Liste. Das ist die Lösung „nur bei Fokus“.'}
          {state === 'off' && 'Das ist die Lösung „abschalten“. Der Button bleibt.'}
        </>
      }
      onReset={reset}
    >
        <div ref={stage} className="rov-preview" onKeyDown={onKeyDown}>
          {mails.length ? (
            <ul ref={listRef} className="rov-mails" aria-label="Posteingang">
              {mails.map((m) => (
                <li key={m.id} className="rov-mail" data-mail={m.id}>
                  <span className="rov-mail-text">
                    <b>{m.from}:</b> {m.subject}
                  </span>
                  <button
                    type="button"
                    className="rov-mini-btn"
                    aria-label={`Archivieren: ${m.from}, ${m.subject}`}
                    aria-keyshortcuts={enabled ? 'A' : undefined}
                    onClick={() => setMails((l) => l.filter((x) => x.id !== m.id))}
                  >
                    Archivieren
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rov-empty">Posteingang leer.</p>
          )}
          <div className="rov-row">
            <button type="button" className="rov-mini-btn rov-mini-btn--dark" onClick={simulate}>
              Sprache simulieren
            </button>
            <button ref={restoreRef} type="button" className="rov-mini-btn" onClick={() => setMails(MAILS)}>
              Wiederherstellen
            </button>
          </div>
        </div>
        <DemoKeys stageRef={stage} keys={['Tab', 'Enter', 'a']} anywhere />
        <Facts
          items={[
            { label: 'Kürzel ausgelöst', value: `${fired} ×` },
            { label: 'Letzter Druck', value: last || '–' },
          ]}
        />
    </MiniPlayground>
    </div>
  );
}
