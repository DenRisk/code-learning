## Development

Next.js 16 (App Router, Turbopack) with static export (`output: 'export'`). Start the dev server with `npm run dev` (port 3000). In Claude Code, use the `next-dev` entry in `.claude/launch.json`.

- `npm run build` builds into `out/` and then runs Pagefind for full-text search.
- `npm run preview` serves `out/` with Pagefind (port 1414).
- `npm run check` runs `tsc --noEmit`.

## Conventions

- Content lives in `src/content/lessons/<topic>/<slug>.mdx`; frontmatter is validated by the zod schema in `src/lib/content.ts`.
- Interactive components need `'use client'`. Wrap demos in MDX with `<div className="not-prose demo-island" data-pagefind-ignore>`.
- Deliberately inaccessible demo areas carry `data-a11y-demo="bad"` and are excluded from axe checks.
- Texts are German, simple, and use "du".
- Lesson structure and didactics follow `docs/DIDAKTIK.md` (mental model first, one running example, four marked stages via `<Stufe>`).

## Documentation

- Next.js: https://nextjs.org/docs (App Router, static exports, MDX)
- Tailwind CSS 4: https://tailwindcss.com/docs

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
