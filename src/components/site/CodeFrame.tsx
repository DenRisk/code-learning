'use client';

import { useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';

/**
 * Rahmen um einen Codeblock mit Kopier-Button. Kopiert wird der Text des <pre> darin,
 * deshalb funktioniert er für Codeblöcke aus MDX, aus CodeBlock und aus Playgrounds gleich.
 */
export function CodeFrame({ children, label }: { children: ReactNode; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const pre = ref.current?.querySelector('pre');
    let text = pre?.textContent ?? '';
    // Twoslash-Zeilen (abgeleitete Typen, Compilerfehler) gehören nicht zum Code
    if (pre?.querySelector('.twoslash-meta-line')) {
      const copyPre = pre.cloneNode(true) as HTMLElement;
      copyPre.querySelectorAll('.twoslash-meta-line').forEach((el) => el.remove());
      text = (copyPre.textContent ?? '').replace(/\n{3,}/g, '\n\n');
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* Zwischenablage nicht erlaubt (z.B. ohne HTTPS): Button bleibt ohne Rückmeldung */
    }
  };

  return (
    <div ref={ref} className="code-frame">
      <div className="code-frame-bar">
        {label && <p className="code-frame-label">{label}</p>}
        <button type="button" className="code-copy" onClick={copy}>
          <Icon name={copied ? 'check' : 'copy'} size={14} strokeWidth={2.2} />
          {copied ? 'Kopiert' : 'Kopieren'}
          {label && <span className="sr-only"> ({label})</span>}
        </button>
        <span className="sr-only" role="status">
          {copied ? 'Code in die Zwischenablage kopiert' : ''}
        </span>
      </div>
      {children}
    </div>
  );
}

/** Für MDX: ersetzt jedes <pre> aus einem ```-Codeblock */
export function MdxPre(props: React.ComponentProps<'pre'>) {
  return (
    <CodeFrame>
      <pre {...props} />
    </CodeFrame>
  );
}
