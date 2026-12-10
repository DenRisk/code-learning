// Erzeugt für jede Lektion eine eigene Route: src/app/(lessons)/<thema>/<slug>/page.tsx.
//
// Grund: Früher lud eine einzige dynamische Route [topic]/[lesson] die MDX per import() mit
// Template-String. Dann landeten die Client-Demos ALLER Lektionen im JavaScript jeder
// Lektionsseite (Next.js teilt Client-Code nur pro Route auf, und nicht, wenn eine Server
// Component dynamisch importiert). Mit einer Route pro Lektion lädt jede Seite nur ihre Demos.
//
// Läuft automatisch vor `npm run dev` und `npm run build`. Nach einer neuen .mdx-Datei bei
// laufendem Dev-Server einmal `node scripts/gen-lesson-routes.mjs` ausführen.
// Die erzeugten Ordner stehen in .gitignore.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const lessonsDir = path.join(root, 'src/content/lessons');
const routesDir = path.join(root, 'src/app/(lessons)');
const MARKER = '// Automatisch erzeugt von scripts/gen-lesson-routes.mjs.';

const wanted = new Map();
for (const topic of fs.readdirSync(lessonsDir, { withFileTypes: true })) {
  if (!topic.isDirectory()) continue;
  for (const file of fs.readdirSync(path.join(lessonsDir, topic.name))) {
    if (!file.endsWith('.mdx')) continue;
    const slug = file.slice(0, -4);
    const lit = (s) => JSON.stringify(s).replaceAll('"', "'");
    wanted.set(
      path.join(routesDir, topic.name, slug, 'page.tsx'),
      [
        `${MARKER} Nicht von Hand bearbeiten.`,
        `import Content from '@/content/lessons/${topic.name}/${slug}.mdx';`,
        "import { LessonPage, lessonMetadata } from '@/components/lesson/LessonPage';",
        '',
        `export const metadata = lessonMetadata(${lit(topic.name)}, ${lit(slug)});`,
        '',
        'export default function Page() {',
        `  return <LessonPage topicId=${JSON.stringify(topic.name)} slug=${JSON.stringify(slug)} Content={Content} />;`,
        '}',
        '',
      ].join('\n'),
    );
  }
}

let written = 0;
for (const [file, content] of wanted) {
  const prev = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (prev === content) continue;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  written++;
}

// Routen von gelöschten oder umbenannten Lektionen entfernen (nur erzeugte Dateien).
let removed = 0;
if (fs.existsSync(routesDir)) {
  for (const topic of fs.readdirSync(routesDir, { withFileTypes: true })) {
    if (!topic.isDirectory()) continue;
    for (const slug of fs.readdirSync(path.join(routesDir, topic.name), { withFileTypes: true })) {
      const file = path.join(routesDir, topic.name, slug.name, 'page.tsx');
      if (wanted.has(file) || !fs.existsSync(file)) continue;
      if (!fs.readFileSync(file, 'utf8').startsWith(MARKER)) continue;
      fs.rmSync(path.join(routesDir, topic.name, slug.name), { recursive: true });
      removed++;
    }
    if (fs.readdirSync(path.join(routesDir, topic.name)).length === 0) fs.rmdirSync(path.join(routesDir, topic.name));
  }
}

console.log(`lesson-routes: ${wanted.size} Lektionen, ${written} geschrieben, ${removed} entfernt`);
