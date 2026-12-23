'use client';

import type { ReactNode } from 'react';
import '../../../../styles/demos/html-parsing.css';

// Kleiner DOM-Baum für die Demos zu Parser und Dokumentaufbau.
// Der Baum besteht aus reinen Daten und wird als React-Text gezeigt. Nichts davon landet als HTML in der Seite.

export interface TreeNode {
  kind: 'doctype' | 'element' | 'text' | 'comment' | 'fragment';
  name: string;
  attrs: [string, string][];
  text: string;
  children: TreeNode[];
  /** Kurzer Hinweis hinter dem Knoten, z.B. „ergänzt“ */
  note?: string;
  /** Durchgestrichen: im DOM, aber nicht in diesem Baum */
  out?: boolean;
}

/** Eigenes Dokument ohne Fenster: Skripte und Event-Handler darin laufen nicht. Nur im Effekt aufrufen. */
export const parseHtml = (html: string): Document => new DOMParser().parseFromString(html, 'text/html');

const short = (t: string, max = 28) => (t.length > max ? `${t.slice(0, max)}…` : t);

/** Start-Tags im Quelltext je Elementname. Kommentare zählen nicht. */
export function countStartTags(source: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const t of source.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<([a-zA-Z][a-zA-Z0-9-]*)/g)) {
    const n = t[1].toLowerCase();
    m.set(n, (m.get(n) ?? 0) + 1);
  }
  return m;
}

interface Options {
  /** Höchstzahl der Knoten. Danach wird gekürzt. */
  max?: number;
  /** Hinweis für ein Element, z.B. ob der Parser es ergänzt hat */
  note?: (el: Element) => string | undefined;
}

/** DOM-Knoten als Daten. Textknoten aus reinem Leerraum fallen weg. */
export function toTree(nodes: Iterable<Node>, { max = 40, note }: Options = {}): { tree: TreeNode[]; cut: boolean } {
  let count = 0;
  let cut = false;
  const walk = (node: Node): TreeNode | null => {
    const base = { attrs: [] as [string, string][], text: '', children: [] as TreeNode[] };
    if (node.nodeType === Node.TEXT_NODE && !(node.textContent ?? '').trim()) return null;
    if (count >= max) {
      cut = true;
      return null;
    }
    count++;
    if (node.nodeType === Node.TEXT_NODE) return { ...base, kind: 'text', name: '#text', text: (node.textContent ?? '').trim() };
    if (node.nodeType === Node.COMMENT_NODE) return { ...base, kind: 'comment', name: '#comment', text: node.textContent ?? '' };
    if (node.nodeType === Node.DOCUMENT_TYPE_NODE) return { ...base, kind: 'doctype', name: (node as DocumentType).name };
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const el = node as Element;
    const kids = (parent: Node) => Array.from(parent.childNodes, walk).filter((c): c is TreeNode => c !== null);
    const children = kids(el);
    // Der Inhalt von <template> hängt nicht am Element, sondern in einem eigenen DocumentFragment
    if (el.localName === 'template' && 'content' in el) {
      children.push({ ...base, kind: 'fragment', name: '#document-fragment', children: kids((el as HTMLTemplateElement).content) });
    }
    return {
      ...base,
      kind: 'element',
      name: el.localName,
      attrs: Array.from(el.attributes, (a) => [a.name, a.value] as [string, string]),
      children,
      note: note?.(el),
    };
  };
  const tree = Array.from(nodes, walk).filter((n): n is TreeNode => n !== null);
  return { tree, cut };
}

function Label({ node }: { node: TreeNode }) {
  if (node.kind === 'element')
    return (
      <>
        <span className="hp-tag">{node.name}</span>
        {node.attrs.slice(0, 3).map(([n, v]) => (
          <span key={n} className="hp-meta">
            {' '}
            {n}=&quot;{short(v, 20)}&quot;
          </span>
        ))}
        {node.text && <span className="hp-text"> „{short(node.text)}“</span>}
      </>
    );
  if (node.kind === 'text') return <span className="hp-text">„{short(node.text)}“</span>;
  if (node.kind === 'comment') return <span className="hp-meta">Kommentar „{short(node.text)}“</span>;
  return <span className="hp-meta">{node.kind === 'doctype' ? `DOCTYPE ${node.name}` : node.name}</span>;
}

function Items({ nodes }: { nodes: TreeNode[] }) {
  return (
    <ul>
      {nodes.map((n, i) => (
        <li key={i}>
          <span className={n.out ? 'hp-out' : undefined}>
            <Label node={n} />
          </span>
          {n.note && <span className="hp-note"> {n.note}</span>}
          {n.children.length > 0 && <Items nodes={n.children} />}
        </li>
      ))}
    </ul>
  );
}

export function DomTree({ tree, label, cut }: { tree: TreeNode[] | null; label: string; cut?: boolean }) {
  return (
    <div className="hp-tree" role="group" aria-label={label}>
      {tree ? tree.length > 0 ? <Items nodes={tree} /> : <p className="hp-empty">Keine Knoten.</p> : <p className="hp-empty">Wird geladen …</p>}
      {cut && <p className="hp-empty">Gekürzt: Der Baum geht weiter.</p>}
    </div>
  );
}

/** Kleine Überschrift über HTML oder DOM */
export function PartTitle({ children }: { children: ReactNode }) {
  return <p className="hp-part">{children}</p>;
}

/** Quelltext, immer sichtbar und umbrochen */
export function HtmlSource({ code, title = 'HTML' }: { code: string; title?: string }) {
  return (
    <div>
      <PartTitle>{title}</PartTitle>
      <pre className="hp-src">
        <code>{code}</code>
      </pre>
    </div>
  );
}
