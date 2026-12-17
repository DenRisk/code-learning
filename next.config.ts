import createMDX from '@next/mdx';
import path from 'node:path';
import type { NextConfig } from 'next';

// Für GitHub Pages unter https://<user>.github.io/<repo>/ setzt der Workflow BASE_PATH=/<repo>.
const basePath = process.env.BASE_PATH ?? '';

const nextConfig: NextConfig = {
  // Rein statische Seite: `next build` schreibt fertiges HTML nach out/
  output: 'export',
  trailingSlash: true,
  basePath: basePath || undefined,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  images: { unoptimized: true },
  pageExtensions: ['ts', 'tsx', 'mdx'],
  // Twoslash (TypeScript-Compiler beim Build) lädt Dateien dynamisch und darf nicht gebündelt werden.
  serverExternalPackages: ['typescript', 'twoslash', '@shikijs/twoslash', '@typescript/vfs'],
};

// Lektionen sind MDX. Plugins als Namen (nicht als Funktionen), damit Turbopack sie laden kann.
// Eigene Plugins als absoluter Pfad: @next/mdx löst Namen relativ zur MDX-Datei auf.
const keepExpressionIndent = path.join(process.cwd(), 'src/mdx/remark-keep-expression-indent.mjs');
// Shiki mit Twoslash (TypeScript-Blöcke mit `twoslash` im Meta werden mit dem echten Compiler geprüft)
const rehypeShiki = path.join(process.cwd(), 'src/mdx/rehype-shiki.mjs');

const withMDX = createMDX({
  options: {
    remarkPlugins: ['remark-frontmatter', 'remark-gfm', keepExpressionIndent],
    rehypePlugins: ['rehype-slug', rehypeShiki],
  },
});

export default withMDX(nextConfig);
