'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { Icon } from '@/components/react/Icon';
import '../../../../styles/demos/navigation-seitentitel.css';

/*
 * Demos für accessibility/navigation-seitentitel.
 * Alle Messwerte kommen aus dem echten DOM (document.activeElement, textContent, getComputedStyle).
 * Was ein Screenreader sagen würde, ist eine eigene, stark vereinfachte Ausgabe und so beschriftet.
 * Der echte document.title dieser Seite wird nie geändert: Die Mini-App zeigt ihren Titel in einer Box.
 * Kein Fokus wird festgehalten. Links in den Demos navigieren nicht (preventDefault).
 */

type Variant = 'bad' | 'good';

const noNav = (e: MouseEvent) => e.preventDefault();

function textOf(el: Element): string {
  const t = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  return t.length > 34 ? `${t.slice(0, 32)}…` : t;
}

function VariantSwitch({ id, variant, onChange }: { id: string; variant: Variant; onChange: (v: Variant) => void }) {
  return (
    <fieldset className="gb-switch">
      <legend className="sr-only">Variante der Demo</legend>
      {(['bad', 'good'] as const).map((v) => (
        <label key={v} className="gb-switch-opt" data-variant={v}>
          <input type="radio" name={`${id}-variant`} value={v} checked={variant === v} onChange={() => onChange(v)} />
          <Icon name={v === 'bad' ? 'cross' : 'check'} size={15} strokeWidth={2.5} />
          {v === 'bad' ? 'Schlecht' : 'Gut'}
        </label>
      ))}
    </fieldset>
  );
}

function Verdict({ ok, label }: { ok: boolean; label?: string }) {
  return (
    <span className={`verdict verdict-${ok ? 'good' : 'bad'}`}>
      <Icon name={ok ? 'check' : 'cross'} size={16} strokeWidth={2.5} />
      {label ?? (ok ? 'Gut:' : 'Schlecht:')}
    </span>
  );
}

/* ================================================================ 1. Mini-SPA */

interface Page {
  id: string;
  nav: string;
  heading: string;
  text: string;
  title: string;
  link: { to: string; label: string };
}

const PAGES: Page[] = [
  {
    id: 'start',
    nav: 'Start',
    heading: 'Willkommen bei Mein Shop',
    text: 'Neu im Shop.',
    title: 'Startseite – Mein Shop',
    link: { to: 'rucksaecke', label: 'Zu den Rucksäcken' },
  },
  {
    id: 'rucksaecke',
    nav: 'Rucksäcke',
    heading: 'Rucksäcke',
    text: '12 Modelle.',
    title: 'Rucksäcke – Mein Shop',
    link: { to: 'kontakt', label: 'Schreib uns' },
  },
  {
    id: 'kontakt',
    nav: 'Kontakt',
    heading: 'Kontakt',
    text: 'Wir helfen gern.',
    title: 'Kontakt – Mein Shop',
    link: { to: 'start', label: 'Zur Startseite' },
  },
];

interface Measure {
  focus: string;
  title: string;
  live: string;
  speech: string[];
}

function MiniApp({ variant, announce, onMeasure }: { variant: Variant; announce: boolean; onMeasure: (m: Measure) => void }) {
  const good = variant === 'good';
  const [route, setRoute] = useState('start');
  const [title, setTitle] = useState(PAGES[0].title);
  const [live, setLive] = useState('');
  const pending = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);
  const page = PAGES.find((p) => p.id === route) ?? PAGES[0];

  const navigate = (to: string) => (e: MouseEvent) => {
    e.preventDefault();
    if (to === route) return;
    pending.current = true;
    setRoute(to);
    const next = PAGES.find((p) => p.id === to) ?? PAGES[0];
    if (good) {
      // Gut: Titel neu setzen. Die Live-Region steht schon im DOM, erst leeren, dann neuer Text.
      setTitle(next.title);
      setLive('');
      if (announce) window.setTimeout(() => setLive(`${next.nav}, Seite geladen`), 60);
    }
  };

  // Nach dem Wechsel: Gut setzt den Fokus auf die Überschrift. Danach wird gemessen.
  useEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    if (good) headingRef.current?.focus();
    const timer = window.setTimeout(() => {
      const a = document.activeElement;
      const root = rootRef.current;
      let focus: string;
      if (!a || a === document.body) focus = 'body (Fokus ist verloren gegangen)';
      else if (root?.contains(a)) focus = `${a.tagName.toLowerCase()} „${textOf(a)}“`;
      else focus = `${a.tagName.toLowerCase()} außerhalb der Mini-App`;
      const liveText = liveRef.current ? liveRef.current.textContent ?? '' : '';
      const speech: string[] = [];
      if (good && a && a === headingRef.current) speech.push(`„${textOf(a)}, Überschrift“`);
      if (liveText) speech.push(`höflich: „${liveText}“`);
      if (speech.length === 0) {
        speech.push(
          a === document.body
            ? '(nichts: kein Ladevorgang, kein Fokusziel)'
            : '(nichts Neues: Fokus bleibt auf dem alten Link)',
        );
      }
      onMeasure({ focus, title: titleRef.current?.textContent ?? '', live: liveRef.current ? liveText || '(leer)' : 'keine', speech });
    }, 160);
    return () => window.clearTimeout(timer);
  }, [route, good, onMeasure]);

  return (
    <div ref={rootRef}>
      <div className="nvt-tab">
        <span className="nvt-tab-label">Tab-Titel:</span>
        <span ref={titleRef} className={`nvt-tab-title ${good && route !== 'start' ? 'is-changed' : ''}`}>
          {title}
        </span>
      </div>
      <nav className="nvt-appnav" aria-label="Mini-App-Menü">
        <ul>
          {PAGES.map((p) => (
            <li key={p.id}>
              <a
                href={`#${p.id}`}
                onClick={navigate(p.id)}
                className={!good && p.id === route ? 'is-current' : undefined}
                aria-current={good && p.id === route ? 'page' : undefined}
              >
                {p.nav}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div key={route} className="nvt-view">
        <h4 ref={headingRef} className="nvt-view-h" tabIndex={good ? -1 : undefined}>
          {page.heading}
        </h4>
        <p>
          {page.text}{' '}
          <a href={`#${page.link.to}`} onClick={navigate(page.link.to)}>
            {page.link.label}
          </a>
        </p>
      </div>
      {good && (
        <div className="nvt-live-row">
          <span className="nvt-live-label" aria-hidden="true">
            Live-Region:
          </span>
          <p ref={liveRef} role="status" className="nvt-live">
            {live}
          </p>
        </div>
      )}
    </div>
  );
}

export function SpaRouteDemo() {
  const [variant, setVariant] = useState<Variant>('bad');
  const [announce, setAnnounce] = useState(false);
  const [m, setM] = useState<Measure | null>(null);
  const id = useId();
  const good = variant === 'good';

  useEffect(() => setM(null), [variant, announce]);

  return (
    <section className="gb not-prose nvt-demo" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="play" size={14} /> Ausprobieren
          </p>
          <h3 id={`${id}-t`} className="gb-title">
            Mini-App: Seitenwechsel
          </h3>
        </div>
        <VariantSwitch id={id} variant={variant} onChange={setVariant} />
      </header>
      <p className="gb-task">
        Klick einen Link, auch den im Text. Tab-Titel simuliert, die <code>h4</code> spielt die <code>h1</code>.
      </p>

      <div className="nvt-stage" data-a11y-demo={variant} role="group" aria-label={`Mini-App, Variante ${good ? 'gut' : 'schlecht'}`}>
        <MiniApp key={`${variant}-${announce}`} variant={variant} announce={announce} onMeasure={setM} />
      </div>

      <div className="nvt-opts">
        <label className="nvt-check">
          <input type="checkbox" checked={announce} disabled={!good} onChange={(e) => setAnnounce(e.target.checked)} />
          Zusätzlich ansagen (Live-Region){good ? '' : ', nur bei Gut'}
        </label>
      </div>

      <div className="nvt-out" aria-live="off">
        <dl>
          <div>
            <dt>activeElement</dt>
            <dd>{m ? m.focus : '–'}</dd>
          </div>
          <div>
            <dt>Tab-Titel</dt>
            <dd>{m ? m.title : '–'}</dd>
          </div>
          <div>
            <dt>Live-Region</dt>
            <dd>{m ? m.live : '–'}</dd>
          </div>
          <div>
            <dt>Ausgabe (vereinfacht)</dt>
            <dd>
              {m ? (
                <ul className="nvt-speech">
                  {m.speech.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              ) : (
                '–'
              )}
            </dd>
          </div>
        </dl>
      </div>

      <p className="nvt-note">
        <Verdict ok={good} />{' '}
        {good ? (
          <>
            Neuer Titel, Fokus auf der Überschrift, <code>aria-current</code> im Menü.
          </>
        ) : (
          <>Nur der Inhalt wechselt. Titel, Fokus und Menü-Zustand nicht.</>
        )}
      </p>
    </section>
  );
}

/* ================================================================ 2. Breadcrumb-Baukasten */

type Sep = 'border' | 'hidden' | 'text' | 'content';
type Last = 'current' | 'text' | 'link';

const CRUMBS = ['Start', 'Outdoor', 'Rucksäcke'];

interface CrumbMeasure {
  items: number;
  sep: string;
  current: string;
  speech: string;
}

function crumbMarkup(sep: Sep, last: Last): string {
  const sepHtml = sep === 'text' ? '<span>/</span> ' : sep === 'hidden' ? '<span aria-hidden="true">/</span> ' : '';
  const lines = CRUMBS.map((c, i) => {
    const isLast = i === CRUMBS.length - 1;
    const pre = i > 0 ? sepHtml : '';
    if (!isLast) return `    <li>${pre}<a href="/${i === 0 ? '' : 'outdoor/'}">${c}</a></li>`;
    if (last === 'text') return `    <li>${pre}<span>${c}</span></li>`;
    return `    <li>${pre}<a href="/outdoor/rucksaecke/"${last === 'current' ? ' aria-current="page"' : ''}>${c}</a></li>`;
  });
  const css =
    sep === 'border'
      ? '\n<!-- CSS: li + li::before { content: ""; border-right: 1px solid; transform: rotate(15deg); } -->'
      : sep === 'content'
        ? '\n<!-- CSS: li + li::before { content: "/"; } -->'
        : '';
  return `<nav aria-label="Brotkrumen">\n  <ol>\n${lines.join('\n')}\n  </ol>\n</nav>${css}`;
}

export function BreadcrumbBuilder() {
  const [sep, setSep] = useState<Sep>('text');
  const [last, setLast] = useState<Last>('link');
  const [m, setM] = useState<CrumbMeasure | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const id = useId();

  // Nach jedem Rendern aus dem echten DOM messen
  useLayoutEffect(() => {
    const nav = navRef.current;
    const ol = nav?.querySelector('ol');
    if (!nav || !ol) return;
    const lis = Array.from(ol.children) as HTMLElement[];
    const second = lis[1];
    const before = second ? getComputedStyle(second, '::before').content : 'none';
    const span = second?.querySelector('.nvt-sep');
    let sepText: string;
    if (span) sepText = span.getAttribute('aria-hidden') === 'true' ? '<span aria-hidden="true">/</span> im DOM' : '<span>/</span> im DOM, ohne aria-hidden';
    else if (before && before !== 'none' && before !== 'normal' && before !== '""') sepText = `::before mit content: ${before}`;
    else sepText = '::before ohne Text (nur Rahmen)';
    const cur = nav.querySelector('[aria-current]');
    const current = cur ? `${cur.tagName.toLowerCase()} „${textOf(cur)}“, aria-current="${cur.getAttribute('aria-current')}"` : 'kein Element';

    // Vereinfachte Ausgabe: geht die Einträge durch, wie eine Leseansicht es grob tun würde
    const parts: string[] = [`Navigation „${nav.getAttribute('aria-label')}“`, `Liste, ${lis.length} Einträge`];
    lis.forEach((li, i) => {
      if (i > 0) {
        const s = li.querySelector('.nvt-sep');
        if (s && s.getAttribute('aria-hidden') !== 'true') parts.push('„Schrägstrich“');
        const c = getComputedStyle(li, '::before').content;
        if (!s && c && c !== 'none' && c !== 'normal' && c !== '""') parts.push('„Schrägstrich“ (je nach Browser)');
      }
      const a = li.querySelector('a');
      if (a) parts.push(`Link ${textOf(a)}${a.getAttribute('aria-current') === 'page' ? ', aktuelle Seite' : ''}`);
      else parts.push(textOf(li).replace(/^\/\s*/, ''));
    });
    setM({ items: lis.length, sep: sepText, current, speech: parts.join(' · ') });
  }, [sep, last]);

  const sepOk = sep === 'border' || sep === 'hidden';
  const lastOk = last !== 'link';
  const ok = sepOk && lastOk;

  return (
    <section className="gb not-prose nvt-demo" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="play" size={14} /> Playground
          </p>
          <h3 id={`${id}-t`} className="gb-title">
            Breadcrumb-Baukasten
          </h3>
        </div>
      </header>
      <p className="gb-task">Wähl Trennzeichen und letzten Eintrag. Was landet in der Ansage?</p>

      <div className="nvt-opts">
        <label className="nvt-field">
          Trennzeichen
          <select value={sep} onChange={(e) => setSep(e.target.value as Sep)}>
            <option value="text">Text „/“ im HTML</option>
            <option value="hidden">Text mit aria-hidden</option>
            <option value="content">CSS content: „/“</option>
            <option value="border">CSS-Rahmen (wie APG)</option>
          </select>
        </label>
        <label className="nvt-field">
          Letzter Eintrag
          <select value={last} onChange={(e) => setLast(e.target.value as Last)}>
            <option value="link">Link ohne aria-current</option>
            <option value="current">Link mit aria-current</option>
            <option value="text">Nur Text, kein Link</option>
          </select>
        </label>
      </div>

      <div className="nvt-stage" data-a11y-demo={ok ? 'good' : 'bad'}>
        <nav ref={navRef} className="nvt-crumbs" data-sep={sep} aria-label="Brotkrumen (Beispiel)">
          <ol>
            {CRUMBS.map((c, i) => {
              const isLast = i === CRUMBS.length - 1;
              return (
                <li key={c}>
                  {i > 0 && sep === 'text' && <span className="nvt-sep">/</span>}
                  {i > 0 && sep === 'hidden' && (
                    <span className="nvt-sep" aria-hidden="true">
                      /
                    </span>
                  )}
                  {isLast && last === 'text' ? (
                    <span className="nvt-crumb-text">{c}</span>
                  ) : (
                    <a href="#" onClick={noNav} aria-current={isLast && last === 'current' ? 'page' : undefined}>
                      {c}
                    </a>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      <div className="nvt-out" aria-live="off">
        <dl>
          <div>
            <dt>Trennzeichen</dt>
            <dd>
              <code>{m?.sep ?? '–'}</code>
            </dd>
          </div>
          <div>
            <dt>aria-current</dt>
            <dd>{m?.current ?? '–'}</dd>
          </div>
          <div>
            <dt>Ausgabe (vereinfacht)</dt>
            <dd className="nvt-speech">{m?.speech ?? '–'}</dd>
          </div>
        </dl>
      </div>

      <p className="nvt-note">
        <Verdict ok={ok} />{' '}
        {!sepOk
          ? 'Das Trennzeichen ist Text und kann mitgelesen werden. Das ist Rauschen.'
          : last === 'link'
            ? 'Der letzte Link führt zur aktuellen Seite, sagt das aber nicht.'
            : last === 'text'
              ? 'Erlaubt: Ist der aktuelle Eintrag kein Link, ist aria-current laut APG optional.'
              : 'So steht es im APG-Muster: Trenner ohne Text, aria-current="page" am aktuellen Link.'}
      </p>
      <details className="nvt-details">
        <summary>Aktuelles HTML</summary>
        <pre className="nvt-code">
          <code>{crumbMarkup(sep, last)}</code>
        </pre>
      </details>
    </section>
  );
}

/* ================================================================ 3. Linktexte */

type LinkMode = 'more' | 'hidden' | 'labelledby' | 'label' | 'title';

const CARDS = [
  { id: 'jacke', title: 'Regenjacke Nordwind' },
  { id: 'schuh', title: 'Wanderschuh Alpin' },
  { id: 'rucksack', title: 'Rucksack Gipfel 30' },
];

/** Stark vereinfachte Namensberechnung: aria-labelledby, dann aria-label, dann Textinhalt */
function simpleName(el: HTMLElement): string {
  const by = el.getAttribute('aria-labelledby');
  if (by) {
    return by
      .split(/\s+/)
      .map((ref) => document.getElementById(ref)?.textContent ?? '')
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  const label = el.getAttribute('aria-label');
  if (label?.trim()) return label.trim();
  return (el.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** Sichtbarer Text: Textinhalt ohne visuell versteckte Teile */
function visibleText(el: HTMLElement): string {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.nvt-vh').forEach((n) => n.remove());
  return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
}

interface LinkRow {
  name: string;
  visible: string;
  contains: boolean;
  starts: boolean;
}

export function LinkTextLab() {
  const [mode, setMode] = useState<LinkMode>('more');
  const [rows, setRows] = useState<LinkRow[]>([]);
  const listRef = useRef<HTMLUListElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const links = Array.from(listRef.current?.querySelectorAll<HTMLAnchorElement>('a') ?? []);
    setRows(
      links.map((a) => {
        const name = simpleName(a);
        const visible = visibleText(a);
        const n = name.toLowerCase();
        const v = visible.toLowerCase();
        return { name, visible, contains: n.includes(v), starts: n.startsWith(v) };
      }),
    );
  }, [mode]);

  const names = rows.map((r) => r.name);
  const allSame = names.length > 1 && names.every((n) => n === names[0]);
  const labelOk = rows.every((r) => r.contains);
  const ok = !allSame && labelOk;

  return (
    <section className="gb not-prose nvt-demo" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="play" size={14} /> Playground
          </p>
          <h3 id={`${id}-t`} className="gb-title">
            Drei Mal „Mehr“?
          </h3>
        </div>
      </header>
      <p className="gb-task">Wähl eine Technik. Unten steht, was in einer Linkliste ankommt.</p>

      <div className="nvt-opts">
        <label className="nvt-field">
          Linktext
          <select value={mode} onChange={(e) => setMode(e.target.value as LinkMode)}>
            <option value="more">Nur „Mehr“</option>
            <option value="hidden">„Mehr“ + visuell versteckter Text</option>
            <option value="labelledby">„Mehr“ + aria-labelledby</option>
            <option value="label">aria-label ohne „Mehr“</option>
            <option value="title">Titel selbst als Link</option>
          </select>
        </label>
      </div>

      <div className="nvt-stage" data-a11y-demo={ok ? 'good' : 'bad'}>
        <ul ref={listRef} className="nvt-cards">
          {CARDS.map((c) => {
            const tId = `${id}-${c.id}-t`;
            const lId = `${id}-${c.id}-l`;
            return (
              <li key={c.id} className="nvt-card">
                {mode === 'title' ? (
                  <p className="nvt-card-title">
                    <a href="#" onClick={noNav}>
                      {c.title}
                    </a>
                  </p>
                ) : (
                  <>
                    <p className="nvt-card-title" id={tId}>
                      {c.title}
                    </p>
                    {mode === 'more' && (
                      <a href="#" onClick={noNav}>
                        Mehr
                      </a>
                    )}
                    {mode === 'hidden' && (
                      <a href="#" onClick={noNav}>
                        Mehr<span className="nvt-vh"> über {c.title}</span>
                      </a>
                    )}
                    {mode === 'labelledby' && (
                      <a href="#" onClick={noNav} id={lId} aria-labelledby={`${lId} ${tId}`}>
                        Mehr
                      </a>
                    )}
                    {mode === 'label' && (
                      <a href="#" onClick={noNav} aria-label={`Details zu ${c.title}`}>
                        Mehr
                      </a>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="nvt-out" aria-live="off">
        <p className="nvt-out-title">Linkliste, vereinfachte Namensberechnung</p>
        <ol className="nvt-speech">
          {rows.map((r, i) => (
            <li key={i}>
              „{r.name}“{' '}
              {r.contains ? (
                <span className="nvt-ok">{r.starts ? '✓ sichtbarer Text vorn' : '✓ sichtbarer Text enthalten'}</span>
              ) : (
                <span className="nvt-bad">✗ „{r.visible}“ fehlt im Namen</span>
              )}
            </li>
          ))}
        </ol>
      </div>

      <p className="nvt-note">
        <Verdict ok={ok} />{' '}
        {mode === 'more' &&
          'Der Titel steht im selben Listeneintrag, das reicht für 2.4.4 knapp. In der Linkliste hörst du aber dreimal dasselbe.'}
        {mode === 'hidden' && 'Sichtbar „Mehr“, im Namen „Mehr über …“. Der sichtbare Text steht vorn.'}
        {mode === 'labelledby' && 'Der Name setzt sich aus „Mehr“ und dem Titel zusammen. Kein doppelter Text im DOM.'}
        {mode === 'label' &&
          'aria-label ersetzt „Mehr“ ganz. Wer per Sprache „Klick Mehr“ sagt, trifft den Link nicht (2.5.3).'}
        {mode === 'title' && 'Am einfachsten: Der Titel ist der Link. Kein Extra-Text nötig.'}
      </p>
    </section>
  );
}
