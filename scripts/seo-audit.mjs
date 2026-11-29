#!/usr/bin/env node
// Live SEO audit of a published school site built with this template.
//
//   npm run seo:audit -- https://school.storio.cloud            crawl up to 150 pages, write a report
//   npm run seo:audit -- https://school.storio.cloud --max 300  crawl more pages
//   npm run seo:audit -- <url> --out report.md --json           custom report path, also write JSON
//
// What it checks (no external service, no API key):
//   - robots.txt (exists, not blocking the site, points to the sitemap) and sitemap.xml
//   - every page in the sitemap plus every internal link found: status, redirects, broken links
//   - per page: <title>, meta description, canonical, robots noindex, <html lang>, viewport,
//     Open Graph / Twitter card, one <h1>, image alt attributes, JSON-LD (valid JSON and the
//     fields Google needs per type)
//   - site-wide: duplicate titles and descriptions
//
// Every finding is labelled:
//   template  a bug in this template's code: fix it here, then publish a new version
//   content   something the school fills in on its dashboard (descriptions, share images, alt texts)
//
// The report (Markdown) is written to seo-reports/ (gitignored). Exit code 1 when there are errors.
// Never end the script with an exit call: Storio's publish security scan refuses it.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const start = args.find((a) => /^https?:\/\//.test(a));

async function audit(startUrl) {
  const origin = startUrl.origin;
  const max = Number(option('max', '150')) || 150;
  const findings = []; // { severity, category, rule, message, url }
  const pages = new Map(); // url -> page info
  const add = (severity, category, rule, message, url = origin) => findings.push({ severity, category, rule, message, url });

  console.log(`SEO audit of ${origin} (up to ${max} pages)...`);

  // robots.txt
  const robots = await get(`${origin}/robots.txt`);
  let sitemapUrl = `${origin}/sitemap.xml`;
  if (!robots.ok) add('error', 'template', 'robots-missing', `robots.txt answers ${robots.status}.`);
  else {
    const body = robots.text;
    if (/^\s*disallow:\s*\/\s*$/im.test(body) && !/^\s*allow:\s*\/\s*$/im.test(body)) {
      add('error', 'content', 'robots-blocks-all', 'robots.txt blocks the whole site. If the site should appear in Google, turn on "allow indexing" in the dashboard (Settings > SEO).');
    }
    const declared = body.match(/^\s*sitemap:\s*(\S+)/im)?.[1];
    if (!declared) add('warning', 'template', 'robots-no-sitemap', 'robots.txt does not point to the sitemap.');
    else sitemapUrl = declared;
  }

  // sitemap.xml
  const sitemap = await get(sitemapUrl);
  const sitemapUrls = new Set();
  if (!sitemap.ok) add('error', 'template', 'sitemap-missing', `sitemap.xml answers ${sitemap.status}.`);
  else {
    for (const m of sitemap.text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) sitemapUrls.add(normalize(m[1]));
    if (sitemapUrls.size === 0) add('error', 'template', 'sitemap-empty', 'sitemap.xml lists no URLs.');
    const foreign = [...sitemapUrls].filter((u) => new URL(u).origin !== origin);
    if (foreign.length > 0) add('error', 'template', 'sitemap-foreign', `sitemap.xml lists ${foreign.length} URL(s) on another domain (for example ${foreign[0]}). Use siteUrl().`);
  }

  // Crawl: the sitemap first, then internal links.
  const queue = [normalize(startUrl.href), ...sitemapUrls];
  const seen = new Set();
  const linkedFrom = new Map(); // url -> first page linking to it
  while (queue.length > 0 && pages.size < max) {
    const batch = [];
    while (queue.length > 0 && batch.length < 4) {
      const url = queue.shift();
      if (seen.has(url)) continue;
      seen.add(url);
      batch.push(url);
    }
    await Promise.all(
      batch.map(async (url) => {
        const page = await checkPage(url, origin, add, sitemapUrls.has(url));
        pages.set(url, page);
        for (const link of page.links) {
          if (!linkedFrom.has(link)) linkedFrom.set(link, url);
          if (!seen.has(link)) queue.push(link);
        }
      }),
    );
    process.stdout.write(`\r  ${pages.size} pages checked`);
  }
  process.stdout.write('\n');

  // Broken internal links (only what was crawled).
  for (const [url, page] of pages) {
    if (page.status >= 400) {
      const from = linkedFrom.get(url);
      const inSitemap = sitemapUrls.has(url);
      add('error', 'template', 'broken-link', `${url} answers ${page.status}${from ? ` (linked from ${from})` : ''}${inSitemap ? ' and is in the sitemap' : ''}.`, url);
    }
  }

  // Duplicates across pages.
  for (const field of ['title', 'description']) {
    const groups = new Map();
    // Pages whose canonical points elsewhere (a filtered list, ?category=...) are variants, not duplicates.
    for (const [url, page] of pages) if (page.ok && page[field] && page.canonical === url) groups.set(page[field], [...(groups.get(page[field]) ?? []), url]);
    for (const [value, urls] of groups) {
      if (urls.length > 1) add('warning', 'content', `duplicate-${field}`, `${urls.length} pages share the ${field} "${value.slice(0, 70)}": ${urls.slice(0, 4).join(', ')}${urls.length > 4 ? '...' : ''}. Give each page its own in the editor's SEO section.`, urls[0]);
    }
  }

  const report = buildReport(origin, pages, findings, sitemapUrls);
  const host = new URL(origin).hostname;
  const out = option('out', path.join('seo-reports', `seo-${host}-${new Date().toISOString().slice(0, 10)}.md`));
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, report);
  if (flag('json')) fs.writeFileSync(out.replace(/\.md$/, '') + '.json', JSON.stringify({ origin, pages: [...pages.values()], findings }, null, 2));

  const count = (severity, category) => findings.filter((f) => f.severity === severity && (!category || f.category === category)).length;
  console.log(`\n${pages.size} pages, ${count('error')} errors, ${count('warning')} warnings`);
  console.log(`  template: ${count('error', 'template')} errors, ${count('warning', 'template')} warnings (fix in this template's code)`);
  console.log(`  content:  ${count('error', 'content')} errors, ${count('warning', 'content')} warnings (the school fixes them on its dashboard)`);
  console.log(`Report: ${out}`);
  if (count('error') > 0) process.exitCode = 1;
}

async function checkPage(url, origin, add, inSitemap) {
  const res = await get(url);
  const page = { url, status: res.status, ok: res.ok, inSitemap, links: [], title: '', description: '', h1: 0, schemas: [], ms: res.ms };
  if (!res.ok) return page;
  if (res.redirected && normalize(res.url) !== url) {
    add(inSitemap ? 'error' : 'info', 'template', 'redirect', `${url} redirects to ${res.url}${inSitemap ? ' but is listed in the sitemap' : ''}.`, url);
  }
  if (!/text\/html/.test(res.type)) return page;

  const html = res.text;
  const head = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? html;
  const metas = [...head.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]);
  const meta = (key) => metas.find((tag) => new RegExp(`(name|property)=["']${key}["']`, 'i').test(tag))?.match(/content=["']([^"']*)["']/i)?.[1]?.trim() ?? '';

  page.title = decode(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? '');
  page.description = decode(meta('description'));
  const canonical = head.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i)?.[0]?.match(/href=["']([^"']+)["']/i)?.[1] ?? '';
  page.canonical = canonical ? normalize(new URL(decode(canonical), url).href) : url;
  const robots = meta('robots').toLowerCase();
  const body = html.slice(html.search(/<body/i));

  // Title and description: the school edits them (page SEO section, record titles).
  if (!page.title) add('error', 'template', 'title-missing', 'No <title>.', url);
  else if (page.title.length < 15) add('warning', 'content', 'title-short', `Title is short (${page.title.length} characters): "${page.title}".`, url);
  else if (page.title.length > 65) add('warning', 'content', 'title-long', `Title is long (${page.title.length} characters); Google cuts it near 60.`, url);
  if (!page.description) add('warning', 'content', 'description-missing', 'No meta description: fill in the page\'s SEO description (or the record\'s summary).', url);
  else if (page.description.length < 50) add('info', 'content', 'description-short', `Description is short (${page.description.length} characters).`, url);
  else if (page.description.length > 170) add('info', 'content', 'description-long', `Description is long (${page.description.length} characters); Google cuts it near 160.`, url);

  // Canonical, indexing: the template's job.
  if (!canonical) add('error', 'template', 'canonical-missing', 'No canonical URL (pageMetadata / recordMetadata).', url);
  else {
    const abs = new URL(canonical, url);
    if (abs.origin !== origin) add('error', 'template', 'canonical-foreign', `Canonical points to another domain: ${abs.href}.`, url);
    else if (normalize(abs.href) !== url && !url.includes('?')) add('warning', 'template', 'canonical-other', `Canonical points to another page: ${abs.href}.`, url);
  }
  if (/noindex/.test(robots) && inSitemap) add('error', 'template', 'noindex-in-sitemap', 'The page is noindex but listed in the sitemap.', url);
  if (!/<html[^>]*\slang=["'][^"']+["']/i.test(html)) add('warning', 'template', 'lang-missing', 'No lang attribute on <html>.', url);
  if (!meta('viewport')) add('error', 'template', 'viewport-missing', 'No viewport meta tag (mobile).', url);

  // Share card.
  if (!meta('og:title')) add('warning', 'template', 'og-missing', 'No Open Graph tags.', url);
  if (!meta('og:image')) add('warning', 'content', 'og-image-missing', 'No share image: set the page\'s share image in the editor, or the default one in Settings > SEO.', url);
  if (!meta('twitter:card')) add('info', 'template', 'twitter-missing', 'No Twitter card.', url);

  // Headings and images.
  page.h1 = (body.match(/<h1[\s>]/gi) ?? []).length;
  if (page.h1 === 0) add('warning', 'template', 'h1-missing', 'No <h1> heading.', url);
  if (page.h1 > 1) add('info', 'template', 'h1-multiple', `${page.h1} <h1> headings; one main heading is clearer.`, url);
  const noAlt = [...body.matchAll(/<img\b[^>]*>/gi)].filter((m) => !/\salt=/i.test(m[0])).length;
  if (noAlt > 0) add('warning', 'template', 'img-no-alt', `${noAlt} image(s) without an alt attribute.`, url);

  // Structured data.
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let data;
    try {
      data = JSON.parse(m[1]);
    } catch {
      add('error', 'template', 'jsonld-invalid', 'A JSON-LD block is not valid JSON.', url);
      continue;
    }
    for (const item of [data, ...(Array.isArray(data['@graph']) ? data['@graph'] : [])].filter((d) => d && d['@type'])) {
      const type = [item['@type']].flat()[0];
      page.schemas.push(type);
      const missing = (REQUIRED[type] ?? []).filter((field) => item[field] === undefined || item[field] === '' || (Array.isArray(item[field]) && item[field].length === 0));
      if (missing.length > 0) add('error', 'template', 'jsonld-required', `${type} is missing ${missing.join(', ')} (Google needs it for rich results).`, url);
      const recommended = (RECOMMENDED[type] ?? []).filter((field) => item[field] === undefined);
      if (recommended.length > 0) add('info', 'content', 'jsonld-recommended', `${type} has no ${recommended.join(', ')} (recommended; usually filled from the school's data).`, url);
    }
  }
  if (!page.schemas.some((t) => ORGANIZATION.has(t))) add('warning', 'template', 'jsonld-org-missing', 'No School / Organization structured data.', url);

  // Internal links to crawl next.
  for (const m of body.matchAll(/<a\b[^>]*href=["']([^"'#]+)["']/gi)) {
    try {
      const link = new URL(decode(m[1]), url);
      if (link.origin === origin && !SKIP.test(link.pathname)) page.links.push(normalize(link.href));
    } catch {
      /* not a URL */
    }
  }
  return page;
}

const ORGANIZATION = new Set(['School', 'EducationalOrganization', 'Organization', 'CollegeOrUniversity', 'HighSchool']);
const REQUIRED = {
  School: ['name', 'url'],
  EducationalOrganization: ['name', 'url'],
  Organization: ['name', 'url'],
  WebSite: ['name', 'url'],
  BreadcrumbList: ['itemListElement'],
  Article: ['headline'],
  NewsArticle: ['headline'],
  BlogPosting: ['headline'],
  Event: ['name', 'startDate', 'location'],
  JobPosting: ['title', 'description', 'datePosted', 'hiringOrganization'],
  FAQPage: ['mainEntity'],
};
const RECOMMENDED = {
  School: ['logo', 'address', 'telephone'],
  Article: ['image', 'datePublished'],
  NewsArticle: ['image', 'datePublished'],
  BlogPosting: ['image', 'datePublished'],
  Event: ['image', 'endDate', 'description'],
  JobPosting: ['validThrough', 'employmentType', 'jobLocation'],
};
const SKIP = /\.(pdf|jpe?g|png|gif|webp|svg|zip|docx?|xlsx?|mp4|mp3)$|^\/(promotions|_next|api|media)\//i;

function normalize(href) {
  const u = new URL(href);
  u.hash = '';
  for (const key of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/.test(key)) u.searchParams.delete(key);
  let s = u.href;
  if (u.pathname !== '/' && s.endsWith('/')) s = s.slice(0, -1);
  return s.replace(/\/$/, '');
}

function decode(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

async function get(url) {
  const t0 = Date.now();
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'StorioSEOAudit/1.0' } });
    const type = res.headers.get('content-type') ?? '';
    const text = /text|xml|json/.test(type) ? await res.text() : '';
    return { ok: res.ok, status: res.status, url: res.url, redirected: res.redirected, type, text, ms: Date.now() - t0 };
  } catch (error) {
    return { ok: false, status: 0, url, redirected: false, type: '', text: '', ms: Date.now() - t0, error: String(error) };
  }
}

function buildReport(origin, pages, findings, sitemapUrls) {
  const lines = [];
  const by = (category) => findings.filter((f) => f.category === category && f.severity !== 'info');
  const group = (list) => {
    const rules = new Map();
    for (const f of list) rules.set(f.rule, [...(rules.get(f.rule) ?? []), f]);
    return [...rules.values()].sort((a, b) => rank(a[0].severity) - rank(b[0].severity));
  };
  const rank = (s) => ({ error: 0, warning: 1, info: 2 })[s];

  lines.push(`# SEO audit: ${origin}`, '', `${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · ${pages.size} pages checked · ${sitemapUrls.size} URLs in the sitemap`, '');
  const count = (severity, category) => findings.filter((f) => f.severity === severity && f.category === category).length;
  lines.push('| | Errors | Warnings | Info |', '| :--- | ---: | ---: | ---: |');
  for (const category of ['template', 'content']) lines.push(`| **${category}** | ${count('error', category)} | ${count('warning', category)} | ${count('info', category)} |`);
  lines.push('', '- **template**: fix in the template\'s code, then publish a new version (it fixes every school using it).', '- **content**: the school fills it in on its dashboard (page SEO sections in the editor, Settings > SEO, record summaries and images).', '');

  for (const [title, category] of [['Template issues (fix in code)', 'template'], ['School content checklist (dashboard)', 'content']]) {
    lines.push(`## ${title}`, '');
    const groups = group(by(category));
    if (groups.length === 0) lines.push('Nothing to fix.', '');
    for (const list of groups) {
      lines.push(`### ${list[0].severity === 'error' ? 'Error' : 'Warning'}: ${list[0].rule} (${list.length})`, '');
      for (const f of list.slice(0, 8)) lines.push(`- ${f.message}${f.url && !f.message.includes(f.url) ? ` <${f.url}>` : ''}`);
      if (list.length > 8) lines.push(`- ...and ${list.length - 8} more`);
      lines.push('');
    }
  }

  const info = findings.filter((f) => f.severity === 'info');
  if (info.length > 0) {
    lines.push('## Suggestions', '');
    const rules = new Map();
    for (const f of info) rules.set(f.rule, (rules.get(f.rule) ?? 0) + 1);
    for (const [rule, n] of rules) lines.push(`- ${rule}: ${n} page(s), e.g. ${info.find((f) => f.rule === rule).message}`);
    lines.push('');
  }

  lines.push('## Pages', '', '| Page | Status | Title | Description | h1 | Structured data |', '| :--- | ---: | ---: | ---: | ---: | :--- |');
  for (const page of [...pages.values()].sort((a, b) => a.url.localeCompare(b.url))) {
    const p = page.url.replace(origin, '') || '/';
    lines.push(`| ${p} | ${page.status} | ${page.title.length || '-'} | ${page.description.length || '-'} | ${page.h1} | ${[...new Set(page.schemas)].join(', ')} |`);
  }
  lines.push('', 'Next: test a few pages in Google\'s Rich Results Test and PageSpeed Insights, and submit the sitemap in Google Search Console.');
  return lines.join('\n') + '\n';
}

// Run last, after every constant above is defined.
if (!start) {
  console.error('Usage: npm run seo:audit -- <site url> [--max 150] [--out report.md] [--json]');
  process.exitCode = 1;
} else {
  await audit(new URL(start));
}
