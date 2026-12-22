'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from './Icon';

export interface SearchEntry {
  title: string;
  summary: string;
  href: string;
  topic: string;
}

interface Result {
  title: string;
  href: string;
  excerpt: string;
  /** excerpt enthält <mark>-HTML von Pagefind */
  html: boolean;
}

interface PagefindModule {
  options: (o: Record<string, unknown>) => Promise<void>;
  debouncedSearch: (q: string) => Promise<{ results: { data: () => Promise<PagefindData> }[] } | null>;
}
interface PagefindData {
  url: string;
  excerpt: string;
  meta: { title?: string };
}

interface Props {
  entries: SearchEntry[];
  /** basePath der Seite (leer lokal, /<repo> auf GitHub Pages) */
  basePath: string;
}

/**
 * Suche mit Strg+K / ⌘K. Nutzt Pagefind (Volltext, nach dem Build verfügbar)
 * und fällt im Dev-Modus auf eine Titelsuche zurück.
 * Bewusst ohne Öffnen-Animation: wird oft per Tastatur geöffnet.
 */
export default function SearchDialog({ entries, basePath }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pagefind = useRef<PagefindModule | null | undefined>(undefined);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Result[]>([]);
  const [mode, setMode] = useState<'full' | 'titles'>('titles');
  const inputId = useId();
  const statusId = useId();

  const open = useCallback(() => {
    dialogRef.current?.showModal();
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dialogRef.current?.open) dialogRef.current.close();
        else open();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const loadPagefind = useCallback(async () => {
    if (pagefind.current !== undefined) return pagefind.current;
    try {
      // Pagefind entsteht erst beim Build (out/pagefind). Der Bundler soll den Import nicht anfassen.
      const url = `${basePath}/pagefind/pagefind.js`;
      const mod = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)) as PagefindModule;
      // URLs ohne basePath liefern, den ergänzt next/link
      await mod.options({ baseUrl: '/', excerptLength: 18 });
      pagefind.current = mod;
      setMode('full');
    } catch {
      pagefind.current = null;
      setMode('titles');
    }
    return pagefind.current;
  }, [basePath]);

  useEffect(() => {
    let cancelled = false;
    const q = query.trim();
    if (!q) {
      setResults([]);
      return;
    }
    (async () => {
      const pf = await loadPagefind();
      if (pf) {
        const search = await pf.debouncedSearch(q);
        if (!search || cancelled) return;
        const data = await Promise.all(search.results.slice(0, 8).map((r) => r.data()));
        if (cancelled) return;
        setResults(data.map((d) => ({ title: d.meta.title ?? d.url, href: d.url, excerpt: d.excerpt, html: true })));
      } else {
        const needle = q.toLowerCase();
        setResults(
          entries
            .filter((e) => `${e.title} ${e.summary} ${e.topic}`.toLowerCase().includes(needle))
            .slice(0, 8)
            .map((e) => ({ title: e.title, href: e.href, excerpt: e.summary, html: false })),
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [query, entries, loadPagefind]);

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      dialogRef.current?.querySelector<HTMLAnchorElement>('[data-result]')?.focus();
    }
  };
  const onListKey = (e: React.KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const links = [...(dialogRef.current?.querySelectorAll<HTMLAnchorElement>('[data-result]') ?? [])];
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next = e.key === 'ArrowDown' ? i + 1 : i - 1;
    if (next < 0) inputRef.current?.focus();
    else links[Math.min(next, links.length - 1)]?.focus();
  };

  const status = !query.trim()
    ? ''
    : results.length === 0
      ? `Keine Treffer für „${query.trim()}“`
      : `${results.length} ${results.length === 1 ? 'Treffer' : 'Treffer'}`;

  return (
    <>
      <button type="button" onClick={open} className="search-trigger" aria-keyshortcuts="Control+K Meta+K">
        <Icon name="search" size={18} />
        <span className="search-trigger-label">
          <span className="hidden xl:inline">Themen oder Lektionen suchen</span>
          <span className="hidden lg:inline xl:hidden">Lektionen suchen</span>
          <span className="lg:hidden">Suchen</span>
        </span>
        <kbd className="search-trigger-kbd hidden 2xl:inline-flex">Strg K</kbd>
      </button>

      <dialog
        ref={dialogRef}
        className="search-dialog"
        aria-labelledby={`${inputId}-label`}
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current.close();
        }}
      >
        <div className="search-panel">
          <div className="search-field">
            <Icon name="search" size={20} className="search-field-icon" />
            <label id={`${inputId}-label`} htmlFor={inputId} className="sr-only">
              Themen und Lektionen durchsuchen
            </label>
            <input
              ref={inputRef}
              id={inputId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onInputKey}
              placeholder="z.B. Fokus, aria-label, Kontrast…"
              autoComplete="off"
              spellCheck={false}
              aria-describedby={statusId}
            />
            <button type="button" className="icon-btn" onClick={() => dialogRef.current?.close()}>
              <Icon name="close" size={18} />
              <span className="sr-only">Suche schließen</span>
            </button>
          </div>

          <p id={statusId} role="status" className="search-status">
            {status}
          </p>

          {results.length > 0 && (
            <ul className="search-results" onKeyDown={onListKey}>
              {results.map((r) => (
                <li key={r.href}>
                  <Link href={r.href} data-result onClick={() => dialogRef.current?.close()}>
                    <span className="search-result-title">{r.title}</span>
                    {r.html ? (
                      <span className="search-result-excerpt" dangerouslySetInnerHTML={{ __html: r.excerpt }} />
                    ) : (
                      <span className="search-result-excerpt">{r.excerpt}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <p className="search-foot">
            {mode === 'titles'
              ? 'Titelsuche. Die Volltextsuche gibt es in der gebauten Seite („npm run build“, dann „npm run preview“).'
              : 'Volltextsuche über alle Lektionen.'}{' '}
            <kbd>↓</kbd> <kbd>↑</kbd> zum Wählen, <kbd>Esc</kbd> zum Schließen.
          </p>
        </div>
      </dialog>
    </>
  );
}
