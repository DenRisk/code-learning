import createMDX from '@next/mdx';
import path from 'node:path';
import type { NextConfig } from 'next';
import { plumTheme } from './src/lib/shiki-theme';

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
};

// Lektionen sind MDX. Plugins als Namen (nicht als Funktionen), damit Turbopack sie laden kann.
// Eigene Plugins als absoluter Pfad: @next/mdx löst Namen relativ zur MDX-Datei auf.
const keepExpressionIndent = path.join(process.cwd(), 'src/mdx/remark-keep-expression-indent.mjs');

const withMDX = createMDX({
  options: {
    remarkPlugins: ['remark-frontmatter', 'remark-gfm', keepExpressionIndent],
    rehypePlugins: ['rehype-slug', ['@shikijs/rehype', { theme: plumTheme }]],
  },
});

export default withMDX(nextConfig);
