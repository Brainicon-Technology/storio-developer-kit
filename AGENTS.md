# AGENTS.md

Rules for coding agents working on this Storio template. Claude Code also reads `CLAUDE.md` and the
`storio-page` skill (`.claude/skills/storio-page/SKILL.md`): follow that skill's recipe for any page work.

## Goal

The sample UI is deliberately simple: it shows the structure (every SDK method wired, every text
editable), not a design to keep. Build any UI the developer asks for; keep the structure below.

Every page must be editable by a school in the Storio dashboard editor. The Storio backend refuses
saves for pages, sections and fields it doesn't know, so the manifest, the content JSON and the code
must always agree.

## Creating or changing a page or section

1. Template id: `"id"` in `public/storio.template.json`. Page key: `<id>-<name>`.
2. Default content: `src/content/<id>-<name>.json`. One object per section, plus a `seo` section
   (`title`, `description`, `keywords`, `ogImage`). Every visible static word, image and icon is a value here.
3. Manifest: add `{ "key", "title", "route", "sections": [{ "key", "label" }] }` to `editorPages`,
   with sections matching the JSON keys. New icons go in `editorIcons`. Never `"global": true`, never a
   section named `navigation`, `colors` or `content`. Run `npm run editor:sync`.
4. Text hook: `src/components/cms/use<Name>Text.ts` (copy `useAboutText.ts`).
5. View: `src/components/views/<Name>View.tsx` (`'use client'`):
   - `const PAGE = '<id>-<name>'`;
   - one `<CmsSection sectionKey="..." title="..." page={PAGE}>` per section (not `seo`);
   - every static value wrapped: `<CmsField path="title" label="Title">{text.title}</CmsField>`, lists as
     `` path={`list.${i}.title`} ``;
   - no literal words in JSX, `{'...'}`, `alt`, `placeholder`, `title` or `aria-label`;
   - school data (SDK) shown without `<CmsField>`. Exceptions are record fields: notice `title` (by id),
     blog `title`/`excerpt` (by slug), event `title`/`excerpt`/`location` (by slug);
   - empty data sections hidden for visitors but kept in the editor (`useInEditor`, `<EmptyInEditor>`);
   - theme colour classes only (`bg-brand`, `text-accent`, `bg-surface`...), no hex colours;
   - no `any`, no demo-data imports.
6. Server page: `src/app/(site)/<route>/page.tsx` with `generateMetadata()` returning
   `pageMetadata('<id>-<name>')` (a record page: `recordMetadata(path, record)`), public pages listed in
   `src/app/sitemap.ts`, no hardcoded domain (`siteUrl()`), structured data on record pages (`<JsonLd>`, `src/lib/schema.ts`), and data from loaders in `src/lib` (`fromStorio` → normalizer → `withDemoFallback`).
7. `[slug]` pages other than notice/blog/event can't be editor pages: add the route to `OTHER_ROUTES`
   in `src/lib/routes.ts`, and put their labels on an editor page with a preview route
   (`/activities/preview`, see `src/lib/preview.ts` and the skill's type D).
8. A school's custom collection (`getCollection<T>` / `getCollectionItem<T>`): copy `src/lib/collections.ts`
   (a data interface, a runtime check, list and item loaders) and the Facilities pages.

## SEO

Follow `.claude/skills/storio-seo/SKILL.md` (it applies to any agent): metadata helpers on every page,
structured data on record pages, sitemap entries, one `<h1>`, no hardcoded domain. To audit a
published school site: `npm run seo:audit -- <url>`, then fix the `template` issues in code and hand
the `content` checklist to the school.

## Before finishing

```bash
npm run storio:check   # editor:check + pages:check + seo:check + typecheck + lint
```

It must pass with no errors. `npm run build` runs the same page checks.

Never edit `src/lib/storio-editor/` (a fixed protocol copied from Storio). Full guide:
`docs/Storio_Editor_Template_Guide.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
