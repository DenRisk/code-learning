// Mini-Markdown für Texte aus dem Frontmatter (Interviewfragen, Übungen, Quiz, Zusammenfassung).
// Kann: Absätze, Listen ("- " und "1. "), `code`, **fett**, *kursiv* und [Links](/pfad/).
// HTML im Text wird immer maskiert. Damit kann ein Tippfehler im Frontmatter die Seite nicht kaputt machen.

import { topics } from '@/data/topics';
import { getLesson } from './content';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Zeigt der Pfad auf eine Lektion, die erst geplant ist? (wie MdxLink in mdx-components.tsx) */
function isPlannedLesson(href: string): boolean {
  const m = /^\/([a-z0-9-]+)\/([a-z0-9-]+)\/?(?:#.*)?$/.exec(href);
  return !!m && topics.some((t) => t.id === m[1]) && !getLesson(m[1], m[2]);
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Erlaubt nur interne Pfade, Anker und http(s)-Links */
function linkHref(href: string): string | null {
  if (href.startsWith('/')) return BASE + href;
  if (href.startsWith('#') || /^https?:\/\//.test(href)) return href;
  return null;
}

/** Eine Zeile Text → HTML (ohne umschließendes Element) */
export function mdInline(text: string): string {
  const codes: string[] = [];
  // Code zuerst herausnehmen, damit * oder [ darin nicht als Formatierung gelten
  let out = escapeHtml(text).replace(/`([^`]+)`/g, (_, c: string) => `\u0000${codes.push(`<code>${c}</code>`) - 1}\u0000`);
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, label: string, href: string) => {
    const raw = href.replace(/&amp;/g, '&');
    // Link auf eine geplante Lektion: Text mit Hinweis statt eines 404-Links
    if (isPlannedLesson(raw)) return `<span class="link-planned">${label} <span class="related-soon">geplant</span></span>`;
    const h = linkHref(raw);
    return h ? `<a href="${escapeHtml(h)}">${label}</a>` : all;
  });
  out = out
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\s](?:[^*]*[^*\s])?)\*(?![*\w])/g, '$1<em>$2</em>');
  return out.replace(/\u0000(\d+)\u0000/g, (_, i: string) => codes[Number(i)]);
}

/** Mehrzeiliger Text → HTML mit Absätzen und Listen */
export function md(text: string): string {
  const html: string[] = [];
  let para: string[] = [];
  let list: { type: 'ul' | 'ol'; items: string[] } | null = null;

  const flushPara = () => {
    if (para.length) html.push(`<p>${mdInline(para.join(' '))}</p>`);
    para = [];
  };
  const flushList = () => {
    if (list) html.push(`<${list.type}>${list.items.map((i) => `<li>${mdInline(i)}</li>`).join('')}</${list.type}>`);
    list = null;
  };

  for (const raw of text.trim().split(/\r?\n/)) {
    const line = raw.trim();
    const ul = /^[-*] (.*)$/.exec(line);
    const ol = /^\d+\. (.*)$/.exec(line);
    if (!line) {
      flushPara();
      flushList();
    } else if (ul || ol) {
      flushPara();
      const type = ul ? 'ul' : 'ol';
      if (list && list.type !== type) flushList();
      list ??= { type, items: [] };
      list.items.push((ul ?? ol)![1]);
    } else if (list && /^\s{2,}/.test(raw)) {
      // eingerückte Folgezeile gehört zum letzten Listenpunkt
      list.items[list.items.length - 1] += ` ${line}`;
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return html.join('');
}
