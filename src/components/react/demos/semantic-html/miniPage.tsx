'use client';

import { forwardRef } from 'react';
import { buildTree, getRole, isLandmark, roleLabel, type A11yNode } from '../../../../lib/a11y';

/*
 * Gemeinsame Bausteine der Lektion „Semantic HTML“.
 *
 * Die Mini-Seiten laufen in einem eigenen Dokument (iframe mit srcdoc). Nur so dürfen sie echte
 * Landmarks wie <main> oder <header> haben, ohne die Landmarks und Überschriften dieser Lernseite
 * zu verdoppeln. Den Accessibility Tree berechnen wir aus demselben HTML-String per DOMParser.
 */

/** Styles der Mini-Seiten. Gleiche Klassen, damit Div-Suppe und semantische Fassung gleich aussehen. */
const MINI_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1e1226;background:#fff;color-scheme:light}
body{padding:12px}
ul,ol{list-style:none}
a{color:#b8105c;text-underline-offset:2px}
button{font:inherit;border:0;cursor:pointer}
:focus-visible{outline:2.5px solid #d6186f;outline-offset:2px;border-radius:4px}
.top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px;padding:8px 12px;border-radius:10px;background:#fff1f5}
.logo{font-weight:800;font-size:17px;color:#1e1226;text-decoration:none}
.menu,.menu ul,.legal,.legal ul{display:flex;flex-wrap:wrap;gap:4px 14px}
.navlink{color:#b8105c;text-decoration:underline;cursor:pointer}
.layout{display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:12px;margin-top:12px}
.h1{font-size:21px;font-weight:800;line-height:1.2;margin-bottom:8px}
.h2{font-size:16px;font-weight:800;line-height:1.25}
.h3{font-size:14px;font-weight:700;margin-top:8px}
.card{padding:10px 12px;border-radius:10px;box-shadow:0 0 0 1px rgba(30,18,38,.12)}
.price{font-weight:700;margin:2px 0 8px}
.btn{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:999px;background:#d6186f;color:#fff;font-weight:700;font-size:14px;cursor:pointer;user-select:none}
.more{display:inline-block;margin-top:10px}
.side{padding:10px 12px;border-radius:10px;background:#fbf6f8;font-size:14px}
.side p{margin-top:4px}
.foot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px 14px;margin-top:12px;padding-top:10px;border-top:1px solid rgba(30,18,38,.12);font-size:13px;color:#5b4a63}
.steps>*,.items>*{font-size:14px}
ol.steps{list-style:decimal inside}
.items>*::before{content:"· ";font-weight:700}
.recipe{margin-top:12px}
.recipe .h2{margin-top:14px}
.fake{display:block;font-weight:700;font-size:14px;margin-top:8px}
.is-jump{outline:3px solid #6b2a8c;outline-offset:3px;border-radius:6px;background:#fff1f5}
@media (prefers-reduced-motion:no-preference){.is-jump{transition:background-color .3s ease}}
@media (max-width:440px){.layout{grid-template-columns:minmax(0,1fr)}}
`;

export function miniDoc(body: string): string {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Mini-Seite</title><style>${MINI_CSS}</style></head><body>${body}</body></html>`;
}

/** Parst die Mini-Seite im selben Fenster, damit die Helfer aus lib/a11y.ts darauf arbeiten können. */
export function parseMini(body: string): HTMLElement {
  return new DOMParser().parseFromString(miniDoc(body), 'text/html').body;
}

export function miniTree(body: string): A11yNode[] {
  return buildTree(parseMini(body));
}

/** Zählt Landmarks, Überschriften, Schalter und Links im Baum. */
export function countRoles(nodes: A11yNode[]) {
  const c = { landmarks: 0, headings: 0, buttons: 0, links: 0, lists: 0 };
  const walk = (list: A11yNode[]) =>
    list.forEach((n) => {
      if (isLandmark(n.role)) c.landmarks++;
      if (n.role === 'heading') c.headings++;
      if (n.role === 'button') c.buttons++;
      if (n.role === 'link') c.links++;
      if (n.role === 'list') c.lists++;
      walk(n.children);
    });
  walk(nodes);
  return c;
}

export interface OutlineEntry {
  kind: 'heading' | 'landmark';
  role: string;
  level?: number;
  name: string;
  /** Index in body.querySelectorAll('*'), damit wir das Element im iframe wiederfinden */
  index: number;
}

/** Überschriften und Landmarks in Dokument-Reihenfolge, wie sie ein Screenreader auflistet. */
export function outline(body: string): { headings: OutlineEntry[]; landmarks: OutlineEntry[]; fakes: string[] } {
  const root = parseMini(body);
  const all = [...root.querySelectorAll('*')];
  const headings: OutlineEntry[] = [];
  const landmarks: OutlineEntry[] = [];
  all.forEach((el, index) => {
    const role = getRole(el);
    if (role === 'heading') {
      const level = Number(/^h([1-6])$/i.exec(el.tagName)?.[1] ?? el.getAttribute('aria-level') ?? 2);
      headings.push({ kind: 'heading', role, level, name: el.textContent?.replace(/\s+/g, ' ').trim() ?? '', index });
    } else if (isLandmark(role)) {
      const label = el.getAttribute('aria-label') ?? (el.getAttribute('aria-labelledby') ? root.ownerDocument.getElementById(el.getAttribute('aria-labelledby')!)?.textContent : '') ?? '';
      landmarks.push({ kind: 'landmark', role, name: label.trim(), index });
    }
  });
  // Fett gedruckter Absatz, der wie eine Überschrift aussieht
  const fakes = [...root.querySelectorAll('p > b:only-child, .fake')].map((el) => el.textContent?.trim() ?? '').filter(Boolean);
  return { headings, landmarks, fakes };
}

export const landmarkLabel = (role: string) => roleLabel(role);

interface FrameProps {
  body: string;
  title: string;
  height?: number;
}

/**
 * Zeigt die Mini-Seite. sandbox ohne allow-scripts: Im iframe läuft kein Skript.
 * allow-same-origin brauchen wir nur, damit die Demo Sprungziele im iframe markieren kann.
 */
export const MiniFrame = forwardRef<HTMLIFrameElement, FrameProps>(function MiniFrame({ body, title, height = 330 }, ref) {
  return <iframe ref={ref} className="sh-frame" title={title} srcDoc={miniDoc(body)} sandbox="allow-same-origin" style={{ height }} />;
});

/* ---------------------------------------------------------------- Baum-Ansicht */

export function TreeList({ nodes }: { nodes: A11yNode[] }) {
  return (
    <ul className="gb-tree">
      {nodes.map((n, i) => (
        <TreeItem key={i} node={n} />
      ))}
    </ul>
  );
}

function TreeItem({ node }: { node: A11yNode }) {
  const isText = node.role === 'text';
  const landmark = isLandmark(node.role);
  return (
    <li>
      <span className={`gb-tree-row ${isText ? 'is-text' : ''} ${node.missingName ? 'is-missing' : ''}`}>
        {!isText && (
          <span className={`gb-tree-role ${landmark ? 'sh-tree-landmark' : ''}`}>
            {node.role === 'heading' ? `Überschrift ${node.level ?? ''}` : roleLabel(node.role)}
          </span>
        )}
        <span className="gb-tree-name">{node.name ? `„${node.name}“` : node.missingName ? 'kein Name!' : ''}</span>
      </span>
      {node.children.length > 0 && (
        <ul>
          {node.children.map((c, i) => (
            <TreeItem key={i} node={c} />
          ))}
        </ul>
      )}
    </li>
  );
}
