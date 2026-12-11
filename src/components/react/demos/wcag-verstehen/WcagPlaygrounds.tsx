'use client';

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/wcag-verstehen.css';

// Zwei kleine Playgrounds für accessibility/wcag-verstehen.
// 1. ScExplorer: die Teile eines Erfolgskriteriums (Pflicht, Ausnahmen, Begriffe, Techniken).
// 2. PassFailChecker: sechs feste Fälle, du entscheidest, die Begründung folgt.
// Alle Inhalte sind fest und gegen WCAG 2.2, Understanding und Techniques geprüft (Stand Dezember 2026).

function Mini({ children }: { children: ReactNode }) {
  return <div className="wcagv-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Ein Erfolgskriterium zerlegen                                                            */
/* ------------------------------------------------------------------------------------------ */

type ScId = '1.4.11' | '2.4.11' | '2.5.8';
type Part = 'core' | 'exc' | 'terms' | 'tech';

/** Ein Stück Text. exc = gehört zu einer Ausnahme, term = im WCAG-Glossar definiert */
interface Seg {
  t: string;
  exc?: boolean;
  term?: boolean;
}
interface Para {
  lead?: string;
  segs: Seg[];
}
interface Sc {
  id: ScId;
  name: string;
  level: 'A' | 'AA';
  path: string;
  paras: Para[];
  brief: { goal: string; todo: string };
  excNote: string;
  notes: string[];
  terms: { de: string; en: string; def: string }[];
  termNote?: string;
  sufficient: { id: string; title: string }[];
  failures: { id: string; title: string }[];
}

const SCS: Sc[] = [
  {
    id: '1.4.11',
    name: 'Nicht-Text-Kontrast',
    level: 'AA',
    path: '1 Wahrnehmbar › 1.4 Unterscheidbar',
    paras: [
      {
        segs: [
          { t: 'Mindestens 3:1 ' },
          { t: 'Kontrastverhältnis', term: true },
          { t: ' zu angrenzenden Farben für:' },
        ],
      },
      {
        lead: 'Bedienelemente: ',
        segs: [
          { t: 'was nötig ist, um ' },
          { t: 'Bedienelemente', term: true },
          { t: ' und ihre ' },
          { t: 'Zustände', term: true },
          { t: ' zu erkennen. ' },
          { t: 'Außer: inaktiv, oder das Aussehen kommt vom Browser und du änderst es nicht.', exc: true },
        ],
      },
      {
        lead: 'Grafische Objekte: ',
        segs: [
          { t: 'Teile von Grafiken, die zum Verstehen nötig sind. ' },
          { t: 'Außer: Die Darstellung ist ', exc: true },
          { t: 'wesentlich', exc: true, term: true },
          { t: '.', exc: true },
        ],
      },
    ],
    brief: {
      goal: 'Wichtige visuelle Informationen haben denselben Mindestkontrast wie großer Text.',
      todo: 'Bedeutsame visuelle Hinweise erreichen 3:1 zum Hintergrund.',
    },
    excNote: 'Drei Ausnahmen: inaktiv, vom Browser gestaltet, wesentliche Darstellung.',
    notes: [],
    terms: [
      { de: 'Kontrastverhältnis', en: 'contrast ratio', def: 'WCAG-Formel, nie runden.' },
      { de: 'Bedienelement', en: 'user interface component', def: 'wirkt als ein Steuerelement.' },
      { de: 'Zustand', en: 'state', def: 'z.B. Fokus, ausgewählt, offen.' },
      { de: 'wesentlich', en: 'essential', def: 'sonst ändert sich der Inhalt grundlegend.' },
    ],
    sufficient: [
      { id: 'G195', title: 'Eigener, sichtbarer Fokus' },
      { id: 'C40', title: 'Zweifarbiger Fokusrahmen' },
      { id: 'G207', title: '3:1 für Icons' },
      { id: 'G209', title: 'Kontrast an Farbgrenzen' },
      { id: 'G174', title: 'Umschalter auf mehr Kontrast' },
    ],
    failures: [{ id: 'F78', title: 'Fokus per CSS unsichtbar' }],
  },
  {
    id: '2.4.11',
    name: 'Fokus nicht verdeckt (Minimum)',
    level: 'AA',
    path: '2 Bedienbar › 2.4 Navigierbar',
    paras: [
      {
        segs: [
          { t: 'Wenn ein ' },
          { t: 'Bedienelement', term: true },
          { t: ' den Tastaturfokus bekommt, ist es nicht vollständig verdeckt durch Inhalte, die der Autor erstellt hat.' },
        ],
      },
    ],
    brief: {
      goal: 'Das fokussierte Element bleibt sichtbar.',
      todo: 'Bekommt ein Element den Tastaturfokus, ist es mindestens teilweise sichtbar.',
    },
    excNote: 'Der Text hat keine Ausnahme. Zwei Hinweise (Notes) grenzen ihn ein. Hinweise sind informativ:',
    notes: [
      'Kann der Nutzer Inhalte verschieben, zählt nur ihre Startposition.',
      'Vom Nutzer geöffnete Inhalte dürfen verdecken, wenn er das Element ohne Fokuswechsel wieder sichtbar machen kann, z.B. mit Escape.',
    ],
    terms: [
      { de: 'Bedienelement', en: 'user interface component', def: 'wirkt als ein Steuerelement.' },
    ],
    termNote: '„Vom Autor erstellt“ ist nicht definiert. Hier hilft der Abschnitt „Intent“ der Understanding-Seite.',
    sufficient: [{ id: 'C43', title: 'CSS scroll-padding' }],
    failures: [{ id: 'F110', title: 'Sticky-Bereich verdeckt Fokus ganz' }],
  },
  {
    id: '2.5.8',
    name: 'Zielgröße (Minimum)',
    level: 'AA',
    path: '2 Bedienbar › 2.5 Eingabemodalitäten',
    paras: [
      {
        segs: [
          { t: 'Die Größe des ' },
          { t: 'Ziels', term: true },
          { t: ' für ' },
          { t: 'Zeigereingaben', term: true },
          { t: ' beträgt mindestens 24 × 24 ' },
          { t: 'CSS-Pixel', term: true },
          { t: ', ' },
          { t: 'außer bei: Abstand, gleichwertigem Ziel, Ziel im Text, Steuerung durch den Browser oder ', exc: true },
          { t: 'wesentlicher', exc: true, term: true },
          { t: ' Darstellung.', exc: true },
        ],
      },
    ],
    brief: {
      goal: 'Bedienelemente sind leichter zu treffen.',
      todo: 'Ziele haben eine Mindestgröße oder genug Abstand drumherum.',
    },
    excNote: 'Fünf Ausnahmen, oben gekürzt. Alle im Detail zeigt die Lektion Grundlagen.',
    notes: ['Hinweis (informativ): Ein Schieberegler zählt als ein einziges Ziel.'],
    terms: [
      { de: 'Ziel', en: 'target', def: 'die klickbare Fläche.' },
      { de: 'Zeigereingabe', en: 'pointer input', def: 'Maus, Stift oder Finger.' },
      { de: 'CSS-Pixel', en: 'CSS pixel', def: 'px aus CSS, nicht Display-Pixel.' },
      { de: 'wesentlich', en: 'essential', def: 'sonst ändert sich der Inhalt grundlegend.' },
    ],
    sufficient: [{ id: 'C42', title: 'min-height und min-width am Container' }],
    failures: [],
  },
];

const PARTS = [
  { value: 'core', label: 'Pflicht' },
  { value: 'exc', label: 'Ausnahmen' },
  { value: 'terms', label: 'Begriffe' },
  { value: 'tech', label: 'Techniken' },
] as const satisfies readonly { value: Part; label: string }[];

function isMarked(seg: Seg, part: Part) {
  if (part === 'core') return !seg.exc;
  if (part === 'exc') return !!seg.exc;
  if (part === 'terms') return !!seg.term;
  return false;
}

export function ScExplorer() {
  const [scId, setScId] = useState<ScId>('1.4.11');
  const [part, setPart] = useState<Part>('core');
  const sc = SCS.find((s) => s.id === scId) ?? SCS[0];
  const normative = part !== 'tech';

  let detail: ReactNode;
  if (part === 'core') {
    detail = (
      <p>
        <strong>In Brief:</strong> {sc.brief.goal} {sc.brief.todo}
      </p>
    );
  } else if (part === 'exc') {
    detail = (
      <>
        <p>{sc.excNote}</p>
        {sc.notes.length > 0 && (
          <ul>
            {sc.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
      </>
    );
  } else if (part === 'terms') {
    detail = (
      <>
        <dl className="wcagv-terms">
          {sc.terms.map((t) => (
            <div key={t.de}>
              <dt>
                {t.de}
              </dt>
              <dd>{t.def}</dd>
            </div>
          ))}
        </dl>
        {sc.termNote && <p>{sc.termNote}</p>}
      </>
    );
  } else {
    detail = (
      <>
        <ul className="wcagv-tech">
          {sc.sufficient.map((t) => (
            <li key={t.id}>
              <span className="wcagv-id">{t.id}</span> {t.title}
            </li>
          ))}
        </ul>
        <p>
          <span className="wcagv-tech-head">Fehler:</span>{' '}
          {sc.failures.length > 0 ? (
            sc.failures.map((t) => (
              <span key={t.id}>
                <span className="wcagv-id wcagv-id-fail">{t.id}</span> {t.title}
              </span>
            ))
          ) : (
            <span>keine dokumentiert. Das heißt nicht: alles erlaubt.</span>
          )}
        </p>
      </>
    );
  }

  return (
    <Mini>
      <Playground
        title="Kriterium zerlegen"
        task={<p>Wähl Kriterium und Teil.</p>}
        onReset={() => {
          setScId('1.4.11');
          setPart('core');
        }}
        previewLabel="Erfolgskriterium"
        controls={
          <div className="wcagv-ctl-row">
            <Select label="Kriterium" value={scId} options={SCS.map((s) => ({ value: s.id, label: s.id }))} onChange={setScId} />
            <Select label="Teil" value={part} options={PARTS} onChange={setPart} />
          </div>
        }
        preview={
          <article className="wcagv-sc" aria-label={`${sc.id} ${sc.name}, markiert: ${PARTS.find((p) => p.value === part)?.label}`}>
            <p className="wcagv-path">{sc.path}</p>
            <p className="wcagv-sc-title">
              {sc.id} {sc.name} <span className="wcagv-level">{sc.level}</span>
            </p>
            <div className={`wcagv-text wcagv-mode-${part}`}>
              {sc.paras.map((p, i) => (
                <p key={i}>
                  {p.lead && <strong>{p.lead}</strong>}
                  {p.segs.map((s, j) => {
                    const cls = [s.term ? 'wcagv-term' : '', s.exc ? 'wcagv-exc' : ''].join(' ').trim();
                    return isMarked(s, part) ? (
                      <mark key={j} className={cls}>
                        {s.t}
                      </mark>
                    ) : (
                      <span key={j} className={cls || undefined}>
                        {s.t}
                      </span>
                    );
                  })}
                </p>
              ))}
            </div>
            <div className="wcagv-detail">
              <p className={normative ? 'wcagv-badge wcagv-badge-norm' : 'wcagv-badge wcagv-badge-info'}>
                {part === 'core' && 'Text: verbindlich · In Brief: informativ'}
                {part === 'exc' && (sc.notes.length > 0 ? 'Ausnahmen: verbindlich · Hinweise: informativ' : 'Verbindlich (WCAG 2.2)')}
                {part === 'terms' && 'Verbindlich (Glossar von WCAG 2.2)'}
                {part === 'tech' && 'Informativ: ausreichende Techniken'}
              </p>
              {detail}
            </div>
          </article>
        }
        note="Vereinfachte Übersetzung."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Erfüllt oder nicht?                                                                      */
/* ------------------------------------------------------------------------------------------ */

type Verdict = 'pass' | 'fail' | 'na';
type CaseId = 'input' | 'textbtn' | 'disabled' | 'header' | 'footer' | 'deco';

interface Case {
  id: CaseId;
  label: string;
  sc: string;
  situation: string;
  answer: Verdict;
  /** Ebenfalls vertretbar, weil für die Konformität gleichwertig */
  alsoOk?: Verdict;
  reason: string;
  sceneLabel: string;
  bad?: boolean;
}

const CASES: Case[] = [
  {
    id: 'input',
    label: 'Eingabefeld mit hellgrauem Rahmen',
    sc: '1.4.11 Nicht-Text-Kontrast',
    situation: 'Nur der Rahmen zeigt, wo das Feld ist.',
    answer: 'fail',
    reason:
      'Nur am Rahmen erkennt man das Feld. Er braucht 3:1, hat aber weniger. Keine Ausnahme greift: Das Feld ist aktiv, den Rahmen hast du gestaltet.',
    sceneLabel: 'Ein Textfeld mit dem Label E-Mail auf weißem Grund. Sein Rahmen ist hellgrau und kaum zu sehen.',
    bad: true,
  },
  {
    id: 'textbtn',
    label: 'Button ohne sichtbaren Rand',
    sc: '1.4.11 Nicht-Text-Kontrast',
    situation: 'Kräftiger Text, die Fläche hebt sich kaum ab.',
    answer: 'pass',
    reason:
      '3:1 gilt nur für das, was *nötig* ist, um das Bedienelement zu erkennen. Hier erkennt man den Button am Text, die Fläche ist nicht nötig. Den Text prüft 1.4.3.',
    sceneLabel: 'Ein Button mit dem Text Weiter in kräftigem Blau. Seine Fläche ist fast so hell wie die Seite.',
  },
  {
    id: 'disabled',
    label: 'Deaktivierter Button',
    sc: '1.4.11 Nicht-Text-Kontrast',
    situation: 'Der Button ist disabled. Rahmen und Text sind blass.',
    answer: 'na',
    alsoOk: 'pass',
    reason:
      'Inaktive Bedienelemente sind ausdrücklich ausgenommen. „Gilt nicht“ und „erfüllt“ sind für die Konformität gleich.',
    sceneLabel: 'Ein blasser, deaktivierter Button mit dem Text Absenden.',
    bad: true,
  },
  {
    id: 'header',
    label: 'Sticky-Header über dem Fokus',
    sc: '2.4.11 Fokus nicht verdeckt',
    situation: 'Der fokussierte Link liegt ganz unter dem Header.',
    answer: 'fail',
    reason:
      'Das fokussierte Element ist vollständig von einem Inhalt des Autors verdeckt. Das ist der dokumentierte Fehler F110. Abhilfe: Technik C43.',
    sceneLabel: 'Eine Seite mit dunklem, festem Header. Der fokussierte Link liegt ganz darunter und ist nicht zu sehen.',
    bad: true,
  },
  {
    id: 'footer',
    label: 'Sticky-Footer über dem halben Fokus',
    sc: '2.4.11 Fokus nicht verdeckt',
    situation: 'Der fokussierte Link ist halb unter dem Footer.',
    answer: 'pass',
    reason:
      '2.4.11 verbietet nur, dass das Element *vollständig* verdeckt ist. Erst 2.4.12 (AAA) verlangt, dass gar nichts verdeckt ist.',
    sceneLabel: 'Eine Seite mit dunklem, festem Footer. Der fokussierte Link ist zur Hälfte darunter.',
    bad: true,
  },
  {
    id: 'deco',
    label: 'Blasse Deko-Welle',
    sc: '1.4.11 Nicht-Text-Kontrast',
    situation: 'Eine hellrosa Welle schmückt die Seite, ohne Information.',
    answer: 'na',
    alsoOk: 'pass',
    reason:
      '1.4.11 gilt nur für Teile von Grafiken, die man zum Verstehen braucht. Deko gehört nicht dazu. Gibt es keinen passenden Inhalt, ist das Kriterium erfüllt.',
    sceneLabel: 'Eine Überschrift Willkommen über einer sehr blassen, rosa Wellenlinie.',
  },
];

const VERDICTS = [
  { value: 'pass', label: 'Erfüllt' },
  { value: 'fail', label: 'Nicht erfüllt' },
  { value: 'na', label: 'Gilt nicht' },
] as const satisfies readonly { value: Verdict; label: string }[];

const verdictLabel = (v: Verdict) => VERDICTS.find((x) => x.value === v)?.label ?? v;

/* Kontrast nach WCAG-Formel aus berechneten Farben (rgb/rgba aus getComputedStyle) */
function parseRgb(c: string): [number, number, number] | null {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(c);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function luminance([r, g, b]: [number, number, number]) {
  const ch = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}
function contrast(a: string, b: string) {
  const x = parseRgb(a);
  const y = parseRgb(b);
  if (!x || !y) return null;
  const [l1, l2] = [luminance(x), luminance(y)].sort((p, q) => q - p);
  return (l1 + 0.05) / (l2 + 0.05);
}
/** Abrunden auf zwei Stellen: WCAG rundet nicht auf */
const fmtRatio = (r: number | null) => (r === null ? '–' : `${(Math.floor(r * 100) / 100).toFixed(2).replace('.', ',')}:1`);

function Scene({ id }: { id: CaseId }) {
  switch (id) {
    case 'input':
      return (
        <div className="wcagv-page wcagv-pad">
          <span className="wcagv-lbl">E-Mail</span>
          <span className="wcagv-input" data-measure="target" />
        </div>
      );
    case 'textbtn':
      return (
        <div className="wcagv-page wcagv-pad">
          <span className="wcagv-textbtn" data-measure="target">
            Weiter
          </span>
        </div>
      );
    case 'disabled':
      return (
        <div className="wcagv-page wcagv-pad">
          <span className="wcagv-disabled" data-measure="target">
            Absenden
          </span>
        </div>
      );
    case 'header':
      return (
        <div className="wcagv-page wcagv-scroll">
          <span className="wcagv-link wcagv-link-top" data-measure="target">
            Impressum
          </span>
          <span className="wcagv-bar wcagv-bar-top" data-measure="cover">
            Mein Shop
          </span>
          <span className="wcagv-line" />
        </div>
      );
    case 'footer':
      return (
        <div className="wcagv-page wcagv-scroll">
          <span className="wcagv-line" />
          <span className="wcagv-link wcagv-link-bottom" data-measure="target">
            Impressum
          </span>
          <span className="wcagv-bar wcagv-bar-bottom" data-measure="cover">
            Cookie-Hinweis
          </span>
        </div>
      );
    case 'deco':
      return (
        <div className="wcagv-page wcagv-pad">
          <span className="wcagv-hello">Willkommen</span>
          <svg className="wcagv-wave" viewBox="0 0 200 24" aria-hidden="true" focusable="false">
            <path data-measure="target" d="M0 12 Q 25 0 50 12 T 100 12 T 150 12 T 200 12" />
          </svg>
        </div>
      );
  }
}

function measure(root: HTMLElement, id: CaseId): ComputedValue[] {
  const page = root.querySelector<HTMLElement>('.wcagv-page');
  const target = root.querySelector<HTMLElement | SVGElement>('[data-measure="target"]');
  if (!page || !target) return [];
  const pageBg = getComputedStyle(page).backgroundColor;
  const cs = getComputedStyle(target);
  if (id === 'input' || id === 'disabled') {
    return [{ label: 'Rahmen zu Seite', value: fmtRatio(contrast(cs.borderTopColor, pageBg)), hint: 'getComputedStyle, Formel aus WCAG' }];
  }
  if (id === 'textbtn') {
    return [
      { label: 'Fläche zu Seite', value: fmtRatio(contrast(cs.backgroundColor, pageBg)) },
      { label: 'Text zu Fläche', value: fmtRatio(contrast(cs.color, cs.backgroundColor)) },
    ];
  }
  if (id === 'deco') {
    return [{ label: 'Welle zu Seite', value: fmtRatio(contrast(cs.stroke, pageBg)), hint: 'getComputedStyle, Formel aus WCAG' }];
  }
  const cover = root.querySelector<HTMLElement>('[data-measure="cover"]');
  if (!cover) return [];
  const a = target.getBoundingClientRect();
  const b = cover.getBoundingClientRect();
  const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const pct = a.width * a.height > 0 ? Math.round(((w * h) / (a.width * a.height)) * 100) : 0;
  return [{ label: 'Verdeckter Anteil des Links', value: `${pct} %`, hint: 'getBoundingClientRect' }];
}

export function PassFailChecker() {
  const [caseId, setCaseId] = useState<CaseId>('input');
  const [choice, setChoice] = useState<Verdict | ''>('');
  const [computed, setComputed] = useState<ComputedValue[]>([]);
  const sceneRef = useRef<HTMLDivElement>(null);
  const c = CASES.find((x) => x.id === caseId) ?? CASES[0];

  useLayoutEffect(() => {
    if (sceneRef.current) setComputed(measure(sceneRef.current, caseId));
  }, [caseId]);

  const pickCase = useCallback((id: CaseId) => {
    setCaseId(id);
    setChoice('');
  }, []);

  let verdictText: ReactNode = <p>Wähl deine Einschätzung. Dann folgt die Begründung.</p>;
  if (choice) {
    const same = choice === c.answer;
    const ok = !same && c.alsoOk === choice;
    verdictText = (
      <>
        <p>
          <strong>Laut WCAG: {verdictLabel(c.answer)}.</strong>{' '}
          {same && 'Wie deine Wahl.'}
          {ok && 'Deine Wahl ist gleichwertig.'}
          {!same && !ok && `Du hast „${verdictLabel(choice)}“ gewählt.`}{' '}
          {c.reason.split('*').map((part, i) => (i % 2 === 1 ? <em key={i}>{part}</em> : part))}
        </p>
      </>
    );
  }

  return (
    <Mini>
      <Playground
        title="Erfüllt oder nicht?"
        task={<p>Wähl einen Fall und entscheide dich.</p>}
        onReset={() => pickCase('input')}
        previewLabel="Fall"
        controls={
          <>
            <Select label="Fall" value={caseId} options={CASES.map((x) => ({ value: x.id, label: x.label }))} onChange={pickCase} />
            <Segmented label="Deine Einschätzung" value={choice as Verdict} options={VERDICTS} onChange={setChoice} />
          </>
        }
        preview={
          <div className="wcagv-case">
            <div
              ref={sceneRef}
              className="wcagv-scene"
              role="img"
              aria-label={c.sceneLabel}
              {...(c.bad ? { 'data-a11y-demo': 'bad' } : {})}
            >
              <Scene id={c.id} />
            </div>
            <p className="wcagv-case-text">
              <strong>{c.sc}:</strong> {c.situation}
            </p>
          </div>
        }
        computed={computed}
        result={<div aria-live="polite">{verdictText}</div>}
      />
    </Mini>
  );
}
