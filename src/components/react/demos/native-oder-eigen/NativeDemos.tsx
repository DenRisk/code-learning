'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { Playground } from '@/components/playground/Playground';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { getName, getRole } from '@/lib/a11y';
import { DemoKeys } from '@/components/playground/DemoKeys';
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
    const push = (line: string) => later(() => setProbe((p) => ({ ...p, log: [...p.log.slice(-2), line] })));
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

/** Rolle: computedRole, falls der Browser es anbietet, sonst vereinfacht berechnet */
function roleOf(el: Element): string {
  const cr = (el as Element & { computedRole?: unknown }).computedRole;
  if (typeof cr === 'string' && cr) return cr;
  const r = getRole(el);
  return r === 'generic' ? 'generic (keine)' : r;
}

/* ================================================================ 1. Was der Browser schenkt */

type GiftVariant = 'native' | 'div' | 'role' | 'full';

export function GiftPlayground() {
  const [variant, setVariant] = useState<GiftVariant>('native');
  const [saved, setSaved] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const elRef = useRef<HTMLElement | null>(null);
  const probe = useKeyProbe(boxRef, () => elRef.current, variant);
  const [m, setM] = useState({ tab: '–', role: '–', name: '' });

  // Erst nach dem Commit messen: dann steht das neue Element im DOM
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    setM({
      tab: el.tabIndex >= 0 ? `ja (tabIndex ${el.tabIndex})` : `nein (tabIndex ${el.tabIndex})`,
      role: roleOf(el),
      name: getName(el).name,
    });
  }, [variant]);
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
    role: 'Fokus und Rolle sind da, die Tasten tun nichts. Die Leertaste würde sogar scrollen, das verhindert die Demo.',
    full: 'Jetzt verhält es sich wie ein Button. Es fehlen noch disabled, Formular und Systemfarben.',
  };

  return (
    <MiniPlayground
      title="Was der Browser schenkt"
      task={
        <>
          Drück <kbd>Tab</kbd>, <kbd>Enter</kbd> und <kbd>Leertaste</kbd>. Wechsle dann die Bauweise.
        </>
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
      result={result[variant]}
      onReset={() => {
        setVariant('native');
        setSaved(0);
      }}
    >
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
      <DemoKeys key={variant} stageRef={boxRef} keys={['Tab', 'Enter', 'Leertaste']} report />
      <Facts
        items={[
          { label: 'Tab-Stopp', value: m.tab },
          { label: 'Rolle, Name', value: `${m.role}, „${m.name}“` },
          { label: 'Enter', value: resultText(probe.enter) },
          { label: 'Leertaste', value: resultText(probe.space) },
        ]}
      />
    </MiniPlayground>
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
  const [role, setRole] = useState('–');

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
    pressed: 'Beide Tasten schalten.',
    switch: 'Enter ist beim Switch optional.',
    inputswitch: 'Wie eine Checkbox: nur die Leertaste.',
  };

  return (
    <MiniPlayground
      title="Ein Umschalter, vier Bauweisen"
      task={
        <>
          Drück <kbd>Tab</kbd>, dann <kbd>Leertaste</kbd> und <kbd>Enter</kbd>.
        </>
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
      result={
        badName ? (
          <>
            „{toggleAnnounce(kind, on, label)}“. Was gilt? Der Name muss fest bleiben.
          </>
        ) : (
          <>
            Ansage etwa: „{toggleAnnounce(kind, on, label)}“. {keyHint[kind]}
          </>
        )
      }
      details={[{ label: 'HTML', content: <MiniCode code={toggleMarkup(kind, on, label)} lang="html" /> }]}
      onReset={() => {
        setKind('pressed');
        setOn(false);
        setBadName(false);
      }}
    >
      <div ref={boxRef} className="noe-preview" data-a11y-demo={badName ? 'bad' : undefined}>
        <div className="noe-row">{control}</div>
      </div>
      <DemoKeys key={kind} stageRef={boxRef} keys={['Tab', 'Leertaste', 'Enter']} report />
      <Facts
        items={[
          { label: 'Rolle (vereinfacht)', value: role },
          { label: 'Zustand', value: state },
          { label: 'Leertaste', value: resultText(probe.space) },
          { label: 'Enter', value: resultText(probe.enter) },
        ]}
      />
    </MiniPlayground>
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
