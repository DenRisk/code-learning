// Behebt einen Next.js-Fehler beim statischen Export unter Windows.
//
// Next.js schreibt für jede Seite kleine Vorab-Dateien, z.B.
//   accessibility/aria/__next.$d$topic.!KGxlc3Nvbik.$d$lesson.__PAGE__.txt
// Den Namen bildet es aus einem Pfad und ersetzt dabei nur "/" durch ".".
// Unter Windows enthält der Pfad aber "\", deshalb entstehen verschachtelte Ordner
//   accessibility/aria/__next.$d$topic/!KGxlc3Nvbik/$d$lesson/__PAGE__.txt
// und der Browser bekommt beim Vorladen 404. Dieses Skript macht daraus wieder flache Dateien.
// Unter Linux/macOS (z.B. GitHub Actions) gibt es nichts zu tun.
import { promises as fs } from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('out');
let fixed = 0;

async function walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('__next.')) await flatten(full, dir);
    else await walk(full);
  }
}

async function flatten(segmentDir, parent) {
  const files = await collect(segmentDir);
  for (const file of files) {
    const rel = path.relative(parent, file).split(path.sep).join('.');
    await fs.copyFile(file, path.join(parent, rel));
    fixed++;
  }
  await fs.rm(segmentDir, { recursive: true });
}

async function collect(dir) {
  const result = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...(await collect(full)));
    else result.push(full);
  }
  return result;
}

await walk(outDir);
if (fixed) console.log(`fix-segment-files: ${fixed} Vorab-Dateien flach abgelegt.`);
