// Syntax-Highlighting beim Build (Server). Ein Highlighter für den ganzen Build, nicht einer pro Code-Block.
import { createHighlighter, type Highlighter } from 'shiki';
import type { CodeLang } from './content';
import { plumTheme } from './shiki-theme';

const LANGS = ['html', 'css', 'js', 'ts', 'tsx', 'jsx', 'bash', 'json'] as const;

let highlighter: Promise<Highlighter> | null = null;
const getHighlighter = () => (highlighter ??= createHighlighter({ themes: [plumTheme], langs: [...LANGS] }));

/** Führende Leerzeilen und Leerraum am Ende entfernen */
export const trimCode = (s: string) => s.replace(/^\n+|\s+$/g, '');

/** Gibt fertiges HTML (<pre class="shiki">…) zurück. "text" bleibt ohne Farben. */
export async function highlight(code: string, lang: CodeLang): Promise<string> {
  const hl = await getHighlighter();
  return hl.codeToHtml(trimCode(code), { lang: lang === 'text' ? 'text' : lang, theme: plumTheme.name });
}
