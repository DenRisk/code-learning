// Gemeinsame Einstellungen für Twoslash: TypeScript-Code wird beim Build mit dem echten Compiler
// geprüft. Genutzt von lib/highlight.ts (Code in Frontmatter), vom MDX-Plugin
// (src/mdx/rehype-shiki.mjs) und vom Prüfskript (scripts/check-twoslash.mjs).
// Ohne Imports aus dem Projekt, damit Node die Datei direkt laden kann.
import { rendererRich, transformerTwoslash } from '@shikijs/twoslash';
import type { ShikiTransformer } from 'shiki';
import { createTwoslasher } from 'twoslash';
import ts from 'typescript';

/** Strict wie im Kurs vorausgesetzt. Abweichungen schreibt eine Lektion als `// @strictNullChecks: false` in den Code. */
export const twoslashCompilerOptions: ts.CompilerOptions = {
  strict: true,
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ['lib.esnext.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
  noEmit: true,
  // Für tsx-Blöcke im React-Kurs (Typen aus @types/react)
  jsx: ts.JsxEmit.ReactJSX,
  // Wie TypeScript 7.0: feste Reihenfolge von Union-Mitgliedern, damit `^?` dieselbe Anzeige liefert
  stableTypeOrdering: true,
};

const directive = /^\s*\/\/\s*(@\w+(:.*)?|\^[?|!^].*|---cut(-before|-after|-start|-end)?---)\s*$/;

/**
 * Entfernt Twoslash-Anweisungen (`// @errors: 2322`, `// ^?`, `// ---cut---`) aus Code, der ohne
 * Twoslash-Anzeige gezeigt wird. So bleibt geprüfter Code sauber lesbar (und verrät im Quiz nichts).
 */
export function stripTwoslash(code: string): string {
  let lines = code.split('\n');
  const cut = lines.findIndex((l) => /\/\/\s*---cut(-before)?---/.test(l));
  if (cut >= 0) lines = lines.slice(cut + 1);
  const after = lines.findIndex((l) => /\/\/\s*---cut-after---/.test(l));
  if (after >= 0) lines = lines.slice(0, after);
  return lines.filter((l) => !directive.test(l)).join('\n');
}

const isTs = (lang: string) => ['ts', 'tsx', 'typescript', 'mts', 'cts'].includes(lang);

/** Transformer für Code-Blöcke ohne Twoslash-Anzeige: nur Anweisungen entfernen */
export const transformerStripTwoslash = (onlyWithoutMeta: boolean): ShikiTransformer => ({
  name: 'code-learning:strip-twoslash',
  preprocess(code, options) {
    if (!isTs(options.lang)) return;
    const meta = (options.meta as { __raw?: string } | undefined)?.__raw ?? '';
    if (onlyWithoutMeta && /\btwoslash\b/.test(meta)) return;
    return stripTwoslash(code);
  },
});

/**
 * Twoslash behält Dateien früherer Blöcke als leere Dateien im virtuellen Dateisystem. Eine leere `cart.ts`
 * aus einer Lektion verdeckt so die `cart.d.ts` einer anderen (TS2307), je nach Reihenfolge im Build.
 * Kommt ein Name mit anderer Endung wieder, beginnt deshalb eine neue Instanz.
 */
export function createIsolatedTwoslasher() {
  const create = () => createTwoslasher({ compilerOptions: twoslashCompilerOptions });
  let current: ReturnType<typeof create> | undefined;
  const seen = new Map<string, string>();
  return (...args: Parameters<ReturnType<typeof create>>) => {
    const files = [...args[0].matchAll(/^\s*\/\/\s*@filename:\s*(\S+)/gim)].map((m) => m[1]);
    const stem = (file: string) => file.replace(/(\.d)?\.[cm]?[jt]sx?$/, '');
    if (files.some((f) => (seen.get(stem(f)) ?? f) !== f)) {
      current = undefined;
      seen.clear();
    }
    for (const f of files) seen.set(stem(f), f);
    return (current ??= create())(...args);
  };
}

/**
 * Twoslash-Transformer: Fehler und `// ^?`-Abfragen erscheinen als eigene Zeilen unter dem Code
 * (keine Hover-Popups, damit alles mit Tastatur, Screenreader und am Handy lesbar ist).
 * Unerwartete Compilerfehler brechen den Build ab.
 */
export const twoslashTransformer = (explicitTrigger: boolean) =>
  transformerTwoslash({
    explicitTrigger,
    twoslasher: createIsolatedTwoslasher(),
    langs: ['ts', 'tsx'],
    throws: true,
    renderer: rendererRich({ queryRendering: 'line', errorRendering: 'line' }),
    twoslashOptions: {
      compilerOptions: twoslashCompilerOptions,
      handbookOptions: { noStaticSemanticInfo: true },
    },
  });

/**
 * Endet ein Block mit `// ^?`, lässt Twoslash eine leere letzte Zeile stehen (mit Zeilennummer in
 * .code-num). Dieser Transformer entfernt leere Zeilen am Ende. Nach dem Twoslash-Transformer einsetzen.
 */
export const transformerTrimTrailingLines: ShikiTransformer = {
  name: 'code-learning:trim-trailing-lines',
  code(node) {
    const kids = node.children;
    const isEmptyLine = (n: (typeof kids)[number]) =>
      n.type === 'element' &&
      Array.isArray(n.properties.class ?? n.properties.className) === false &&
      String(n.properties.class ?? n.properties.className ?? '').split(' ').includes('line') &&
      n.children.every((c) => c.type === 'text' ? !c.value.trim() : c.type === 'element' && c.children.length === 0);
    while (kids.length) {
      const last = kids[kids.length - 1];
      if (last.type === 'text' && !last.value.trim()) kids.pop();
      else if (isEmptyLine(last)) kids.pop();
      else break;
    }
  },
};
