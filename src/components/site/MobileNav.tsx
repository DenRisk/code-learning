'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Icon } from '@/components/react/Icon';
import type { NavTopic } from '@/lib/content';
import { Sidebar } from './Sidebar';

/** Navigation auf kleinen Screens: Button in der Kopfzeile öffnet einen modalen <dialog>. */
export function MobileNav({ tree }: { tree: NavTopic[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  // Nach einem Klick auf einen Link wechselt die Seite, das Menü schließt
  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  const open = () => {
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    d.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: 'center' });
  };

  return (
    <>
      <button type="button" className="icon-btn -ml-2 lg:hidden" aria-haspopup="dialog" onClick={open}>
        <Icon name="menu" />
        <span className="sr-only">Navigation öffnen</span>
      </button>
      <dialog
        ref={dialog}
        className="nav-drawer"
        aria-label="Navigation"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <span className="logo">
            code learning<span aria-hidden="true" className="text-accent">.</span>
          </span>
          <button type="button" className="icon-btn" onClick={() => dialog.current?.close()}>
            <Icon name="close" />
            <span className="sr-only">Navigation schließen</span>
          </button>
        </div>
        <div className="px-5 pb-10">
          <nav aria-label="Hauptnavigation mobil" className="mb-6 flex flex-wrap gap-2 border-b border-line pb-5">
            <Link href="/" className="btn btn-ghost">
              Start
            </Link>
            <Link href="/themen/" className="btn btn-ghost">
              Alle Themen
            </Link>
            <Link href="/wissenstest/" className="btn btn-ghost">
              Daily Quiz
            </Link>
            <Link href="/karteikarten/" className="btn btn-ghost">
              Karteikarten
            </Link>
          </nav>
          <Sidebar tree={tree} idPrefix="drawer" />
        </div>
      </dialog>
    </>
  );
}
