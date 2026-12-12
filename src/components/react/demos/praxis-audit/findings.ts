/*
 * Die 18 eingebauten Fehler der Beispielseite (pages.ts, BAD_PAGE).
 * `axe`: Regel-ids, die ein axe-Lauf für genau diesen Fehler meldet. Gemessen am 11.12.2026 mit
 * axe-core 4.14.1 (axe.run auf das Dokument der fehlerhaften Seite, Standard-Regeln, Startzustand:
 * Dialog zu, Formular nicht abgeschickt). Leere Liste: axe meldet dazu nichts.
 */

export type Category = 'struktur' | 'bilder' | 'tastatur' | 'wahrnehmung' | 'formulare';
export type Severity = 'Blocker' | 'hoch' | 'mittel' | 'gering';

export interface Finding {
  id: number;
  cat: Category;
  /** Wo du suchen sollst (verrät das Problem noch nicht) */
  where: string;
  /** Kurzname des Problems */
  title: string;
  /** WCAG-Erfolgskriterium oder „Best Practice“ */
  sc: string;
  severity: Severity;
  why: string;
  fix: string;
  lesson: { href: string; title: string };
  axe: string[];
  /** Zusatz zur axe-Spalte, z.B. wenn eine Regel nur mit anderer Einstellung läuft */
  axeNote?: string;
}

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'struktur', label: 'Struktur und Sprache' },
  { value: 'bilder', label: 'Bilder und Links' },
  { value: 'tastatur', label: 'Tastatur und Fokus' },
  { value: 'wahrnehmung', label: 'Kontrast und Bewegung' },
  { value: 'formulare', label: 'Formular und Meldungen' },
];

export const AXE_META = {
  date: '11.12.2026',
  version: '4.14.1',
};

export const FINDINGS: Finding[] = [
  {
    id: 1,
    cat: 'struktur',
    where: 'Kopfbereich und Seitenaufbau',
    title: 'Keine Landmarks, kein Skip-Link',
    sc: 'Best Practice (Bezug: 2.4.1 Blöcke umgehen, A)',
    severity: 'gering',
    why: 'Ohne header, nav und main kann niemand per Screenreader zum Inhalt springen. 2.4.1 gilt hier knapp als erfüllt, weil es Überschriften gibt.',
    fix: `<a class="skip" href="#inhalt">Zum Inhalt springen</a>
<header>… <nav aria-label="Hauptnavigation">…</nav></header>
<main id="inhalt" tabindex="-1">…</main>`,
    lesson: { href: '/accessibility/semantic-html/', title: 'Semantisches HTML' },
    axe: ['landmark-one-main', 'region'],
  },
  {
    id: 2,
    cat: 'struktur',
    where: 'Die Zwischenüberschriften',
    title: 'Überschriften springen von h1 auf h4',
    sc: 'Best Practice (Bezug: 1.3.1 Info und Beziehungen, A)',
    severity: 'gering',
    why: 'Wer per Überschriften springt, sucht h2 und h3 vergeblich. WCAG verbietet Sprünge nicht ausdrücklich, die Ebene soll aber zum Inhalt passen.',
    fix: `<h1>Italienisch für den Urlaub (A1)</h1>
<h2>Worum geht es?</h2>  <!-- statt h4 -->`,
    lesson: { href: '/accessibility/semantic-html/', title: 'Semantisches HTML' },
    axe: ['heading-order'],
  },
  {
    id: 3,
    cat: 'struktur',
    where: 'Das Motto im Text',
    title: 'Italienisches Zitat ohne lang',
    sc: '3.1.2 Sprache von Teilen (AA)',
    severity: 'gering',
    why: 'Der Screenreader liest das Italienische mit deutscher Aussprache. Das ist kaum zu verstehen.',
    fix: `„<span lang="it">Chi va piano, va sano e va lontano.</span>“`,
    lesson: { href: '/accessibility/kognitive-barrierefreiheit/', title: 'Kognitive Barrierefreiheit' },
    axe: [],
  },
  {
    id: 4,
    cat: 'struktur',
    where: 'Die Termin-Tabelle',
    title: 'Tabelle ohne Kopfzellen',
    sc: '1.3.1 Info und Beziehungen (A)',
    severity: 'mittel',
    why: 'Die erste Zeile ist nur fett. Der Screenreader nennt in den Zellen keine Spalte, „19.01.2027“ steht ohne Bezug da.',
    fix: `<caption>Die ersten drei von acht Abenden</caption>
<tr><th scope="col">Abend</th><th scope="col">Datum</th>…</tr>`,
    lesson: { href: '/accessibility/tabellen-grids/', title: 'Tabellen und Data Grids' },
    axe: [],
  },
  {
    id: 5,
    cat: 'bilder',
    where: 'Das große Kursbild',
    title: 'Bild ohne alt',
    sc: '1.1.1 Nicht-Text-Inhalte (A)',
    severity: 'mittel',
    why: 'Ohne alt liest mancher Screenreader den Dateinamen oder die Adresse vor, hier eine lange data:-URL.',
    fix: `<img src="kurs.svg" alt="Aufgeschlagenes Lehrbuch und eine Tasse Kaffee">`,
    lesson: { href: '/accessibility/bilder-alt-texte/', title: 'Bilder, Icons und Alt-Texte' },
    axe: ['image-alt'],
  },
  {
    id: 6,
    cat: 'bilder',
    where: 'Die Wellenlinie unter dem Text',
    title: 'Deko-Bild mit Dateiname als alt',
    sc: '1.1.1 Nicht-Text-Inhalte (A)',
    severity: 'gering',
    why: 'Ein Dateiname ist keine Alternative. Und Deko soll gar nicht vorgelesen werden.',
    fix: `<img class="wave" src="welle.svg" alt="">`,
    lesson: { href: '/accessibility/bilder-alt-texte/', title: 'Bilder, Icons und Alt-Texte' },
    axe: [],
  },
  {
    id: 7,
    cat: 'bilder',
    where: 'Der Link unter der Tabelle',
    title: 'Linktext „hier“',
    sc: '2.4.4 Linkzweck (im Kontext) (A): knapp erfüllt, 2.4.9 (AAA) nicht',
    severity: 'gering',
    why: 'Der Satz drumherum erklärt das Ziel, das reicht für 2.4.4. In der Linkliste des Screenreaders steht aber nur „hier“.',
    fix: `<p><a href="#agb">Kosten und Rücktritt</a> stehen in den Teilnahmebedingungen.</p>`,
    lesson: { href: '/accessibility/navigation-seitentitel/', title: 'Navigation, Seitentitel und SPAs' },
    axe: [],
  },
  {
    id: 8,
    cat: 'bilder',
    where: 'Das Herz neben dem Titel',
    title: 'Icon-Button ohne Namen',
    sc: '4.1.2 Name, Rolle, Wert (A)',
    severity: 'mittel',
    why: 'Der Screenreader sagt nur „Schalter“. Ob er merkt, teilt oder löscht, bleibt offen.',
    fix: `<button type="button" aria-label="Auf die Merkliste" aria-pressed="false">
  <svg aria-hidden="true">…</svg>
</button>`,
    lesson: { href: '/accessibility/bilder-alt-texte/', title: 'Bilder, Icons und Alt-Texte' },
    axe: ['button-name'],
  },
  {
    id: 9,
    cat: 'tastatur',
    where: '„Jetzt anmelden“',
    title: 'div statt Button',
    sc: '2.1.1 Tastatur (A), 4.1.2 Name, Rolle, Wert (A)',
    severity: 'Blocker',
    why: 'Per Tab nicht erreichbar, keine Rolle. Wer nur die Tastatur nutzt, kann sich nicht anmelden.',
    fix: `<button type="submit" class="blue-btn">Jetzt anmelden</button>`,
    lesson: { href: '/accessibility/native-oder-eigen/', title: 'Native Elemente oder eigene Komponente?' },
    axe: [],
  },
  {
    id: 10,
    cat: 'tastatur',
    where: 'Das Kästchen „Ich akzeptiere …“',
    title: 'Eigene Checkbox nur mit der Maus',
    sc: '2.1.1 Tastatur (A), 4.1.2 Name, Rolle, Wert (A)',
    severity: 'Blocker',
    why: 'Nicht fokussierbar, keine Rolle, kein Zustand. Ohne Haken keine Anmeldung, also wieder ein Blocker.',
    fix: `<label class="check">
  <input type="checkbox" id="agree"> Ich akzeptiere die Teilnahmebedingungen.
</label>`,
    lesson: { href: '/accessibility/native-oder-eigen/', title: 'Native Elemente oder eigene Komponente?' },
    axe: [],
  },
  {
    id: 11,
    cat: 'tastatur',
    where: 'Links und Buttons beim Tabben',
    title: 'Kein sichtbarer Fokus',
    sc: '2.4.7 Fokus sichtbar (AA)',
    severity: 'hoch',
    why: 'a:focus und button:focus haben outline: none. Wer tabbt, sieht nicht, wo er ist.',
    fix: `:focus-visible {
  outline: 3px solid #b3006b;
  outline-offset: 2px;
}`,
    lesson: { href: '/accessibility/tastatur-fokus/', title: 'Tastatur und Fokus' },
    axe: [],
  },
  {
    id: 12,
    cat: 'tastatur',
    where: '„Kursdetails“',
    title: 'Dialog ohne Fokus-Management',
    sc: '2.4.3 Fokus-Reihenfolge (A), 4.1.2 Name, Rolle, Wert (A)',
    severity: 'mittel',
    why: 'Der Fokus bleibt hinter der Abdeckung, Tab läuft durch die Seite dahinter. Keine Rolle dialog, kein Name. Nach „Schließen“ ist der Fokus weg.',
    fix: `<dialog id="dlg" aria-labelledby="dlg-title">…</dialog>
<script>
  details.addEventListener('click', () => dlg.showModal());
  dlg.addEventListener('close', () => details.focus());
</script>`,
    lesson: { href: '/accessibility/dialoge-popover/', title: 'Dialoge, Popover und Tooltips' },
    axe: [],
  },
  {
    id: 13,
    cat: 'tastatur',
    where: 'Herz und Teilen',
    title: 'Klickziele zu klein und zu eng',
    sc: '2.5.8 Zielgröße (Minimum) (AA)',
    severity: 'mittel',
    why: '18 × 18 px und nur 4 px Abstand. Wer zittert oder mit dem Daumen tippt, trifft leicht das falsche Ziel.',
    fix: `.tools { gap: 8px; }
.tools button { width: 32px; height: 32px; } /* mind. 24 × 24 */`,
    lesson: { href: '/accessibility/touch-gesten/', title: 'Touch, Gesten und Zielgrößen' },
    axe: [],
    axeNote:
      'Die Regel target-size ist in axe-core 4.14.1 standardmäßig ausgeschaltet. Mit runOnly und dem Tag wcag22aa meldet axe beide Buttons.',
  },
  {
    id: 14,
    cat: 'wahrnehmung',
    where: 'Der Hinweis unter dem E-Mail-Feld',
    title: 'Hinweistext zu hell',
    sc: '1.4.3 Kontrast (Minimum) (AA)',
    severity: 'mittel',
    why: '#a3a3a3 auf Weiß liegt deutlich unter 4,5:1. Bei Sonne oder schwacher Sicht ist der Text kaum lesbar.',
    fix: `.hint { color: #595959; } /* 7,00:1 auf Weiß */`,
    lesson: { href: '/accessibility/farbe-kontrast/', title: 'Farbe und Kontrast' },
    axe: ['color-contrast'],
  },
  {
    id: 15,
    cat: 'wahrnehmung',
    where: 'Der gelbe Banner oben',
    title: 'Banner wechselt ohne Pause',
    sc: '2.2.2 Pausieren, Beenden, Ausblenden (A)',
    severity: 'mittel',
    why: 'Der Text wechselt alle 3 s von selbst, ohne Pause-Button. Wer langsam liest, verpasst ihn, und die Bewegung lenkt ab.',
    fix: `<section aria-label="Neuigkeiten">
  <span id="slide">…</span>
  <button type="button" id="pause">Pause</button>
</section>`,
    lesson: { href: '/accessibility/bewegung/', title: 'Bewegung und Animation' },
    axe: [],
  },
  {
    id: 16,
    cat: 'formulare',
    where: 'Die zwei Eingabefelder',
    title: 'Placeholder statt Label',
    sc: '3.3.2 Beschriftungen oder Anweisungen (A), Einordnung dieses Audits',
    severity: 'hoch',
    why: 'Beim Tippen verschwindet die Beschriftung. Einen Namen hat das Feld trotzdem, darum meldet axe nichts.',
    fix: `<label for="mail">E-Mail</label>
<input type="email" id="mail" autocomplete="email">`,
    lesson: { href: '/accessibility/formulare/', title: 'Barrierefreie Formulare' },
    axe: [],
  },
  {
    id: 17,
    cat: 'formulare',
    where: 'Fehler beim Absenden (leer lassen)',
    title: 'Fehler nur als rote Farbe',
    sc: '1.4.1 Benutzung von Farbe (A), 3.3.1 Fehlerkennzeichnung (A)',
    severity: 'hoch',
    why: 'Nur der Rahmen wird rot. Kein Text sagt, was falsch ist, der Screenreader erfährt nichts.',
    fix: `<input id="mail" aria-invalid="true" aria-describedby="mail-err">
<p id="mail-err">Bitte gib eine E-Mail-Adresse wie name@example.com ein.</p>`,
    lesson: { href: '/accessibility/formulare/', title: 'Barrierefreie Formulare' },
    axe: [],
  },
  {
    id: 18,
    cat: 'formulare',
    where: 'Die Meldung nach dem Absenden',
    title: 'Meldung verschwindet ohne Ansage',
    sc: '4.1.3 Statusmeldungen (AA)',
    severity: 'mittel',
    why: 'Die Meldung erscheint 3 s lang ohne Live-Region. Screenreader sagen nichts, und wer langsam liest, verpasst sie.',
    fix: `<p role="status" id="status"></p> <!-- von Anfang an im DOM -->
<script>status.textContent = 'Anmeldung gespeichert.';</script>`,
    lesson: { href: '/accessibility/live-regionen/', title: 'Dynamische Inhalte und Live-Regionen' },
    axe: [],
  },
];

/** Alle Regeln, die der axe-Lauf (siehe oben) gemeldet hat, mit Anzahl der Stellen */
export const AXE_RESULT: { id: string; nodes: number }[] = [
  { id: 'button-name', nodes: 1 },
  { id: 'color-contrast', nodes: 1 },
  { id: 'heading-order', nodes: 1 },
  { id: 'image-alt', nodes: 1 },
  { id: 'landmark-one-main', nodes: 1 },
  { id: 'region', nodes: 14 },
];
