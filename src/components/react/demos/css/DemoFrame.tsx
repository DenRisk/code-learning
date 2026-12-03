import { useId, type ReactNode } from 'react';
import { Icon } from '../../Icon';
import '../../../../styles/demos/css.css';

/** Rahmen für die CSS-Demos: gleicher Look wie die Gut/Schlecht-Bühne, aber nur eine Bühne. */
export function DemoFrame({ title, task, children }: { title: string; task: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section className="gb not-prose" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <header className="gb-head">
        <div>
          <p className="gb-kicker">
            <Icon name="play" size={14} className="fill-current" /> Zum Ausprobieren
          </p>
          <h3 id={`${id}-title`} className="gb-title">
            {title}
          </h3>
        </div>
      </header>
      <div className="gb-task">{task}</div>
      <div className="gb-stage hc-stage mt-4">{children}</div>
    </section>
  );
}
