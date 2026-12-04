'use client';

import type { ReactNode } from 'react';
import { CodeFrame } from '@/components/site/CodeFrame';

// Kleiner Highlighter für Code, der sich live ändert (Playgrounds).
// Shiki wäre im Browser zu groß. Der Code hier ist von den Demos selbst erzeugt und sauber formatiert,
// deshalb reicht eine zeilenweise Erkennung für CSS und HTML.

type Tok = [cls: string, text: string];

function cssValue(v: string): Tok[] {
  const out: Tok[] = [];
  // Gruppe 0 vorweg: Hex-Farben wie #c62828 als ein Token (sonst zerfallen sie in "#c" und "62828")
  const re = /(#[0-9a-f]{3,8}\b)|(!important)|(-?\d*\.?\d+(?:[a-z%]+)?)|("[^"]*"|'[^']*')|([\w-]+(?=\())|([^\s\d!"'(),]+)|(\s+|[(),])/gi;
  for (const m of v.matchAll(re)) {
    if (m[1]) out.push(['tk-num', m[1]]);
    else if (m[2]) out.push(['tk-at', m[2]]);
    else if (m[3]) out.push(['tk-num', m[3]]);
    else if (m[4]) out.push(['tk-str', m[4]]);
    else if (m[5]) out.push(['tk-fn', m[5]]);
    else if (m[6]) out.push(['tk-val', m[6]]);
    else out.push(['tk-punct', m[0]]);
  }
  return out;
}

function cssLine(line: string): Tok[] {
  const indent = /^\s*/.exec(line)![0];
  const t = line.slice(indent.length);
  const toks: Tok[] = [['', indent]];
  if (t.startsWith('/*')) return [...toks, ['tk-com', t]];
  if (t === '}' || t === '') return [...toks, ['tk-punct', t]];
  const at = /^(@[\w-]+)(.*)$/.exec(t);
  if (at) return [...toks, ['tk-at', at[1]], ...cssValue(at[2])];
  if (t.endsWith('{')) {
    const sel = t.replace(/\s*\{$/, '');
    return [...toks, ['tk-sel', sel], ['tk-punct', t.slice(sel.length)]];
  }
  const decl = /^([\w-]+)(\s*:\s*)(.*?)(;?)(\s*\/\*.*\*\/)?$/.exec(t);
  if (decl) {
    return [...toks, ['tk-prop', decl[1]], ['tk-punct', decl[2]], ...cssValue(decl[3]), ['tk-punct', decl[4]], ['tk-com', decl[5] ?? '']];
  }
  return [...toks, ['', t]];
}

function htmlLine(line: string): Tok[] {
  const out: Tok[] = [];
  // Gruppe 1: Kommentar (auch über das Zeilenende hinaus offen) oder <!DOCTYPE …>.
  // Letzte Gruppe: Text oder ein einzelnes "<", damit kein Zeichen verloren geht.
  const re = /(<!--.*?(?:-->|$)|<![^>]*>?)|(<\/?)([\w-]+)|([\w-:@]+)(=)("[^"]*")|([\w-]+)(?=[\s>/])|(\/?>)|([^<]+|<)/g;
  let inTag = false;
  for (const m of line.matchAll(re)) {
    if (m[1]) out.push(['tk-com', m[1]]);
    else if (m[2]) {
      out.push(['tk-punct', m[2]], ['tk-tag', m[3]]);
      inTag = true;
    } else if (m[4] && inTag) out.push(['tk-attr', m[4]], ['tk-punct', m[5]], ['tk-str', m[6]]);
    else if (m[7] && inTag) out.push(['tk-attr', m[7]]);
    else if (m[8]) {
      out.push(['tk-punct', m[8]]);
      inTag = false;
    } else out.push(['', m[0]]);
  }
  return out;
}

interface Props {
  code: string;
  lang: 'css' | 'html' | 'text';
  label?: string;
}

/** Code-Ansicht mit Kopier-Button für Code, der sich beim Ausprobieren ändert */
export function CodeView({ code, lang, label }: Props) {
  const lines = code.replace(/\s+$/, '').split('\n');
  const tokenize = lang === 'css' ? cssLine : lang === 'html' ? htmlLine : (l: string): Tok[] => [['', l]];
  const rendered: ReactNode[] = lines.map((l, i) => (
    <span key={i} className="line">
      {tokenize(l).map(([cls, text], j) => (cls ? <span key={j} className={cls}>{text}</span> : text))}
      {i < lines.length - 1 ? '\n' : ''}
    </span>
  ));
  return (
    <CodeFrame label={label}>
      <pre className="shiki pg-code" tabIndex={0}>
        <code>{rendered}</code>
      </pre>
    </CodeFrame>
  );
}
