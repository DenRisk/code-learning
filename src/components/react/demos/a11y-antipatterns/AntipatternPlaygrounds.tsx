'use client';

import Link from 'next/link';
import { useCallback, useId, useState, type ReactNode } from 'react';
import { Segmented } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { Icon } from '@/components/react/Icon';
import '../../../../styles/demos/a11y-antipatterns.css';

/*
 * Drei kleine Demos für accessibility/a11y-antipatterns. Präfix: a11yap-
 * 1. Antipattern-Jäger: eine Newsletter-Box mit 10 nummerierten Elementen, 8 davon fehlerhaft.
 *    Die Box ist nur ein Bild (inert, data-a11y-demo="bad"): Kein fehlerhaftes Element ist bedienbar,
 *    es gibt keinen positiven tabindex und keine Falle. Den Code jedes Elements zeigt die Auswahl.
 *    Kein Punktestand, nur „geprüft“ und „aufgedeckt“ als Fortschritt.
 * 2. Overlay-Simulation: kaputtes Formular im iframe (ohne Skripte). Eine nachgebaute Overlay-Leiste
 *    ändert Schrift und Farben. Gemessen werden input.labels, tabIndex und die Schriftgröße.
 * 3. Mythos oder Fakt: Karten mit Aufdeck-Button (aria-expanded), Vor und Zurück.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="a11yap-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Antipattern-Jäger                                                                        */
/* ------------------------------------------------------------------------------------------ */

type SpotId = 'close' | 'heading' | 'image' | 'email' | 'hint' | 'freq' | 'submit' | 'more' | 'archive' | 'focus';

interface Spot {
  id: SpotId;
  label: string;
  code: string;
  bad: boolean;
  /** Was ist los? */
  text: string;
  /** Korrektur in einer bis drei Zeilen */
  fix?: string;
  lesson: { href: string; title: string };
}

const SPOTS: Spot[] = [
  {
    id: 'close',
    label: '1 Schließen-Kreuz',
    code: '<span class="close" onclick="closeBox()">×</span>',
    bad: true,
    text: 'Ein span mit Klick: nicht per Tab erreichbar, keine Rolle, als Name höchstens das Zeichen „×“.',
    fix: '<button type="button" aria-label="Schließen">×</button>',
    lesson: { href: '/accessibility/native-oder-eigen/', title: 'Native Elemente oder eigene Komponente?' },
  },
  {
    id: 'heading',
    label: '2 Überschrift',
    code: '<h2>Unser Newsletter</h2>',
    bad: false,
    text: 'Eine echte Überschrift, die in die Gliederung der Seite passt. Screenreader können sie anspringen.',
    lesson: { href: '/accessibility/semantic-html/', title: 'Semantisches HTML' },
  },
  {
    id: 'image',
    label: '3 Briefumschlag-Bild',
    code: '<img src="brief.svg"\n     alt="Bild von einem gelben Briefumschlag">',
    bad: true,
    text: 'Das Bild ist Deko: Die Überschrift sagt schon alles. Die Beschreibung ist nur zusätzliches Rauschen.',
    fix: '<img src="brief.svg" alt="">',
    lesson: { href: '/accessibility/bilder-alt-texte/', title: 'Bilder, Icons & Alt-Texte' },
  },
  {
    id: 'email',
    label: '4 E-Mail-Feld',
    code: '<input type="email" placeholder="E-Mail-Adresse">',
    bad: true,
    text: 'Der Placeholder ersetzt das Label. Beim Tippen ist er weg, und er hat oft zu wenig Kontrast.',
    fix: '<label for="mail">E-Mail-Adresse</label>\n<input id="mail" type="email" autocomplete="email">',
    lesson: { href: '/accessibility/formulare/', title: 'Barrierefreie Formulare' },
  },
  {
    id: 'hint',
    label: '5 Hinweistext',
    code: '<p class="hint">Höchstens einmal im Monat.</p>\n.hint { color: #aaaaaa; }',
    bad: true,
    text: '#aaaaaa auf Weiß hat nur etwa 2,32:1 Kontrast. Normaler Text braucht mindestens 4,5:1.',
    fix: '.hint { color: #595959; } /* 7,00:1 */',
    lesson: { href: '/accessibility/farbe-kontrast/', title: 'Farbe und Kontrast' },
  },
  {
    id: 'freq',
    label: '6 Auswahl „Wie oft?“',
    code: '<label for="freq">Wie oft?</label>\n<select id="freq">…</select>',
    bad: false,
    text: 'Natives select mit verknüpftem Label: Tastatur, Rolle und Name kommen gratis mit.',
    lesson: { href: '/accessibility/combobox-listbox/', title: 'Select, Listbox und Combobox' },
  },
  {
    id: 'submit',
    label: '7 Button „Abonnieren“',
    code: '<button type="submit" disabled>Abonnieren</button>',
    bad: true,
    text: 'Gesperrt, bis alles stimmt. Niemand erfährt, was fehlt. Per Tab ist der Button gar nicht erreichbar.',
    fix: '<button type="submit">Abonnieren</button>\n<!-- beim Klick prüfen und Fehler als Text zeigen -->',
    lesson: { href: '/accessibility/formulare-vertiefung/', title: 'Fehlermeldungen, mehrstufige Formulare und Anmeldung' },
  },
  {
    id: 'more',
    label: '8 Link „Mehr erfahren“',
    code: '<a href="/newsletter/" tabindex="3">Mehr erfahren</a>',
    bad: true,
    text: 'Positiver tabindex: Der Link kommt vor allen anderen Elementen der Seite dran. Die Reihenfolge passt nicht mehr zum Inhalt.',
    fix: '<a href="/newsletter/">Mehr erfahren</a>',
    lesson: { href: '/accessibility/tastatur-fokus/', title: 'Tastatur und Fokus' },
  },
  {
    id: 'archive',
    label: '9 Link „Archiv“ im Text',
    code: '<p>Alle Ausgaben im <a href="/archiv/" class="plain">Archiv</a>.</p>\n.plain { text-decoration: none; }',
    bad: true,
    text: 'Der Link ist nur an der Farbe zu erkennen. Wer Farben schlecht unterscheidet, sieht ihn nicht.',
    fix: '.plain { text-decoration: underline; }',
    lesson: { href: '/accessibility/farbe-kontrast/', title: 'Farbe und Kontrast' },
  },
  {
    id: 'focus',
    label: '10 Stylesheet der Box',
    code: '.newsletter *:focus { outline: none; }',
    bad: true,
    text: 'Der Fokus ist für alle unsichtbar. Tastatur-Nutzer wissen nicht mehr, wo sie sind.',
    fix: '.newsletter :focus-visible {\n  outline: 3px solid #1a56db; outline-offset: 2px;\n}',
    lesson: { href: '/accessibility/tastatur-fokus/', title: 'Tastatur und Fokus' },
  },
];

const BAD_TOTAL = SPOTS.filter((s) => s.bad).length;

/** Nummer im Bild der Box */
function Num({ n }: { n: number }) {
  return <span className="a11yap-num">{n}</span>;
}

/** Bild der Newsletter-Box. inert: nichts darin ist bedienbar oder im Accessibility Tree. */
function NewsletterMock({ active }: { active: SpotId }) {
  const hit = (id: SpotId) => (id === active ? 'a11yap-spot a11yap-spot--on' : 'a11yap-spot');
  return (
    <div className="a11yap-mock" data-a11y-demo="bad" inert>
      <div className="a11yap-mock-top">
        <span className={hit('image')}>
          <Num n={3} />
          <svg viewBox="0 0 32 24" width="32" height="24">
            <rect x="1" y="1" width="30" height="22" rx="3" fill="#ffd166" stroke="#7a5a00" />
            <path d="M2 3 L16 14 L30 3" fill="none" stroke="#7a5a00" strokeWidth="1.5" />
          </svg>
        </span>
        <span className={hit('heading')}>
          <Num n={2} />
          <span className="a11yap-mock-h">Unser Newsletter</span>
        </span>
        <span className={`${hit('close')} a11yap-mock-close`}>
          <Num n={1} />×
        </span>
      </div>
      <p>
        <span className={hit('hint')}>
          <Num n={5} />
          <span className="a11yap-mock-hint">Höchstens einmal im Monat.</span>
        </span>{' '}
        <span className={hit('archive')}>
          <Num n={9} />
          Alle Ausgaben im <span className="a11yap-mock-plain">Archiv</span>.
        </span>
      </p>
      <span className={`${hit('email')} a11yap-block`}>
        <Num n={4} />
        <input type="email" placeholder="E-Mail-Adresse" className="a11yap-mock-input" tabIndex={-1} />
      </span>
      <span className={`${hit('freq')} a11yap-block`}>
        <Num n={6} />
        <span className="a11yap-mock-label">Wie oft?</span>
        <select className="a11yap-mock-select" tabIndex={-1} defaultValue="m">
          <option value="m">Monatlich</option>
        </select>
      </span>
      <div className="a11yap-mock-row">
        <span className={hit('submit')}>
          <Num n={7} />
          <span className="a11yap-mock-btn">Abonnieren</span>
        </span>
        <span className={hit('more')}>
          <Num n={8} />
          <span className="a11yap-mock-link">Mehr erfahren</span>
        </span>
      </div>
      <p className={`${hit('focus')} a11yap-mock-css`}>
        <Num n={10} />
        <code>*:focus {'{'} outline: none {'}'}</code>
      </p>
    </div>
  );
}

export function AntipatternHunter() {
  const [spot, setSpot] = useState<SpotId>('close');
  const [verdicts, setVerdicts] = useState<Partial<Record<SpotId, boolean>>>({});

  const current = SPOTS.find((s) => s.id === spot) ?? SPOTS[0];
  const guess = verdicts[spot];
  const checked = Object.keys(verdicts).length;
  const revealed = SPOTS.filter((s) => s.bad && verdicts[s.id] !== undefined).length;

  const judge = (saysBad: boolean) => setVerdicts((v) => ({ ...v, [spot]: saysBad }));

  let verdictText = '';
  if (guess !== undefined) {
    if (current.bad) verdictText = guess ? 'Richtig erkannt.' : 'Doch ein Antipattern.';
    else verdictText = guess ? 'Hier ist nichts falsch.' : 'Stimmt.';
  }

  return (
    <Mini>
      <Playground
        title="Antipattern-Jäger"
        task={
          <p>
            Geprüft: {checked} von {SPOTS.length} · aufgedeckt: {revealed} von {BAD_TOTAL}
          </p>
        }
        onReset={() => {
          setSpot('close');
          setVerdicts({});
        }}
        controls={
          <div className="a11yap-hunt-ctl">
            <div className="a11yap-picks" role="group" aria-label="Element wählen">
              {SPOTS.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  className={verdicts[s.id] !== undefined ? 'a11yap-pick a11yap-pick--done' : 'a11yap-pick'}
                  aria-pressed={s.id === spot}
                  aria-label={`Element ${s.label}${verdicts[s.id] !== undefined ? ', geprüft' : ''}`}
                  onClick={() => setSpot(s.id)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div className="a11yap-judge" role="group" aria-label="Deine Einschätzung">
              <button type="button" className="a11yap-btn" aria-pressed={guess === true} onClick={() => judge(true)}>
                Antipattern
              </button>
              <button type="button" className="a11yap-btn" aria-pressed={guess === false} onClick={() => judge(false)}>
                In Ordnung
              </button>
            </div>
          </div>
        }
        preview={
          <>
            <p className="sr-only">Bild der Newsletter-Box. Den Code jedes Elements zeigt die Auswahl.</p>
            <NewsletterMock active={spot} />
          </>
        }
        aside={
          guess !== undefined && current.fix ? (
            <div>
              <p className="a11yap-code-cap">Besser so:</p>
              <pre className="a11yap-code a11yap-code--fix">
                <code>{current.fix}</code>
              </pre>
            </div>
          ) : (
            <div>
              <p className="a11yap-code-cap">Code von Element {current.label}:</p>
              <pre className="a11yap-code">
                <code>{current.code}</code>
              </pre>
            </div>
          )
        }
        result={
          <div className="a11yap-feedback" aria-live="polite">
            {guess === undefined ? (
              <p>Antipattern oder in Ordnung? Entscheide oben.</p>
            ) : (
              <>
                <p>
                  <span className={current.bad ? 'a11yap-tag a11yap-bad' : 'a11yap-tag a11yap-good'}>
                    {current.bad ? 'Antipattern' : 'In Ordnung'}
                  </span>{' '}
                  {verdictText} {current.text} Mehr: <Link href={current.lesson.href}>{current.lesson.title}</Link>
                </p>
              </>
            )}
          </div>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Overlay-Simulation                                                                       */
/* ------------------------------------------------------------------------------------------ */

type View = 'original' | 'overlay' | 'fixed';

const FORM_CSS = `body{padding:10px}
.bar{display:flex;gap:6px;align-items:center;margin:0 0 10px;padding:6px 8px;border-radius:8px;background:#1e1226;color:#fff;font:600 13px system-ui,sans-serif}
.bar span{padding:2px 8px;border-radius:999px;background:#ffffff26}
.q{margin:0 0 2px;font-weight:600}
input{font:inherit;padding:6px 8px;border:1px solid #6b5a75;border-radius:6px;width:100%;max-width:260px;box-sizing:border-box;margin-bottom:8px}
label{display:block;font-weight:600;margin:0 0 2px}
.send{display:inline-block;padding:6px 18px;border:0;border-radius:18px;background:#c21366;color:#fff;font:600 15px system-ui,sans-serif}`;

/** So ähnlich ändern Overlay-Leisten die Darstellung: größer, mehr Kontrast, mehr Abstand */
const OVERLAY_CSS = `body{font-size:19px;line-height:1.4;background:#000;color:#ff0}
input{font-size:19px;background:#000;color:#ff0;border-color:#ff0}
.send{font-size:19px;background:#ff0;color:#000}
.bar{float:right;margin:0 0 4px 8px;padding:3px 6px;font-size:12px;background:#333}`;

const FORM_BAD = `<span class="q">E-Mail</span>
<input type="email" data-field>
<div class="send" data-send>Senden</div>`;

const FORM_GOOD = `<label for="mail">E-Mail</label>
<input id="mail" type="email" autocomplete="email" data-field>
<button type="submit" class="send" data-send>Senden</button>`;

const BAR = `<div class="bar" aria-hidden="true">♿ <span>A+</span><span>Kontrast</span><span>Abstand</span></div>\n`;

function measureForm(doc: Document): ComputedValue[] {
  const field = doc.querySelector<HTMLInputElement>('[data-field]');
  const send = doc.querySelector<HTMLElement>('[data-send]');
  const view = doc.defaultView;
  if (!field || !send || !view) return [];
  const labels = field.labels?.length ?? 0;
  return [
    { label: 'input.labels', value: String(labels) },
    { label: 'tabIndex „Senden“', value: String(send.tabIndex) },
    { label: 'Schriftgröße', value: view.getComputedStyle(field).fontSize },
  ];
}

export function OverlaySimulation() {
  const [mode, setMode] = useState<View>('original');
  const [values, setValues] = useState<ComputedValue[]>([]);
  const onRender = useCallback((doc: Document) => setValues(measureForm(doc)), []);

  const html = mode === 'fixed' ? FORM_GOOD : mode === 'overlay' ? BAR + FORM_BAD : FORM_BAD;
  const css = mode === 'overlay' ? `${FORM_CSS}\n${OVERLAY_CSS}` : FORM_CSS;
  const preview = (
    <LivePreview title={`Vorschau: Formular, ${mode === 'fixed' ? 'im Code repariert' : mode === 'overlay' ? 'mit Overlay-Leiste' : 'Original'}`} html={html} css={css} minHeight={100} onRender={onRender} />
  );

  const result: Record<View, ReactNode> = {
    original: <>Kein Label, „Senden“ ist ein <code>div</code>: für Tastatur und Screenreader kaputt.</>,
    overlay: <>Größer und kontrastreicher. Label und Tab-Erreichbarkeit fehlen weiter: neues Aussehen, alte Struktur.</>,
    fixed: <>Erst die Korrektur im HTML ändert Label und tabIndex.</>,
  };

  return (
    <Mini>
      <Playground
        title="Was eine Overlay-Leiste ändert"
        task={<p>Vergleiche die Messwerte mit und ohne Leiste.</p>}
        onReset={() => setMode('original')}
        controls={
          <Segmented
            label="Ansicht"
            value={mode}
            options={[
              { value: 'original', label: 'Original' },
              { value: 'overlay', label: 'Mit Overlay' },
              { value: 'fixed', label: 'Code repariert' },
            ]}
            onChange={setMode}
          />
        }
        preview={mode === 'fixed' ? preview : <div data-a11y-demo="bad">{preview}</div>}
        computed={values}
        result={<p>{result[mode]}</p>}
        note="Simulation: Die Leiste ändert nur CSS."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Mythos oder Fakt?                                                                        */
/* ------------------------------------------------------------------------------------------ */

interface MythCard {
  claim: string;
  myth: boolean;
  answer: ReactNode;
  href: string;
  title: string;
}

const MYTHS: MythCard[] = [
  {
    claim: 'Barrierefreiheit ist vor allem etwas für blinde Menschen.',
    myth: true,
    answer: 'Das W3C nennt sechs Bereiche: Sehen, Hören, Bewegung, Sprechen, Denken und Lernen, neurologische Einschränkungen. Dazu kommen ein gebrochener Arm oder Sonne auf dem Display.',
    href: '/accessibility/grundlagen/',
    title: 'Grundlagen der Barrierefreiheit',
  },
  {
    claim: 'Barrierefreie Seiten sehen langweilig aus.',
    myth: true,
    answer: 'WCAG verlangt prüfbare Ergebnisse wie genug Kontrast und sichtbaren Fokus. Wie du sie gestaltest, schreibt WCAG nicht vor.',
    href: '/accessibility/farbe-kontrast/',
    title: 'Farbe und Kontrast',
  },
  {
    claim: 'Automatische Tests finden alle Barrieren.',
    myth: true,
    answer: 'In der GOV.UK-Studie fanden zehn Tools zusammen 71 % der eingebauten Barrieren. 29 % fand keines.',
    href: '/accessibility/testen/',
    title: 'Barrierefreiheit testen',
  },
  {
    claim: 'Die WebAIM Million 2026 fand auf Startseiten mit ARIA im Schnitt mehr Fehler als auf Seiten ohne ARIA.',
    myth: false,
    answer: '59,1 zu 42 erkannten Fehlern im Schnitt. Das ist ein Zusammenhang, kein Beweis. Mehr ARIA heißt aber nicht mehr Barrierefreiheit.',
    href: '/accessibility/aria/',
    title: 'ARIA richtig einsetzen',
  },
  {
    claim: 'Wir haben keine Nutzer mit Behinderung, das sehen wir in der Statistik.',
    myth: true,
    answer: 'Hilfsmittel tauchen in der Statistik nicht auf. Und wer an der Seite scheitert, ist schnell wieder weg. Laut WHO lebt etwa jeder sechste Mensch mit einer erheblichen Behinderung.',
    href: '/accessibility/grundlagen/',
    title: 'Grundlagen der Barrierefreiheit',
  },
  {
    claim: 'WCAG AA erfüllt heißt: rechtlich auf der sicheren Seite.',
    myth: true,
    answer: 'WCAG AA ist nötig, aber nicht genug. BFSG und BFSGV verlangen mehr, etwa Informationen zur Barrierefreiheit.',
    href: '/accessibility/recht-bewerbung/',
    title: 'Recht und Bewerbung',
  },
  {
    claim: 'Screenreader-Nutzer schalten JavaScript meistens ab.',
    myth: true,
    answer: 'In der WebAIM-Umfrage von 2026 hatten 99,7 % JavaScript an. Das Problem ist nicht JavaScript, sondern JavaScript ohne Barrierefreiheit.',
    href: '/accessibility/screenreader-accessibility-tree/',
    title: 'Screenreader und der Accessibility Tree',
  },
  {
    claim: 'Jedes Bild braucht eine Beschreibung im alt.',
    myth: true,
    answer: 'Deko-Bilder bekommen alt="" und werden übersprungen. Nur Bilder mit Inhalt oder Funktion brauchen Text.',
    href: '/accessibility/bilder-alt-texte/',
    title: 'Bilder, Icons & Alt-Texte',
  },
  {
    claim: 'Overlays können Screenreader stören und Einstellungen der Nutzer überschreiben.',
    myth: false,
    answer: 'Davor warnen das European Disability Forum und die IAAP in einer gemeinsamen Erklärung von 2023.',
    href: '/accessibility/a11y-antipatterns/#overlays-barrierefreiheit-per-skript',
    title: 'Overlays',
  },
  {
    claim: 'Ein Accessibility-Sprint kurz vor dem Release reicht.',
    myth: true,
    answer: 'Das W3C rät, Barrierefreiheit in jeden Schritt einzubauen und früh und regelmäßig zu prüfen. Spät gefundene Fehler stecken oft in Design und Komponenten.',
    href: '/accessibility/testen/',
    title: 'Barrierefreiheit testen',
  },
];

export function MythCards() {
  const id = useId();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const card = MYTHS[index];

  const go = (step: number) => {
    setIndex((i) => (i + step + MYTHS.length) % MYTHS.length);
    setOpen(false);
  };

  return (
    <section className="gb not-prose a11yap-myths" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="bulb" size={14} /> Selbsttest
          </p>
          <h3 id={`${id}-t`} className="gb-title">
            Mythos oder Fakt?
          </h3>
        </div>
      </header>
      <p className="gb-task">Lies die Aussage und entscheide für dich. Dann deck auf.</p>

      <div className="a11yap-card">
        <div aria-live="polite">
          <p className="a11yap-count">
            Aussage {index + 1} von {MYTHS.length}
          </p>
          <p className="a11yap-claim">„{card.claim}“</p>
        </div>
        <button type="button" className="a11yap-btn a11yap-btn--wide" aria-expanded={open} aria-controls={`${id}-a`} onClick={() => setOpen((o) => !o)}>
          {open ? 'Zudecken' : 'Aufdecken'}
        </button>
        <div id={`${id}-a`} className="a11yap-answer" hidden={!open}>
          <p>
            <span className={card.myth ? 'a11yap-tag a11yap-bad' : 'a11yap-tag a11yap-good'}>{card.myth ? 'Mythos' : 'Fakt'}</span> {card.answer}
          </p>
          <p className="a11yap-more">
            Mehr dazu: <Link href={card.href}>{card.title}</Link>
          </p>
        </div>
      </div>

      <div className="a11yap-nav">
        <button type="button" className="a11yap-btn" onClick={() => go(-1)}>
          Vorherige
        </button>
        <button type="button" className="a11yap-btn" onClick={() => go(1)}>
          Nächste
        </button>
      </div>
    </section>
  );
}
