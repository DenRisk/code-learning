import { iconPaths, type IconName } from '../../lib/icons';

interface Props {
  name: IconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
}

/** Dekoratives Icon. Die Beschriftung kommt immer vom umgebenden Element. */
export function Icon({ name, size = 20, className, strokeWidth = 2 }: Props) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      dangerouslySetInnerHTML={{ __html: iconPaths[name] }}
    />
  );
}
