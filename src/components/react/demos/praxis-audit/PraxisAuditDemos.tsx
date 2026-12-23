'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { announce, getName, getRole, roleLabel } from '@/lib/a11y';
import { AXE_META, AXE_RESULT, CATEGORIES, FINDINGS, type Category } from './findings';
import { BAD_PAGE, GOOD_PAGE } from './pages';
import '../../../../styles/mini-goodbad.css';
import '../../../../styles/demos/praxis-audit.css';

/*
 * Demos für accessibility/praxis-audit.
 * 1. AuditPagePlayground: die Beispielseite im iframe (srcdoc, gleiche Herkunft, damit die Lektion
 *    Fokus und Tab-Stopps messen kann). Das axe-Ergebnis ist vorab gemessen (findings.ts): axe-core
 *    im iframe zur Laufzeit zu laden scheitert, weil der Bundler den Quelltext von axe umschreibt. Die fehlerhafte Version
 *    liegt in einem Bereich mit data-a11y-demo="bad". Der Rahmen ist ein scrollbarer Bereich mit
 *    tabindex="0", role="region" und Namen. Keine Tastaturfalle: Tab führt aus dem iframe hinaus,
 *    der Pseudo-Dialog schließt mit Escape und „Schließen“.
 * 2. ScreenReaderLists: vereinfachte Elementlisten wie im Screenreader (Überschriften, Landmarks …),
 *    aus dem HTML der beiden Seiten berechnet (DOMParser, kein Skript läuft).
 * 3. AutoManualSplit: Abbildung aus dem gemessenen axe-Ergebnis (findings.ts).
 * 4. FindingTracker: Befunde abhaken und aufdecken. Nichts wird gespeichert, keine Punkte.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="pxa-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Die Beispielseite                                                                        */
/* ------------------------------------------------------------------------------------------ */

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

/** Elemente, die per Tab erreichbar sind (vereinfacht: tabIndex >= 0, sichtbar, nicht deaktiviert). Ein modaler Dialog sperrt den Rest. */
function tabStops(doc: Document): HTMLElement[] {
  const root = doc.querySelector('dialog:modal') ?? doc;
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !(el as HTMLButtonElement).disabled &&
      el.getClientRects().length > 0 &&
      !el.closest('dialog:not([open])'),
  );
}

interface DemoWindow extends Window {
  demo?: { startBanner: () => void; stopBanner: () => void };
}

export function AuditPagePlayground({
  fixable = false,
  startFixed = false,
}: {
  fixable?: boolean;
  startFixed?: boolean;
}) {
  const [fixed, setFixed] = useState(startFixed);
  const [banner, setBanner] = useState(false);
  const [focus, setFocus] = useState('noch nichts');
  const [stops, setStops] = useState<number | null>(null);
  const [height, setHeight] = useState(900);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  /** Zuletzt fokussiertes Element der Beispielseite. Null: Tab beginnt oben. */
  const lastRef = useRef<HTMLElement | null>(null);
  const bannerRef = useRef(banner);
  const bound = useRef(new WeakSet<Document>());

  useEffect(() => {
    bannerRef.current = banner;
    const win = frameRef.current?.contentWindow as DemoWindow | null;
    if (!win?.demo) return;
    if (banner) win.demo.startBanner();
    else win.demo.stopBanner();
  }, [banner]);

  /** Misst und hört auf Fokus. Läuft beim load-Ereignis und einmal nach dem Mounten (das iframe kann vor der Hydration fertig sein). */
  const attach = useCallback(() => {
    const frame = frameRef.current;
    const doc = frame?.contentDocument;
    const win = frame?.contentWindow as DemoWindow | null;
    if (!doc || !win || !doc.querySelector('h1') || bound.current.has(doc)) return;
    bound.current.add(doc);
    lastRef.current = null;
    setFocus('noch nichts');
    setStops(tabStops(doc).length);
    const measure = () => setHeight(Math.ceil(doc.documentElement.getBoundingClientRect().height));
    measure();
    // ResizeObserver aus dem Fenster des iframes, damit er dessen Dokument beobachtet
    const RO = (win as unknown as { ResizeObserver: typeof ResizeObserver }).ResizeObserver;
    new RO(measure).observe(doc.documentElement);
    doc.addEventListener('focusin', (e) => {
      lastRef.current = e.target as HTMLElement;
      setFocus(announce(e.target as Element) || '(ohne Rolle und Namen)');
      setStops(tabStops(doc).length);
    });
    doc.addEventListener('focusout', () => {
      setTimeout(() => {
        const a = doc.activeElement;
        if ((!a || a === doc.body) && lastRef.current) setFocus('nichts, Fokus liegt auf body');
      }, 0);
    });
    if (bannerRef.current) win.demo?.startBanner();
  }, []);

  useEffect(() => {
    // Das iframe kann vor der Hydration fertig geladen sein. Dann kommt kein load mehr: kurz nachsehen.
    const frame = frameRef.current;
    frame?.addEventListener('load', attach);
    attach();
    let tries = 0;
    const timer = setInterval(() => {
      attach();
      if (++tries > 40 || (frame?.contentDocument && bound.current.has(frame.contentDocument))) clearInterval(timer);
    }, 250);
    return () => {
      clearInterval(timer);
      frame?.removeEventListener('load', attach);
    };
  }, [attach, fixed]);

  useEffect(() => {
    const frame = frameRef.current;
    return () => (frame?.contentWindow as DemoWindow | null)?.demo?.stopBanner();
  }, [fixed]);

  /**
   * Taste „Tab“ zum Antippen: setzt den echten Fokus auf den nächsten Tab-Stopp der Beispielseite.
   * Den Ring zeichnet nur die Seite selbst. Nach einem Fingertipp gilt :focus-visible nicht, darum trägt das
   * Element data-kb-focus. Nur die reparierte Seite hat dafür eine Regel, die fehlerhafte bleibt ohne Ring.
   */
  const pressTab = () => {
    const doc = frameRef.current?.contentDocument;
    const box = scrollRef.current;
    if (!doc || !box) return;
    const list = tabStops(doc);
    const active = doc.activeElement;
    const last = lastRef.current?.ownerDocument === doc ? lastRef.current : null;
    const from = active && active !== doc.body ? active : last;
    let next = from
      ? list.find((el) => from !== el && from.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)
      : list[0];
    if (!next && doc.querySelector('dialog:modal')) next = list[0];
    if (!next) {
      // Hinter dem letzten Stopp verlässt Tab die Seite. Der nächste Druck beginnt wieder oben.
      lastRef.current = null;
      (active as HTMLElement | null)?.blur();
      setFocus('Ende: Tab verlässt die Seite');
      return;
    }
    const el = next;
    if (el !== active) {
      el.setAttribute('data-kb-focus', '');
      el.addEventListener('blur', () => el.removeAttribute('data-kb-focus'), { once: true });
      el.focus({ preventScroll: true });
    }
    lastRef.current = el;
    setFocus(announce(el) || '(ohne Rolle und Namen)');
    // Nur den Ausschnitt scrollen, nicht die Lektion. Das iframe ist so hoch wie sein Inhalt.
    const r = el.getBoundingClientRect();
    if (r.top - 12 < box.scrollTop || r.bottom + 12 > box.scrollTop + box.clientHeight) {
      box.scrollTop = r.top - (box.clientHeight - r.height) / 2;
    }
  };

  const reset = () => {
    setFixed(startFixed);
    setBanner(false);
    frameRef.current?.contentWindow?.location.reload();
  };

  const nodes = AXE_RESULT.reduce((sum, r) => sum + r.nodes, 0);
  const computed: ComputedValue[] = [
    { label: 'Per Tab erreichbar', value: stops === null ? '…' : `${stops} Elemente` },
    {
      label: `axe ${AXE_META.version}`,
      value: fixed ? '0 Verstöße' : `${AXE_RESULT.length} Regeln, ${nodes} Stellen`,
    },
  ];

  const label = fixed ? 'reparierte Version' : 'fehlerhafte Version';
  const frame = (
    <div
      ref={scrollRef}
      className="pxa-frame"
      role="region"
      tabIndex={0}
      aria-label={`Beispielseite Kursanmeldung, ${label}, scrollbar`}
    >
      <iframe
        ref={frameRef}
        key={fixed ? 'good' : 'bad'}
        title={`Kursanmeldung VHS Musterstadt (${label})`}
        srcDoc={fixed ? GOOD_PAGE : BAD_PAGE}
        sandbox="allow-scripts allow-same-origin allow-forms"
        onLoad={attach}
        style={{ height }}
      />
    </div>
  );

  return (
    <Mini>
      <Playground
        title={fixable ? 'Vorher und nachher' : 'Die Seite im Test'}
        task={
          fixable ? (
            <p>Geh beide Versionen mit Tab durch.</p>
          ) : (
            <p>Geh mit Tab durch die Seite. Siehst du immer, wo der Fokus ist?</p>
          )
        }
        onReset={reset}
        previewLabel="Beispielseite"
        controls={
          <div className="pxa-ctl-row">
            {fixable && <Toggle label="Reparierte Version" checked={fixed} onChange={setFixed} />}
            <Toggle label="Banner wechselt" checked={banner} onChange={setBanner} />
          </div>
        }
        preview={
          <>
            {fixed ? frame : <div data-a11y-demo="bad">{frame}</div>}
            <div className="pxa-tabrow">
              <div className="mgb-keys" role="group" aria-label="Tasten für die Demo">
                {/* preventDefault: Der Fokus bleibt beim Antippen in der Beispielseite */}
                <button type="button" className="mgb-key" onMouseDown={(e) => e.preventDefault()} onClick={pressTab}>
                  Tab
                </button>
              </div>
              <p>
                <span>Fokus (vereinfacht):</span> <strong>{focus}</strong>
              </p>
            </div>
          </>
        }
        computed={computed}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Vereinfachte Screenreader-Listen                                                         */
/* ------------------------------------------------------------------------------------------ */

type ListKind = 'headings' | 'landmarks' | 'controls' | 'links' | 'images';

const LIST_OPTIONS: { value: ListKind; label: string }[] = [
  { value: 'headings', label: 'Überschriften' },
  { value: 'landmarks', label: 'Landmarks' },
  { value: 'controls', label: 'Formularelemente und Buttons' },
  { value: 'links', label: 'Links' },
  { value: 'images', label: 'Grafiken' },
];

const LANDMARK_ROLES = new Set([
  'banner',
  'navigation',
  'main',
  'contentinfo',
  'complementary',
  'region',
  'search',
  'form',
]);

function visibleIn(el: Element) {
  return !el.closest('[hidden], dialog:not([open]), [aria-hidden="true"]');
}

function listFor(doc: Document, kind: ListKind): string[] {
  const all = Array.from(doc.body.querySelectorAll('*')).filter(visibleIn);
  const quote = (s: string) => (s ? `„${s}“` : '(ohne Namen)');
  if (kind === 'headings')
    return all.filter((el) => /^H[1-6]$/.test(el.tagName)).map((el) => `Ebene ${el.tagName[1]}: ${getName(el).name}`);
  if (kind === 'landmarks')
    return all
      .filter((el) => LANDMARK_ROLES.has(getRole(el)))
      .map((el) => {
        const name = getName(el).name;
        return `${roleLabel(getRole(el))}${el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') ? ` ${quote(name)}` : ''}`;
      });
  if (kind === 'controls')
    return all
      .filter((el) => ['button', 'textbox', 'checkbox', 'combobox', 'radio'].includes(getRole(el)))
      .map((el) => {
        const { name, source } = getName(el);
        return `${roleLabel(getRole(el))} ${quote(name)}${source.startsWith('placeholder') ? ' (Name aus placeholder)' : ''}`;
      });
  if (kind === 'links')
    return all.filter((el) => getRole(el) === 'link').map((el) => `Link ${quote(getName(el).name)}`);
  return all
    .filter((el) => el.tagName === 'IMG')
    .filter((el) => el.getAttribute('alt') !== '')
    .map((el) => {
      const alt = el.getAttribute('alt');
      return alt === null ? 'Grafik ohne alt (Screenreader rät, oft der Dateiname)' : `Grafik ${quote(alt)}`;
    });
}

export function ScreenReaderLists() {
  const [fixed, setFixed] = useState<'bad' | 'good'>('bad');
  const [kind, setKind] = useState<ListKind>('controls');
  const [docs, setDocs] = useState<{ bad: Document; good: Document } | null>(null);

  useEffect(() => {
    const p = new DOMParser();
    setDocs({ bad: p.parseFromString(BAD_PAGE, 'text/html'), good: p.parseFromString(GOOD_PAGE, 'text/html') });
  }, []);

  const lists = useMemo(
    () => (docs ? { bad: listFor(docs.bad, kind), good: listFor(docs.good, kind) } : null),
    [docs, kind],
  );
  const items = lists ? lists[fixed] : [];
  const kindLabel = LIST_OPTIONS.find((o) => o.value === kind)?.label ?? '';

  const preview = (
    <div className="pxa-sr">
      <p className="pxa-sr-head">{kindLabel}: vereinfachte Ausgabe, aus dem HTML berechnet</p>
      {items.length === 0 ? (
        <p className="pxa-sr-empty">Keine Einträge gefunden.</p>
      ) : (
        <ol>
          {items.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ol>
      )}
    </div>
  );

  return (
    <Mini>
      <Playground
        title="Screenreader-Listen"
        task={<p>Wähl eine Liste und vergleich beide Versionen.</p>}
        onReset={() => {
          setFixed('bad');
          setKind('controls');
        }}
        previewLabel="Elementliste"
        controls={
          <div className="pxa-ctl-row">
            <Toggle
              label="Reparierte Version"
              checked={fixed === 'good'}
              onChange={(on) => setFixed(on ? 'good' : 'bad')}
            />
            <Select label="Liste" value={kind} options={LIST_OPTIONS} onChange={setKind} />
          </div>
        }
        preview={fixed === 'bad' ? <div data-a11y-demo="bad">{preview}</div> : preview}
        computed={
          lists ? [{ label: 'Einträge', value: `fehlerhaft ${lists.bad.length}, repariert ${lists.good.length}` }] : []
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Automatisch oder von Hand                                                                */
/* ------------------------------------------------------------------------------------------ */

export function AutoManualSplit() {
  const auto = FINDINGS.filter((f) => f.axe.length > 0);
  const manual = FINDINGS.filter((f) => f.axe.length === 0);
  const total = FINDINGS.length;
  const nodes = AXE_RESULT.reduce((s, r) => s + r.nodes, 0);
  return (
    <figure className="pxa-split">
      <div className="pxa-bar" aria-hidden="true">
        <span className="pxa-bar-auto" style={{ flexGrow: auto.length }}>
          {auto.length}
        </span>
        <span className="pxa-bar-manual" style={{ flexGrow: manual.length }}>
          {manual.length}
        </span>
      </div>
      <div className="pxa-split-cols">
        <div>
          <p className="pxa-split-h pxa-split-h--auto">
            axe meldet: {auto.length} von {total}
          </p>
          <ul>
            {auto.map((f) => (
              <li key={f.id}>
                {f.title} <code>{f.axe.join(', ')}</code>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="pxa-split-h pxa-split-h--manual">
            Nur von Hand: {manual.length} von {total}
          </p>
          <ul>
            {manual.map((f) => (
              <li key={f.id}>
                {f.title}
                {f.axeNote ? ' *' : ''}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption>
        Ergebnis eines axe-Laufs am {AXE_META.date} mit axe-core {AXE_META.version}: {AXE_RESULT.length} Regeln, {nodes}{' '}
        Stellen, gemessen an der fehlerhaften Seite im Startzustand (Dialog zu, Formular nicht abgeschickt),
        Standardregeln. * Die Regel target-size ist standardmäßig aus. Mit runOnly und den WCAG-Tags meldet axe auch die
        kleinen Klickziele, dafür fallen die Best-Practice-Regeln weg.
      </figcaption>
    </figure>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 4. Befund-Tracker                                                                            */
/* ------------------------------------------------------------------------------------------ */

export function FindingTracker() {
  const [cat, setCat] = useState<Category>('struktur');
  const [found, setFound] = useState<Set<number>>(() => new Set());
  const [open, setOpen] = useState<number | null>(null);
  const baseId = useId();

  // Ist eine Auflösung offen, zeigt die Liste nur diesen Befund (hält den Playground kurz)
  const items = open === null ? FINDINGS.filter((f) => f.cat === cat) : FINDINGS.filter((f) => f.id === open);
  const toggleFound = (id: number) =>
    setFound((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <Mini>
      <Playground
        title="Deine Befunde"
        task={<p>Hak ab, was du gefunden hast. „Auflösung“ zeigt Kriterium und Lösung.</p>}
        onReset={() => {
          setCat('struktur');
          setFound(new Set());
          setOpen(null);
        }}
        previewLabel="Checkliste"
        controls={
          <Select
            label="Bereich"
            value={cat}
            options={CATEGORIES}
            onChange={(v) => {
              setCat(v);
              setOpen(null);
            }}
          />
        }
        preview={
          <>
            <ul className="pxa-track" aria-label={`Befunde: ${CATEGORIES.find((c) => c.value === cat)?.label}`}>
              {items.map((f) => {
                const panelId = `${baseId}-p${f.id}`;
                const isOpen = open === f.id;
                return (
                  <li key={f.id}>
                    <div className="pxa-track-row">
                      <label className="pxa-track-check">
                        <input type="checkbox" checked={found.has(f.id)} onChange={() => toggleFound(f.id)} />
                        <span>{f.where}</span>
                      </label>
                      <button
                        type="button"
                        className="pxa-btn pxa-btn--small"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpen(isOpen ? null : f.id)}
                      >
                        Auflösung
                      </button>
                    </div>
                    <div id={panelId} className="pxa-track-panel" hidden={!isOpen}>
                      <p className="pxa-track-title">
                        <strong>{f.title}</strong>{' '}
                        <span className={`pxa-sev pxa-sev--${f.severity.toLowerCase()}`}>{f.severity}</span>
                      </p>
                      <p>
                        <strong>Kriterium:</strong> {f.sc}. {f.why}
                      </p>
                      <pre className="pxa-code">
                        <code>{f.fix}</code>
                      </pre>
                      <p>
                        <strong>axe:</strong>{' '}
                        {f.axe.length
                          ? `meldet es (${f.axe.join(', ')})`
                          : f.axeNote
                            ? 'meldet es im Standardlauf nicht'
                            : 'meldet es nicht, nur von Hand'}
                        .{f.axeNote ? ` ${f.axeNote}` : ''} Mehr dazu:{' '}
                        <Link href={f.lesson.href}>{f.lesson.title}</Link>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
            {open === null && (
              <p className="pxa-track-count">
                Abgehakt: {found.size} von {FINDINGS.length} (nur für dich, nichts wird gespeichert)
              </p>
            )}
          </>
        }
      />
    </Mini>
  );
}
