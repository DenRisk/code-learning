'use client';

import Link from 'next/link';
import { Fragment, useId, useRef, useState, type ReactNode } from 'react';
import { CodeView } from '@/components/playground/CodeView';
import { Icon } from '@/components/react/Icon';
import '../../../../styles/demos/performance-abschlusstest.css';

/*
 * Abschließender Wissenstest Performance (Lektion performance/performance-abschlusstest).
 * Keine Punkte außer „x von y“, kein Timer, nichts wird gespeichert.
 * Zwei Fragen messen nach dem Prüfen im Browser nach. Dafür läuft nur fester Code aus dieser Datei.
 * Eingaben der Besucher werden nie ausgeführt.
 */

type Kind = 'Einfachauswahl' | 'Mehrfachauswahl' | 'Richtig oder falsch' | 'Vorhersage' | 'Fehlersuche';

interface Question {
  id: string;
  lesson: string;
  kind: Kind;
  q: string;
  code?: string;
  codeLang?: 'html' | 'text';
  options: string[];
  answer: number[];
  explain: string;
  /** Fester Messcode. Läuft erst nach dem Prüfen, also nur im Browser. */
  measure?: () => string;
  /** Wie der Wert entsteht, z.B. „auf dieser Seite gemessen“ */
  measureLabel?: string;
}

interface Area {
  id: string;
  title: string;
  questions: Question[];
}

/** Titel der verlinkten Lektionen (Pfad ohne Schrägstriche), wie im Kursplan */
const LESSONS: Record<string, string> = {
  'performance/performance-arten': 'Laden, Laufzeit, Rendering und gefühlte Geschwindigkeit',
  'performance/core-web-vitals': 'Core Web Vitals: LCP, INP und CLS',
  'performance/metriken-lab-feld': 'FCP, TTFB, TBT und Labor- gegen Felddaten',
  'performance/devtools-performance': 'Das Performance-Panel lesen: Flame Charts und Long Tasks',
  'performance/lighthouse-crux': 'Lighthouse, PageSpeed Insights, CrUX und WebPageTest',
  'performance/performance-apis': 'PerformanceObserver, Timing-APIs und Real User Monitoring',
  'performance/request-weg': 'Vom Request zur Antwort: DNS, TLS, HTTP/2, HTTP/3 und CDN',
  'performance/waterfalls-prioritaeten': 'Request-Waterfalls und Ressourcenpriorität',
  'performance/http-caching': 'HTTP-Caching: Cache-Control, ETag und 304',
  'performance/cache-busting': 'Cache Busting, Content Hashing und CDN-Caching',
  'performance/service-worker-cache': 'Service Worker, Cache API und Caching-Strategien',
  'performance/bildformate': 'Bildformate, Kompression und Image CDNs',
  'performance/lcp-bild-layout-shifts': 'Das LCP-Bild, Lazy Loading und Layout Shifts',
  'performance/schrift-performance': 'Schriften schnell laden: WOFF2, Subsetting und size-adjust',
  'performance/hauptthread-long-tasks': 'Hauptthread, Long Tasks und die Kosten von JavaScript',
  'performance/inp-verbessern': 'INP verbessern: Yielding, scheduler.yield und Web Worker',
  'performance/events-effizient': 'Debounce, Throttle, passive Listener und requestAnimationFrame',
  'performance/speicher-memory-leaks': 'Speicher, Garbage Collection und Memory Leaks',
  'performance/third-party-skripte': 'Skripte von Drittanbietern',
  'performance/bundle-groesse': 'Bundle-Größe: Tree Shaking, Side Effects und Analyse',
  'performance/code-splitting': 'Code Splitting, dynamische Imports und Lazy Loading',
  'performance/csr-ssr-ssg': 'CSR, SSR, SSG und ISR',
  'performance/hydration-streaming': 'Hydration, Streaming und Server Components',
  'performance/navigation-bfcache': 'Back/Forward Cache und Speculation Rules',
  'performance/requests-planen': 'Parallele Requests, Deduplizierung, Abbrechen und Prefetching',
  'performance/grosse-datenmengen': 'Pagination, Infinite Scrolling und Virtualisierung',
  'performance/gefuehlte-performance': 'Skeleton Screens, Optimistic UI und Fortschritt zeigen',
  'performance/performance-antipatterns': 'Antipatterns und Mythen',
  'performance/performance-audit': 'Eine Seite prüfen und verbessern, auch auf schwachen Geräten',
  'performance/performance-interviewfragen': 'Typische Performance-Interviewfragen',
};

const TRUE_FALSE = ['Richtig', 'Falsch'];

/** Hängt ein festes Element kurz unsichtbar in die Seite, misst und räumt wieder auf */
function withHost<T>(build: (host: HTMLDivElement) => void, fn: (host: HTMLDivElement) => T): T {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:absolute;left:-10000px;top:0;width:400px;visibility:hidden;';
  build(host);
  document.body.append(host);
  try {
    return fn(host);
  } finally {
    host.remove();
  }
}

const AREAS: Area[] = [
  {
    id: 'messen',
    title: 'Grundlagen und Messen',
    questions: [
      {
        id: 'latenz',
        lesson: 'performance/performance-arten',
        kind: 'Einfachauswahl',
        q: 'Eine Seite lädt viele kleine Dateien, manche davon nacheinander. Was macht sie meistens schneller?',
        options: [
          'Kürzere Rundreisen zum Server (weniger Latenz)',
          'Doppelte Bandbreite. Dann lädt die Seite etwa doppelt so schnell.',
          'Beides bringt gleich viel.',
          'Keins von beidem. Bei kleinen Dateien zählt nur die CPU.',
        ],
        answer: [0],
        explain:
          'Viele kleine Dateien heißen viele Rundreisen. Jede Rundreise kostet Latenz, egal wie dick die Leitung ist. Mehr Bandbreite hilft vor allem bei großen Dateien, über etwa 5 Mbit/s bringt sie für normale Seiten nur noch wenig.',
      },
      {
        id: 'cwv-bestehen',
        lesson: 'performance/core-web-vitals',
        kind: 'Einfachauswahl',
        q: 'Beispiel: Eine Shop-Seite hat auf Handys am 75. Perzentil LCP 2,3 s, INP 260 ms und CLS 0,05. Besteht sie die Core Web Vitals?',
        options: [
          'Nein. INP liegt über 200 ms, und alle drei Werte müssen gut sein.',
          'Ja. Zwei von drei Werten sind gut, das reicht.',
          'Ja. INP zählt erst ab 500 ms als Problem.',
          'Nein. LCP müsste unter 2,0 s liegen.',
        ],
        answer: [0],
        explain:
          'Gut ist LCP bis 2,5 s, INP bis 200 ms und CLS bis 0,1. Bewertet wird das 75. Perzentil echter Besuche, Handy und Desktop getrennt. Die Seite besteht nur, wenn alle drei Werte gut sind. 260 ms ist „verbesserungswürdig“, „schlecht“ wäre erst über 500 ms.',
      },
      {
        id: 'tbt',
        lesson: 'performance/metriken-lab-feld',
        kind: 'Vorhersage',
        q: 'Zwischen FCP und TTI laufen drei Tasks. Wie groß ist die Total Blocking Time (TBT)?',
        code: `Task 1:  50 ms
Task 2:  90 ms
Task 3: 260 ms`,
        codeLang: 'text',
        options: ['250 ms', '400 ms', '300 ms', '210 ms'],
        answer: [0],
        explain:
          'Pro Task zählt nur der Teil über 50 ms. Task 1 liegt nicht darüber und zählt 0 ms, Task 2 zählt 40 ms, Task 3 zählt 210 ms. Zusammen 250 ms.',
      },
      {
        id: 'self-time',
        lesson: 'performance/devtools-performance',
        kind: 'Vorhersage',
        q: 'Im Flame Chart hat `render` eine Total Time von 120 ms. Direkt darunter liegen nur `layoutList` (50 ms Total Time) und `formatDate` (30 ms Total Time). Wie groß ist die Self Time von `render`?',
        options: ['40 ms', '120 ms', '80 ms', '70 ms'],
        answer: [0],
        explain:
          'Self Time ist die Total Time minus die Total Times der direkten Kinder: 120 − 50 − 30 = 40 ms. Der breiteste Balken ist also nicht automatisch der Schuldige. Im Bottom-Up-Tab sortierst du nach Self Time.',
      },
      {
        id: 'labor-feld',
        lesson: 'performance/metriken-lab-feld',
        kind: 'Richtig oder falsch',
        q: 'Lighthouse zeigt TBT 0 ms und einen Score von 100. In PageSpeed Insights ist der INP aus den Felddaten trotzdem schlecht. Einer der beiden Werte muss falsch sein.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Beides kann stimmen. Lighthouse ist ein Lauf beim Laden, ohne echte Klicks. INP misst echte Klicks während des ganzen Besuchs, über 28 Tage und viele Geräte. Eine gute TBT garantiert keinen guten INP. Widersprechen sich Labor und Feld, zählt das Feld.',
      },
      {
        id: 'entries-layout-shift',
        lesson: 'performance/performance-apis',
        kind: 'Vorhersage',
        q: 'Die Seite hatte schon drei Layout Shifts. Was gibt dieser Code aus?',
        code: `const shifts = performance.getEntriesByType('layout-shift');
console.log(shifts.length);`,
        codeLang: 'text',
        options: ['0', '3', '`undefined`', 'Einen `TypeError`'],
        answer: [0],
        explain:
          '`layout-shift`, `largest-contentful-paint`, `event` und `longtask` stehen laut Standard nicht in dieser Liste. Du bekommst sie nur mit einem `PerformanceObserver`. Mit `observe({ type: \'layout-shift\', buffered: true })` kommen auch die Shifts von vor dem Start.',
        measureLabel: 'auf dieser Seite gemessen',
        measure: () => {
          const n = performance.getEntriesByType('layout-shift').length;
          const types = typeof PerformanceObserver !== 'undefined' ? PerformanceObserver.supportedEntryTypes ?? [] : [];
          return `getEntriesByType('layout-shift').length: ${n}\nDein Browser kennt layout-shift: ${types.includes('layout-shift') ? 'ja' : 'nein'}`;
        },
      },
    ],
  },
  {
    id: 'netzwerk',
    title: 'Netzwerk und Caching',
    questions: [
      {
        id: 'http3',
        lesson: 'performance/request-weg',
        kind: 'Einfachauswahl',
        q: 'Du sitzt im Zug, und ab und zu geht ein Paket verloren. Was stimmt für HTTP/2 und HTTP/3?',
        options: [
          'Bei HTTP/2 hält ein verlorenes Paket alle Streams der Verbindung auf. Bei HTTP/3 nur den eigenen Stream.',
          'Bei HTTP/3 hält ein verlorenes Paket alle Streams auf, bei HTTP/2 nicht.',
          'HTTP/2 öffnet für jede Datei eine eigene Verbindung, darum stört ein Verlust nur eine Datei.',
          'HTTP/3 verzichtet auf Verschlüsselung und ist darum robuster.',
        ],
        answer: [0],
        explain:
          'HTTP/2 schickt viele Streams über eine TCP-Verbindung. TCP liefert der Reihe nach, also wartet alles auf das verlorene Paket (Head-of-Line-Blocking). HTTP/3 läuft über QUIC auf UDP. Dort bremst ein Verlust nur seinen eigenen Stream. TLS ist bei QUIC fest eingebaut.',
      },
      {
        id: 'preload-fetchpriority',
        lesson: 'performance/waterfalls-prioritaeten',
        kind: 'Einfachauswahl',
        q: 'Was unterscheidet `<link rel="preload">` und `fetchpriority="high"`?',
        options: [
          '`preload` macht eine Datei früh bekannt, ändert aber nicht ihre Priorität. `fetchpriority` ändert die Priorität, hilft aber nicht beim Entdecken.',
          'Beide tun dasselbe. `fetchpriority` ist nur die neuere Schreibweise.',
          '`preload` lädt immer mit der höchsten Priorität.',
          '`fetchpriority` gibt es nur bei `fetch()`, nicht an `img` oder `link`.',
        ],
        answer: [0],
        explain:
          'Ein Bild, das erst im CSS steht, findet der Browser spät. `preload` im HTML hilft beim Entdecken. Die Datei lädt dann mit ihrer normalen Priorität. `fetchpriority` ändert die Reihenfolge, ein spät entdecktes Bild bleibt aber spät entdeckt. Es gibt `fetchpriority` an `img`, `link` und `script`, bei `fetch()` heißt die Option `priority`.',
      },
      {
        id: 'no-cache-304',
        lesson: 'performance/http-caching',
        kind: 'Vorhersage',
        q: 'Die Antwort liegt im Browser-Cache. Auf dem Server hat sich die Datei nicht geändert. Was passiert beim nächsten Aufruf?',
        code: `Cache-Control: no-cache
ETag: "v42"`,
        codeLang: 'text',
        options: [
          'Der Browser fragt mit `If-None-Match: "v42"` nach. Der Server antwortet `304 Not Modified` ohne Body.',
          'Der Browser nutzt die Antwort ohne jede Anfrage.',
          'Der Browser lädt die ganze Datei neu, weil `no-cache` Speichern verbietet.',
          'Der Browser zeigt einen Fehler, weil die Antwort abgelaufen ist.',
        ],
        answer: [0],
        explain:
          '`no-cache` heißt: speichern erlaubt, aber vor jeder Nutzung nachfragen. Gleicher ETag, also 304 ohne Body. Das spart die Bytes, aber nicht die Rundreise. Speichern verbietet erst `no-store`.',
      },
      {
        id: 'header-vertauscht',
        lesson: 'performance/cache-busting',
        kind: 'Fehlersuche',
        q: 'So sind die Header eines Builds eingestellt. Was ist falsch?',
        code: `/index.html
  Cache-Control: max-age=31536000, immutable
/assets/app.3f2a9c.js
  Cache-Control: no-cache`,
        codeLang: 'text',
        options: [
          'Die Regeln sind vertauscht. Das HTML ohne Hash braucht `no-cache`, die Datei mit Hash im Namen `max-age=31536000, immutable`.',
          'Nichts. HTML ändert sich selten, darum darf es ein Jahr gelten.',
          'Beide Dateien sollten `no-store` bekommen.',
          '`immutable` ist nur bei JavaScript erlaubt, nicht bei HTML.',
        ],
        answer: [0],
        explain:
          'Mit dieser Einstellung behält der Browser das alte HTML bis zu einem Jahr. Es zeigt auf alte Hashes, neue Deploys kommen nicht an. Die gehashte Datei dagegen wird bei jeder Nutzung nachgefragt, obwohl sie sich nie ändert. Richtig: HTML `no-cache`, gehashte Dateien lange und `immutable`.',
      },
      {
        id: 'cache-api',
        lesson: 'performance/service-worker-cache',
        kind: 'Mehrfachauswahl',
        q: 'Welche Aussagen über Service Worker und die Cache API stimmen?',
        options: [
          'Einträge in der Cache API laufen nicht von selbst ab. Du löschst sie selbst.',
          'Ein `fetch()` im Service Worker geht noch durch den HTTP-Cache.',
          'Die Cache API beachtet `max-age` aus der Antwort.',
          'Ein neuer Service Worker übernimmt alle offenen Tabs, sobald einer neu geladen wird.',
        ],
        answer: [0, 1],
        explain:
          'Die Cache API speichert Request und Response so, wie sie sind, und kennt keine HTTP-Cache-Header. Der Service Worker sitzt vor dem HTTP-Cache, sein eigenes `fetch()` läuft durch ihn: zwei Cache-Schichten. Ein neuer Worker wartet, bis kein Tab mehr den alten nutzt. Neu laden reicht nicht, außer du rufst `skipWaiting()` auf.',
      },
    ],
  },
  {
    id: 'medien',
    title: 'Bilder und Schriften',
    questions: [
      {
        id: 'dekodiert',
        lesson: 'performance/bildformate',
        kind: 'Vorhersage',
        q: 'Beispiel: Ein Foto hat 3000 × 2000 Pixel und ist als JPEG 250 KB groß. Wie viel Speicher belegt es ungefähr, wenn der Browser es dekodiert hat?',
        options: ['etwa 24 MB', 'etwa 250 KB', 'etwa 6 MB', 'etwa 2,4 MB'],
        answer: [0],
        explain:
          'Dekodiert kostet ein Bild etwa Breite × Höhe × 4 Bytes: 3000 × 2000 × 4 = 24.000.000 Bytes, also rund 24 MB. Die kleine Datei hilft beim Laden, nicht beim Speicher. Liefere Bilder deshalb in der Größe aus, in der sie angezeigt werden.',
      },
      {
        id: 'format-wahl',
        lesson: 'performance/bildformate',
        kind: 'Einfachauswahl',
        q: 'Welche Zuordnung von Bild zu Format passt am besten?',
        options: [
          'Logo: SVG. Produktfoto: AVIF oder WebP mit JPEG als Fallback. Screenshot mit Text: verlustfrei, also PNG oder verlustfreies WebP.',
          'Logo: JPEG. Produktfoto: PNG. Screenshot mit Text: verlustbehaftetes WebP.',
          'Alles als AVIF, das ist immer am kleinsten und sieht immer gut aus.',
          'Logo: GIF. Produktfoto: SVG. Screenshot mit Text: JPEG.',
        ],
        answer: [0],
        explain:
          'SVG bleibt bei jeder Pixeldichte scharf und passt zu Logos und Icons. Fotos vertragen verlustbehaftete Formate gut. Text und harte Kanten nicht: Dort fallen Artefakte und farbige Säume sofort auf, darum verlustfrei.',
      },
      {
        id: 'lcp-lazy',
        lesson: 'performance/lcp-bild-layout-shifts',
        kind: 'Fehlersuche',
        q: 'Dieses Bild ist das LCP-Element der Startseite. Was bremst es?',
        code: `<img src="/hero.avif" alt="Neue Kollektion"
     loading="lazy" fetchpriority="high"
     width="1200" height="600">`,
        codeLang: 'html',
        options: [
          '`loading="lazy"`. Der Browser wartet mit dem Laden, bis das Layout zeigt, dass das Bild im Viewport liegt.',
          '`fetchpriority="high"`. Es macht das Bild langsamer, weil alle anderen Dateien warten müssen.',
          '`width` und `height`. Sie verzögern das Rendern, bis das Bild da ist.',
          'Das Format AVIF. Der Browser muss es erst umwandeln.',
        ],
        answer: [0],
        explain:
          'Ein lazy Bild startet erst nach dem Layout. Das verlängert die Ladeverzögerung, also die Zeit, bis das Bild überhaupt zu laden beginnt. `fetchpriority="high"` ändert daran nichts, es wirkt erst, wenn der Request startet. Das LCP-Bild nie lazy laden. `width` und `height` sind richtig, sie reservieren den Platz.',
      },
      {
        id: 'aspect-ratio',
        lesson: 'performance/lcp-bild-layout-shifts',
        kind: 'Vorhersage',
        q: 'Der Container ist 400 px breit. Wie viel Platz reserviert der Browser für das Bild, bevor es geladen ist?',
        code: `<img src="foto.jpg" alt="" width="800" height="600">

<style>
  img { width: 100%; height: auto; }
</style>`,
        codeLang: 'html',
        options: ['400 × 300 px', '400 × 0 px, bis das Bild da ist', '800 × 600 px', '400 × 600 px'],
        answer: [0],
        explain:
          '`width` und `height` an `img` werden laut Spezifikation zu `aspect-ratio: auto 800 / 600`. Mit `height: auto` rechnet der Browser die Höhe vorher aus: 400 px breit, also 300 px hoch. Nichts springt, wenn das Bild kommt.',
        measureLabel: 'in deinem Browser gemessen, Bild ohne Datei in einem 400 px breiten Container',
        measure: () =>
          withHost(
            (host) => {
              const img = document.createElement('img');
              img.alt = '';
              img.width = 800;
              img.height = 600;
              img.style.cssText = 'display:block;width:100%;height:auto;';
              host.append(img);
            },
            (host) => {
              const img = host.querySelector('img')!;
              const r = img.getBoundingClientRect();
              return `aspect-ratio (getComputedStyle): ${getComputedStyle(img).aspectRatio}\nReservierte Box: ${Math.round(r.width)} × ${Math.round(r.height)} px`;
            },
          ),
      },
      {
        id: 'schrift-bytes',
        lesson: 'performance/schrift-performance',
        kind: 'Mehrfachauswahl',
        q: 'Welche Maßnahmen sparen Bytes beim Laden von Webfonts?',
        options: [
          'Nur WOFF2 ausliefern',
          'Die Schrift auf die Zeichen kürzen, die du brauchst (Subsetting)',
          '`size-adjust` an der Ersatzschrift setzen',
          '`unicode-range` weglassen, damit der Browser alle Teile auf einmal lädt',
        ],
        answer: [0, 1],
        explain:
          'WOFF2 ist dank Brotli deutlich kleiner als eine TTF-Datei. Subsetting wirft Zeichen raus, die du nicht brauchst. `size-adjust` spart keine Bytes, es passt die Ersatzschrift an und verhindert so, dass Text springt. Ohne `unicode-range` lädt der Browser alle Teildateien, auch ungenutzte.',
      },
    ],
  },
  {
    id: 'javascript',
    title: 'JavaScript zur Laufzeit',
    questions: [
      {
        id: 'ohne-hauptthread',
        lesson: 'performance/hauptthread-long-tasks',
        kind: 'Mehrfachauswahl',
        q: 'Ein Skript rechnet 400 ms am Stück auf dem Hauptthread. Was läuft in Chrome in dieser Zeit trotzdem weiter?',
        options: [
          'Eine CSS-Animation mit `transform`, die der Compositor führt',
          'Der Download eines Bildes, das schon angefordert ist',
          'Ein Klick-Handler auf einem Button',
          'Eine Animation, die per `requestAnimationFrame` den Wert `left` ändert',
        ],
        answer: [0, 1],
        explain:
          'Der Hauptthread macht immer nur eine Aufgabe. Klick-Handler und `requestAnimationFrame` müssen warten. `transform`- und `opacity`-Animationen kann der Compositor ohne Hauptthread weiterführen. Das Netzwerk läuft im Browser-Prozess. Den fertigen Download kann deine Seite aber erst nach dem Skript verarbeiten.',
      },
      {
        id: 'inp-phase',
        lesson: 'performance/inp-verbessern',
        kind: 'Einfachauswahl',
        q: 'Beispiel: Eine langsame Interaktion hat Eingabeverzögerung 280 ms, Verarbeitung 15 ms und Darstellungsverzögerung 20 ms. Was ist die wahrscheinlichste Ursache?',
        options: [
          'Als der Klick kam, war der Hauptthread mit anderer Arbeit belegt, z.B. Hydration oder ein fremdes Skript.',
          'Der Klick-Handler selbst tut zu viel.',
          'Das Rendern nach dem Klick ist zu teuer.',
          'Das Netzwerk ist zu langsam.',
        ],
        answer: [0],
        explain:
          'Die Eingabeverzögerung ist die Zeit, bis dein Handler überhaupt starten kann. Ist sie groß, blockiert etwas anderes den Thread. Dein Handler (Verarbeitung) und das Rendern (Darstellung) sind hier schnell. Suche also nach Long Tasks, die zur selben Zeit laufen.',
      },
      {
        id: 'settimeout-yield',
        lesson: 'performance/inp-verbessern',
        kind: 'Richtig oder falsch',
        q: '`await new Promise((r) => setTimeout(r, 0))` in einer langen Schleife gibt dem Browser die Chance, einen Klick zu verarbeiten.',
        options: TRUE_FALSE,
        answer: [0],
        explain:
          'Richtig. `setTimeout` beendet die aktuelle Task, der Rest läuft in einer neuen. Dazwischen darf der Browser Eingaben verarbeiten und ein Bild zeichnen. Der Rest landet aber hinten in der Warteschlange. `await scheduler.yield()` stellt ihn nach vorn. `await Promise.resolve()` dagegen bleibt in derselben Task und gibt nichts frei.',
      },
      {
        id: 'throttle',
        lesson: 'performance/events-effizient',
        kind: 'Einfachauswahl',
        q: 'Beim Ziehen eines Reglers soll der Server laufend eine Vorschau berechnen. Es soll aber höchstens alle 200 ms ein Request rausgehen. Was nimmst du?',
        options: [
          'Throttle mit 200 ms',
          'Debounce mit 200 ms',
          'Einen passiven Listener',
          'Event Delegation am Container',
        ],
        answer: [0],
        explain:
          'Throttle ruft höchstens einmal pro Zeitspanne auf, auch während weiter Events kommen. Die Vorschau geht also beim Ziehen mit. Debounce würde erst feuern, wenn 200 ms Ruhe ist, also meist erst nach dem Loslassen. Passive Listener und Delegation sparen keine Requests.',
      },
      {
        id: 'interval-leak',
        lesson: 'performance/speicher-memory-leaks',
        kind: 'Fehlersuche',
        q: 'Nach jedem Routenwechsel wächst der Speicher, und im Network-Panel tauchen immer mehr Requests auf. Wo steckt der Fehler?',
        code: `@Component({ selector: 'app-ticker', template: '…' })
export class TickerComponent implements OnInit {
  ngOnInit() {
    setInterval(() => this.refresh(), 1000);
  }
}`,
        codeLang: 'text',
        options: [
          'Das Intervall läuft nach dem Zerstören der Komponente weiter und hält sie fest. Die ID merken und beim Zerstören `clearInterval` aufrufen, z.B. mit `DestroyRef.onDestroy`.',
          '`setInterval` darf in Angular nur im Konstruktor stehen.',
          'Der Garbage Collector räumt die Komponente auf, sobald die Route wechselt. Der Fehler liegt woanders.',
          '`ngOnInit` läuft bei jedem Change-Detection-Durchlauf neu.',
        ],
        answer: [0],
        explain:
          'Ein laufender Timer ist erreichbar, und sein Callback zeigt auf die Komponente. Also bleibt sie im Speicher, auch wenn sie längst nicht mehr angezeigt wird. Jede Anmeldung braucht ein Gegenstück: Timer, Listener, Abos und Observer beim Aushängen beenden.',
      },
      {
        id: 'fassade',
        lesson: 'performance/third-party-skripte',
        kind: 'Einfachauswahl',
        q: 'Ein Chat-Widget lädt auf jeder Seite viel JavaScript von einem fremden Server. Nur wenige Besucher öffnen den Chat. Was hilft am meisten?',
        options: [
          'Eine Fassade: ein Button, der wie der Chat aussieht. Erst der Klick lädt das echte Widget.',
          'Das Skript ohne `async` in den `head` stellen, damit es früh fertig ist.',
          '`preconnect` zum Chat-Server und sonst nichts ändern.',
          'Das Skript mit `integrity` (SRI) einbinden.',
        ],
        answer: [0],
        explain:
          'Eine Fassade lädt beim Seitenaufruf nur einen leichten Platzhalter. Das schwere Skript kommt erst, wenn jemand den Chat wirklich will. Nachteil: Der erste Klick wartet kurz. `preconnect` spart nur den Verbindungsaufbau. SRI schützt vor veränderten Dateien, macht aber nichts schneller.',
      },
    ],
  },
  {
    id: 'bundle',
    title: 'Bundle und Build',
    questions: [
      {
        id: 'lodash',
        lesson: 'performance/bundle-groesse',
        kind: 'Einfachauswahl',
        q: 'Du brauchst nur `debounce`. Welcher Import landet am wahrscheinlichsten klein im Bundle?',
        options: [
          "`import { debounce } from 'lodash-es'`",
          "`import _ from 'lodash'` und dann `_.debounce`",
          "`const _ = require('lodash')`",
          'Alle drei sind gleich groß, Tree Shaking entfernt den Rest immer.',
        ],
        answer: [0],
        explain:
          'Tree Shaking braucht die feste Struktur von ES-Modulen (`import` und `export`). `lodash-es` ist so gebaut. Das normale `lodash` ist CommonJS: ein Objekt, das erst zur Laufzeit entsteht. Das lässt sich kaum schütteln, und meist kommt die ganze Bibliothek mit.',
      },
      {
        id: 'sideeffects-css',
        lesson: 'performance/bundle-groesse',
        kind: 'Fehlersuche',
        q: 'Nach dem Build fehlen in deiner UI-Bibliothek die Styles. Warum?',
        code: `// package.json
{ "name": "ui-kit", "sideEffects": false }

// button.js
import './button.css';
export function Button() { /* … */ }`,
        codeLang: 'text',
        options: [
          '`"sideEffects": false` erlaubt dem Bundler, den CSS-Import wegzulassen. Richtig wäre z.B. `"sideEffects": ["*.css"]`.',
          'CSS-Dateien dürfen in JavaScript nie importiert werden.',
          '`sideEffects` gilt nur für CommonJS, der Fehler liegt woanders.',
          'Der Bundler entfernt CSS immer, wenn keine Klasse daraus im JavaScript vorkommt.',
        ],
        answer: [0],
        explain:
          'Ein CSS-Import ist ein Side Effect: Er tut etwas, ohne einen Export zu liefern. `"sideEffects": false` verspricht aber, dass jedes Modul ohne genutzte Exporte wegfallen darf. Die Liste `["*.css"]` nennt die Ausnahmen.',
      },
      {
        id: 'import-einmal',
        lesson: 'performance/code-splitting',
        kind: 'Vorhersage',
        q: 'Der Nutzer klickt dreimal auf den Button, der erste Import klappt. Wie oft läuft der Code auf oberster Ebene von `editor.js`?',
        code: `button.addEventListener('click', async () => {
  const { openEditor } = await import('./editor.js');
  openEditor();
});`,
        codeLang: 'text',
        options: [
          'Einmal, beim ersten Klick. Danach kommt das Modul aus dem Speicher.',
          'Dreimal, bei jedem Klick einmal.',
          'Keinmal. `import()` lädt nur, es führt nichts aus.',
          'Einmal beim Laden der Seite, noch vor dem ersten Klick.',
        ],
        answer: [0],
        explain:
          '`import()` gibt ein Promise auf das Modul zurück. Nach dem ersten Erfolg liegt das Modul in der Module Map: kein neuer Request, und der Modulcode läuft nicht noch einmal. `openEditor()` läuft natürlich bei jedem Klick.',
      },
      {
        id: 'split-was',
        lesson: 'performance/code-splitting',
        kind: 'Einfachauswahl',
        q: 'Welcher Teil einer Admin-App eignet sich am besten, um ihn in einen eigenen Chunk zu legen?',
        options: [
          'Der Rich-Text-Editor in einem Dialog, der erst nach einem Klick aufgeht',
          'Die Navigation oben auf jeder Seite',
          'Die Überschrift mit dem Hauptbild, das LCP-Element',
          'Der Anmelde-Button im Kopf der Seite',
        ],
        answer: [0],
        explain:
          'Lazy lädst du, was beim Start nicht sichtbar ist: Dialoge, Editoren, Charts. Was für den ersten Blick oder LCP nötig ist, gehört ins Startpaket. Sonst wartet der Nutzer auf einen zusätzlichen Request.',
      },
      {
        id: 'parse-groesse',
        lesson: 'performance/bundle-groesse',
        kind: 'Einfachauswahl',
        q: 'Ein Bundle hat drei Größen: roh, minifiziert und komprimiert (gzip oder Brotli). Welche Größe bestimmt, wie viel der Hauptthread parsen muss?',
        options: [
          'Die entpackte Größe, also minifiziert ohne Kompression',
          'Die komprimierte Größe',
          'Die rohe Größe mit Kommentaren und Einrückung',
          'Nur die Größe des größten Chunks',
        ],
        answer: [0],
        explain:
          'Über die Leitung geht die komprimierte Größe. Der Browser entpackt die Datei aber, bevor er sie parst. Parsen, Kompilieren und Ausführen hängen also an der entpackten Größe. Kommentare und Einrückung hat der Minifier vorher entfernt.',
      },
    ],
  },
  {
    id: 'rendering',
    title: 'Rendering-Strategien',
    questions: [
      {
        id: 'ssg-wahl',
        lesson: 'performance/csr-ssr-ssg',
        kind: 'Einfachauswahl',
        q: 'Eine Doku-Seite ändert sich nur bei einem neuen Deploy. Sie wird weltweit gelesen. Was passt typischerweise?',
        options: [
          'SSG: das HTML einmal beim Build erzeugen und vom CDN ausliefern',
          'SSR: das HTML bei jedem Request neu auf dem Server erzeugen',
          'CSR: eine leere Hülle, JavaScript baut alles im Browser',
          'Egal, alle drei sind für diesen Fall gleich schnell.',
        ],
        answer: [0],
        explain:
          'Bei SSG liegt fertiges HTML bereit, die TTFB bleibt gleichmäßig kurz, und ein CDN kann jede Seite cachen. SSR würde bei jedem Request dieselbe Arbeit wiederholen. Bei CSR käme der Inhalt erst nach JavaScript und Daten.',
      },
      {
        id: 'sichtbar-bedienbar',
        lesson: 'performance/hydration-streaming',
        kind: 'Richtig oder falsch',
        q: 'Bei SSR reagieren Buttons auf Klicks, sobald das Server-HTML sichtbar ist.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. Sichtbar heißt nicht bedienbar. Die Listener hängt erst die Hydration an: Das Framework führt den Komponentencode im Browser noch einmal aus. Bis dahin passiert beim Klick nichts, außer das Framework merkt sich Klicks (Angular Event Replay) oder hydriert den Bereich vorzeitig (React mit `<Suspense>`).',
      },
      {
        id: 'hydration-date',
        lesson: 'performance/hydration-streaming',
        kind: 'Fehlersuche',
        q: 'Diese React-Komponente wird auf dem Server gerendert. Im Browser gibt es eine Hydration-Warnung. Warum?',
        code: `export function Stand() {
  return <p>Stand: {new Date().toLocaleTimeString()}</p>;
}`,
        codeLang: 'text',
        options: [
          'Server und Browser rendern verschiedene Uhrzeiten. Der erste Render im Browser passt nicht zum Server-HTML.',
          '`<p>` darf in React keine geschweiften Klammern enthalten.',
          'Server Components dürfen kein `Date` benutzen.',
          'Die Komponente braucht `\'use server\'` ganz oben.',
        ],
        answer: [0],
        explain:
          'Der erste Render im Browser muss genau das Server-HTML ergeben. `Date`, `Math.random()` und `window` im Render brechen das. Abhilfe: die Uhrzeit erst nach der Hydration setzen, z.B. in einem `useEffect`, oder über `useSyncExternalStore` mit `getServerSnapshot`.',
      },
      {
        id: 'pageshow',
        lesson: 'performance/navigation-bfcache',
        kind: 'Vorhersage',
        q: 'Wann läuft `refreshCart()`?',
        code: `window.addEventListener('pageshow', (event) => {
  if (event.persisted) refreshCart();
});`,
        codeLang: 'text',
        options: [
          'Wenn die Seite per Zurück oder Vor aus dem bfcache zurückkommt',
          'Bei jedem normalen Laden der Seite',
          'Wenn die Seite im HTTP-Cache liegt',
          'Nie. `pageshow` gibt es nur in Firefox.',
        ],
        answer: [0],
        explain:
          '`pageshow` kommt bei jedem Anzeigen. `persisted` ist nur dann `true`, wenn die Seite aus dem bfcache stammt. Dann laufen `load` und `DOMContentLoaded` nicht noch einmal, deshalb ist das die richtige Stelle, um veraltete Daten wie den Warenkorb aufzufrischen.',
      },
      {
        id: 'bfcache-blocker',
        lesson: 'performance/navigation-bfcache',
        kind: 'Mehrfachauswahl',
        q: 'Was kann laut web.dev verhindern, dass eine Seite in den bfcache kommt?',
        options: [
          'Ein `unload`-Listener (z.B. in Firefox am Desktop)',
          'Eine offene WebSocket-Verbindung',
          'Ein `pagehide`-Listener',
          'Ein `visibilitychange`-Listener',
        ],
        answer: [0, 1],
        explain:
          '`unload` und offene Verbindungen wie WebSocket gehören zu den typischen Blockern. `pagehide` und `visibilitychange` sind dagegen der empfohlene Ersatz für `unload`: `pagehide` zum Aufräumen, `visibilitychange` zum Sichern von Daten.',
      },
    ],
  },
  {
    id: 'daten',
    title: 'Daten und gefühlte Performance',
    questions: [
      {
        id: 'laengster-weg',
        lesson: 'performance/requests-planen',
        kind: 'Vorhersage',
        q: 'Beispiel: `/api/user` dauert 300 ms, `/api/news` 500 ms, `/api/orders` 300 ms. Orders braucht die `user.id`. Wie lange dauert der Code ungefähr?',
        code: `const userP = getJson('/api/user');
const newsP = getJson('/api/news');
const user = await userP;
const orders = await getJson('/api/orders?u=' + user.id);
const news = await newsP;`,
        codeLang: 'text',
        options: ['etwa 600 ms', 'etwa 1100 ms', 'etwa 800 ms', 'etwa 500 ms'],
        answer: [0],
        explain:
          'User und News starten sofort parallel. Orders startet nach 300 ms und ist bei 600 ms fertig. News ist schon bei 500 ms fertig. Die Gesamtzeit ist der längste Weg: User, dann Orders, also 600 ms.',
      },
      {
        id: 'race',
        lesson: 'performance/requests-planen',
        kind: 'Einfachauswahl',
        q: 'Du tippst schnell „re“ und dann „react“. Die Antwort für „re“ kommt als letzte an. Die Suche bricht nichts ab und ignoriert nichts. Was siehst du?',
        options: [
          'Die Treffer für „re“, obwohl im Feld „react“ steht',
          'Die Treffer für „react“, der Browser sortiert die Antworten',
          'Eine Fehlermeldung, weil zwei Requests gleichzeitig liefen',
          'Gar nichts, der Browser verwirft beide Antworten',
        ],
        answer: [0],
        explain:
          'Antworten kommen nicht in der Reihenfolge der Requests. Die ältere, langsame überschreibt die neuere (Race Condition). Abhilfe: alte Requests mit `AbortController` abbrechen oder nur die Antwort des neuesten Requests anzeigen.',
      },
      {
        id: 'virtualisierung',
        lesson: 'performance/grosse-datenmengen',
        kind: 'Mehrfachauswahl',
        q: 'Eine Liste mit 10.000 Zeilen wird virtualisiert: Nur die sichtbaren Zeilen und ein kleiner Vorrat sind im DOM. Was musst du dabei bedenken?',
        options: [
          'Strg+F findet nur Zeilen, die gerade im DOM sind.',
          'Der Fokus geht verloren, wenn seine Zeile aus dem DOM fällt.',
          'Die Scrollbar zeigt immer die falsche Länge, dagegen hilft nichts.',
          'Jede Zeile wird beim Scrollen doppelt gerendert.',
        ],
        answer: [0, 1],
        explain:
          'Was nicht im DOM ist, finden weder die Browsersuche noch der Fokus. Screenreader brauchen außerdem `aria-setsize` und `aria-posinset`. Die Scrollbar stimmt, wenn ein Platzhalter die volle Höhe hält.',
      },
      {
        id: 'spinner-zeit',
        lesson: 'performance/gefuehlte-performance',
        kind: 'Vorhersage',
        q: 'Ein Spinner erscheint erst nach 200 ms und bleibt dann mindestens 400 ms stehen. Die Antwort kommt nach 250 ms. Wann siehst du den Inhalt?',
        options: ['nach 600 ms', 'nach 250 ms', 'nach 450 ms', 'nach 650 ms'],
        answer: [0],
        explain:
          'Nach 200 ms ist noch keine Antwort da, also erscheint der Spinner. Er bleibt mindestens 400 ms, also bis 600 ms. Erst dann kommt der Inhalt. Die Verzögerung verhindert Flackern bei schnellen Antworten, die Mindestzeit ein kurzes Aufblitzen.',
      },
      {
        id: 'optimistic',
        lesson: 'performance/gefuehlte-performance',
        kind: 'Einfachauswahl',
        q: 'Wo passt Optimistic UI (Ergebnis sofort zeigen, im Hintergrund speichern) gut?',
        options: [
          'Ein Herz unter einem Beitrag setzen',
          'Eine Zahlung im Checkout abschicken',
          'Den letzten freien Konzertplatz buchen',
          'Ein Konto endgültig löschen',
        ],
        answer: [0],
        explain:
          'Ein Like klappt fast immer und lässt sich bei einem Fehler leicht zurücknehmen. Bei Zahlungen, nicht umkehrbaren Aktionen und überall, wo der Server entscheidet (ist der Platz noch frei?), zeigst du lieber ehrlich den Fortschritt.',
      },
    ],
  },
  {
    id: 'praxis',
    title: 'Praxis und Interview',
    questions: [
      {
        id: 'mythen',
        lesson: 'performance/performance-antipatterns',
        kind: 'Mehrfachauswahl',
        q: 'Welche Aussagen sind Mythen?',
        options: [
          'Mit HTTP/2 ist Bundling überflüssig, weil Requests nichts mehr kosten.',
          'Der Durchschnitt der LCP-Werte reicht, um eine Seite zu bewerten.',
          'Ein Bild kostet dekodiert etwa Breite × Höhe × 4 Bytes Speicher.',
          'Eine Antwort `304 Not Modified` spart den Body, aber nicht die Rundreise.',
        ],
        answer: [0, 1],
        explain:
          'HTTP/2 macht Requests billiger, nicht kostenlos. Und der Durchschnitt versteckt die langsamen Besuche: Bewertet wird das 75. Perzentil. Die beiden anderen Aussagen sind Fakten aus dem Kurs.',
      },
      {
        id: 'audit-schritt',
        lesson: 'performance/performance-audit',
        kind: 'Einfachauswahl',
        q: 'Die Felddaten zeigen einen schlechten INP auf Handys. Was ist der nächste Schritt?',
        options: [
          'Im Labor nachstellen: CPU drosseln (4x oder „Calibrate“) und die langsame Interaktion aufnehmen',
          'Sofort alle Bilder auf AVIF umstellen',
          'Den Lighthouse-Score auf 100 bringen',
          'Fünf Verbesserungen gleichzeitig einbauen und dann einmal messen',
        ],
        answer: [0],
        explain:
          'Das Feld sagt, dass es ein Problem gibt und welche Kennzahl betroffen ist. Das Labor zeigt dann, warum. Bilder haben mit INP wenig zu tun. Pro Runde nur eine Änderung, sonst weißt du nicht, was gewirkt hat.',
      },
      {
        id: 'budget-faktor',
        lesson: 'performance/performance-audit',
        kind: 'Vorhersage',
        q: 'Ein Klick-Handler soll bei 6x CPU-Drosselung unter 50 ms bleiben. Wie lange darf er auf deinem Laptop höchstens dauern? Rechne mit dem einfachen Modell „Dauer mal Faktor“.',
        options: ['etwa 8 ms', '50 ms', '300 ms', 'etwa 12 ms'],
        answer: [0],
        explain:
          '50 ms geteilt durch 6 ergibt etwa 8,3 ms. Bei 4x wären es 12,5 ms. Das Modell ist eine Vereinfachung: Die Drosselung bremst zum Beispiel nicht die GPU. Darum zusätzlich auf einem echten Gerät testen.',
      },
      {
        id: 'lcp-teile',
        lesson: 'performance/performance-interviewfragen',
        kind: 'Einfachauswahl',
        q: 'Beispiel: LCP 4,0 s mit TTFB 2,2 s, Ladeverzögerung 0,2 s, Ladedauer 1,2 s und Renderverzögerung 0,4 s. Wo setzt du zuerst an?',
        options: [
          'Beim Server: Die TTFB ist der größte Teil. Caching, CDN und langsame Abfragen prüfen.',
          'Beim Bild: AVIF statt JPEG',
          '`fetchpriority="high"` am Bild setzen',
          '`loading="lazy"` vom Bild entfernen',
        ],
        answer: [0],
        explain:
          'Der größte Teil sagt dir, wo du suchst. Hier ist es die Zeit bis zum ersten Byte des HTML. Ein kleineres Bild würde nur die Ladedauer kürzen. Die kurze Ladeverzögerung zeigt: Das Bild wird früh entdeckt und ist nicht lazy.',
      },
      {
        id: 'roter-faden',
        lesson: 'performance/performance-interviewfragen',
        kind: 'Einfachauswahl',
        q: 'Im Interview: „Unsere Seite ist langsam. Was tust du?“ Welche Antwort ist am stärksten?',
        options: [
          'Erst messen (Feld, dann Labor), die größte Ursache eingrenzen, eine Änderung machen, nachmessen',
          'Sofort SSR einführen, das macht jede Seite schneller',
          'Alle Abhängigkeiten auf die neueste Version bringen',
          'Überall längere Cache-Zeiten setzen',
        ],
        answer: [0],
        explain:
          'Messen, eingrenzen, beheben, nachmessen: Das ist der rote Faden für jede Szenariofrage. Wer mit einem Fix anfängt, rät. SSR und Caching können helfen oder schaden, das kommt auf die Ursache an.',
      },
    ],
  },
];

/**
 * Im Quelltext steht die richtige Antwort meist zuerst. Für die Anzeige wird jede Liste fest
 * (nicht zufällig, also gleich auf Server und Client) rotiert, damit die Position nichts verrät.
 * Richtig oder falsch behält seine Reihenfolge.
 */
let questionIndex = 0;
for (const area of AREAS) {
  area.questions = area.questions.map((q) => {
    const shift = (questionIndex++ * 3 + 1) % q.options.length;
    if (q.options === TRUE_FALSE || shift === 0) return q;
    const n = q.options.length;
    const to = (i: number) => (i + shift) % n;
    const options: string[] = new Array(n);
    q.options.forEach((opt, i) => {
      options[to(i)] = opt;
    });
    return { ...q, options, answer: q.answer.map(to).sort((a, b) => a - b) };
  });
}

const ALL = AREAS.flatMap((a) => a.questions);
const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));
const href = (lesson: string) => `/${lesson}/`;

/** Mini-Markdown: `code` und *kursiv*. Nur für die festen Texte in dieser Datei. */
function rich(text: string): ReactNode {
  return text.split(/(`[^`]+`|\*[^*]+\*)/).map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 1) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export default function PerformanceFinalTest() {
  const baseId = useId();
  const [picked, setPicked] = useState<Record<string, number[]>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [measured, setMeasured] = useState<Record<string, string>>({});
  const feedbackRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const summaryRef = useRef<HTMLHeadingElement>(null);
  const topRef = useRef<HTMLParagraphElement>(null);

  const isRight = (q: Question) => sameSet(picked[q.id] ?? [], q.answer);

  const runMeasure = (q: Question): [string, string] | null => {
    if (!q.measure) return null;
    try {
      return [q.id, q.measure()];
    } catch (err) {
      return [q.id, `Messung nicht möglich: ${err instanceof Error ? err.message : String(err)}`];
    }
  };

  const check = (ids: string[], focus: 'feedback' | 'summary') => {
    if (ids.length === 0) return;
    setChecked((c) => ({ ...c, ...Object.fromEntries(ids.map((id) => [id, true])) }));
    const results = ids.map((id) => runMeasure(ALL.find((q) => q.id === id)!)).filter((r): r is [string, string] => r !== null);
    if (results.length) setMeasured((m) => ({ ...m, ...Object.fromEntries(results) }));
    // Fokus erst nach dem Rendern verschieben, der Prüfen-Button verschwindet
    window.setTimeout(() => {
      if (focus === 'feedback') feedbackRefs.current[ids[0]]?.focus();
      else summaryRef.current?.focus();
    }, 0);
  };

  const choose = (q: Question, oi: number) => {
    const multiple = q.answer.length > 1;
    setPicked((p) => {
      const sel = p[q.id] ?? [];
      const next = !multiple ? [oi] : sel.includes(oi) ? sel.filter((x) => x !== oi) : [...sel, oi];
      return { ...p, [q.id]: next };
    });
  };

  const reset = () => {
    setPicked({});
    setChecked({});
    setMeasured({});
    window.setTimeout(() => topRef.current?.focus(), 0);
  };

  const checkedCount = ALL.filter((q) => checked[q.id]).length;
  const rightCount = ALL.filter((q) => checked[q.id] && isRight(q)).length;
  const pendingIds = ALL.filter((q) => !checked[q.id] && (picked[q.id]?.length ?? 0) > 0).map((q) => q.id);

  let number = 0;

  return (
    <div className="quiz pat">
      <p ref={topRef} tabIndex={-1} className="pat-intro">
        {ALL.length} Fragen in {AREAS.length} Bereichen. Prüf jede Antwort einzeln oder am Ende alle zusammen. Nichts wird gespeichert.
      </p>
      <nav aria-label="Bereiche des Tests" className="pat-nav">
        <ul>
          {AREAS.map((a) => (
            <li key={a.id}>
              <a href={`#pat-${a.id}`}>
                {a.title} <span className="pat-nav-count">({a.questions.length})</span>
              </a>
            </li>
          ))}
          <li>
            <a href="#pat-auswertung">Auswertung</a>
          </li>
        </ul>
      </nav>

      {AREAS.map((area) => {
        const start = number + 1;
        return (
          <section key={area.id} className="pat-area" aria-labelledby={`pat-${area.id}`}>
            <h3 id={`pat-${area.id}`} className="pat-area-title">
              {area.title}
            </h3>
            <ol className="pat-list" start={start}>
              {area.questions.map((q) => {
                number += 1;
                const n = number;
                const name = `${baseId}-${q.id}`;
                const multiple = q.answer.length > 1;
                const isChecked = Boolean(checked[q.id]);
                const sel = picked[q.id] ?? [];
                const right = isRight(q);
                return (
                  <li key={q.id} className="card pat-q">
                    <fieldset>
                      <legend className="pat-legend">
                        <span className="quiz-kind">{q.kind}</span>
                        <span className="pat-num">{n}.</span> <span className="quiz-q">{rich(q.q)}</span>
                        {multiple && <span className="pat-multi">Mehrere Antworten können richtig sein.</span>}
                      </legend>
                      {q.code && (
                        <div className="pat-code">
                          <CodeView code={q.code} lang={q.codeLang ?? 'text'} label={`Code zu Frage ${n}`} />
                        </div>
                      )}
                      <div className="pat-options">
                        {q.options.map((opt, oi) => {
                          const id = `${name}-o${oi}`;
                          const isPicked = sel.includes(oi);
                          const isAnswer = q.answer.includes(oi);
                          const state = !isChecked ? '' : isAnswer ? 'right' : isPicked ? 'wrong' : '';
                          return (
                            <label key={oi} htmlFor={id} className="quiz-option" data-state={state || undefined}>
                              <input
                                id={id}
                                type={multiple ? 'checkbox' : 'radio'}
                                name={name}
                                checked={isPicked}
                                disabled={isChecked}
                                onChange={() => choose(q, oi)}
                              />
                              <span className="quiz-opt flex-1">{rich(opt)}</span>
                              {state === 'right' && (
                                <span className="verdict verdict-good">
                                  <Icon name="check" size={16} strokeWidth={2.5} /> {isPicked ? 'Richtig' : 'Wäre richtig'}
                                </span>
                              )}
                              {state === 'wrong' && (
                                <span className="verdict verdict-bad">
                                  <Icon name="cross" size={16} strokeWidth={2.5} /> Deine Wahl
                                </span>
                              )}
                            </label>
                          );
                        })}
                      </div>
                      {!isChecked ? (
                        <div className="pat-actions">
                          <button type="button" className="btn btn-ghost" disabled={sel.length === 0} onClick={() => check([q.id], 'feedback')}>
                            Antwort prüfen
                          </button>
                        </div>
                      ) : (
                        <div
                          ref={(el) => {
                            feedbackRefs.current[q.id] = el;
                          }}
                          tabIndex={-1}
                          className={`quiz-feedback pat-feedback ${right ? 'is-right' : 'is-wrong'}`}
                        >
                          <p>
                            <strong>{right ? 'Richtig.' : 'Nicht ganz.'}</strong> {rich(q.explain)}
                          </p>
                          {measured[q.id] && (
                            <div className="pat-measure">
                              <p className="pat-measure-label">Nachgeprüft ({q.measureLabel ?? 'in deinem Browser gemessen'}):</p>
                              <pre>{measured[q.id]}</pre>
                            </div>
                          )}
                          <p className="pat-lesson">
                            Lektion: <Link href={href(q.lesson)}>{LESSONS[q.lesson]}</Link>
                          </p>
                        </div>
                      )}
                    </fieldset>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      <section className="card pat-summary" aria-labelledby="pat-auswertung">
        <h3 id="pat-auswertung" ref={summaryRef} tabIndex={-1} className="pat-area-title">
          Auswertung
        </h3>
        <p aria-live="polite" className="pat-total">
          {checkedCount === 0
            ? 'Noch keine Antwort geprüft.'
            : `${rightCount} von ${checkedCount} geprüften Fragen richtig. ${ALL.length - checkedCount} von ${ALL.length} noch offen.`}
        </p>
        <div className="pat-summary-actions">
          <button type="button" className="btn btn-ghost" disabled={pendingIds.length === 0} onClick={() => check(pendingIds, 'summary')}>
            Alle beantworteten Fragen prüfen{pendingIds.length > 0 ? ` (${pendingIds.length})` : ''}
          </button>
          {checkedCount > 0 && (
            <button type="button" className="btn btn-ghost" onClick={reset}>
              <Icon name="reset" size={16} /> Test zurücksetzen
            </button>
          )}
        </div>
        <ul className="pat-area-results">
          {AREAS.map((area) => {
            const done = area.questions.filter((q) => checked[q.id]);
            const ok = done.filter(isRight).length;
            const repeat = [...new Set(done.filter((q) => !isRight(q)).map((q) => q.lesson))];
            return (
              <li key={area.id} className="pat-area-result">
                <p className="pat-area-name">
                  <strong>{area.title}</strong>{' '}
                  <span className="pat-area-score">{done.length === 0 ? 'noch nicht geprüft' : `${ok} von ${done.length} richtig`}</span>
                </p>
                {repeat.length > 0 && (
                  <>
                    <p className="pat-repeat-label">Wiederholen lohnt sich:</p>
                    <ul className="pat-repeat">
                      {repeat.map((l) => (
                        <li key={l}>
                          <Link href={href(l)}>{LESSONS[l]}</Link>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {done.length > 0 && repeat.length === 0 && <p className="pat-repeat-label">Alle geprüften Fragen richtig.</p>}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
