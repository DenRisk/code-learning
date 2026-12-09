'use client';

import { LivePreview } from '../playground/LivePreview';
import { CodeFrame } from './CodeFrame';
import type { NoteCode, NotePreview } from '../../lib/notes';

/** Code in der Karteikarten-Ansicht, beim Build schon hervorgehoben */
export function NoteCodeBlock({ code }: { code: NoteCode }) {
  return (
    <div className="note-code">
      <CodeFrame label={code.label}>
        <div dangerouslySetInnerHTML={{ __html: code.html }} />
      </CodeFrame>
    </div>
  );
}

/** Live-Ergebnis von HTML und CSS, ohne Skripte */
export function NotePreviewBlock({ preview, title }: { preview: NotePreview; title: string }) {
  return (
    <figure className="note-preview">
      <figcaption>So sieht es aus</figcaption>
      <LivePreview title={title} html={preview.html} css={preview.css} minHeight={60} />
    </figure>
  );
}
