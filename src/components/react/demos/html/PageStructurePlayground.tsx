'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { getName as libGetName, getRole as libGetRole, isLandmark as libIsLandmark } from '../../../../lib/a11y';
import '../../../../styles/demos/seitenstruktur.css';

/*
 * Seitengerüst-Baukasten: Der Besucher verschiebt header, footer, aside und main und benennt section.
 * Die Vorschau rendert das Gerüst in LivePreview (ohne Skripte). Aus dem DOM der Vorschau lesen wir:
 * - wie viele main sichtbar sind (querySelectorAll('main:not([hidden])')) und ob ein main gerendert wird (getClientRects),
 * - welche Vorfahren jedes main hat (Regel „hierarchically correct main“ aus dem WHATWG-Standard),
 * - die Rollen nach unserer eigenen Tabelle aus HTML-AAM und MDN.
 * Zum Vergleich läuft die vereinfachte Rollenberechnung aus src/lib/a11y.ts auf einer per DOMParser
 * geparsten Kopie desselben HTML. Weichen beide ab, zeigt die Tabelle das an.
 */

type HeaderPos = 'body' | 'twice' | 'main';
type FooterPos = 'body' | 'main';
type SectionName = 'none' | 'labelledby' | 'label' | 'title' | 'broken';
type AsidePos = 'body' | 'main' | 'article' | 'article-named';
type MainMode = 'one' | 'two' | 'hidden' | 'section' | 'none';

interface State {
  header: HeaderPos;
  footer: FooterPos;
  section: SectionName;
  aside: AsidePos;
  main: MainMode;
  search: boolean;
  hosts: boolean;
}

const START: State = { header: 'body', footer: 'body', section: 'none', aside: 'body', main: 'one', search: true, hosts: false };

const pad = (lines: string[], n = 1) => lines.map((l) => (l ? '  '.repeat(n) + l : l));

function siteHeader(search: boolean): string[] {
  const searchLines = search
    ? ['<search>', '  <form>', '    <label>Suche <input type="search" name="q"></label>', '  </form>', '</search>']
    : ['<div class="search">', '  <form>', '    <label>Suche <input type="search" name="q"></label>', '  </form>', '</div>'];
  return [
    '<header class="site">',
    '  <a class="logo" href="#">Frontend-Notizen</a>',
    ...pad(searchLines),
    '  <nav aria-label="Hauptmenü">',
    '    <ul>',
    '      <li><a href="#">Artikel</a></li>',
    '      <li><a href="#">Themen</a></li>',
    '    </ul>',
    '  </nav>',
    '</header>',
  ];
}

const SUB_HEADER = ['<header class="sub">', '  <nav aria-label="Bereichsmenü">', '    <a href="#">CSS</a> · <a href="#">HTML</a>', '  </nav>', '</header>'];

const SITE_FOOTER = ['<footer class="site">', '  <p>© 2026 Frontend-Notizen · <a href="#">Impressum</a></p>', '</footer>'];

const SIDE_ASIDE = ['<aside>', '  <h2>Ähnliche Artikel</h2>', '  <ul>', '    <li><a href="#">Grid oder Flexbox?</a></li>', '  </ul>', '</aside>'];

function sectionOpen(mode: SectionName): string {
  switch (mode) {
    case 'labelledby':
      return '<section aria-labelledby="idee">';
    case 'label':
      return '<section aria-label="Die Grundidee">';
    case 'title':
      return '<section title="Die Grundidee">';
    case 'broken':
      // Tippfehler-Fall: Die id „grundidee“ gibt es nicht, die Überschrift heißt „idee“.
      return '<section aria-labelledby="grundidee">';
    default:
      return '<section>';
  }
}

function article(s: State): string[] {
  const inner: string[] = [
    '<header>',
    '  <h2>Container Queries in der Praxis</h2>',
    '  <p><time datetime="2026-11-28">28.11.2026</time></p>',
    '</header>',
    '<p>Komponenten reagieren auf ihren Platz, nicht aufs Fenster.</p>',
    sectionOpen(s.section),
    '  <h3 id="idee">Die Grundidee</h3>',
    '  <p>Ein Element wird zum Container.</p>',
    '</section>',
  ];
  if (s.aside === 'article' || s.aside === 'article-named') {
    inner.push(
      s.aside === 'article' ? '<aside>' : '<aside aria-label="Siehe auch">',
      '  <h3>Siehe auch</h3>',
      '  <p><a href="#">Media Queries</a></p>',
      '</aside>',
    );
  }
  inner.push('<footer>Abgelegt unter CSS</footer>');
  return ['<article>', ...pad(inner), '</article>'];
}

function buildHtml(s: State): string {
  // Inhalt des Haupt-Bereichs
  const page: string[] = ['<h1>Blog</h1>', ...article(s)];
  const mainInner: string[] = [];
  if (s.header === 'main') mainInner.push(...siteHeader(s.search));
  if (s.hosts) {
    // Angular fügt die geroutete Komponente direkt hinter <router-outlet> als Geschwister ein.
    mainInner.push('<router-outlet></router-outlet>', '<app-post-page>', ...pad(page), '</app-post-page>');
  } else {
    mainInner.push(...page);
  }
  if (s.aside === 'main') mainInner.push(...SIDE_ASIDE);
  if (s.footer === 'main') mainInner.push(...SITE_FOOTER);

  let mainBlock: string[];
  if (s.main === 'none') mainBlock = ['<div class="main">', ...pad(mainInner), '</div>'];
  else mainBlock = ['<main>', ...pad(mainInner), '</main>'];
  if (s.main === 'section') mainBlock = ['<section class="shell">', ...pad(mainBlock), '</section>'];

  const second = ['<h1>Archiv</h1>', '<p>Alle Beiträge nach Jahr.</p>'];
  if (s.main === 'two') mainBlock.push('<main>', ...pad(second), '</main>');
  if (s.main === 'hidden') mainBlock.push('<main hidden>', ...pad(second), '</main>');

  const body: string[] = [];
  if (s.header !== 'main') body.push(...siteHeader(s.search));
  if (s.header === 'twice') body.push(...SUB_HEADER);
  body.push(...mainBlock);
  if (s.aside === 'body') body.push(...SIDE_ASIDE);
  if (s.footer === 'body') body.push(...SITE_FOOTER);

  const out = s.hosts ? ['<app-root>', ...pad(body), '</app-root>'] : body;
  return out.join('\n');
}

// Darstellung in der Vorschau: Jedes Strukturelement zeigt seinen Namen. Nur Optik, keine Bedeutung.
const PREVIEW_CSS = `* { box-sizing: border-box; }
body { padding: 10px; font-size: 14px; background: #faf7fb; }
[hidden] { display: none !important; }
header, nav, main, aside, footer, section, article, search, .main, .search,
app-root, app-post-page, router-outlet {
  display: block; position: relative; margin: 8px 0; padding: 22px 10px 8px;
  border: 2px solid #c9b8d3; border-radius: 8px; background: #fff;
}
header::before, nav::before, main::before, aside::before, footer::before, section::before,
article::before, search::before, .main::before, .search::before,
app-root::before, app-post-page::before, router-outlet::before {
  position: absolute; top: 3px; left: 8px;
  font: 700 11px/1.2 ui-monospace, Consolas, monospace; color: #5b4a63;
}
header::before { content: "<header>"; }
nav::before { content: "<nav>"; }
main::before { content: "<main>"; }
aside::before { content: "<aside>"; }
footer::before { content: "<footer>"; }
section::before { content: "<section>"; }
article::before { content: "<article>"; }
search::before { content: "<search>"; }
.main::before { content: "<div class=main>"; }
.search::before { content: "<div class=search>"; }
app-root::before { content: "<app-root>"; }
app-post-page::before { content: "<app-post-page>"; }
router-outlet::before { content: "<router-outlet> (leer)"; }
main { border-color: #b8105c; }
header.site, footer.site, header.sub { background: #fff1f5; }
aside { background: #f3eef5; }
app-root, app-post-page, router-outlet { border-style: dashed; background: transparent; }
h1, h2, h3, p, ul { margin: 4px 0; }
h1 { font-size: 20px; } h2 { font-size: 16px; } h3 { font-size: 14px; }
ul { padding-left: 18px; }
nav ul { display: flex; flex-wrap: wrap; gap: 4px 14px; list-style: none; padding: 0; }
a { color: #a3135a; }
.logo { font-weight: 700; color: #1e1226; }
input { font: inherit; max-width: 100%; }`;

/* ------------------------------------------------------------------ Analyse */

const CANDIDATES = 'header, footer, main, nav, aside, section, search, form';
// Laut MDN (header/footer) zählen auch Elemente mit der gleichen impliziten Rolle wie diese Vorfahren.
const SCOPE = 'article, aside, main, nav, section, [role="article"], [role="complementary"], [role="main"], [role="navigation"], [role="region"]';
const LANDMARK_ROLES = new Set(['banner', 'contentinfo', 'main', 'navigation', 'complementary', 'region', 'search', 'form']);

interface AccName {
  name: string;
  source: string;
}

/** Zugänglicher Name für Container-Elemente nach accname 1.2: aria-labelledby, aria-label, zuletzt title. */
function accName(el: Element): AccName {
  const doc = el.ownerDocument;
  const ids = el.getAttribute('aria-labelledby')?.trim();
  if (ids) {
    const text = ids
      .split(/\s+/)
      .map((id) => doc.getElementById(id))
      .filter((x): x is HTMLElement => Boolean(x))
      .map((x) => (x.textContent ?? '').replace(/\s+/g, ' ').trim())
      .join(' ')
      .trim();
    if (text) return { name: text, source: 'aria-labelledby' };
  }
  const label = el.getAttribute('aria-label')?.trim();
  if (label) return { name: label, source: 'aria-label' };
  const title = el.getAttribute('title')?.trim();
  if (title) return { name: title, source: 'title' };
  return { name: '', source: '' };
}

interface OwnRole {
  role: string;
  /** Anzeige, z.B. „kein Landmark (sectionheader bzw. generic)“ */
  label: string;
  why: string;
}

function ownRole(el: Element, name: AccName): OwnRole {
  const tag = el.localName;
  const scope = el.parentElement?.closest(SCOPE);
  const scopeTag = scope ? `<${scope.localName}>` : '';
  switch (tag) {
    case 'header':
    case 'footer': {
      const landmark = tag === 'header' ? 'banner' : 'contentinfo';
      const section = tag === 'header' ? 'sectionheader' : 'sectionfooter';
      if (!scope) return { role: landmark, label: landmark, why: 'nicht in article, aside, main, nav oder section' };
      return { role: section, label: `kein Landmark (${section} bzw. generic)`, why: `liegt in ${scopeTag}` };
    }
    case 'main':
      return { role: 'main', label: 'main', why: 'immer' };
    case 'nav':
      return { role: 'navigation', label: 'navigation', why: 'immer' };
    case 'search':
      return { role: 'search', label: 'search', why: 'immer' };
    case 'aside': {
      if (!scope || scope.localName === 'main' || scope.getAttribute('role') === 'main')
        return { role: 'complementary', label: 'complementary', why: scope ? 'liegt in <main>' : 'auf Seitenebene' };
      if (name.name) return { role: 'complementary', label: 'complementary', why: `in ${scopeTag}, hat einen Namen` };
      return { role: 'generic', label: 'generic', why: `in ${scopeTag} ohne Namen` };
    }
    case 'section':
      return name.name
        ? { role: 'region', label: 'region', why: 'hat einen Namen' }
        : { role: 'generic', label: 'generic', why: 'kein zugänglicher Name' };
    case 'form':
      return name.name
        ? { role: 'form', label: 'form', why: 'hat einen Namen' }
        : { role: 'generic', label: 'kein Landmark', why: 'form ohne Namen' };
    default:
      return { role: 'generic', label: 'generic', why: '' };
  }
}

function pathOf(el: Element): string {
  const parts: string[] = [];
  let cur: Element | null = el;
  while (cur && cur.localName !== 'html') {
    parts.unshift(cur.localName === 'div' && cur.classList.contains('main') ? 'div.main' : cur.localName);
    cur = cur.parentElement;
  }
  return parts.join(' > ');
}

interface Row {
  path: string;
  tag: string;
  own: OwnRole;
  ownLandmark: boolean;
  name: AccName;
  lib: string;
  libLandmark: boolean;
  libName: string;
  differs: boolean;
  diffWhy: string;
}

interface Check {
  level: 'fehler' | 'hinweis' | 'ok';
  text: string;
}

interface Analysis {
  rows: Row[];
  hiddenCount: number;
  visibleMains: number;
  hiddenMainDisplay: string | null;
  checks: Check[];
  ownLandmarks: number;
  libLandmarks: number;
}

function diffReason(tag: string, el: Element, own: OwnRole, lib: string): string {
  if (tag === 'section' && el.hasAttribute('title') && !el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby'))
    return 'a11y.ts wertet nur aria-label und aria-labelledby aus. Laut accname 1.2 liefert auch title einen Namen (letzter Schritt).';
  if (tag === 'section' && el.hasAttribute('aria-labelledby') && own.role === 'generic')
    return 'a11y.ts prüft nur, ob aria-labelledby da ist. Die id dahinter fehlt, also gibt es keinen Namen und keine region.';
  if (tag === 'aside' && own.role === 'generic' && lib === 'complementary')
    return 'a11y.ts kennt die Regel nicht, dass ein aside ohne Namen in Sectioning Content nur generic ist (HTML-AAM).';
  return 'Die vereinfachte Berechnung kommt hier zu einem anderen Ergebnis.';
}

/** Hierarchisch korrektes main laut WHATWG: Vorfahren nur html, body, div, form ohne zugänglichen Namen, autonome Custom Elements. */
function badMainAncestors(main: Element): string[] {
  const bad: string[] = [];
  let cur = main.parentElement;
  while (cur) {
    const t = cur.localName;
    const ok = t === 'html' || t === 'body' || t === 'div' || (t === 'form' && !accName(cur).name) || t.includes('-');
    if (!ok) bad.push(t);
    cur = cur.parentElement;
  }
  return bad;
}

function analyse(doc: Document, html: string): Analysis {
  const view = doc.defaultView;
  // Kopie für src/lib/a11y.ts: Dessen getComputedStyle kommt aus dem Hauptfenster und wirft bei Elementen im iframe.
  const copy = new DOMParser().parseFromString(`<!doctype html><html><body>${html}</body></html>`, 'text/html');
  const live = Array.from(doc.body.querySelectorAll(CANDIDATES));
  const parsed = Array.from(copy.body.querySelectorAll(CANDIDATES));

  const rows: Row[] = [];
  let hiddenCount = 0;
  live.forEach((el, i) => {
    // Gemessen: Ein Element in einem Teilbaum mit display: none hat keine Boxen.
    const rendered = el.getClientRects().length > 0 && !el.closest('[aria-hidden="true"]');
    if (!rendered) {
      hiddenCount++;
      return;
    }
    const tag = el.localName;
    const name = accName(el);
    const own = ownRole(el, name);
    const twin = parsed[i];
    const lib = twin && twin.localName === tag ? libGetRole(twin) : '?';
    const libName = twin ? libGetName(twin).name : '';
    const ownLandmark = LANDMARK_ROLES.has(own.role);
    const libLandmark = libIsLandmark(lib);
    const differs = ownLandmark !== libLandmark || (ownLandmark && own.role !== lib);
    rows.push({
      path: pathOf(el),
      tag,
      own,
      ownLandmark,
      name,
      lib,
      libLandmark,
      libName,
      differs,
      diffWhy: differs ? diffReason(tag, el, own, lib) : '',
    });
  });

  const visibleMains = doc.querySelectorAll('main:not([hidden])').length;
  const hiddenMain = doc.querySelector('main[hidden]');
  const hiddenMainDisplay = hiddenMain && view ? view.getComputedStyle(hiddenMain).display : null;

  const checks: Check[] = [];
  if (visibleMains > 1)
    checks.push({ level: 'fehler', text: `Nicht konform: ${visibleMains} main ohne hidden. Der Standard erlaubt höchstens eins.` });
  if (hiddenMain)
    checks.push({
      level: 'ok',
      text: `Das zweite main hat hidden. Gemessen: display: ${hiddenMainDisplay}. Es zählt für die Regel nicht mit und fehlt im Accessibility Tree.`,
    });
  doc.querySelectorAll('main').forEach((m) => {
    const bad = badMainAncestors(m);
    if (bad.length)
      checks.push({
        level: 'fehler',
        text: `Nicht konform: main steckt in <${bad.join('>, <')}>. Erlaubt sind als Vorfahren nur html, body, div, form ohne Namen und autonome Custom Elements.`,
      });
  });

  const count = (role: string) => rows.filter((r) => r.own.role === role).length;
  if (count('main') === 0) checks.push({ level: 'hinweis', text: 'Kein main-Landmark. Laut APG sollte jede Seite genau eins haben.' });
  if (count('banner') > 1) checks.push({ level: 'hinweis', text: `${count('banner')} banner. Laut APG darf eine Seite höchstens eins haben.` });
  if (count('banner') === 0) checks.push({ level: 'hinweis', text: 'Kein banner: Der Seitenkopf ist kein Landmark mehr.' });
  if (count('contentinfo') === 0) checks.push({ level: 'hinweis', text: 'Kein contentinfo: Der Seitenfuß ist kein Landmark mehr.' });

  // Gleiche Rolle mehrfach: APG verlangt eindeutige Namen
  const byRole = new Map<string, Row[]>();
  rows.filter((r) => r.ownLandmark).forEach((r) => byRole.set(r.own.role, [...(byRole.get(r.own.role) ?? []), r]));
  byRole.forEach((list, role) => {
    // banner, contentinfo und main soll es ohnehin nur einmal geben, dafür gibt es eigene Hinweise.
    if (list.length < 2 || role === 'banner' || role === 'contentinfo' || role === 'main') return;
    const names = list.map((r) => r.name.name);
    if (new Set(names).size < names.length || names.some((n) => !n))
      checks.push({ level: 'hinweis', text: `${list.length}× ${role} ohne eindeutige Namen. Laut APG braucht dann jedes einen eigenen Namen.` });
  });

  return {
    rows,
    hiddenCount,
    visibleMains,
    hiddenMainDisplay,
    checks,
    ownLandmarks: rows.filter((r) => r.ownLandmark).length,
    libLandmarks: rows.filter((r) => r.libLandmark).length,
  };
}

/* ------------------------------------------------------------------ Komponente */

const HEADER_OPTS = [
  { value: 'body', label: 'direkt im body' },
  { value: 'twice', label: 'zweiter header im body (zwei Layouts)' },
  { value: 'main', label: 'im main' },
] as const;
const FOOTER_OPTS = [
  { value: 'body', label: 'direkt im body' },
  { value: 'main', label: 'im main' },
] as const;
const SECTION_OPTS = [
  { value: 'none', label: 'ohne Namen' },
  { value: 'labelledby', label: 'aria-labelledby → h3' },
  { value: 'label', label: 'aria-label' },
  { value: 'title', label: 'title' },
  { value: 'broken', label: 'aria-labelledby mit falscher id' },
] as const;
const ASIDE_OPTS = [
  { value: 'body', label: 'neben main im body' },
  { value: 'main', label: 'im main' },
  { value: 'article', label: 'im article, ohne Namen' },
  { value: 'article-named', label: 'im article, mit aria-label' },
] as const;
const MAIN_OPTS = [
  { value: 'one', label: 'ein main' },
  { value: 'two', label: 'zweites main, sichtbar' },
  { value: 'hidden', label: 'zweites main mit hidden' },
  { value: 'section', label: 'main in einer section' },
  { value: 'none', label: 'kein main (div)' },
] as const;

export default function PageStructurePlayground() {
  const [s, setS] = useState<State>(START);
  const [a, setA] = useState<Analysis | null>(null);
  const html = useMemo(() => buildHtml(s), [s]);
  const set = <K extends keyof State>(k: K) => (v: State[K]) => setS((p) => ({ ...p, [k]: v }));

  const onRender = useCallback((doc: Document) => setA(analyse(doc, html)), [html]);

  const sectionRow = a?.rows.find((r) => r.tag === 'section' && r.path.includes('article'));
  const asideRow = a?.rows.find((r) => r.tag === 'aside');
  const diffs = a?.rows.filter((r) => r.differs) ?? [];

  const computed: ComputedValue[] = a
    ? [
        { label: 'Sichtbare main', value: String(a.visibleMains), hint: 'querySelectorAll("main:not([hidden])")' },
        {
          label: 'main mit hidden',
          value: a.hiddenMainDisplay ? `display: ${a.hiddenMainDisplay}` : '–',
          hint: 'getComputedStyle im iframe',
        },
        { label: 'Landmarks (HTML-AAM)', value: String(a.ownLandmarks), hint: 'eigene Tabelle, siehe unten' },
        {
          label: 'Landmarks (a11y.ts)',
          value: String(a.libLandmarks),
          hint: diffs.length ? `vereinfacht berechnet, ${diffs.length} Abweichung` : 'vereinfacht berechnet, gleich',
        },
        {
          label: 'section im article',
          value: sectionRow ? sectionRow.own.role : '–',
          hint: sectionRow?.name.name ? `Name „${sectionRow.name.name}“ aus ${sectionRow.name.source}` : 'kein zugänglicher Name',
        },
        { label: 'aside', value: asideRow ? asideRow.own.role : '–', hint: asideRow?.own.why },
      ]
    : [];

  const errors = a?.checks.filter((c) => c.level === 'fehler') ?? [];
  const result = a ? (
    <>
      <p>
        Nach der Tabelle aus HTML-AAM hat die Seite <strong>{a.ownLandmarks} Landmarks</strong>:{' '}
        {a.rows
          .filter((r) => r.ownLandmark)
          .map((r) => r.own.role + (r.name.name ? ` „${r.name.name}“` : ''))
          .join(', ') || 'keine'}
        .
      </p>
      <p>
        {errors.length ? (
          <>
            Das Markup verletzt {errors.length === 1 ? 'eine Regel' : `${errors.length} Regeln`} aus dem HTML-Standard. Die
            Vorschau sieht trotzdem normal aus.
          </>
        ) : (
          <>Die Regeln zu main aus dem HTML-Standard sind eingehalten.</>
        )}
      </p>
      {diffs.length > 0 && (
        <p>
          Die vereinfachte Berechnung aus a11y.ts weicht bei <code>{diffs.map((d) => d.tag).join(', ')}</code> ab. Die Tabelle zeigt,
          warum.
        </p>
      )}
    </>
  ) : null;

  return (
    <Playground
      title="Seitengerüst und Landmarks"
      task={
        <p>
          Verschiebe <code>header</code>, <code>footer</code>, <code>aside</code> und <code>main</code>, und gib der{' '}
          <code>section</code> einen Namen. Beobachte, welche Elemente Landmarks werden und welche Regeln des Standards brechen.
          Die Vorschau zeigt nur die Verschachtelung, nicht die Rollen.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Seitenkopf (header mit nav)" value={s.header} options={HEADER_OPTS} onChange={set('header')} />
          <Select label="Seitenfuß (footer)" value={s.footer} options={FOOTER_OPTS} onChange={set('footer')} />
          <Select label="section im article" value={s.section} options={SECTION_OPTS} onChange={set('section')} />
          <Select label="aside" value={s.aside} options={ASIDE_OPTS} onChange={set('aside')} />
          <Select label="main" value={s.main} options={MAIN_OPTS} onChange={set('main')} />
          <Toggle
            label="Suche im search-Element"
            hint="Aus: dieselbe Suche in einem div"
            checked={s.search}
            onChange={set('search')}
          />
          <Toggle
            label="Angular-Host-Elemente"
            hint="app-root, router-outlet und die geroutete Seite als Geschwister"
            checked={s.hosts}
            onChange={set('hosts')}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Seitengerüst" html={html} css={PREVIEW_CSS} minHeight={380} onRender={onRender} />}
      aside={a ? <Panels a={a} /> : null}
      computed={computed}
      result={result}
      code={[{ lang: 'html', code: html, label: 'Aktuelles HTML (Inhalt von body)' }]}
      note={
        <>
          Gemessen werden die Zahl der <code>main</code>, <code>display</code> und ob ein Element Boxen hat (
          <code>getClientRects</code>). Die Rollen in der Spalte „HTML-AAM“ wendet diese Seite selbst nach den Tabellen aus HTML-AAM
          und MDN an. Die Spalte „a11y.ts“ ist vereinfacht berechnet. Beim Ort von <code>main</code> zählen Elemente mit Bindestrich
          im Namen (wie <code>app-root</code>) vereinfacht als autonome Custom Elements. Keine der beiden Spalten ist das, was ein
          Screenreader sagt. Wie
          Screenreader Landmarks anspringen, zeigt die Lektion{' '}
          <Link href="/accessibility/semantic-html/">Semantisches HTML (Barrierefreiheit)</Link>.
        </>
      }
    />
  );
}

function Panels({ a }: { a: Analysis }) {
  return (
    <div className="ss-panels">
      <div className="ss-panel">
        <h4>Rollen der Strukturelemente</h4>
        <div className="ss-scroll" tabIndex={0} role="region" aria-label="Tabelle der Rollen, horizontal scrollbar">
          <table className="ss-table">
            <thead>
              <tr>
                <th scope="col">Element im DOM</th>
                <th scope="col">HTML-AAM (eigene Tabelle)</th>
                <th scope="col">a11y.ts (vereinfacht berechnet)</th>
              </tr>
            </thead>
            <tbody>
              {a.rows.map((r, i) => (
                <tr key={i} className={r.differs ? 'is-diff' : undefined}>
                  <td>
                    <code className="ss-path">{r.path}</code>
                    {r.name.name && (
                      <span className="ss-sub">
                        Name „{r.name.name}“ aus {r.name.source}
                      </span>
                    )}
                  </td>
                  <td>
                    <span className={r.ownLandmark ? 'ss-role is-lm' : 'ss-role'}>{r.own.label}</span>
                    {r.own.why && r.own.why !== 'immer' && <span className="ss-sub">{r.own.why}</span>}
                  </td>
                  <td>
                    <span className={r.libLandmark ? 'ss-role is-lm' : 'ss-role'}>{r.lib}</span>
                    {r.differs && (
                      <span className="ss-sub ss-diff">
                        <strong>Weicht ab.</strong> {r.diffWhy}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="ss-legend">
          <span className="ss-role is-lm">fett</span> = Landmark. {a.hiddenCount > 0 && `${a.hiddenCount} verstecktes Element (hidden) nicht gelistet.`}
        </p>
      </div>
      <div className="ss-panel">
        <h4>Regeln und Hinweise</h4>
        {a.checks.length ? (
          <ul className="ss-checks">
            {a.checks.map((c, i) => (
              <li key={i} className={`is-${c.level}`}>
                <span className="ss-flag">{c.level === 'fehler' ? 'Fehler' : c.level === 'ok' ? 'In Ordnung' : 'Hinweis'}</span> {c.text}
              </li>
            ))}
          </ul>
        ) : (
          <p className="ss-empty">Keine Auffälligkeiten: genau ein sichtbares main an erlaubter Stelle, je ein banner und contentinfo.</p>
        )}
        <p className="ss-legend">„Fehler“ = Regel aus dem HTML-Standard. „Hinweis“ = Empfehlung aus dem ARIA Authoring Practices Guide (APG).</p>
      </div>
    </div>
  );
}
