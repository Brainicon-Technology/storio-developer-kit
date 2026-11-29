import type { StorioCareer, StorioEvent, StorioFaq, StorioSettingsResponse } from '@storio/template-sdk';

import { htmlToText } from '@/components/site/RichText';
import { mediaUrl } from './normalize';
import { pageTitle, schoolSeo, siteUrl } from './seo';
import { loadLayout } from './site';
import { resolveTenant } from './tenant';

/**
 * ============================================================================
 * Structured data (JSON-LD, schema.org) for search engines
 * ============================================================================
 * Google reads these to show rich results: the school's name, logo and contacts (knowledge panel),
 * breadcrumbs, articles, events, job postings (Google Jobs) and FAQs. Render them with <JsonLd>
 * (src/components/site/JsonLd.tsx), on the server, from school data:
 *
 *   (site)/layout.tsx        schoolSchema + websiteSchema           every page
 *   /blogs/<slug>, /notices/<id>, /activities/<slug>   articleSchema + breadcrumbs
 *   /events/<id>             eventSchema + breadcrumbs
 *   /careers/<slug>          jobPostingSchema + breadcrumbs
 *   /faq                     faqSchema
 *
 * Every URL is absolute on the school's own domain (siteUrl()). Empty fields are left out.
 * Check a page with Google's Rich Results Test after publishing.
 * ============================================================================
 */

export type Schema = Record<string, unknown>;

const CONTEXT = 'https://schema.org';

/** Drops undefined, null, '' and empty arrays, so Google never sees empty properties. */
function compact(value: Schema): Schema {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)),
  );
}

const absolute = (base: string, path: string) => `${base}${path === '/' ? '' : path}`;
const plain = (html: string | null | undefined, max = 300) => (html ? htmlToText(html).slice(0, max) : undefined);

/** The school as an organisation: name, logo, contacts, social profiles. On every page. */
export function schoolSchema(settings: StorioSettingsResponse | null, base: string): Schema {
  const seo = schoolSeo(settings);
  return compact({
    '@context': CONTEXT,
    '@type': 'School',
    '@id': `${base}/#school`,
    name: seo.siteName,
    url: base,
    logo: mediaUrl(settings?.logo_url),
    image: seo.ogImage,
    description: seo.description,
    telephone: settings?.phone_number || settings?.mobile_number,
    email: settings?.contact_email,
    address: settings?.mailing_address ? { '@type': 'PostalAddress', streetAddress: settings.mailing_address } : undefined,
    sameAs: (settings?.social_links ?? []).map((link) => link.url).filter(Boolean),
  });
}

/** The website itself, published by the school. On every page. */
export function websiteSchema(settings: StorioSettingsResponse | null, base: string): Schema {
  return compact({
    '@context': CONTEXT,
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    name: schoolSeo(settings).siteName,
    url: base,
    publisher: { '@id': `${base}/#school` },
  });
}

/** Home > list page > record. */
export function breadcrumbSchema(base: string, items: { name: string; path: string }[]): Schema {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: absolute(base, item.path) })),
  };
}

/** A blog post, notice or activity. */
export function articleSchema(
  base: string,
  path: string,
  article: { title: string; html?: string | null; summary?: string | null; image?: string | null; published?: string | null; modified?: string | null },
  type: 'Article' | 'NewsArticle' | 'BlogPosting' = 'Article',
): Schema {
  return compact({
    '@context': CONTEXT,
    '@type': type,
    headline: article.title.slice(0, 110),
    description: article.summary || plain(article.html, 200),
    image: article.image ? [article.image] : undefined,
    datePublished: article.published,
    dateModified: article.modified || article.published,
    url: absolute(base, path),
    mainEntityOfPage: absolute(base, path),
    author: { '@id': `${base}/#school` },
    publisher: { '@id': `${base}/#school` },
  });
}

/** A school event (Google's event rich results need a name, a start date and a location). */
export function eventSchema(base: string, path: string, event: StorioEvent, image?: string): Schema | null {
  if (!event.start_date) return null;
  return compact({
    '@context': CONTEXT,
    '@type': 'Event',
    name: event.title,
    description: event.excerpt || plain(event.content),
    startDate: event.start_date,
    endDate: event.end_date,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: event.location || undefined, address: event.location || undefined },
    image: image ? [image] : undefined,
    url: absolute(base, path),
    organizer: { '@id': `${base}/#school` },
  });
}

/** A job opening, for Google Jobs. */
export function jobPostingSchema(base: string, path: string, job: StorioCareer, schoolName: string): Schema {
  const employment: Record<string, string> = { full_time: 'FULL_TIME', part_time: 'PART_TIME', contract: 'CONTRACTOR', internship: 'INTERN', temporary: 'TEMPORARY' };
  return compact({
    '@context': CONTEXT,
    '@type': 'JobPosting',
    title: job.title,
    description: job.description || job.title,
    datePosted: job.created_at,
    validThrough: job.deadline,
    employmentType: employment[job.job_type] ?? undefined,
    totalJobOpenings: job.vacancy || undefined,
    hiringOrganization: { '@type': 'Organization', name: job.company_name || schoolName, sameAs: base },
    jobLocation: job.location ? { '@type': 'Place', address: job.location } : undefined,
    url: absolute(base, path),
  });
}

/** The FAQ page's questions and answers. */
export function faqSchema(faqs: StorioFaq[]): Schema | null {
  const visible = faqs.filter((faq) => faq.question && faq.answer && faq.is_visible !== false);
  if (visible.length === 0) return null;
  return {
    '@context': CONTEXT,
    '@type': 'FAQPage',
    mainEntity: visible.map((faq) => ({ '@type': 'Question', name: faq.question, acceptedAnswer: { '@type': 'Answer', text: plain(faq.answer, 1000) } })),
  };
}

/**
 * Everything a record page needs in one call: its own schema (optional) plus the breadcrumbs
 * Home > <list page title> > <record title>. The list page's title is its editable SEO title.
 */
export async function recordSchemas(
  record: { path: string; title: string },
  list: { path: string; pageKey: string },
  build?: (base: string, schoolName: string) => Schema | null,
): Promise<Schema[]> {
  const base = await siteUrl();
  const { settings } = await loadLayout(await resolveTenant());
  const schoolName = schoolSeo(settings).siteName;
  const listName = (await pageTitle(list.pageKey)) || list.path.slice(1);
  const crumbs = breadcrumbSchema(base, [
    { name: schoolName || 'Home', path: '/' },
    { name: listName, path: list.path },
    { name: record.title, path: record.path },
  ]);
  const own = build?.(base, schoolName);
  return own ? [own, crumbs] : [crumbs];
}
