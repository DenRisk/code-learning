// Zeigt, welche Lektionen aus dem Kursplan schon geschrieben sind.
// Aufruf: npm run status            (alle Themen mit Kursplan)
//         npm run status -- css     (nur ein Thema)
// Liest die Kursplan-Dateien als Text, damit das Skript ohne TypeScript-Build läuft.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const curriculumDir = path.join(root, 'src', 'data', 'curriculum');
const only = process.argv[2];

let totalDone = 0;
let totalAll = 0;

for (const file of fs.readdirSync(curriculumDir).filter((f) => f.endsWith('.ts'))) {
  const topic = file.replace(/\.ts$/, '');
  if (only && only !== topic) continue;
  const src = fs.readFileSync(path.join(curriculumDir, file), 'utf8');
  const lessonDir = path.join(root, 'src', 'content', 'lessons', topic);
  console.log(`\n${topic.toUpperCase()}`);
  // Kategorien: id + title, danach die slugs bis zur nächsten Kategorie
  const groups = [...src.matchAll(/id: '([^']+)',\s*title: '([^']+)'/g)];
  groups.forEach((g, i) => {
    const end = groups[i + 1]?.index ?? src.length;
    const part = src.slice(g.index, end);
    const slugs = [...part.matchAll(/(?:slug: |\bt\()'([^']+)', (?:title: )?'([^']+)'/g)];
    const done = slugs.filter((s) => fs.existsSync(path.join(lessonDir, `${s[1]}.mdx`)));
    totalDone += done.length;
    totalAll += slugs.length;
    console.log(`  ${g[2]} (${done.length}/${slugs.length})`);
    for (const s of slugs) {
      const ok = fs.existsSync(path.join(lessonDir, `${s[1]}.mdx`));
      console.log(`    ${ok ? '[x]' : '[ ]'} ${s[1]}  ${s[2]}`);
    }
  });
}
console.log(`\nFertig: ${totalDone} von ${totalAll} Lektionen\n`);
