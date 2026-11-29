#!/usr/bin/env node
// SEO checks for the template's code (npm run seo:check; also run by npm run build).
//
// Errors (fail the build):
//   - a page (src/app/(site)/**/page.tsx) without generateMetadata() returning pageMetadata(),
//     recordMetadata() or previewMetadata() (src/lib/seo.ts): no title, description or canonical
//   - a record page ([slug] / [id]) without recordMetadata(): it would get the list page's canonical
//   - a hardcoded domain in src/: one template serves many schools, use siteUrl() instead
//   - src/app/robots.ts or src/app/sitemap.ts missing
// Notes (fine, but worth a look):
//   - a record page without <JsonLd> (structured data, src/lib/schema.ts)
//   - a record type missing from the sitemap
//   - a View with no <h1>
//
// Never end the script with an exit call: Storio's publish security scan refuses it.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const rel = (p) => path.relative(root, p).split(path.sep).join('/');
const errors = [];
const notes = [];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// 1. Every page has SEO metadata; record pages use recordMetadata.
const siteDir = path.join(root, 'src', 'app', '(site)');
const pages = walk(siteDir).filter((f) => path.basename(f) === 'page.tsx');
const sitemapFile = path.join(root, 'src', 'app', 'sitemap.ts');
const sitemap = fs.existsSync(sitemapFile) ? fs.readFileSync(sitemapFile, 'utf8') : '';

for (const file of pages) {
  const code = fs.readFileSync(file, 'utf8');
  const route = '/' + path.relative(siteDir, path.dirname(file)).split(path.sep).filter((s) => s && !/^\(.*\)$/.test(s)).join('/');
  const isRecord = /\[[^\]]+\]/.test(route);
  const isPreview = route.endsWith('/preview');

  if (!/export\s+(async\s+)?function\s+generateMetadata/.test(code)) {
    errors.push(`${rel(file)}  has no generateMetadata(): return pageMetadata('<page key>') (or recordMetadata() for a record page) from src/lib/seo.ts.`);
    continue;
  }
  if (!/\b(pageMetadata|recordMetadata|previewMetadata)\(/.test(code)) {
    errors.push(`${rel(file)}  builds its metadata by hand: use pageMetadata(), recordMetadata() or previewMetadata() (src/lib/seo.ts) for the canonical URL and share card.`);
  }
  if (isRecord && !code.includes('recordMetadata(')) {
    errors.push(`${rel(file)}  is a record page (${route}): use recordMetadata('<path of this record>', { title, description, image }) so it gets its own canonical URL.`);
  }
  if (isRecord && route !== '/page/[slug]' && !code.includes('<JsonLd')) {
    notes.push(`${route}: no <JsonLd> structured data (src/lib/schema.ts: articleSchema, eventSchema, jobPostingSchema, recordSchemas...).`);
  }
  if (isRecord && !isPreview) {
    const segment = route.split('/')[1];
    const singular = segment.replace(/ies$/, 'y').replace(/s$/, ''); // activities -> activity, notices -> notice
    if (sitemap && !sitemap.includes(`/${segment}/`) && !new RegExp(`\\b${singular}Path\\b`, 'i').test(sitemap)) {
      notes.push(`${route}: its records are not in src/app/sitemap.ts.`);
    }
  }
}

// 2. robots.txt and sitemap.xml exist.
if (!fs.existsSync(path.join(root, 'src', 'app', 'robots.ts'))) errors.push('src/app/robots.ts is missing (robots.txt per school, see the Editor Template Guide, section 7.1).');
if (!sitemap) errors.push('src/app/sitemap.ts is missing (sitemap.xml per school).');

// 3. No hardcoded domain in the code.
const ALLOWED_HOSTS = /^(schema\.org|www\.w3\.org|www\.googletagmanager\.com|connect\.facebook\.net|localhost|127\.0\.0\.1|react\.dev|nextjs\.org|github\.com|example\.(com|org))$/;
const SKIP = /(src[\\/]lib[\\/]storio-editor[\\/]|src[\\/]data[\\/]|cms-icons\.generated\.ts$)/;
for (const file of walk(path.join(root, 'src')).filter((f) => /\.(tsx?|mjs|js)$/.test(f) && !SKIP.test(f))) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (line.includes('storio-check-ignore')) return;
    for (const match of line.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
      const host = match[1].toLowerCase();
      if (!host.includes('.')) continue; // a placeholder like http://preview/ is not a domain
      const inComment = /^\s*(\/\/|\*|\/\*)/.test(line);
      if (!ALLOWED_HOSTS.test(host) && !inComment) {
        errors.push(`${rel(file)}:${i + 1}  hardcoded domain "${host}": the template runs on many schools' domains. Use siteUrl() from src/lib/seo.ts, or a relative path.`);
      }
    }
  });
}

// 4. Every View has a heading.
for (const file of walk(path.join(root, 'src', 'components', 'views')).filter((f) => f.endsWith('View.tsx'))) {
  if (!fs.readFileSync(file, 'utf8').includes('<h1')) notes.push(`${rel(file)}: no <h1> (each page needs one main heading).`);
}

if (notes.length > 0) {
  console.log('check-seo notes:');
  for (const note of notes) console.log(`- ${note}`);
}
if (errors.length > 0) {
  console.error(`check-seo: ${errors.length} problem(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`check-seo: ${pages.length} pages: metadata, canonical URLs, robots.txt and sitemap OK.`);
}
