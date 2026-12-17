// Shiki für Code-Blöcke in MDX, mit Twoslash für TypeScript.
// Als eigenes Plugin, weil Turbopack Plugins nur als Namen/Pfade laden kann (Transformer sind Funktionen).
// ```ts twoslash  → mit dem echten Compiler prüfen, Fehler und `// ^?` als Zeilen anzeigen
// ```ts           → Twoslash-Anweisungen nur entfernen
import rehypeShiki from '@shikijs/rehype';
import { plumTheme } from '../lib/shiki-theme.ts';
import { transformerStripTwoslash, transformerTrimTrailingLines, twoslashTransformer } from '../lib/twoslash-config.ts';

export default function rehypeShikiTwoslash() {
  return rehypeShiki.call(this, {
    theme: plumTheme,
    transformers: [transformerStripTwoslash(true), twoslashTransformer(true), transformerTrimTrailingLines],
  });
}
