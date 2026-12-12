'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';
import { Playground } from '@/components/playground/Playground';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { getName, getRole } from '@/lib/a11y';
import '../../../../styles/demos/native-oder-eigen.css';

/*
 * Demos für accessibility/native-oder-eigen (Präfix .noe-).
 * Gemessen wird am echten DOM: tabIndex, document.activeElement, die Reihenfolge der echten
 * keydown-, keyup- und click-Events, checked und aria-Attribute, getComputedStyle, matchMedia.
 * Rolle und Name berechnet die Seite vereinfacht (src/lib/a11y.ts), außer der Browser bietet
 * element.computedRole an. Tastatur-Handler hängen nur an der Demo, nie an document. Kein Fokus
 * wird festgehalten.
 */

/* ================================================================ Tasten-Sonde */

type KeyName = 'Enter' | ' ';
/** offen = noch nicht probiert, keydown/keyup = click kam bei diesem Event, nein = kein click */
type KeyResult = 'offen' | 'keydown' | 'keyup' | 'nein';
interface ProbeState {
  enter: KeyResult;
  space: KeyResult;
  log: string[];
}
const EMPTY_PROBE: ProbeState = { enter: 'offen', space: 'offen', log: [] };
const keyLabel = (k: KeyName) => (k === 'Enter' ? 'Enter' : 'Leertaste');

/**
 * Hört an einem Container auf echte keydown-, keyup- und click-Events und merkt sich,
 * bei welchem Event ein click ausgelöst wurde. Nur Events vom Element `target()` zählen.
 */
function useKeyProbe(containerRef: RefObject<HTMLElement | null>, target: () => Element | null, resetKey: string) {
  const [probe, setProbe] = useState<ProbeState>(EMPTY_PROBE);

  useEffect(() => {
    setProbe(EMPTY_PROBE);
    const box = containerRef.current;
    if (!box) return;
    const down = new Set<KeyName>();
    const clickedSince: Partial<Record<KeyName, boolean>> = {};
    let releasing: KeyName | null = null;
    const isKey = (k: string): k is KeyName => k === 'Enter' || k === ' ';
    const fromTarget = (e: Event) => {
      const t = target();
      return Boolean(t && e.target instanceof Node && t.contains(e.target));
    };
    // React-State erst nach dem Event setzen: Ein Re-Render mitten im click würde eine kontrollierte
    // Checkbox auf ihren alten Wert zurücksetzen (Microtasks laufen zwischen den Listenern).
    const later = (fn: () => void) => window.setTimeout(fn, 0);
    const push = (line: string) => later(() => setProbe((p) => ({ ...p, log: [...p.log.slice(-3), line] })));
    const set = (k: KeyName, r: KeyResult) => later(() => setProbe((p) => (k === 'Enter' ? { ...p, enter: r } : { ...p, space: r })));

    const onKeyDown = (e: KeyboardEvent) => {
      if (!fromTarget(e) || !isKey(e.key) || e.repeat) return;
      down.add(e.key);
      clickedSince[e.key] = false;
      push(`keydown ${keyLabel(e.key)}`);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (!fromTarget(e) || !isKey(e.key)) return;
      const k = e.key;
      down.delete(k);
      releasing = k;
      push(`keyup ${keyLabel(k)}`);
      // Ein click, der zum Loslassen gehört, kommt synchron direkt nach dem keyup-Event
      window.setTimeout(() => {
        if (clickedSince[k] === false) set(k, 'nein');
        releasing = null;
      }, 0);
    };
    const onClick = (e: MouseEvent) => {
      if (!fromTarget(e)) return;
      const pressed = [...down].pop();
      if (releasing) {
        clickedSince[releasing] = true;
        set(releasing, 'keyup');
        push('click (beim Loslassen)');
      } else if (pressed) {
        clickedSince[pressed] = true;
        set(pressed, 'keydown');
        push('click (beim Drücken)');
      } else {
        push('click (Maus oder Touch)');
      }
    };
    box.addEventListener('keydown', onKeyDown);
    box.addEventListener('keyup', onKeyUp);
    box.addEventListener('click', onClick);
    return () => {
      box.removeEventListener('keydown', onKeyDown);
      box.removeEventListener('keyup', onKeyUp);
      box.removeEventListener('click', onClick);
    };
    // target ist stabil genug: es liest nur Refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, resetKey]);

  return probe;
}

function resultText(r: KeyResult): string {
  if (r === 'offen') return 'noch nicht probiert';
  if (r === 'nein') return 'nein, kein click';
  return r === 'keydown' ? 'ja, beim Drücken' : 'ja, beim Loslassen';
}

/** Kurzform für enge Messwerte */
function shortResult(r: KeyResult): string {
  if (r === 'offen') return '–';
  if (r === 'nein') return 'schaltet nicht';
  return r === 'keydown' ? 'schaltet (Drücken)' : 'schaltet (Loslassen)';
}

/** Rolle: computedRole, falls der Browser es anbietet, sonst vereinfacht berechnet */
function roleOf(el: Element | null): { value: string; hint: string } {
  if (!el) return { value: '–', hint: '' };
  const cr = (el as Element & { computedRole?: unknown }).computedRole;
  if (typeof cr === 'string' && cr) return { value: cr, hint: 'vom Browser (computedRole)' };
  const r = getRole(el);
  return { value: r === 'generic' ? 'generic (keine)' : r, hint: 'vereinfacht berechnet' };
}

/** Zählt Fokuswechsel, damit Messwerte nach jedem Wechsel neu gelesen werden */
function useFocusTick() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    document.addEventListener('focusin', bump);
    document.addEventListener('focusout', bump);
    return () => {
      document.removeEventListener('focusin', bump);
      document.removeEventListener('focusout', bump);
    };
  }, []);
  return tick;
}

/* ================================================================ 1. Was der Browser schenkt */

type GiftVariant = 'native' | 'div' | 'role' | 'full';

export function GiftPlayground() {
  const [variant, setVariant] = useState<GiftVariant>('native');
  const [saved, setSaved] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const elRef = useRef<HTMLElement | null>(null);
  const probe = useKeyProbe(boxRef, () => elRef.current, variant);
  const tick = useFocusTick();
  const [m, setM] = useState({ tab: '–', role: { value: '–', hint: '' }, name: '', focused: false });

  // Erst nach dem Commit messen: dann steht das neue Element im DOM
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    setM({
      tab: el.tabIndex >= 0 ? `ja (tabIndex ${el.tabIndex})` : `nein (tabIndex ${el.tabIndex})`,
      role: roleOf(el),
      name: getName(el).name,
      focused: document.activeElement === el,
    });
  }, [variant, tick]);
  const bad = variant === 'div' || variant === 'role';

  const save = () => setSaved((n) => n + 1);
  const setRef = (node: HTMLElement | null) => {
    elRef.current = node;
  };

  // Nur für die Nachbauten: Leertaste darf die Seite nicht scrollen (in echt würde sie das bei „role“ tun)
  const stopScroll = (e: ReactKeyboardEvent) => {
    if (e.key === ' ') e.preventDefault();
  };

  let control;
  if (variant === 'native') {
    control = (
      <button ref={setRef} type="button" className="noe-btn" onClick={save}>
        Speichern
      </button>
    );
  } else if (variant === 'div') {
    control = (
      <div ref={setRef} className="noe-btn" onClick={save}>
        Speichern
      </div>
    );
  } else if (variant === 'role') {
    control = (
      <div ref={setRef} className="noe-btn" role="button" tabIndex={0} onClick={save} onKeyDown={stopScroll}>
        Speichern
      </div>
    );
  } else {
    control = (
      <div
        ref={setRef}
        className="noe-btn"
        role="button"
        tabIndex={0}
        onClick={save}
        onKeyDown={(e) => {
          if (e.key === ' ') e.preventDefault();
          if (e.key === 'Enter' && !e.repeat) (e.currentTarget as HTMLElement).click();
        }}
        onKeyUp={(e) => {
          if (e.key === ' ') (e.currentTarget as HTMLElement).click();
        }}
      >
        Speichern
      </div>
    );
  }

  const result: Record<GiftVariant, string> = {
    native: 'Alles gratis: Tab-Stopp, Rolle, Name, Enter beim Drücken, Leertaste beim Loslassen.',
    div: 'Nur die Maus geht. Tab überspringt das div, Enter und Leertaste erreichen es nie.',
    role: 'Fokus und Rolle sind da, Enter und Leertaste tun nichts. In echt würde die Leertaste sogar scrollen (hier verhindert).',
    full: 'Jetzt verhält es sich wie ein Button. Es fehlen noch disabled, Formular und Systemfarben.',
  };

  return (
    <div className="noe-mini">
      <Playground
        title="Was der Browser schenkt"
        task={
          <p>
            Wähl eine Variante. Drück <kbd>Tab</kbd> bis zu „Speichern“, dann <kbd>Enter</kbd> und <kbd>Leertaste</kbd>.
          </p>
        }
        controls={
          <Segmented<GiftVariant>
            label="Gebaut als"
            value={variant}
            options={[
              { value: 'native', label: 'button' },
              { value: 'div', label: 'div' },
              { value: 'role', label: '+ role' },
              { value: 'full', label: 'Nachbau' },
            ]}
            onChange={(v) => {
              setVariant(v);
              setSaved(0);
            }}
          />
        }
        preview={
          <div ref={boxRef} className="noe-preview" data-a11y-demo={bad ? 'bad' : undefined}>
            <div className="noe-row">
              {control}
              <span className="noe-count">
                Gespeichert: {saved}×
              </span>
            </div>
            <ol className="noe-log" aria-label="Events, das neueste zuletzt">
              {probe.log.length === 0 ? <li className="noe-log-empty">Noch keine Events</li> : probe.log.map((l, i) => <li key={`${i}-${l}`}>{l}</li>)}
            </ol>
          </div>
        }
        computed={[
          { label: 'Tab-Stopp', value: m.tab, hint: m.focused ? 'hat gerade den Fokus' : undefined },
          { label: 'Rolle, Name', value: `${m.role.value}, „${m.name}“`, hint: m.role.hint },
          { label: 'Enter', value: resultText(probe.enter) },
          { label: 'Leertaste', value: resultText(probe.space) },
        ]}
        result={<p>{result[variant]}</p>}
        onReset={() => {
          setVariant('native');
          setSaved(0);
        }}
      />
    </div>
  );
}

/* ================================================================ 2. Umschalter-Baukasten */

type ToggleKind = 'checkbox' | 'pressed' | 'switch' | 'inputswitch';

/** Nur das Markup des Elements, so kurz wie möglich */
function toggleMarkup(kind: ToggleKind, on: boolean, label: string): string {
  const c = on ? ' checked' : '';
  switch (kind) {
    case 'checkbox':
      return `<label><input type="checkbox"${c}> ${label}</label>`;
    case 'pressed':
      return `<button aria-pressed="${on}">${label}</button>`;
    case 'switch':
      return `<button role="switch" aria-checked="${on}">${label}</button>`;
    case 'inputswitch':
      return `<label><input type="checkbox" role="switch"${c}> ${label}</label>`;
  }
}

/** Vereinfachte Ansage, wie sie beim Fokus ungefähr klingt */
function toggleAnnounce(kind: ToggleKind, on: boolean, label: string): string {
  if (kind === 'checkbox') return `${label}, Kontrollkästchen, ${on ? 'aktiviert' : 'nicht aktiviert'}`;
  if (kind === 'pressed') return `${label}, Schalter, ${on ? 'gedrückt' : 'nicht gedrückt'}`;
  return `${label}, Umschalter, ${on ? 'an' : 'aus'}`;
}

export function ToggleBuilder() {
  const [kind, setKind] = useState<ToggleKind>('pressed');
  const [on, setOn] = useState(false);
  const [badName, setBadName] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const elRef = useRef<HTMLElement | null>(null);
  const id = useId();
  const probe = useKeyProbe(boxRef, () => elRef.current, `${kind}-${badName}`);
  const [state, setState] = useState('–');
  const [role, setRole] = useState({ value: '–', hint: '' });

  const label = badName ? `Benachrichtigungen ${on ? 'an' : 'aus'}` : 'Benachrichtigungen';
  const flip = () => setOn((v) => !v);
  const setRef = (node: HTMLElement | null) => {
    elRef.current = node;
  };

  // Zustand und Rolle nach dem Commit am echten Element messen
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    if (el instanceof HTMLInputElement) setState(`checked = ${el.checked}`);
    else if (el.hasAttribute('aria-pressed')) setState(`aria-pressed="${el.getAttribute('aria-pressed')}"`);
    else if (el.hasAttribute('aria-checked')) setState(`aria-checked="${el.getAttribute('aria-checked')}"`);
    setRole(roleOf(el));
  }, [kind, on, badName]);

  let control;
  if (kind === 'checkbox' || kind === 'inputswitch') {
    control = (
      <span className={`noe-field ${kind === 'inputswitch' ? 'noe-field--switch' : ''}`}>
        <input
          ref={setRef}
          id={`${id}-in`}
          type="checkbox"
          role={kind === 'inputswitch' ? 'switch' : undefined}
          className={kind === 'inputswitch' ? 'noe-switch-input' : 'noe-check'}
          checked={on}
          onChange={(e) => setOn(e.target.checked)}
        />
        <label htmlFor={`${id}-in`}>{label}</label>
      </span>
    );
  } else if (kind === 'pressed') {
    control = (
      <button ref={setRef} type="button" className="noe-btn noe-btn--toggle" aria-pressed={on} onClick={flip}>
        {label}
      </button>
    );
  } else {
    control = (
      <button ref={setRef} type="button" role="switch" aria-checked={on} className="noe-switch-btn" onClick={flip}>
        <span>{label}</span>
        <span className="noe-track" aria-hidden="true" />
      </button>
    );
  }

  const keyHint: Record<ToggleKind, string> = {
    checkbox: 'Enter schaltet eine Checkbox nicht.',
    pressed: 'Beide Tasten kommen vom button.',
    switch: 'Enter ist beim Switch laut APG optional.',
    inputswitch: 'Wie eine Checkbox: nur die Leertaste.',
  };

  return (
    <div className="noe-mini">
      <Playground
        title="Ein Umschalter, vier Bauweisen"
        task={
          <p>
            <kbd>Tab</kbd> zum Umschalter, dann <kbd>Leertaste</kbd> und <kbd>Enter</kbd>.
          </p>
        }
        controls={
          <>
            <Select<ToggleKind>
              label="Gebaut als"
              value={kind}
              options={[
                { value: 'checkbox', label: 'Checkbox (input)' },
                { value: 'pressed', label: 'Toggle-Button (aria-pressed)' },
                { value: 'switch', label: 'Switch auf button' },
                { value: 'inputswitch', label: 'Switch auf input (role=switch)' },
              ]}
              onChange={(v) => {
                setKind(v);
                setOn(false);
              }}
            />
            <Toggle label="Fehler: Name wechselt mit" checked={badName} onChange={setBadName} />
          </>
        }
        preview={
          <div ref={boxRef} className="noe-preview" data-a11y-demo={badName ? 'bad' : undefined}>
            <div className="noe-row">{control}</div>
            <pre className="noe-markup">
              <code>{toggleMarkup(kind, on, label)}</code>
            </pre>
          </div>
        }
        computed={[
          { label: 'Rolle (vereinfacht), Zustand', value: `${role.value}, ${state}` },
          { label: 'Enter / Leertaste', value: `${shortResult(probe.enter)} / ${shortResult(probe.space)}` },
        ]}
        result={
          badName ? (
            <p>
              Fehler: „{toggleAnnounce(kind, on, label)}“. Ist „{on ? 'an' : 'aus'}“ im Namen der Zustand oder nur Text? Laut APG bleibt der Name fest.
            </p>
          ) : (
            <p>
              Ansage, vereinfacht: „{toggleAnnounce(kind, on, label)}“. {keyHint[kind]}
            </p>
          )
        }
        onReset={() => {
          setKind('pressed');
          setOn(false);
          setBadName(false);
        }}
      />
    </div>
  );
}

/* ================================================================ 3. Gestaltete Checkbox und Forced Colors */

type BoxStyle = 'native' | 'accent' | 'shadow' | 'robust';

export function StyledCheckboxPlayground() {
  const [style, setStyle] = useState<BoxStyle>('shadow');
  const [sim, setSim] = useState(false);
  const [checked, setChecked] = useState(true);
  const [m, setM] = useState({ appearance: '–', before: '–', forced: '–' });
  const inRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const measure = useCallback(() => {
    const el = inRef.current;
    if (!el) return;
    const cs = getComputedStyle(el);
    const b = getComputedStyle(el, '::before');
    let before = 'kein ::before (Browser zeichnet)';
    if (b.content !== 'none' && b.content !== 'normal') {
      const shadow = b.boxShadow !== 'none';
      const bg = b.backgroundColor;
      const bgVisible = bg !== 'transparent' && !/^rgba\([^,]+,[^,]+,[^,]+,\s*0\)$/.test(bg); // Alpha 0 = unsichtbar
      before = shadow ? 'box-shadow' : bgVisible ? `background-color ${bg}` : 'nichts sichtbar';
    }
    setM({
      appearance: cs.appearance || cs.getPropertyValue('-webkit-appearance') || '–',
      before,
      forced: window.matchMedia('(forced-colors: active)').matches ? 'ja' : 'nein',
    });
  }, []);

  useEffect(() => {
    const f = requestAnimationFrame(measure);
    const mq = window.matchMedia('(forced-colors: active)');
    mq.addEventListener('change', measure);
    return () => {
      cancelAnimationFrame(f);
      mq.removeEventListener('change', measure);
    };
  }, [measure, style, sim, checked]);

  // Echter Kontrastmodus (System oder DevTools) zählt wie die Simulation
  const fc = sim || m.forced === 'ja';
  const lost = fc && style === 'shadow' && checked;

  return (
    <div className="noe-mini">
      <Playground
        title="Checkbox im Kontrastmodus"
        task={<p>Wähl einen Stil und schalte die Simulation ein. Bleibt der Haken sichtbar?</p>}
        controls={
          <>
            <Segmented<BoxStyle>
              label="Stil"
              value={style}
              options={[
                { value: 'native', label: 'nativ' },
                { value: 'accent', label: 'accent-color' },
                { value: 'shadow', label: 'appearance' },
                { value: 'robust', label: '+ Systemfarbe' },
              ]}
              onChange={setStyle}
            />
            <Toggle label="Kontrastmodus simulieren" checked={sim} onChange={setSim} />
          </>
        }
        preview={
          <div className={`noe-preview noe-cbstage ${sim ? 'noe-fcsim' : ''}`} data-a11y-demo={lost ? 'bad' : undefined}>
            <span className="noe-field">
              <input
                ref={inRef}
                id={`${id}-a`}
                type="checkbox"
                className={`noe-cb noe-cb--${style}`}
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
              />
              <label htmlFor={`${id}-a`}>Newsletter</label>
            </span>
            <span className="noe-field">
              <input id={`${id}-b`} type="checkbox" className={`noe-cb noe-cb--${style}`} />
              <label htmlFor={`${id}-b`}>Angebote</label>
            </span>
          </div>
        }
        computed={[
          { label: 'appearance', value: m.appearance },
          { label: 'Haken (::before)', value: m.before },
          { label: 'Forced Colors echt aktiv', value: m.forced },
        ]}
        result={
          <p>
            {style === 'native' || style === 'accent'
              ? sim
                ? 'Native Kästchen zeichnet der Browser selbst. Das kann die Simulation nicht zeigen. Prüf es echt (siehe unten).'
                : 'Der Browser zeichnet. Rolle, Tastatur, Formular und Kontrastmodus bleiben seine Sache.'
              : style === 'shadow'
                ? fc
                  ? 'Der Haken ist weg: box-shadow wird im Forced-Colors-Modus zu none. Nur der Rahmen bleibt.'
                  : 'Sieht gut aus und ist weiter eine echte Checkbox. Aber der Haken hängt an box-shadow.'
                : 'Mit Systemfarbe bleibt der Haken auch im Kontrastmodus sichtbar.'}
          </p>
        }
        onReset={() => {
          setStyle('shadow');
          setSim(false);
          setChecked(true);
        }}
      />
    </div>
  );
}
