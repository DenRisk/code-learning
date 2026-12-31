// Syntax-Highlighting beim Build (Server). Ein Highlighter für den ganzen Build, nicht einer pro Code-Block.
import { createHighlighter, type Highlighter } from 'shiki';
import type { CodeLang } from './content';
import { plumTheme } from './shiki-theme';
import { stripTwoslash, transformerTrimTrailingLines, twoslashTransformer } from './twoslash-config';

const LANGS = ['html', 'css', 'js', 'ts', 'tsx', 'jsx', 'bash', 'json', 'yaml'] as const;

let highlighter: Promise<Highlighter> | null = null;
const getHighlighter = () => (highlighter ??= createHighlighter({ themes: [plumTheme], langs: [...LANGS] }));

/** Führende Leerzeilen und Leerraum am Ende entfernen */
export const trimCode = (s: string) => s.replace(/^\n+|\s+$/g, '');

/**
 * Gibt fertiges HTML (<pre class="shiki">…) zurück. "text" bleibt ohne Farben.
 * ts/tsx mit `twoslash`: beim Build mit dem echten Compiler prüfen und abgeleitete Typen und
 * Fehler anzeigen. Ohne `twoslash` werden Twoslash-Anweisungen nur entfernt.
 */
export async function highlight(code: string, lang: CodeLang, opts: { twoslash?: boolean } = {}): Promise<string> {
  const hl = await getHighlighter();
  const isTs = lang === 'ts' || lang === 'tsx';
  if (isTs && opts.twoslash) {
    return hl.codeToHtml(trimCode(code), { lang, theme: plumTheme.name, transformers: [twoslashTransformer(false), transformerTrimTrailingLines] });
  }
  const src = isTs ? stripTwoslash(trimCode(code)) : code;
  return hl.codeToHtml(trimCode(src), { lang: lang === 'text' ? 'text' : lang, theme: plumTheme.name });
}
