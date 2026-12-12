/*
 * Fragensammlung für accessibility/a11y-interviewfragen.
 * Eine Quelle für beides: die Fragenlisten im Lektionstext (QuestionList) und den Fragen-Trainer.
 * Inhalt nur aus den Accessibility-Lektionen, jede Frage verlinkt die Lektion(en) mit den Details.
 * Texte: `code` in Backticks, **fett** in doppelten Sternchen (siehe renderInline in QuestionList.tsx).
 */

export type Level = 'Junior' | 'Mid' | 'Senior' | 'Lead';

export type TopicId =
  | 'grundlagen'
  | 'semantik'
  | 'tastatur'
  | 'wahrnehmung'
  | 'formulare'
  | 'dynamik'
  | 'komponenten'
  | 'mobil'
  | 'kognitiv'
  | 'testen'
  | 'recht'
  | 'szenarien';

export interface Question {
  id: string;
  topic: TopicId;
  level: Level;
  q: string;
  /** Code, der zur Frage gehört (Code-Review) */
  code?: string;
  /** Was eine gute Antwort enthält, 3 bis 5 Punkte */
  points: string[];
  /** Typische Nachfrage und kurze Antwort darauf */
  follow: string;
  followAnswer: string;
  /** Das solltest du nicht sagen */
  flags: string[];
  /** Slugs der Accessibility-Lektionen mit den Details */
  lessons: string[];
}

export const TOPICS: { id: TopicId; label: string }[] = [
  { id: 'grundlagen', label: 'Grundlagen und WCAG' },
  { id: 'semantik', label: 'Semantik und ARIA' },
  { id: 'tastatur', label: 'Tastatur und Fokus' },
  { id: 'wahrnehmung', label: 'Wahrnehmung' },
  { id: 'formulare', label: 'Formulare' },
  { id: 'dynamik', label: 'Dynamik und SPA' },
  { id: 'komponenten', label: 'Komponenten nach APG' },
  { id: 'mobil', label: 'Mobil' },
  { id: 'kognitiv', label: 'Kognitiv' },
  { id: 'testen', label: 'Testen und Audits' },
  { id: 'recht', label: 'Recht und Prozess' },
  { id: 'szenarien', label: 'Szenarien und Live-Coding' },
];

export const LEVELS: Level[] = ['Junior', 'Mid', 'Senior', 'Lead'];

export const QUESTIONS: Question[] = [
  /* ------------------------------------------------------------ Grundlagen und WCAG */
  {
    id: 'g-wer',
    topic: 'grundlagen',
    level: 'Junior',
    q: 'Was ist digitale Barrierefreiheit, und wen betrifft sie?',
    points: [
      'Alle Menschen können eine Seite **wahrnehmen, verstehen und bedienen**, auch Menschen mit Behinderung.',
      'Laut WHO lebt etwa jeder sechste Mensch mit einer erheblichen Behinderung, rund 1,3 Milliarden.',
      'Einschränkungen sind **dauerhaft, vorübergehend oder situativ**. Barrierefreiheit hilft allen drei.',
      'Hilfsmittel wie Screenreader, Lupe, Sprachsteuerung und Schalter brauchen sauberen Code.',
    ],
    follow: 'Nenn je ein Beispiel für dauerhaft, vorübergehend und situativ.',
    followAnswer: 'Die Lektion Grundlagen hat dazu eine Tabelle. Wichtig ist der Gedanke: Dieselbe Lösung hilft allen drei Gruppen.',
    flags: ['„Das betrifft nur blinde Menschen.“', '„Das betrifft bei uns kaum jemanden.“'],
    lessons: ['grundlagen'],
  },
  {
    id: 'g-pour',
    topic: 'grundlagen',
    level: 'Junior',
    q: 'Erkläre POUR mit je einem Beispiel aus dem Code.',
    points: [
      'POUR sind die vier Prinzipien der WCAG.',
      '**Wahrnehmbar:** Bilder haben ein `alt`.',
      '**Bedienbar:** Alles geht per Tastatur.',
      '**Verständlich:** Fehlermeldungen sagen, was falsch ist.',
      '**Robust:** Bedienelemente melden Rolle, Name und Zustand.',
    ],
    follow: 'Wie ist WCAG unter den Prinzipien aufgebaut?',
    followAnswer: '4 Prinzipien, 13 Richtlinien, darunter prüfbare Erfolgskriterien mit Nummer und Stufe, z.B. 2.4.7 (AA).',
    flags: ['Prinzipien und Erfolgskriterien verwechseln. Geprüft wird nur gegen Erfolgskriterien.'],
    lessons: ['grundlagen', 'wcag-verstehen'],
  },
  {
    id: 'g-aa',
    topic: 'grundlagen',
    level: 'Mid',
    q: 'Was heißt „WCAG 2.2 AA“, und warum zielt man nicht pauschal auf AAA?',
    points: [
      'AA heißt: **alle A- und alle AA-Kriterien** sind erfüllt.',
      'Das W3C rät ab, AAA pauschal für ganze Websites zu verlangen. Manche Inhalte können es nicht erfüllen.',
      'Einzelne AAA-Kriterien kann man gezielt mitnehmen.',
      'WCAG 2.2 ist seit Oktober 2023 der Standard: neun neue Kriterien, 4.1.1 Parsing ist weggefallen.',
    ],
    follow: 'Ein Kollege sagt: „Wir nutzen die Technik C43 nicht, also verstoßen wir gegen 2.4.11.“ Stimmt das?',
    followAnswer: 'Nein. Techniken sind informativ, keine Pflicht. Zählt nur, ob das Kriterium erfüllt ist. Ein dokumentierter Fehler (Failure) dagegen verstößt sicher.',
    flags: ['„AA heißt: nur die AA-Kriterien.“ Die A-Kriterien gehören dazu.', '„WCAG 3 gilt schon.“ Es ist ein Arbeitsentwurf.'],
    lessons: ['grundlagen', 'wcag-verstehen'],
  },
  {
    id: 'g-konform',
    topic: 'grundlagen',
    level: 'Lead',
    q: 'Euer Produkt soll „WCAG 2.2 AA konform“ sein. Was gehört zu einer belastbaren Aussage?',
    points: [
      'Alle fünf **Konformitätsanforderungen**: Stufe, ganze Seiten, ganze Prozesse, nur barrierefrei unterstützte Technik, keine Störung.',
      'Eine Konformitätserklärung ist freiwillig. Wer eine abgibt, nennt Datum, WCAG-Version mit URL, Stufe, Seiten und Technologien.',
      'Drittanbieter: überwachen und Nicht-Konformes in zwei Werktagen reparieren, oder teilweise Konformität erklären.',
      'WCAG-Konformität ist **nicht dasselbe wie Rechtssicherheit**.',
    ],
    follow: 'Ein Kommentar-Widget eines Drittanbieters ist nicht konform. Was sagst du über die Seite?',
    followAnswer: 'Entweder überwachen und schnell reparieren oder entfernen, oder eine Aussage zur teilweisen Konformität: „wäre konform, wenn …“.',
    flags: ['„WCAG AA erfüllt, also rechtskonform.“', '„Ein Prozess ist konform, wenn die meisten Schritte es sind.“ Es zählt der ganze Prozess.'],
    lessons: ['wcag-verstehen', 'recht-bewerbung'],
  },

  /* ------------------------------------------------------------ Semantik und ARIA */
  {
    id: 's-tree',
    topic: 'semantik',
    level: 'Junior',
    q: 'Was ist der Accessibility Tree, und wie kommt er beim Screenreader an?',
    points: [
      'Der Browser baut aus dem DOM einen **zweiten Baum**: Rolle, Name, Zustände, Beschreibung, manchmal ein Wert.',
      'Er meldet ihn über die **Accessibility API** des Betriebssystems, z.B. UI Automation (Windows) oder AX API (macOS).',
      'Der Screenreader fragt diese Schnittstelle ab. CSS und Bilder sieht er nicht.',
      'Prüfen kannst du den Baum in den DevTools im Tab Accessibility.',
    ],
    follow: 'Wie kann CSS den Baum verändern?',
    followAnswer: '`display: none` entfernt Elemente, Text aus `::before` zählt zum Namen, und `display: contents` oder `list-style: none` (Safari) können Semantik kosten.',
    flags: ['„Der Screenreader liest das HTML vor.“ Er liest den Baum.'],
    lessons: ['screenreader-accessibility-tree', 'semantic-html'],
  },
  {
    id: 's-button',
    topic: 'semantik',
    level: 'Junior',
    q: 'Warum ist `<button>` besser als `<div role="button" tabindex="0">`?',
    points: [
      'Ein `<button>` bringt alles mit: **Tab-Stopp, Enter und Leertaste, Rolle, Name**, dazu `disabled` und Formular-Verhalten.',
      '`role="button"` ändert nur die Ansage, **nicht das Verhalten**.',
      'Erste Regel von ARIA: Gibt es ein natives Element, nimm es.',
      'Link führt woanders hin, Button handelt.',
    ],
    follow: 'Was passiert, wenn jemand auf dem `div` Enter drückt?',
    followAnswer: 'Nichts. `click` kommt bei einem `div` nur von Maus oder Touch. Enter und Leertaste müsstest du selbst bauen.',
    flags: ['„ARIA macht alles barrierefrei.“ ARIA beschreibt nur, es baut kein Verhalten.', '„Mit `tabindex="0"` ist es fertig.“ Fokussierbar heißt noch nicht bedienbar.'],
    lessons: ['semantic-html', 'aria', 'native-oder-eigen'],
  },
  {
    id: 's-name',
    topic: 'semantik',
    level: 'Mid',
    q: 'Wie berechnet der Browser den zugänglichen Namen eines Elements?',
    points: [
      'In fester Reihenfolge, der erste Treffer gewinnt: `aria-labelledby`, `aria-label`, native Quellen (`label`, `alt`, `legend`, `caption`), Inhalt, zuletzt `title` oder `placeholder`.',
      'Sichtbaren Text lieber per `aria-labelledby` **referenzieren** statt ihn zu doppeln.',
      'Der Name muss den **sichtbaren Text enthalten** (2.5.3), am besten am Anfang.',
      '`aria-describedby` liefert die Beschreibung, nicht den Namen.',
    ],
    follow: 'Wo siehst du den berechneten Namen?',
    followAnswer: 'In den DevTools: Elements, Tab Accessibility, Computed Properties. Dort siehst du auch, wenn `aria-labelledby` auf eine id zeigt, die es nicht gibt.',
    flags: ['Ein `aria-label`, das anders lautet als der sichtbare Text. Sprachsteuerung findet das Element dann nicht.'],
    lessons: ['aria', 'debugging-audits'],
  },
  {
    id: 's-hidden',
    topic: 'semantik',
    level: 'Mid',
    q: 'Was ist der Unterschied zwischen `hidden`, `aria-hidden="true"`, `inert` und visuell versteckt?',
    points: [
      '`hidden` oder `display: none`: **für alle weg**.',
      '`aria-hidden="true"`: nur für den Screenreader weg. **Nie auf Fokussierbarem** oder dessen Eltern.',
      '`inert`: sichtbar, aber kein Fokus, kein Klick, nicht im Baum, nicht in der Suche.',
      'Visuell versteckt (Klasse `visually-hidden`): nur fürs Auge weg, der Screenreader liest es.',
      '`opacity: 0` versteckt nichts außer der Farbe.',
    ],
    follow: 'Holt `aria-hidden="false"` an einem Kind den Inhalt zurück?',
    followAnswer: 'Nein. `aria-hidden="true"` gilt für den ganzen Teilbaum.',
    flags: ['`aria-hidden="true"` auf `body`, damit nur der Dialog bleibt. Dann ist der Dialog mit weg.'],
    lessons: ['verstecken', 'aria'],
  },

  /* ------------------------------------------------------------ Tastatur und Fokus */
  {
    id: 't-tabindex',
    topic: 'tastatur',
    level: 'Junior',
    q: 'Welche Werte von `tabindex` nutzt du, und warum keine positiven?',
    points: [
      '`0`: in die Tab-Reihenfolge, an der Stelle im DOM.',
      '`-1`: nur per `focus()` erreichbar, z.B. für Skip-Link-Ziele.',
      'Positive Werte springen vor alle anderen und **zerstören die Reihenfolge**.',
      'Die Tab-Reihenfolge folgt dem DOM, nicht dem CSS. Passt die Optik nicht, sortiere das HTML um.',
    ],
    follow: 'Wofür brauchst du `tabindex="-1"` noch?',
    followAnswer: 'Für eine Überschrift, auf die du nach einem Seitenwechsel in einer Single-Page-App den Fokus setzt, oder für den Anfang eines langen Dialogs.',
    flags: ['„Mit `tabindex="1"` repariere ich die Reihenfolge.“'],
    lessons: ['tastatur-fokus'],
  },
  {
    id: 't-fokus',
    topic: 'tastatur',
    level: 'Junior',
    q: 'Was ist der Unterschied zwischen `:focus` und `:focus-visible`, und welche Regeln gelten für den Fokus?',
    points: [
      '`:focus` greift bei jedem Fokus. `:focus-visible` nur, wenn der Browser den Fokus zeigen sollte, z.B. bei Tastatur.',
      '**Nie `outline: none` ohne Ersatz.** Besser 2 bis 3 px `outline`.',
      '2.4.7 Fokus sichtbar (AA), 2.4.11 Fokus nicht verdeckt (AA), 2.4.13 Erscheinungsbild (AAA).',
      'Ein Sticky-Header verdeckt den Fokus? `scroll-padding-top` hilft.',
    ],
    follow: 'Im Windows-Kontrastdesign ist dein Fokusring weg. Warum?',
    followAnswer: 'Er bestand wohl nur aus `box-shadow`. Im Forced-Colors-Modus werden Schatten entfernt. Nimm `outline` oder einen transparenten Rahmen.',
    flags: ['„Den Fokusring blenden wir aus, der sieht nicht schön aus.“'],
    lessons: ['tastatur-fokus', 'farbe-kontrast'],
  },
  {
    id: 't-modal',
    topic: 'tastatur',
    level: 'Mid',
    q: 'Was macht `showModal()` beim Fokus für dich, und was musst du selbst tun?',
    points: [
      '`showModal()` macht den Rest der Seite **inert**, setzt den Fokus hinein, schließt mit Escape, legt den Dialog in den Top Layer.',
      'Selbst: den **Startfokus** wählen (`autofocus`) und den **Namen** per `aria-labelledby` setzen.',
      'Prüfen, ob der Fokus beim Schließen zum Auslöser zurückgeht.',
      'Ein Modal mit Escape-Ausgang ist **keine Tastaturfalle** (2.1.2).',
    ],
    follow: 'Der Auslöser wurde gelöscht. Wohin geht der Fokus dann?',
    followAnswer: 'Auf das nächste sinnvolle Element, z.B. den nächsten Eintrag oder die Überschrift der Liste. Nie auf `body` fallen lassen.',
    flags: ['Eine eigene Fokusfalle per `keydown` bauen. Beim nativen Dialog darf Tab in die Browserleiste.'],
    lessons: ['tastatur-fokus', 'dialoge-popover'],
  },
  {
    id: 't-roving',
    topic: 'tastatur',
    level: 'Senior',
    q: 'Roving Tabindex oder `aria-activedescendant`: Wann nimmst du was?',
    points: [
      '**Ein Tab-Stopp pro Widget**, die Pfeiltasten bewegen sich darin. Das ist eine APG-Empfehlung, keine WCAG-Pflicht.',
      'Roving Tabindex: Genau ein Element hat `tabindex="0"`, der **echte Fokus wandert**. Der Browser scrollt mit, `:focus-visible` geht.',
      '`aria-activedescendant`: Der DOM-Fokus bleibt im Feld. Das brauchst du bei der **Combobox**, weil man weitertippt.',
      'Dabei ist alles deine Aufgabe: Markierung per Klasse, `scrollIntoView()`, gültige `id`.',
    ],
    follow: 'Nach dem Löschen eines Eintrags ist die Liste per Tab nicht mehr erreichbar. Warum?',
    followAnswer: 'Der gelöschte Eintrag hatte `tabindex="0"`, alle anderen `-1`. Das Widget hat keinen Tab-Stopp mehr. Danach muss wieder einer `0` bekommen.',
    flags: ['Alle Einträge mit `tabindex="0"`. Dann muss man durch jeden einzeln tabben.'],
    lessons: ['roving-tabindex', 'combobox-listbox'],
  },

  /* ------------------------------------------------------------ Wahrnehmung */
  {
    id: 'w-kontrast',
    topic: 'wahrnehmung',
    level: 'Junior',
    q: 'Welche Kontrastwerte verlangt WCAG 2.2 auf Stufe AA?',
    points: [
      'Normaler Text **4,5:1**, großer Text **3:1** (1.4.3). Groß heißt ab 18 pt oder ab 14 pt fett.',
      'Bedienelemente, Zustände wie der Fokus und wichtige Grafik: **3:1** zu den Farben daneben (1.4.11).',
      '**Nicht runden:** 4,499:1 ist durchgefallen.',
      '**Farbe nie allein** (1.4.1): immer auch Text, Icon, Muster oder Unterstreichung.',
    ],
    follow: 'Ein Feld zeigt Fehler nur mit einem roten Rahmen, der 4,5:1 hat. Reicht das?',
    followAnswer: 'Nein. Der Kontrast passt, aber die Information steckt nur in der Farbe (1.4.1). Es braucht zusätzlich einen Fehlertext.',
    flags: ['„APCA gilt jetzt.“ APCA ist nicht verbindlich, es gilt WCAG 2.2.'],
    lessons: ['farbe-kontrast'],
  },
  {
    id: 'w-alt',
    topic: 'wahrnehmung',
    level: 'Junior',
    q: 'Was ist der Unterschied zwischen `alt=""` und einem fehlenden `alt`, und was gehört hinein?',
    points: [
      '`alt=""` sagt bewusst: **Deko**, überspringen.',
      'Fehlt `alt` ganz, ist das **ein Fehler** (F65). Manche Screenreader lesen dann den Dateinamen.',
      '**Zweck vor Aussehen:** „Suchen“ statt „Lupe“. Kurz, kein „Bild von“.',
      'Icon-Button: Name am Button, das Icon bekommt `aria-hidden="true"`.',
    ],
    follow: 'Wie machst du ein Balkendiagramm als Bild barrierefrei?',
    followAnswer: 'Kurzes `alt`, das sagt, was es ist und wo die Details stehen. Dazu eine Langbeschreibung, am besten die Daten als echte Tabelle.',
    flags: ['`alt="Bild"` oder `alt=" "` für Deko.', 'Automatische Bildbeschreibungen ungeprüft übernehmen.'],
    lessons: ['bilder-alt-texte'],
  },
  {
    id: 'w-zoom',
    topic: 'wahrnehmung',
    level: 'Mid',
    q: 'Was verlangen 1.4.4, 1.4.10 und 1.4.12?',
    points: [
      '**1.4.4:** Text lässt sich auf 200 % vergrößern, ohne dass etwas verloren geht.',
      '**1.4.10 Reflow:** Bei 320 CSS-Pixel Breite kein seitliches Scrollen. Das entspricht 1280 px bei 400 % Zoom. Datentabellen und Karten sind ausgenommen.',
      '**1.4.12 Textabstand:** Nichts geht verloren bei Zeilenhöhe 1,5, Absatzabstand 2, Buchstabenabstand 0,12, Wortabstand 0,16.',
      'Darum keine festen Höhen um Text und kein `overflow: hidden` an Textboxen.',
    ],
    follow: 'Warum wächst Text in `px` nicht mit, wenn jemand im Browser eine größere Schrift einstellt?',
    followAnswer: 'Die Schrifteinstellung ändert nur die Standardschrift. Darauf beziehen sich `rem`, `em` und `%`, aber nicht `px`. Seiten-Zoom vergrößert dagegen alles.',
    flags: ['„iOS ignoriert `user-scalable=no` sowieso.“ Andere Browser und Webansichten halten sich daran.'],
    lessons: ['zoom-reflow'],
  },
  {
    id: 'w-bewegung',
    topic: 'wahrnehmung',
    level: 'Mid',
    q: 'Wie gehst du mit Animationen und `prefers-reduced-motion` um?',
    points: [
      'Bewegung **nur unter `no-preference`** hinzufügen. Dann ist ruhig der Standard.',
      '**Reduzieren heißt nicht abschalten:** Überblenden statt Zoom, Slide und Parallax.',
      'In JavaScript: `matchMedia` mit `change`-Listener.',
      'Bewegt sich etwas automatisch länger als 5 s: Pausieren, Stoppen oder Ausblenden (2.2.2, A). Nie mehr als 3 Blitze pro Sekunde (2.3.1).',
    ],
    follow: 'Eine Nutzerin hat „Bewegung reduzieren“ an. Das Hero-Bild bewegt sich trotzdem beim Scrollen. Warum?',
    followAnswer: 'Der Effekt läuft in JavaScript. Die Media Query im CSS greift dort nicht, das Skript muss selbst `matchMedia` prüfen.',
    flags: ['`* { animation: none !important }` als Holzhammer. Skripte, die auf `animationend` warten, hängen dann.'],
    lessons: ['bewegung'],
  },

  /* ------------------------------------------------------------ Formulare */
  {
    id: 'f-label',
    topic: 'formulare',
    level: 'Junior',
    q: 'Warum reicht ein Placeholder nicht als Label?',
    points: [
      'Er **verschwindet beim Tippen**, hat oft wenig Kontrast und wird nicht zuverlässig vorgelesen.',
      'Ein `<label for>` bleibt sichtbar, ist verknüpft und vergrößert die Klickfläche.',
      'Gruppen von Radios und Checkboxen: `<fieldset>` mit `<legend>`.',
      'Daten über die Person: passendes `autocomplete` (1.3.5).',
    ],
    follow: 'Wie hängst du einen Hinweis wie „mindestens 8 Zeichen“ an das Feld?',
    followAnswer: 'Mit `aria-describedby` auf die id des Hinweises. Er wird dann nach dem Namen vorgelesen.',
    flags: ['„Ein `aria-label` reicht, sichtbar muss nichts sein.“'],
    lessons: ['formulare'],
  },
  {
    id: 'f-fehler',
    topic: 'formulare',
    level: 'Mid',
    q: 'Wie machst du Fehlermeldungen in Formularen barrierefrei?',
    points: [
      'Text beim Feld: **was ist falsch und wie geht es richtig** (3.3.1, 3.3.3).',
      '`aria-invalid="true"` und `aria-describedby`, beides **erst nach der Prüfung**.',
      'Mehrere Fehler: Zusammenfassung mit Links, Fokus dorthin oder aufs erste Fehlerfeld.',
      'Prüfen beim Absenden, nicht bei jedem Tastendruck. Den Absende-Button aktiv lassen.',
    ],
    follow: '`aria-describedby` oder `aria-errormessage`?',
    followAnswer: 'Meist `aria-describedby`. Es wird breiter unterstützt. `aria-errormessage` ist erlaubt, aber nur teilweise unterstützt.',
    flags: ['„Den Absende-Button deaktivieren wir, bis alles gültig ist.“ Er erklärt dann nicht, was fehlt.'],
    lessons: ['formulare', 'formulare-vertiefung'],
  },
  {
    id: 'f-login',
    topic: 'formulare',
    level: 'Mid',
    q: 'Was verlangt 3.3.8 Barrierefreie Anmeldung (Minimum)?',
    points: [
      'Ein Login verlangt **keinen kognitiven Funktionstest**, außer es gibt Hilfe.',
      'Die einfachste Hilfe: **Einfügen und Passwortmanager funktionieren**.',
      'Dazu `autocomplete="current-password"` bzw. `"new-password"`.',
      'Ein Bilder-CAPTCHA (Objekterkennung) ist auf AA ausgenommen, braucht nach 1.1.1 aber eine Alternative.',
    ],
    follow: 'Was verlangt 3.3.7 Redundante Eingabe?',
    followAnswer: 'Schon Eingegebenes im selben Ablauf nicht noch einmal abfragen. Übernehmen oder zur Auswahl anbieten.',
    flags: ['Einfügen im Passwortfeld sperren, „aus Sicherheitsgründen“.'],
    lessons: ['formulare', 'formulare-vertiefung'],
  },
  {
    id: 'f-checkout',
    topic: 'formulare',
    level: 'Senior',
    q: 'Wie baust du einen Checkout mit drei Schritten barrierefrei?',
    points: [
      '„Schritt 2 von 3“ im **Seitentitel und in der Überschrift**, dazu eine Schritt-Liste mit `aria-current="step"`.',
      'Beim Wechsel den **Fokus auf die neue Überschrift**.',
      'Fehler pro Schritt prüfen. Zurück **behält die Daten**.',
      'Am Ende eine Übersicht zum Prüfen, weil es um Geld geht (3.3.4).',
    ],
    follow: 'Was gehört bei einem Fehler in den Seitentitel?',
    followAnswer: '„Fehler: “ an den Anfang, damit man es schon beim Laden hört. Keine persönlichen Daten in den Titel.',
    flags: ['„Beim Zurückgehen setzen wir das Formular zurück, das ist einfacher.“'],
    lessons: ['formulare-vertiefung', 'navigation-seitentitel'],
  },

  /* ------------------------------------------------------------ Dynamik und SPA */
  {
    id: 'd-live',
    topic: 'dynamik',
    level: 'Junior',
    q: 'Wann nimmst du `role="status"` und wann `role="alert"`?',
    points: [
      '`role="status"` ist höflich und der **Standard**: „Gespeichert“, „5 Treffer“.',
      '`role="alert"` unterbricht sofort, **nur für Dringendes** wie „Verbindung verloren“.',
      'Die Region kommt **vorher ins DOM**, später änderst du nur den Text.',
      'Nicht `role="alert"` und `aria-live="assertive"` kombinieren.',
    ],
    follow: 'Nach dem Speichern sagt der Screenreader nichts. Woran liegt es?',
    followAnswer: 'Die Region kam zusammen mit dem Text ins DOM. Ein neues, schon gefülltes Element ist keine Änderung. Leere Region ins HTML, später den Text setzen.',
    flags: ['„Alles als `alert`, dann hört man es sicher.“', 'Den Fokus auf jede Meldung setzen.'],
    lessons: ['live-regionen'],
  },
  {
    id: 'd-spa',
    topic: 'dynamik',
    level: 'Mid',
    q: 'Was muss eine Single-Page-App beim Seitenwechsel selbst tun?',
    points: [
      'Ein klassischer Seitenwechsel bringt gratis: neuen Titel, Fokus-Neustart, Signal „neue Seite“, Scroll nach oben.',
      'Die SPA setzt **`document.title`** und den **Fokus**: auf die `<h1 tabindex="-1">` oder einen Skip-Link plus Ansage.',
      'Auch **Zurück und Vor** (`popstate`) sind Seitenwechsel.',
      'Filter und Sortierung nicht: Dort bleibt der Fokus, das Ergebnis kommt per `role="status"`.',
    ],
    follow: 'Was macht einen guten Seitentitel aus?',
    followAnswer: 'Er nennt Thema oder Zweck (2.4.2) und ist auf jeder Seite anders. Das Besondere zuerst: „Seite – Bereich – Website“.',
    flags: ['Beim ersten Laden den Fokus verschieben.', 'Bei jedem Filterklick den Fokus auf die `<h1>` setzen.'],
    lessons: ['navigation-seitentitel', 'live-regionen'],
  },
  {
    id: 'd-listen',
    topic: 'dynamik',
    level: 'Senior',
    q: 'Infinite Scroll, „Mehr laden“ oder Pagination: Was empfiehlst du?',
    points: [
      '**Pagination oder „Mehr laden“**: Der Mensch steuert das Laden, der Footer bleibt erreichbar.',
      'Nach „Mehr laden“: Statusmeldung mit Zahl, Fokus meist auf den **ersten neuen Eintrag**.',
      '`role="feed"` hilft nur Screenreadern im Lesemodus. Es löst nicht alle Probleme.',
      'Virtuelle Liste: `aria-setsize` und `aria-posinset` je Eintrag.',
    ],
    follow: 'Was sagst du bei einer Live-Suche an?',
    followAnswer: 'Die Trefferzahl, nicht die Liste. Per `role="status"`, mit kurzer Verzögerung (debounce). Der Fokus bleibt im Suchfeld.',
    flags: ['„Mit `role="feed"` ist Infinite Scroll barrierefrei.“'],
    lessons: ['lange-listen'],
  },

  /* ------------------------------------------------------------ Komponenten nach APG */
  {
    id: 'k-nativ',
    topic: 'komponenten',
    level: 'Junior',
    q: 'Wann baust du eine eigene Komponente, statt ein natives Element zu nehmen?',
    points: [
      '**Native first:** Rolle, Name, Tastatur, Zustände, Formular und Autofill gibt es gratis.',
      'Eigene Komponente nur, wenn es **nichts Natives** gibt (Tabs, Menü, Tree, Grid) oder es den Zweck nicht erfüllt.',
      '**Aussehen allein ist kein Grund.** Das löst CSS, z.B. `accent-color` oder `appearance: none` am echten `<input>`.',
      'Das APG-Muster ist der Vertrag: Rolle, Name, Zustand, Tastatur, Fokus.',
    ],
    follow: 'Kann ich die Beispiele der APG direkt übernehmen?',
    followAnswer: 'Nein. Die APG sind informativ, ihre Beispiele sind Lernbeispiele und nicht für die Produktion gedacht.',
    flags: ['„Das native Select sieht nicht aus wie im Design, also bauen wir ein `div`-Dropdown.“'],
    lessons: ['native-oder-eigen', 'standards-prozess'],
  },
  {
    id: 'k-tabs',
    topic: 'komponenten',
    level: 'Mid',
    q: 'Welche Rollen, Attribute und Tasten braucht ein Tab-Widget nach APG?',
    points: [
      '`tablist` mit Namen, darin `tab` mit `aria-selected` und `aria-controls`.',
      'Jedes Panel: `role="tabpanel"` mit `aria-labelledby` auf seinen Tab.',
      'Nur der ausgewählte Tab hat `tabindex="0"`. **← →** wechseln, mit Umbruch.',
      'Automatisch aktivieren nur, wenn der Inhalt sofort da ist.',
      'Keine Tabs für Seitennavigation: `<nav>` mit Links.',
    ],
    follow: 'Ist es ein WCAG-Fehler, wenn deine Tabs nicht genau die APG-Tasten haben?',
    followAnswer: 'Nicht automatisch. WCAG verlangt Tastaturbedienung (2.1.1) und Rolle, Name, Zustand (4.1.2). Die Tasten stehen in den APG, und die sind informativ.',
    flags: ['Tab-Rollen für die Hauptnavigation.'],
    lessons: ['tabs-carousel', 'standards-prozess'],
  },
  {
    id: 'k-menu',
    topic: 'komponenten',
    level: 'Mid',
    q: 'Warum ist `role="menu"` auf einer Website-Navigation meist falsch?',
    points: [
      'Erst fragen: **Links oder Befehle?** Links zu Seiten sind Navigation, Befehle wie „Umbenennen“ ein App-Menü.',
      'Navigation: `nav` > `ul` > `a`. Untermenüs öffnet ein `button` mit `aria-expanded` (Disclosure).',
      '`role="menu"` verspricht die Bedienung eines App-Menüs: ein Tab-Stopp, Pfeiltasten, Fokus-Management.',
      'Kein `aria-haspopup` am Disclosure-Button. Nicht nur per Hover öffnen.',
    ],
    follow: 'Nach Escape im Untermenü steht der Fokus auf `body`. Warum?',
    followAnswer: 'Das Skript hat das Untermenü versteckt, während der Fokus noch darin war. Erst den Fokus auf den Button setzen, dann verstecken.',
    flags: ['„`role="menu"` ist doch semantischer als eine Liste.“'],
    lessons: ['menues'],
  },
  {
    id: 'k-combo',
    topic: 'komponenten',
    level: 'Senior',
    q: 'Wie ist eine Combobox nach ARIA 1.2 aufgebaut, und warum bleibt der Fokus im Feld?',
    points: [
      'Erst prüfen: Reicht ein natives `<select>`? Eine Combobox lohnt sich, wenn man **beim Tippen filtert**.',
      '`role="combobox"` am `input`, dazu `aria-expanded`, `aria-controls` und `aria-activedescendant`.',
      'Der DOM-Fokus bleibt im Feld, damit man **weitertippen** kann.',
      'Tasten: ↓ öffnet, Enter übernimmt, Esc schließt. Die Trefferzahl per `role="status"`.',
      'Muster aus ARIA 1.1 (Wrapper) und 1.0 (`aria-owns`) sind veraltet.',
    ],
    follow: 'Was passiert, wenn `aria-activedescendant` nach dem Filtern auf eine Option zeigt, die nicht mehr im DOM ist?',
    followAnswer: 'Der Verweis zeigt ins Leere. Nach jedem Filtern die Markierung neu setzen oder das Attribut entfernen.',
    flags: ['Das Wrapper-Muster aus einer alten Bibliothek als aktuell verkaufen.'],
    lessons: ['combobox-listbox', 'roving-tabindex'],
  },
  {
    id: 'k-popover',
    topic: 'komponenten',
    level: 'Senior',
    q: 'Modaler Dialog, Popover oder Tooltip: Wie entscheidest du, und was bringt das `popover`-Attribut mit?',
    points: [
      '**Modal:** `<dialog>` mit `showModal()`. Rest inert, Fokus hinein, Esc, Fokus zurück.',
      '**Popover** bringt Top Layer, Esc, Klick daneben und `aria-expanded` am Auslöser. Es bringt **keine Rolle, keinen Namen, keine Sperre, keinen Fokuswechsel**.',
      '**Tooltip:** `role="tooltip"` per `aria-describedby`, bei Hover und Fokus, nichts Klickbares darin.',
      '1.4.13: Zusatzinhalt ist wegklickbar, überfahrbar und bleibt stehen.',
    ],
    follow: 'Wann setzt du `aria-modal="true"`?',
    followAnswer: 'Nur, wenn der Rest der Seite wirklich gesperrt und optisch verdeckt ist. Auf einem Popover täuscht es den Screenreader nur.',
    flags: ['„`title` reicht als Tooltip.“ Auf Touch und per Tastatur ist es oft unsichtbar.'],
    lessons: ['dialoge-popover'],
  },

  /* ------------------------------------------------------------ Mobil */
  {
    id: 'm-sr',
    topic: 'mobil',
    level: 'Junior',
    q: 'Was ist am Handy anders, wenn jemand mit Screenreader eine Seite bedient?',
    points: [
      '**Gleicher Baum, andere Eingabe:** erkunden mit dem Finger, wischen zum nächsten Element, doppeltippen löst aus.',
      'Rotor (VoiceOver) und Lesesteuerung (TalkBack) springen nach Überschriften und Links. Dafür braucht es **echte Überschriften und Links**.',
      'Was nur mit `transform` weggeschoben ist, bleibt im Baum und ist per Wischen erreichbar.',
      'Eigene Wischgesten kommen bei aktivem Screenreader meist nicht an. Biete Buttons an.',
    ],
    follow: 'Mit welchen Kombinationen testest du mobil?',
    followAnswer: 'VoiceOver mit Safari auf iOS und TalkBack mit Chrome auf Android, auf echten Geräten. Vorher den Kurzbefehl zum Ausschalten einrichten.',
    flags: ['„Ein schmales Browserfenster am Desktop reicht als Mobil-Test.“'],
    lessons: ['mobile-screenreader'],
  },
  {
    id: 'm-touch',
    topic: 'mobil',
    level: 'Mid',
    q: 'Was verlangen 2.5.1 Zeigergesten, 2.5.2 Zeigerabbruch und 2.5.8 Zielgröße?',
    points: [
      '**2.5.1 (A):** Wischen, Pinch und Gesten mit zwei Fingern brauchen einen Weg mit **einem Zeiger ohne Bahn**, z.B. Buttons. Tastatur allein reicht nicht.',
      '**2.5.2 (A):** Auslösen **beim Loslassen**. `click` erfüllt das, `pointerdown` nicht.',
      '**2.5.8 (AA):** 24 × 24 CSS-Pixel **oder genug Abstand**. 44 × 44 ist AAA (2.5.5).',
      '1.3.4: Hoch- und Querformat nicht sperren.',
    ],
    follow: 'Ein Icon-Button ist 16 × 16 px groß. Verstößt er gegen 2.5.8?',
    followAnswer: 'Nicht unbedingt. Ein Kreis mit 24 px Durchmesser um seine Mitte darf kein anderes Ziel und keinen anderen solchen Kreis schneiden.',
    flags: ['„44 × 44 ist Pflicht.“ Das ist AAA bzw. eine Empfehlung von Apple.'],
    lessons: ['touch-gesten', 'grundlagen'],
  },

  /* ------------------------------------------------------------ Kognitiv */
  {
    id: 'c-kognitiv',
    topic: 'kognitiv',
    level: 'Mid',
    q: 'Was verstehst du unter kognitiver Barrierefreiheit, und was deckt WCAG davon ab?',
    points: [
      'Verstehen ohne Rätseln, bedienen ohne Überraschung, **Fehler machen dürfen** ohne Datenverlust.',
      'In WCAG: Sprache der Seite und von Teilen (3.1.1, 3.1.2), kein Kontextwechsel bei Fokus oder Eingabe (3.2.1, 3.2.2), Konsistente Hilfe (3.2.6), Zeitlimits, Fehlerhilfe.',
      'Vieles steht nur auf AAA oder gar nicht drin. Dafür gibt es die W3C-Empfehlung zu kognitiven Einschränkungen (COGA), eine Group Note.',
      'Einfach schreiben: Wichtiges zuerst, kurze Sätze, Fachwörter erklären.',
    ],
    follow: 'Ein Sprachwähler wechselt die Seite, sobald sich der Wert im `<select>` ändert. Problem?',
    followAnswer: 'Ja, 3.2.2 Bei Eingabe: Die Änderung löst ungefragt einen Kontextwechsel aus. Lösung: ein Button zum Bestätigen.',
    flags: ['„Kognitive Barrierefreiheit ist mit WCAG AA erledigt.“'],
    lessons: ['kognitive-barrierefreiheit'],
  },
  {
    id: 'c-timeout',
    topic: 'kognitiv',
    level: 'Senior',
    q: 'Was verlangt 2.2.1 Zeiteinteilung anpassbar bei einem Sitzungs-Timeout?',
    points: [
      'Für jedes Zeitlimit mindestens eins: **abschalten**, auf mindestens das **Zehnfache** anpassen, oder vorher **warnen**.',
      'Bei der Warnung: mindestens **20 Sekunden** für eine einfache Verlängerung, mindestens zehnmal.',
      '2.2.6 (AAA): vor Datenverlust durch Inaktivität warnen, außer die Daten bleiben über 20 Stunden erhalten.',
      'Gute Praxis: Entwürfe automatisch speichern.',
    ],
    follow: 'Ein Toast mit einer Info verschwindet nach 3 Sekunden. Problem?',
    followAnswer: 'Ja, wenn die Info sonst nirgends steht. Das ist ein Zeitlimit nach 2.2.1. Den Toast stehen lassen oder die Info auch an fester Stelle zeigen.',
    flags: ['Eine Sitzung ohne Warnung ablaufen lassen und die Eingaben verwerfen.'],
    lessons: ['kognitive-barrierefreiheit', 'live-regionen'],
  },

  /* ------------------------------------------------------------ Testen und Audits */
  {
    id: 'x-lighthouse',
    topic: 'testen',
    level: 'Junior',
    q: 'Lighthouse zeigt 100 Punkte bei Barrierefreiheit. Ist die Seite damit barrierefrei?',
    points: [
      '**Nein.** Der Score ist ein gewichteter Durchschnitt **automatischer** Audits, jedes nur bestanden oder nicht.',
      'Manuelle Prüfungen zählen nicht in den Score.',
      'In der GOV.UK-Studie (2017) fanden alle 10 Tools zusammen 71 % der Barrieren, das beste 41 %.',
      'Ob ein Alt-Text passt oder die Tab-Reihenfolge logisch ist, prüft kein Score.',
    ],
    follow: 'Deque nennt 57 %. Widerspricht das GOV.UK?',
    followAnswer: 'Nicht direkt. Deque zählt Fundstellen in eigenen Audits, GOV.UK zählte Arten von Barrieren. Automatik findet viele Fehler, aber nicht die meisten Arten.',
    flags: ['„Lighthouse 100 = barrierefrei.“'],
    lessons: ['testen', 'debugging-audits'],
  },
  {
    id: 'x-manuell',
    topic: 'testen',
    level: 'Mid',
    q: 'Wie testest du eine Seite von Hand?',
    points: [
      '**Tastatur:** Tab, Shift+Tab, Enter, Leertaste, Pfeile, Escape. Fokus sichtbar, logisch, nicht verdeckt, keine Falle.',
      '**Screenreader:** z.B. NVDA mit Firefox oder Chrome, VoiceOver mit Safari. Überschriften, Landmarks, Formulare anspringen.',
      '**Zoom:** 200 % Text und 320 CSS-Pixel Breite.',
      'Lesemodus und Fokusmodus kennen: Im Lesemodus gehen Tasten an den Screenreader.',
    ],
    follow: 'axe ist grün, aber Tastatur-Nutzer stecken im Cookie-Banner fest. Wie kann das sein?',
    followAnswer: 'axe prüft einen Zustand des DOM. Ob man mit Tab wieder herauskommt, sieht es nicht. Eine Tastaturfalle findet nur ein Tastaturtest.',
    flags: ['„Die Ausgabe von einem Screenreader ist die Wahrheit.“ Teste mindestens zwei Kombinationen.'],
    lessons: ['testen', 'screenreader-accessibility-tree'],
  },
  {
    id: 'x-ci',
    topic: 'testen',
    level: 'Senior',
    q: 'Ein altes Projekt hat 300 axe-Verstöße. Wie führst du axe in der CI ein?',
    points: [
      'Den Ist-Stand als **Fingerabdruck** speichern (Regel-ID plus Selektor). Der Test schlägt nur bei **neuen** Verstößen an.',
      'Die alten nach Priorität abarbeiten und den Snapshot anpassen, wenn welche wegfallen.',
      'Jeden wichtigen **Zustand** scannen, z.B. nach dem Öffnen eines Dialogs.',
      'Tags bewusst wählen: Die Regel `target-size` läuft nur mit dem Tag `wcag22aa` oder ausdrücklich eingeschaltet.',
    ],
    follow: 'Warum ist `exclude()` als Lösung für bekannte Fehler gefährlich?',
    followAnswer: '`exclude()` schaltet für den ganzen Bereich alle Regeln ab, auch für neue Fehler dort.',
    flags: ['Den Snapshot bei jedem roten Build einfach aktualisieren.'],
    lessons: ['debugging-audits', 'testen'],
  },
  {
    id: 'x-audit',
    topic: 'testen',
    level: 'Lead',
    q: 'Wie planst und priorisierst du einen Accessibility-Audit?',
    points: [
      'Nach WCAG-EM: **Umfang und Ziel** festlegen (etwa WCAG 2.2 AA), erkunden, **Stichprobe** aus Vorlagen und Kernprozessen.',
      'Jeder Befund nennt Kriterium, Ort, Schritte, Auswirkung und Lösung.',
      '**Blocker in Kernprozessen zuerst**, dann Schwere mal Reichweite.',
      'Nachtesten und berichten.',
    ],
    follow: 'Ein Kunde fragt nach einem VPAT. Was ist das?',
    followAnswer: 'Eine Vorlage des Branchenverbands ITI. Ausgefüllt heißt sie Accessibility Conformance Report (ACR) und zeigt pro Kriterium den Stand.',
    flags: ['Nur eine Liste aus dem automatischen Scan als Audit abgeben.'],
    lessons: ['debugging-audits', 'standards-prozess'],
  },

  /* ------------------------------------------------------------ Recht und Prozess */
  {
    id: 'r-gesetz',
    topic: 'recht',
    level: 'Mid',
    q: 'EAA, BFSG und BITV 2.0: Was gilt für wen?',
    points: [
      '**EAA:** EU-Richtlinie (EU) 2019/882. Jeder EU-Staat setzt sie um.',
      '**BFSG:** die deutsche Umsetzung, gilt seit dem **28.06.2025**. Details in der Verordnung BFSGV.',
      'Betroffen sind bestimmte Produkte und Dienste **für Verbraucher**. Kleinstunternehmen sind bei Dienstleistungen ausgenommen.',
      '**BITV 2.0** mit dem BGG gilt für öffentliche Stellen des Bundes.',
    ],
    follow: 'Welche WCAG-Version verlangt das BFSG?',
    followAnswer: 'Keine direkt, es verweist auf harmonisierte Normen. Orientierung ist die EN 301 549 V3.2.1, also WCAG 2.1 AA. Neu bauen würde ich nach WCAG 2.2 AA.',
    flags: ['„Das BFSG gilt für jede Website.“'],
    lessons: ['recht-bewerbung'],
  },
  {
    id: 'r-genug',
    topic: 'recht',
    level: 'Senior',
    q: 'Unsere Website erfüllt WCAG 2.2 AA. Sind wir damit BFSG-konform?',
    points: [
      '**Nicht automatisch.** WCAG AA ist nötig, aber nicht genug.',
      'Die Vermutung nach § 4 BFSG gilt nur, soweit eine Norm eine Anforderung abdeckt.',
      'Gesetz und BFSGV verlangen mehr, z.B. die **Barrierefreiheitsinformation** und barrierefreie Bezahlfunktionen.',
      'Rechtliche Fragen klärt am Ende eine Fachperson für Recht.',
    ],
    follow: 'Was gehört in die Barrierefreiheitsinformation eines Shops?',
    followAnswer: 'Nach Anlage 3 BFSG u.a. eine Beschreibung der Dienstleistung, wie die Anforderungen erfüllt werden und die zuständige Marktüberwachungsbehörde.',
    flags: ['„WCAG AA = rechtskonform.“'],
    lessons: ['recht-bewerbung'],
  },
  {
    id: 'r-overlay',
    topic: 'recht',
    level: 'Mid',
    q: 'Ein Kunde fragt: „Reicht nicht ein Overlay-Plugin?“ Was antwortest du?',
    points: [
      'Nein. Ein Overlay ändert die Seite erst im Browser und muss **raten**, was ein Element bedeutet.',
      'Fehlende Labels, Tastatur und Fokus-Management repariert es nicht zuverlässig.',
      'EDF und IAAP: Overlays machen eine Website **nicht konform** mit europäischem Recht.',
      'FTC 2025: accessiBe zahlt 1 Mio. US-Dollar und darf ohne Belege nicht mehr Konformität versprechen. Dann eine **Alternative** anbieten: Audit und Fixes im Code.',
    ],
    follow: 'Warum kann ein Skript die Struktur nicht reparieren?',
    followAnswer: 'Es sieht nur das fertige DOM. Was ein `div` mit Klick bedeuten soll oder welcher Text das Label ist, muss es erraten.',
    flags: ['Overlays pauschal „Betrug“ nennen. Bleib bei belegten Fakten.'],
    lessons: ['a11y-antipatterns'],
  },

  /* ------------------------------------------------------------ Szenarien und Live-Coding */
  {
    id: 'z-dialog',
    topic: 'szenarien',
    level: 'Senior',
    q: 'Ein Kunde sagt: „Der Screenreader liest den Dialog nicht vor.“ Wie gehst du vor?',
    points: [
      '**Nachstellen:** Welcher Screenreader, welcher Browser, welcher Weg zum Dialog?',
      '**Baum prüfen:** DevTools, Tab Accessibility. Rolle `dialog`? Name da? Zeigt `aria-labelledby` auf eine vorhandene id? Hat ein Vorfahr `aria-hidden`?',
      '**Fokus prüfen:** Live Expression `document.activeElement`. Geht der Fokus beim Öffnen hinein? Wird `showModal()` genutzt oder nur ein `div` eingeblendet?',
      '**Beheben und nachtesten** mit mindestens zwei Kombinationen, z.B. NVDA mit Firefox und VoiceOver mit Safari.',
    ],
    follow: 'Der Dialog hat Rolle und Namen, aber der Fokus bleibt auf dem Button dahinter. Was fehlt?',
    followAnswer: 'Der Dialog wird wohl nur sichtbar geschaltet. Mit `showModal()` geht der Fokus hinein und der Rest wird inert.',
    flags: ['„Ich setze `aria-live` auf den Dialog.“ Das repariert weder Fokus noch Namen.'],
    lessons: ['dialoge-popover', 'debugging-audits', 'verstecken'],
  },
  {
    id: 'z-loeschen',
    topic: 'szenarien',
    level: 'Mid',
    q: 'Nach dem Löschen eines Listeneintrags springt die Tastatur an den Seitenanfang. Was ist passiert?',
    points: [
      'Der Löschen-Button hatte den Fokus und **wurde mit dem Eintrag entfernt**.',
      'Der Fokus fällt dann auf `body`, der nächste Tab beginnt oben.',
      'Finden: `focusin` loggen oder `document.activeElement` beobachten.',
      'Lösung: vor dem Entfernen das nächste Ziel bestimmen, danach den **Fokus gezielt setzen**. Dazu eine Statusmeldung.',
    ],
    follow: 'Wohin genau setzt du den Fokus?',
    followAnswer: 'Auf den nächsten Eintrag, sonst den vorherigen, sonst die Überschrift der Liste. Wichtig ist ein festes Muster.',
    flags: ['„Das ist Browser-Verhalten, da kann man nichts machen.“'],
    lessons: ['a11y-antipatterns', 'debugging-audits', 'dialoge-popover'],
  },
  {
    id: 'z-review',
    topic: 'szenarien',
    level: 'Mid',
    q: 'Code-Review: Welche drei Fehler findest du hier?',
    code: `<nav>
  <span class="active">Start</span>
  <a href="/shop" tabindex="1">Shop</a>
  <a href="/konto" aria-hidden="true">Konto</a>
</nav>`,
    points: [
      'Die aktuelle Seite ist **nur eine CSS-Klasse**. Besser ein Link mit `aria-current="page"`.',
      '`tabindex="1"` zieht „Shop“ **vor alle anderen** Elemente der Seite.',
      '`aria-hidden="true"` auf einem **fokussierbaren** Link: Tab landet auf etwas, das der Screenreader nicht kennt.',
      'Gute Ergänzung: Die Links gehören in eine Liste, `<nav>` bekommt bei mehreren Navigationen einen Namen.',
    ],
    follow: 'Wie gehst du im Review mit so etwas um?',
    followAnswer: 'Pro Fund: was ist falsch, wen trifft es, welches Kriterium, wie geht es richtig. Kurz und mit Link zur Quelle.',
    flags: ['Nur „bitte barrierefrei machen“ in den Review schreiben, ohne Grund und Lösung.'],
    lessons: ['navigation-seitentitel', 'tastatur-fokus', 'verstecken'],
  },
  {
    id: 'z-team',
    topic: 'szenarien',
    level: 'Lead',
    q: 'Wie bringst du Barrierefreiheit in ein Team ohne Erfahrung?',
    points: [
      '**Früh statt am Ende (shift left):** Kriterien in Anforderung und Definition of Done, Annotationen im Design.',
      'Der größte Hebel ist das **Designsystem**: Eine barrierefreie Komponente wirkt auf jeder Seite.',
      '**Automatik plus Hand:** Linter und axe in der CI, ein kurzer Tastaturtest pro Story, Punkte in der Code-Review.',
      'Schulung, klare Zuständigkeiten und regelmäßig Tests mit Menschen mit Behinderung, die bezahlt werden.',
    ],
    follow: 'Womit fängst du in der ersten Woche an?',
    followAnswer: 'Eine Empfehlung: die wichtigsten Abläufe einmal per Tastatur durchgehen, die größten Blocker zeigen, axe in die CI und die Basis-Komponenten zuerst reparieren.',
    flags: ['„Das machen wir am Ende vor dem Release.“', '„Eine Person im Team kümmert sich um alles.“'],
    lessons: ['standards-prozess', 'best-practices', 'a11y-antipatterns'],
  },
  {
    id: 'z-kanban',
    topic: 'szenarien',
    level: 'Lead',
    q: 'Karten eines Kanban-Boards lassen sich nur per Ziehen verschieben. Wie machst du das barrierefrei?',
    points: [
      'Nur Ziehen schließt Tastatur, Screenreader, Sprachsteuerung und Menschen mit Zittern aus.',
      '**2.1.1:** Es muss per Tastatur gehen. **2.5.7:** Es muss mit einem Zeiger **ohne Ziehen** gehen. Beides wird getrennt geprüft.',
      'Jede Karte bekommt z.B. ein Menü **„Verschieben nach …“**. Ziehen bleibt als Abkürzung.',
      'Danach bleibt der Fokus auf der Karte, eine Live-Region sagt die neue Position an.',
    ],
    follow: 'Reicht ein Tastaturweg für 2.5.7?',
    followAnswer: 'Nein. Wer ein Touch-Gerät ohne Tastatur nutzt, hat davon nichts. 2.5.7 verlangt einen Weg mit Klick oder Tippen.',
    flags: ['„Wir nehmen `aria-grabbed`.“ Das ist seit ARIA 1.1 veraltet.'],
    lessons: ['tree-drag-drop', 'touch-gesten'],
  },
];
