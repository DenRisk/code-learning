# TsPlayground: TypeScript live im Browser prüfen

`<TsPlayground>` zeigt TypeScript-Code. Auf Knopfdruck („Live prüfen“) lädt die Seite den echten TypeScript-Compiler in einen Web Worker. Danach kann man den Code bearbeiten und sieht sofort die echten Compilermeldungen, abgefragte Typen und auf Wunsch das erzeugte JavaScript.

Für Code, der sich nicht ändern soll, reicht ein normaler Codeblock mit `twoslash` (wird beim Build geprüft, siehe `docs/TYPESCRIPT.md`). Den Playground nur nehmen, wo Ausprobieren das Verständnis trägt (zum Beispiel: „Ändere den Typ und sieh, was passiert“).

## Einbinden

```mdx
import TsPlayground from '@/components/react/TsPlayground';

<div className="not-prose demo-island" data-pagefind-ignore>
  <TsPlayground
    title="Was leitet TypeScript ab?"
    showJs
    code={`
      const rolle = 'admin';
      //    ^?
      const anzahl: number = '3';
    `}
  />
</div>
```

Die gemeinsame Einrückung und Leerzeilen am Anfang und Ende werden entfernt. Im Template-String müssen `` ` `` und `${` maskiert werden: `` \` `` und `\${`.

## Props

| Prop | Typ | Standard | Bedeutung |
| --- | --- | --- | --- |
| `code` | `string` | – | Der Code (Pflicht) |
| `title` | `string` | – | Überschrift (h3). Ohne Titel heißt der Bereich „TypeScript live prüfen“. |
| `showJs` | `boolean` | `false` | Tab „JavaScript-Ausgabe“: zeigt den Code nach dem Kompilieren (Type Erasure) |
| `compilerOptions` | `Record<string, unknown>` | `{}` | Überschreibt einzelne Optionen, im tsconfig-Format: `{ strictNullChecks: false }`, `{ target: 'es2015' }`, `{ noUncheckedIndexedAccess: true }` |
| `libs` | `'dom' \| 'none'` | `'dom'` | `'none'`: nur ECMAScript-Typen (kein `document`), lädt etwa 0,35 MB weniger |

Standardoptionen: `strict: true`, `target: esnext`, `module: esnext`, `moduleResolution: bundler`, `lib: esnext + dom`, `moduleDetection: force` (jeder Code ist ein Modul, so kollidiert `const name` nicht mit dem globalen `name` aus dem DOM), `stableTypeOrdering: true` (Unions in derselben Reihenfolge wie TypeScript 7). Abweichende Optionen stehen automatisch in der Fußzeile.

## Typen abfragen mit `^?`

Eine Kommentarzeile mit `^?` direkt unter einem Bezeichner zeigt dessen Typ, so wie der Editor beim Hovern:

```ts
const rolle = 'admin';
//    ^?
```

Ergebnis: „Zeile 1: `const rolle: "admin"`“. Das `^` muss genau unter einem Zeichen des Bezeichners stehen (Leerzeichen zählen, keine Tabs). Gleiche Syntax wie Twoslash in Codeblöcken.

## Was angezeigt wird

- Meldungen mit Fehlercode (`TS2322`), Zeile:Spalte und dem Originaltext des Compilers (englisch). Ein Klick auf „Zeile 3:7“ markiert die Stelle im Editor.
- Die Zusammenfassung („1 Fehler“ / „Keine Fehler“) wird Screenreadern angesagt.
- In der Fußzeile die Version, die wirklich geprüft hat (aus `ts.version`).

## Grenzen

- Geprüft wird mit **TypeScript 6.0** (letzte Version mit JavaScript-API; TypeScript 7 ist ein nativer Go-Compiler und läuft nicht im Browser). Das TypeScript-Team beschreibt die Typprüfung von 7.0 als „structurally identical“ zu 6.0: Code, der mit 6.0 fehlerfrei kompiliert (mit `stableTypeOrdering`), soll mit 7.0 identisch kompilieren ([Ankündigung 7.0 Beta](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0-beta/)). In Lektionen also nicht schreiben, die Anzeige komme von TypeScript 7.
- Nur eine Datei. `import` aus Paketen oder anderen Dateien geht nicht (Fehler TS2307). Typen, die man braucht, direkt im Code deklarieren.
- Twoslash-Anweisungen wie `// @errors: 2322` oder `// ---cut---` wirken hier nicht (sie bleiben einfache Kommentare). Optionen über `compilerOptions` setzen.
- Der Code wird nie ausgeführt. Es gibt also keine Konsolenausgabe, nur Typprüfung und das übersetzte JavaScript (`transpileModule`, Datei für Datei).
- Download beim ersten Start: ca. 1,4 MB (gzip), danach aus dem Browser-Cache. Mehrere Playgrounds auf einer Seite teilen sich einen Compiler.
- Am Handy höchstens zwei, drei Playgrounds pro Lektion; der Code sollte kurz sein (bis etwa 15 Zeilen).

## Technik (für Änderungen)

- Komponente: `src/components/react/TsPlayground.tsx`, Worker-Anbindung: `src/components/react/ts-playground/client.ts`, CSS: `src/styles/demos/ts-playground.css`.
- Worker-Quelle: `scripts/ts-runtime/worker.js`. `scripts/copy-ts-runtime.mjs` kopiert ihn mit `typescript.js` (verkleinert) und den lib-Dateien (als JSON) nach `public/ts-runtime/` und schreibt Version und Größen nach `src/components/react/ts-playground/runtime-info.generated.ts`. Beides ist in `.gitignore` und entsteht bei `npm run dev`, `build` und `check`.

## Grenze der JavaScript-Ausgabe

Der Tab „JavaScript-Ausgabe“ nutzt `transpileModule`, also eine Datei für sich (wie `isolatedModules`). Deshalb bleibt zum Beispiel ein `const enum` dort als Objekt erhalten, während ein vollständiger `tsc`-Lauf die Werte einsetzen würde. Wo das eine Rolle spielt, die Ausgabe des echten `tsc` als normalen Codeblock zeigen.
