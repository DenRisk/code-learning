# code learning

Ein persönliches Nachschlagewerk für Web-Entwicklung, zum Auffrischen und zur Vorbereitung auf Frontend-Interviews. Jede Lektion erklärt ein Thema technisch sauber in einfacher Sprache. Dazu gibt es Grafiken, Code-Vergleiche, Playgrounds zum Ausprobieren, Interviewfragen, Übungen mit Musterlösung, einen Wissenstest und eine Zusammenfassung.

Themen bisher:

- **Accessibility** mit 11 Lektionen, von den Grundlagen bis zum Barrierefreiheitsstärkungsgesetz.
- **HTML** mit Kursplan (8 Kategorien), Lektionen folgen.
- **CSS** mit Kursplan (12 Kategorien). Fertig sind u.a. Box Model, Container Queries, `:has()` und Cascade Layers.

Welche Lektionen fertig sind, zeigt `npm run status`. Den Stand der Arbeit und die Architektur beschreibt [docs/FORTSCHRITT.md](docs/FORTSCHRITT.md), die Regeln für neue Lektionen [docs/LEKTIONEN-SCHREIBEN.md](docs/LEKTIONEN-SCHREIBEN.md).

## Starten

```powershell
npm install
npm run dev
```

Dann <http://localhost:3000> öffnen.

| Befehl | Was passiert |
|---|---|
| `npm run dev` | Entwicklungsserver mit Live-Reload (Suche nur über Titel) |
| `npm run build` | Statische Seite nach `out/` bauen und Suchindex (Pagefind) erzeugen |
| `npm run preview` | Gebaute Seite lokal ansehen, hier funktioniert die Volltextsuche (<http://localhost:1414>) |
| `npm run check` | Typen prüfen |
| `npm run status` | Kursplan mit fertigen und offenen Lektionen anzeigen |

## Technik

- **Next.js 16** (App Router) mit `output: 'export'`: alle Seiten werden zu statischem HTML gebaut
- **React 19**: Seiten sind Server-Komponenten, Demos und Navigation Client-Komponenten (`'use client'`)
- **MDX** über `@next/mdx`: Lektionen als Markdown mit eingebetteten Komponenten, Code-Highlighting mit Shiki
- **Tailwind CSS 4**: Tokens aus dem Creative Portfolio Design System
- **Pagefind**: Volltextsuche ohne Server

Beim Wechsel zwischen Lektionen lädt die Seite nicht neu. Das gemeinsame Layout `src/app/(lessons)/layout.tsx` hält die Seitennavigation fest, nur der Inhalt wird ausgetauscht.

Jede Lektion hat eine eigene Route `src/app/(lessons)/<thema>/<slug>/page.tsx`. Diese Dateien erzeugt `scripts/gen-lesson-routes.mjs` vor `npm run dev`, `npm run build` und `npm run check` (nicht eingecheckt). So lädt jede Lektionsseite nur das JavaScript ihrer eigenen Demos. Den Seitenaufbau enthält `src/components/lesson/LessonPage.tsx`.

## Aufbau

```
src/
  app/                                    Seiten (Start, Thema, Lektion) und Layouts
  content/lessons/<thema>/<lektion>.mdx   Inhalte (Frontmatter: Interviewfragen, Übungen, Quiz, Zusammenfassung, Quellen)
  data/topics.ts                          Themen und Kategorien
  data/curriculum/<thema>.ts              Kursplan: alle geplanten Lektionen mit Priorität
  components/lesson/                      Interviewfragen, Übungen, Wissenstest, Zusammenfassung
  components/playground/                  Playground-Rahmen, Regler, isolierte Live-Vorschau, Code-Ansicht
  lib/content.ts                          Lektionen laden, Frontmatter prüfen (zod), Navigation
  components/site/                        Kopfzeile, Navigation, CodeCompare, Callout
  components/figures/                     Animierte Grafiken
  components/react/                       Quiz, Suche, Fortschritt, Demos (demos/<thema>/)
  lib/a11y.ts                             Rolle, Name und Zustand berechnen (für die Screenreader-Ansicht)
```

## Neues Thema anlegen

1. In `src/data/topics.ts` den Status des Themas auf `active` setzen und Gruppen eintragen.
2. Lektionen als `src/content/lessons/<thema>/<slug>.mdx` anlegen. Das Frontmatter-Schema steht in `src/lib/content.ts`.
3. Interaktive Demos unter `src/components/react/demos/<slug>/` ablegen (mit `'use client'`) und in der MDX-Datei importieren.

## Veröffentlichen

`.github/workflows/deploy.yml` baut die Seite für GitHub Pages. Der Pfad des Repos kommt über die Umgebungsvariable `BASE_PATH`. Der Workflow startet nur manuell. Vorher unter *Settings › Pages* als Quelle „GitHub Actions“ wählen.
