import { Icon } from '@/components/react/Icon';
import type { CodeLang } from '@/lib/content';
import { CodeBlock } from './CodeBlock';

interface Props {
  bad: string;
  good: string;
  lang?: CodeLang;
  /** Eigene Sprache nur für das gute Beispiel (z.B. bad=html, good=tsx) */
  goodLang?: CodeLang;
  badNote?: string;
  goodNote?: string;
  /** Untereinander statt nebeneinander, für lange Zeilen */
  stacked?: boolean;
}

/** Zeigt ein schlechtes und ein gutes Code-Beispiel nebeneinander (auf schmalen Screens untereinander). */
export async function CodeCompare({ bad, good, lang = 'html', goodLang, badNote, goodNote, stacked = false }: Props) {
  return (
    <div className={stacked ? 'code-compare stacked' : 'code-compare'}>
      <figure className="cc-col">
        <figcaption className="cc-cap">
          <span className="verdict verdict-bad">
            <Icon name="cross" size={16} strokeWidth={2.5} /> Schlecht
          </span>
          {badNote && <span className="cc-note">{badNote}</span>}
        </figcaption>
        <CodeBlock code={bad} lang={lang} />
      </figure>
      <figure className="cc-col">
        <figcaption className="cc-cap">
          <span className="verdict verdict-good">
            <Icon name="check" size={16} strokeWidth={2.5} /> Gut
          </span>
          {goodNote && <span className="cc-note">{goodNote}</span>}
        </figcaption>
        <CodeBlock code={good} lang={goodLang ?? lang} />
      </figure>
    </div>
  );
}

export default CodeCompare;
