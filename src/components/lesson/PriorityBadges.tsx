import { priorityLabel, type Priority } from '@/data/topics';

/** Dezente Einordnung einer Lektion: Interviewrelevant, Praxisrelevant, Vertiefung */
export function PriorityBadges({ priority, className = '', label = true }: { priority: Priority[]; className?: string; /** false, wenn schon eine sichtbare Beschriftung davor steht */ label?: boolean }) {
  if (priority.length === 0) return null;
  return (
    <span className={`prio-list ${className}`}>
      {label && <span className="sr-only">Einordnung: </span>}
      {priority.map((p) => (
        <span key={p} className="prio" data-prio={p}>
          {priorityLabel[p]}
        </span>
      ))}
    </span>
  );
}
