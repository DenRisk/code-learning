'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/react/Icon';

const themeColor = (dark: boolean) => (dark ? '#1a0f22' : '#fbf3f1');

/** Hell/Dunkel-Umschalter. Den Startwert setzt ein Inline-Skript im <head>, bevor die Seite gezeichnet wird. */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === 'dark');
  }, []);

  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    // Farbwechsel ohne Übergänge, sonst blenden hunderte Elemente einzeln über
    root.classList.add('theme-switching');
    root.dataset.theme = next;
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor(next === 'dark'));
    try {
      localStorage.setItem('cl-theme', next);
    } catch {}
    setDark(next === 'dark');
  };

  return (
    <button type="button" className="icon-btn" aria-pressed={dark} onClick={toggle}>
      <span className="theme-icon-light">
        <Icon name="moon" />
      </span>
      <span className="theme-icon-dark">
        <Icon name="sun" />
      </span>
      <span className="sr-only">Dunkles Farbschema</span>
    </button>
  );
}
