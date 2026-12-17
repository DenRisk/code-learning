import type { ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';

interface Props {
  type?: 'info' | 'tipp' | 'achtung' | 'merke' | 'interview';
  title?: string;
  children: ReactNode;
}

const meta = {
  info: { icon: 'info', label: 'Gut zu wissen' },
  tipp: { icon: 'bulb', label: 'Tipp' },
  achtung: { icon: 'alert', label: 'Achtung' },
  merke: { icon: 'sparkle', label: 'Merke' },
  interview: { icon: 'briefcase', label: 'Im Interview' },
} as const;

/** Hinweisbox. Die Art steht als Wort im Text, nicht nur als Farbe. */
export function Callout({ type = 'info', title, children }: Props) {
  const m = meta[type];
  // Interview-Hinweise kommen mehrfach pro Seite vor: kein Landmark (sonst gleichnamige <aside>-Bereiche)
  const Tag = type === 'interview' ? 'div' : 'aside';
  return (
    <Tag className={`callout callout-${type}`} {...(type === 'interview' ? { role: 'note' } : {})} aria-label={title ?? m.label}>
      <p className="callout-head">
        <Icon name={m.icon} size={18} />
        <span>{title ?? m.label}</span>
      </p>
      <div className="callout-body">{children}</div>
    </Tag>
  );
}

export default Callout;
