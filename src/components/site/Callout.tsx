import type { ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';

interface Props {
  type?: 'info' | 'tipp' | 'achtung' | 'merke';
  title?: string;
  children: ReactNode;
}

const meta = {
  info: { icon: 'info', label: 'Gut zu wissen' },
  tipp: { icon: 'bulb', label: 'Tipp' },
  achtung: { icon: 'alert', label: 'Achtung' },
  merke: { icon: 'sparkle', label: 'Merke' },
} as const;

/** Hinweisbox. Die Art steht als Wort im Text, nicht nur als Farbe. */
export function Callout({ type = 'info', title, children }: Props) {
  const m = meta[type];
  return (
    <aside className={`callout callout-${type}`} aria-label={title ?? m.label}>
      <p className="callout-head">
        <Icon name={m.icon} size={18} />
        <span>{title ?? m.label}</span>
      </p>
      <div className="callout-body">{children}</div>
    </aside>
  );
}

export default Callout;
