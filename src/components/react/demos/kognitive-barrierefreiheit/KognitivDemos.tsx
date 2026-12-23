'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Segmented } from '@/components/playground/controls';
import { KeyButtons } from '@/components/playground/MiniGoodBad';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/kognitive-barrierefreiheit.css';

/*
 * Drei kleine Playgrounds für accessibility/kognitive-barrierefreiheit. Präfix: kgb-
 * 1. TextSimplifyLab: derselbe Inhalt in drei Fassungen. Satzlängen und „lange Wörter“ zählt die Seite live
 *    mit einer eigenen, vereinfachten Regel (Silben = Gruppen von Vokalen).
 * 2. OnInputLab: Auswahlfeld, das sofort „die Seite wechselt“, gegen Auswahlfeld mit Button (3.2.2).
 *    Gezählt werden echte change-Ereignisse und der echte document.activeElement. Der Seitenwechsel ist simuliert.
 *    „Tab“ und „↓“ gibt es auch als Knöpfe fürs Handy. Der Knopf „↓“ wählt die nächste Option und löst change aus,
 *    wie es manche Browser bei der echten Taste tun.
 * 3. TimeoutLab: Sitzung mit Zeitlimit (2.2.1, 2.2.6). Zeiten verkürzt, Start nur per Klick.
 * Nichts wird gesendet oder gespeichert. Kein Fokus wird festgehalten.
 */

/* ================================================================ Hilfen */

/** Kurze Beschreibung des fokussierten Elements für die Messwerte */
function describe(el: Element | null): string {
  if (!el || el === document.body || el === document.documentElement) return 'body';
  const tag = el.tagName.toLowerCase();
  let name = '';
  if (el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    name = el.labels?.[0]?.textContent ?? '';
  } else {
    name = el.getAttribute('aria-label') ?? el.textContent ?? '';
  }
  name = name.replace(/\s+/g, ' ').trim();
  if (name.length > 26) name = `${name.slice(0, 24)}…`;
  return name ? `${tag} „${name}“` : tag;
}

/** Fokus messen: was ist gerade fokussiert, und liegt es in der Demo? */
function useFocusIn(rootRef: React.RefObject<HTMLElement | null>) {
  const [focus, setFocus] = useState('–');
  const update = useCallback(() => {
    const ae = document.activeElement;
    const root = rootRef.current;
    if (!root) return;
    setFocus(ae && root.contains(ae) ? describe(ae) : 'außerhalb der Demo');
  }, [rootRef]);
  useEffect(() => {
    update();
    // focusout feuert vor dem neuen focusin: kurz warten, bis activeElement stimmt
    const onFocus = () => requestAnimationFrame(update);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', onFocus);
    return () => {
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', onFocus);
    };
  }, [update]);
  return { focus, update };
}

type Variant = 'bad' | 'good';

const VARIANTS = [
  { value: 'bad', label: 'Schlecht' },
  { value: 'good', label: 'Gut' },
] as const satisfies readonly { value: Variant; label: string }[];

/* ================================================================ 1. Text vereinfachen */

type Version = 'amt' | 'einfach' | 'leicht';

const VERSIONS = [
  { value: 'amt', label: 'Amtsdeutsch' },
  { value: 'einfach', label: 'Einfach' },
  { value: 'leicht', label: 'Leicht' },
] as const satisfies readonly { value: Version; label: string }[];

const TEXTS: Record<Version, string> = {
  amt:
    'Die Inanspruchnahme einer Verlängerung der Bearbeitungsfrist ist nur unter der Voraussetzung möglich, dass der Antrag unter Beifügung sämtlicher erforderlicher Nachweise spätestens zwei Wochen vor Ablauf der ursprünglichen Frist bei der zuständigen Stelle eingegangen ist. ' +
    'Eine Berücksichtigung verspätet eingereichter Unterlagen ist nicht ausgeschlossen, erfolgt jedoch nicht ohne vorherige Einzelfallprüfung.',
  einfach:
    'Sie brauchen mehr Zeit? Dann können Sie die Frist verlängern. Stellen Sie dafür einen Antrag. Legen Sie alle Nachweise bei. ' +
    'Der Antrag muss spätestens zwei Wochen vor dem Ende der Frist bei uns sein. ' +
    'Kommen Unterlagen zu spät, prüfen wir jeden Fall einzeln. Vielleicht können wir sie dann noch annehmen.',
  leicht:
    'Sie brauchen mehr Zeit?\nDann schreiben Sie uns einen Brief.\nLegen Sie alle Papiere in den Brief.\n' +
    'Der Brief muss früh bei uns sein.\nDas heißt: 2 Wochen vor dem letzten Tag.\n' +
    'Kommt ein Papier zu spät?\nDann schauen wir es trotzdem an.',
};

const WORD = /[A-Za-zÄÖÜäöüß0-9]+/g;

/** Vereinfachte Regel: Jede Gruppe von Vokalen zählt als eine Silbe. */
function syllables(word: string): number {
  return (word.toLowerCase().match(/[aeiouyäöü]+/g) ?? []).length;
}
const isLong = (word: string) => syllables(word) >= 4;

function analyse(text: string) {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const lengths = sentences.map((s) => (s.match(WORD) ?? []).length);
  const words = text.match(WORD) ?? [];
  const long = words.filter(isLong).length;
  return {
    sentences: sentences.length,
    avg: lengths.reduce((a, b) => a + b, 0) / Math.max(1, sentences.length),
    max: Math.max(0, ...lengths),
    words: words.length,
    long,
  };
}

/** Text mit markierten langen Wörtern (unterstrichen und hinterlegt) */
function Marked({ text }: { text: string }) {
  const parts = text.split(/([A-Za-zÄÖÜäöüß0-9]+)/);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 && isLong(p) ? (
          <mark key={i} className="kgb-mark">
            {p}
          </mark>
        ) : (
          p
        ),
      )}
    </>
  );
}

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });

export function TextSimplifyLab() {
  const [version, setVersion] = useState<Version>('amt');
  const text = TEXTS[version];
  const a = useMemo(() => analyse(text), [text]);

  return (
    <div className="kgb-mini">
      <Playground
        title="Text vereinfachen"
        task={<p>Wechsle die Fassung.</p>}
        onReset={() => {
          setVersion('amt');
        }}
        controls={
<Segmented label="Fassung" value={version} options={VERSIONS} onChange={setVersion} />
        }
        preview={
          <div className="kgb-letter" data-a11y-demo={version === 'amt' ? 'bad' : undefined}>
            <p className={`kgb-letter-text${version === 'leicht' ? ' kgb-lines' : ''}`} lang="de">
              <Marked text={text} />
            </p>
          </div>
        }
        computed={[
          { label: 'Wörter je Satz', value: `Ø ${fmt(a.avg)}` },
          { label: 'Längster Satz', value: `${a.max} Wörter` },
          { label: 'Lange Wörter', value: `${a.long} von ${a.words}` },
        ]}
        result={
          <p>
            {version === 'amt' &&
              'Lange Sätze, viele Hauptwörter, Passiv, doppelte Verneinung.'}
            {version === 'einfach' &&
              'Gleicher Inhalt: kurze Sätze, aktive Verben, eine Aussage pro Satz. Einfache Sprache.'}
            {version === 'leicht' &&
              'Jeder Satz eine Zeile, Zahl als Ziffer. Ungeprüfter Entwurf: Leichte Sprache prüft die Zielgruppe.'}
          </p>
        }
        note="Markiert: ab 4 Silben, grob gezählt."
      />
    </div>
  );
}

/* ================================================================ 2. Bei Eingabe (3.2.2) */

const COUNTRIES = [
  { value: 'de', label: 'Deutschland', currency: 'Euro' },
  { value: 'at', label: 'Österreich', currency: 'Euro' },
  { value: 'ch', label: 'Schweiz', currency: 'Franken' },
] as const;
type Country = (typeof COUNTRIES)[number]['value'];
const countryOf = (v: Country) => COUNTRIES.find((c) => c.value === v)!;

export function OnInputLab() {
  const uid = useId().replace(/:/g, '');
  const [variant, setVariant] = useState<Variant>('bad');
  const [choice, setChoice] = useState<Country>('de');
  const [page, setPage] = useState<Country>('de');
  const [changes, setChanges] = useState(0);
  const [loads, setLoads] = useState(0);
  // „↓“ gedrückt, aber der Fokus stand nicht auf dem Auswahlfeld
  const [missed, setMissed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  const titleRef = useRef<HTMLParagraphElement>(null);
  const focusNext = useRef(false);
  const { focus, update } = useFocusIn(rootRef);

  const reset = (next: Variant = variant) => {
    // Neue Runde: Der Fokus beginnt wieder außerhalb der Mini-Seite
    const active = document.activeElement;
    if (active instanceof HTMLElement && rootRef.current?.contains(active)) active.blur();
    setVariant(next);
    setChoice('de');
    setPage('de');
    setChanges(0);
    setLoads(0);
    setMissed(false);
  };

  // Simulierter Seitenwechsel: neuer Inhalt, der Fokus springt an den Anfang der „neuen Seite“
  const go = (v: Country) => {
    setPage(v);
    setLoads((n) => n + 1);
    focusNext.current = true;
  };

  useEffect(() => {
    if (!focusNext.current) return;
    focusNext.current = false;
    titleRef.current?.focus();
    update();
  }, [loads, update]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    go(choice);
  };

  // Knopf für „↓“: ein künstlicher Tastendruck ändert den Wert nicht von selbst, deshalb macht das die Demo
  const pressDown = () => {
    const sel = selectRef.current;
    if (!sel || document.activeElement !== sel) {
      setMissed(true);
      return;
    }
    const init = { key: 'ArrowDown', code: 'ArrowDown', bubbles: true, cancelable: true };
    if (sel.dispatchEvent(new KeyboardEvent('keydown', init)) && sel.selectedIndex < sel.options.length - 1) {
      sel.selectedIndex += 1;
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    sel.dispatchEvent(new KeyboardEvent('keyup', init));
  };

  const p = countryOf(page);
  const selectId = `kgb-${uid}-land`;

  return (
    <div className="kgb-mini">
      <Playground
        title="Auswahl ohne Überraschung"
        task={
          <p>
            Drück <kbd>Tab</kbd>, dann <kbd>↓</kbd>. Danach „Gut“.
          </p>
        }
        onReset={() => reset('bad')}
        controls={
          <>
            <Segmented label="Variante" value={variant} options={VARIANTS} onChange={(v) => reset(v)} />
            <div className="kgb-keys">
              <KeyButtons key={variant} stageRef={rootRef} enter={false} />
              <button type="button" className="mgb-key" aria-label="Pfeil nach unten" onMouseDown={(e) => e.preventDefault()} onClick={pressDown}>
                ↓
              </button>
            </div>
          </>
        }
        preview={
          <div ref={rootRef} className="kgb-site" data-a11y-demo={variant}>
            <form className="kgb-site-bar" onSubmit={onSubmit}>
              <label htmlFor={selectId}>Land</label>
              <select
                ref={selectRef}
                id={selectId}
                className="kgb-select"
                value={choice}
                onChange={(e) => {
                  const v = e.target.value as Country;
                  setChoice(v);
                  setChanges((n) => n + 1);
                  setMissed(false);
                  if (variant === 'bad') go(v); // schlecht: jede Änderung wechselt sofort die Seite
                }}
              >
                {COUNTRIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              {variant === 'good' && (
                <button type="submit" className="kgb-btn">
                  Land wechseln
                </button>
              )}
            </form>
            <div className="kgb-site-page">
              <p ref={titleRef} tabIndex={-1} className="kgb-site-title">
                Shop {p.label}
              </p>
              <p className="kgb-site-text">Preise in {p.currency}. Seite {loads + 1} (simuliert)</p>
            </div>
          </div>
        }
        computed={[
          { label: 'change-Ereignisse', value: String(changes) },
          { label: 'Seitenwechsel', value: String(loads), hint: 'simuliert' },
          { label: 'Fokus jetzt', value: focus },
        ]}
        result={
          <p>
            {missed && !focus.startsWith('select')
              ? '↓ wirkt nicht: Der Fokus steht nicht auf dem Feld „Land“. Drück zuerst Tab.'
              : variant === 'bad'
              ? loads > 0
                ? 'Jede Änderung lädt eine neue Seite, der Fokus springt weg. Verstoß gegen 3.2.2.'
                : 'Je nach Browser löst schon ein Pfeiltastendruck ein change-Ereignis aus.'
              : loads > 0
                ? 'Die Seite wechselt erst nach dem Button. Das war gewollt.'
                : 'Blättern ändert nur die Auswahl. Erst der Button wechselt die Seite.'}
          </p>
        }
        note="Simulation: Es lädt keine echte Seite. Der Knopf „↓“ ist nachgebaut."
      />
    </div>
  );
}

/* ================================================================ 3. Zeitlimit (2.2.1, 2.2.6) */

const SESSION = 30; // Sekunden, in echt z.B. 30 Minuten
const WARN_AT = 20; // 2.2.1: mindestens 20 s zum Verlängern

type Phase = 'idle' | 'running' | 'expired';

export function TimeoutLab() {
  const uid = useId().replace(/:/g, '');
  const [variant, setVariant] = useState<Variant>('bad');
  const [phase, setPhase] = useState<Phase>('idle');
  const [left, setLeft] = useState(SESSION);
  const [text, setText] = useState('');
  const [draft, setDraft] = useState<string | null>(null);
  const [extended, setExtended] = useState(0);
  const [alertText, setAlertText] = useState('');
  const deadline = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const reloginRef = useRef<HTMLButtonElement>(null);
  const textRef = useRef(text);
  useEffect(() => {
    textRef.current = text;
  }, [text]);

  const stop = useCallback(() => {
    setPhase('idle');
    setLeft(SESSION);
    setText('');
    setDraft(null);
    setExtended(0);
    setAlertText('');
  }, []);

  const start = () => {
    deadline.current = Date.now() + SESSION * 1000;
    setLeft(SESSION);
    setExtended(0);
    setAlertText('');
    setDraft(null);
    setPhase('running');
  };

  const expire = useCallback(() => {
    const hadFocus = !!rootRef.current?.contains(document.activeElement);
    if (variant === 'good') setDraft(textRef.current);
    setText('');
    setAlertText('');
    setPhase('expired');
    // Der Inhalt wird ersetzt. Lag der Fokus in der Demo, geht er auf „Neu anmelden“, nicht auf body.
    if (hadFocus) requestAnimationFrame(() => reloginRef.current?.focus());
  }, [variant]);

  useEffect(() => {
    if (phase !== 'running') return;
    const tick = () => {
      const s = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setLeft(s);
      if (s <= 0) expire();
      else if (variant === 'good' && s <= WARN_AT) {
        // Einmal ansagen, nicht jede Sekunde: Der Text bleibt gleich, solange die Warnung steht.
        setAlertText((t) => t || 'Deine Sitzung läuft bald ab. Deine Eingaben bleiben gespeichert.');
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [phase, variant, expire]);

  const extend = () => {
    deadline.current = Date.now() + SESSION * 1000;
    setLeft(SESSION);
    setExtended((n) => n + 1);
    setAlertText('');
  };

  const skip = () => {
    if (phase !== 'running') return;
    deadline.current -= 10_000;
    setLeft(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)));
  };

  const relogin = () => {
    if (draft !== null) setText(draft);
    setDraft(null);
    start();
  };

  const warn = variant === 'good' && phase === 'running' && left <= WARN_AT;
  const textId = `kgb-${uid}-msg`;

  let dataValue: string;
  if (phase === 'expired') dataValue = draft !== null ? `gespeichert (${draft.length} Zeichen)` : 'verloren';
  else dataValue = `${text.length} Zeichen`;

  let result: ReactNode;
  if (phase === 'idle') result = 'Starte die Sitzung. „10 s vorspulen“ spart Warten.';
  else if (phase === 'running')
    result = warn
      ? 'Gewarnt, 20 Sekunden für eine einfache Aktion: das Minimum aus 2.2.1.'
      : variant === 'bad'
        ? 'Keine Anzeige, keine Warnung.'
        : 'Restzeit sichtbar. Bei 20 Sekunden kommt eine Warnung.';
  else
    result =
      draft !== null
        ? 'Abgelaufen, aber der Entwurf ist gespeichert und nach der Anmeldung wieder da.'
        : 'Still abgemeldet, der Text ist weg. Verstoß gegen 2.2.1.';

  return (
    <div className="kgb-mini">
      <Playground
        title="Sitzung mit Zeitlimit"
        task={<p>Starten, tippen, vorspulen.</p>}
        onReset={() => {
          setVariant('bad');
          stop();
        }}
        controls={
          <>
            <Segmented
              label="Variante"
              value={variant}
              options={VARIANTS}
              onChange={(v) => {
                setVariant(v);
                stop();
              }}
            />
            <div className="kgb-ctrl-row">
              <button type="button" className="kgb-btn" onClick={start}>
                {phase === 'idle' ? 'Starten' : 'Neu starten'}
              </button>
              <button type="button" className="kgb-btn kgb-btn-ghost" onClick={skip} disabled={phase !== 'running'}>
                10 s vorspulen
              </button>
            </div>
          </>
        }
        preview={
          <div ref={rootRef} className="kgb-session" data-a11y-demo={variant}>
            {phase === 'expired' ? (
              <div className="kgb-out">
                <p className="kgb-out-title">Abgemeldet</p>
                <p className="kgb-out-text">
                  {draft !== null ? 'Dein Entwurf ist gespeichert.' : 'Deine Sitzung ist abgelaufen.'}
                </p>
                <button ref={reloginRef} type="button" className="kgb-btn" onClick={relogin}>
                  Neu anmelden
                </button>
              </div>
            ) : (
              <>
                <div className="kgb-session-bar">
                  <label htmlFor={textId} className="kgb-label">
                    Nachricht an den Support
                  </label>
                  {variant === 'good' && phase === 'running' && <span className="kgb-time">Noch {left} s</span>}
                </div>
                {variant === 'good' && phase === 'running' && (
                  <div className="kgb-progress" aria-hidden="true">
                    <span style={{ width: `${(left / SESSION) * 100}%` }} />
                  </div>
                )}
                <input
                  id={textId}
                  type="text"
                  className="kgb-textarea"
                  value={text}
                  disabled={phase !== 'running'}
                  onChange={(e) => setText(e.target.value)}
                />
              </>
            )}
            {/* Live-Region von Anfang an im DOM. Ihr Text kommt erst mit der Warnung und bleibt dann gleich. */}
            <div className={warn ? 'kgb-warn' : undefined}>
              <p role="alert" className={alertText ? 'kgb-warn-text' : 'kgb-sr'}>
                {alertText}
              </p>
              {warn && (
                <button type="button" className="kgb-btn" onClick={extend}>
                  Verlängern
                </button>
              )}
            </div>
          </div>
        }
        computed={[
          { label: 'Restzeit', value: phase === 'running' ? `${left} s` : phase === 'expired' ? '0 s' : `${SESSION} s` },
          { label: 'Eingabe', value: dataValue },
          { label: 'Verlängert', value: `${extended} ×` },
        ]}
        result={<p>{result}</p>}
        note={`Verkürzt: ${SESSION} s statt z.B. 30 min. Hinweis statt modalem Dialog.`}
      />
    </div>
  );
}
