import type { CodeLang } from '@/lib/content';
import { highlight } from '@/lib/highlight';
import { CodeFrame } from './CodeFrame';

interface Props {
  code: string;
  lang?: CodeLang;
  /** Kleine Überschrift über dem Code, z.B. „Ausgangscode“ */
  label?: string;
}

/** Hervorgehobener Codeblock mit Kopier-Button (Server-Komponente, Highlighting beim Build). */
export async function CodeBlock({ code, lang = 'html', label }: Props) {
  const html = await highlight(code, lang);
  return (
    <CodeFrame label={label}>
      <div className="cc-code" dangerouslySetInnerHTML={{ __html: html }} />
    </CodeFrame>
  );
}

export default CodeBlock;
