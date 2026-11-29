---
name: storio-seo
description: Use for anything about SEO of this Storio template or of a published school site built with it - meta titles and descriptions, canonical URLs, share images (Open Graph), robots.txt, sitemap, structured data / schema.org / JSON-LD / rich results, Google Search Console, indexing, analytics, "why isn't the school on Google", "audit https://school...", "check SEO after publishing", or making a new page SEO-ready. Works with the storio-page skill: storio-page makes a page editable, storio-seo makes it findable.
---

# Storio SEO

This template runs on many schools' domains. SEO is therefore built **in the code, per request**
(the school's domain, settings and data), never hardcoded. Your job is to keep the code right and,
after publication, to audit a live school site and split what you find into template fixes and
school content fixes.

Read first: `src/lib/seo.ts` (metadata), `src/lib/schema.ts` (structured data), `src/app/robots.ts`,
`src/app/sitemap.ts`, and section 7.1 of `docs/Storio_Editor_Template_Guide.md`.

## Mode A: building or changing a page (always, together with storio-page)

Every public page must have:

1. **Metadata through the helpers**, never a hand-written `metadata` object:
   - a normal page: `generateMetadata() { return pageMetadata('<id>-<name>'); }` (its editable `seo`
     section, canonical URL, share card);
   - a record page (`[slug]` / `[id]`): `recordMetadata('/<list>/<slug>', { title, description, image }, '<id>-<x>-detail')`,
     so it gets its own canonical URL, never the list page's;
   - an editor-only preview route: `previewMetadata(key)` (noindex).
2. **A `seo` section** in its content JSON (`title`, `description` 70-160 characters, `keywords`, `ogImage`).
   Write a real default description. Never put a school's name in defaults: the school's name comes
   from its settings (the title template adds it).
3. **Structured data** on record pages: `<JsonLd data={await recordSchemas(record, list, build)} />`
   with the matching builder (`articleSchema`, `eventSchema`, `jobPostingSchema`); copy
   `src/app/(site)/blogs/[slug]/page.tsx`. A new kind of data? Add a builder to `src/lib/schema.ts`
   using schema.org's type and Google's required fields. The site layout already renders
   `School` + `WebSite`.
4. **The sitemap**: editor routes are added automatically; add record pages to `src/app/sitemap.ts`
   with their loader. Never list preview routes or pages that redirect.
5. **Markup**: exactly one `<h1>` per page (the page or record title), headings in order, images with
   an `alt` (an editable `...Alt` field for static images, `alt=""` only for decorative ones),
   descriptive link texts (not "click here").
6. **No hardcoded domain**: absolute URLs come from `siteUrl()`; links are relative.
7. **No school data in head tags by hand**: settings fields are read by `schoolSeo()`.

## Mode B: verify the code

```bash
npm run seo:check      # metadata helpers, record canonicals, hardcoded domains, robots.txt, sitemap
npm run storio:check   # everything (includes seo:check); must pass before you finish
```

Fix every error. Notes (a record page without structured data, a record type missing from the
sitemap, a View without `<h1>`) need a reason to stay.

## Mode C: audit a published school site

When asked to check a live site ("audit https://school.storio.cloud", "why is our site not on Google"):

1. Run the crawler (no API key, Node only):
   ```bash
   npm run seo:audit -- https://<school domain> [--max 300]
   ```
   It writes `seo-reports/seo-<host>-<date>.md` (gitignored). Read the report.
2. **Template issues** (label `template`): bugs in this template's code that affect every school.
   Find the cause in the code (helpers above), fix it, run `npm run storio:check`, and tell the
   developer to bump `"version"` and `storio publish`. Common ones: a page without the metadata
   helpers, a record page without its own canonical, missing structured data fields, a View
   without `<h1>`, an image without `alt`, a sitemap URL that 404s or redirects.
3. **School content issues** (label `content`): give the developer a short checklist to pass to
   the school admin, with where each fix lives in the dashboard:
   - page title / description / share image: **Template Customization** editor, the page's **SEO** section;
   - site name, default description, keywords, default share image, "allow indexing",
     Google verification, analytics ids: **Settings > SEO**;
   - a record's title, summary, image: that record's dashboard page (Notices, Blogs, Events...);
   - a detail page's default description: the preview page's SEO section ("Activity detail"...).
4. If the site isn't on Google at all, check in this order: robots.txt blocks all ("allow
   indexing" off), pages are `noindex`, the sitemap is empty or on another domain, the site was
   never submitted (Google Search Console: verify with `google_site_verification`, submit
   `/sitemap.xml`).
5. Then suggest Google's Rich Results Test on one page of each kind and PageSpeed Insights on the
   home page (Core Web Vitals: optimise large images, avoid layout shift, keep client JavaScript small).

Never change a school's content yourself and never call Storio's API with credentials: report it.
When an issue might be in the Storio platform (the gateway, the SDK, the settings API), say so and
name what to report to the Storio team.

## Mode D: better defaults (on request)

Review the default `seo` sections in `src/content/*.json`: each page gets a distinct, useful
title (under 60 characters with the school name the template adds) and description
(70-160 characters, says what the page offers), with no school name. Run `npm run editor:sync`
after editing them.

## Tell the developer

What changed, `npm run storio:check` result, and for an audit: the number of template issues
fixed, the content checklist for the school, and the reminder to publish a new version.
