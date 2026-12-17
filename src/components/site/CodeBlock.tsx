import type { CodeLang } from '@/lib/content';
import { highlight } from '@/lib/highlight';
import { CodeFrame } from './CodeFrame';

interface Props {
  code: string;
  lang?: CodeLang;
  /** Kleine Überschrift über dem Code, z.B. „Ausgangscode“ */
  label?: string;
  /** ts/tsx: mit dem echten Compiler prüfen und Typen/Fehler anzeigen (siehe lib/highlight.ts) */
  twoslash?: boolean;
}

/** Hervorgehobener Codeblock mit Kopier-Button (Server-Komponente, Highlighting beim Build). */
export async function CodeBlock({ code, lang = 'html', label, twoslash }: Props) {
  const html = await highlight(code, lang, { twoslash });
  return (
    <CodeFrame label={label}>
      <div className="cc-code" dangerouslySetInnerHTML={{ __html: html }} />
    </CodeFrame>
  );
}

export default CodeBlock;
