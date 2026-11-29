import { cache } from 'react';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import { storio, type StorioSettingsResponse } from '@storio/template-sdk';

import manifest from '../../public/storio.template.json';
import { getPageMetadata } from '@/lib/storio-editor/server';
import { cms } from '@/cms.config';
import { serverCmsStorage } from './cms-server-storage';
import { safely } from './data';
import { mediaUrl } from './normalize';
import { loadLayout } from './site';
import { resolveTenant } from './tenant';

/**
 * ============================================================================
 * SEO helpers: every school's site gets correct SEO on its own domain
 * ============================================================================
 * The template runs on many schools' domains, so nothing here is hardcoded: the domain comes from
 * the request, the defaults from the school's settings, each page's texts from its editable "seo"
 * section.
 *
 * - Site-wide (siteMetadata, root layout): title template, default description and keywords,
 *   default share image, favicon, the school's "allow indexing" switch, Google verification.
 * - Per page (pageMetadata): the page's "seo" section (Storio editor), plus its canonical URL and
 *   share card (Open Graph, Twitter).
 * - Per record (recordMetadata): detail pages (a notice, an activity...): the record's title,
 *   summary and image, with the canonical URL of the record page.
 *
 * robots.txt (src/app/robots.ts) and sitemap.xml (src/app/sitemap.ts) use siteUrl() and schoolSeo() too.
 * ============================================================================
 */

/**
 * The school's SEO settings (dashboard: Settings > SEO).
 *
 * The live settings API returns these fields, but SDK 1.1.0 doesn't type them yet
 * (StorioSettingsResponse has only the analytics ids), so they're read and checked here:
 *   seo_title, seo_description, seo_keywords ("a, b, c"), og_image_url, allow_indexing,
 *   google_site_verification.
 */
export interface SchoolSeo {
  siteName: string;
  title?: string;
  description?: string;
  keywords: string[];
  ogImage?: string;
  /** false when the school turned indexing off: robots.txt disallows all, every page is noindex. */
  allowIndexing: boolean;
  googleVerification?: string;
}

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

export function schoolSeo(settings: StorioSettingsResponse | null, fallbackName = ''): SchoolSeo {
  const raw: Record<string, unknown> = settings ? { ...settings } : {};
  return {
    siteName: text(raw.site_title) ?? fallbackName,
    title: text(raw.seo_title) ?? text(raw.site_title),
    description: text(raw.seo_description) ?? text(raw.site_tagline),
    keywords: (text(raw.seo_keywords) ?? '').split(',').map((k) => k.trim()).filter(Boolean),
    ogImage: mediaUrl(raw.og_image_url) ?? mediaUrl(raw.logo_url),
    allowIndexing: raw.allow_indexing !== false,
    googleVerification: text(raw.google_site_verification),
  };
}

/**
 * The site's public origin for this request ("https://school.edu.bd", "http://localhost:3000").
 * Behind the Storio gateway the school's domain arrives as x-tenant-host; otherwise the request's
 * own host (and port) is used. Never hardcode a domain: one template serves many schools.
 */
export const siteUrl = cache(async function siteUrl(): Promise<string> {
  const h = await headers();
  const tenant = h.get('x-tenant-host');
  if (tenant) return `https://${tenant.split(':')[0]}`;
  const host = (h.get('x-forwarded-host') || h.get('host') || 'localhost:3000').split(',')[0].trim();
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host) || /\.localhost(:|$)/.test(host);
  const proto = (h.get('x-forwarded-proto') || (local ? 'http' : 'https')).split(',')[0].trim();
  return `${proto}://${host}`;
});

/**
 * The favicon the school uploaded in the dashboard (Settings > favicon).
 *
 *   storio.getLayout().settings.favicon_url  (or storio.getSettings().favicon_url)  ->  string, "" when not set
 *
 * School data, so it gets no editor pencil. When it's empty, public/favicon.ico (the template's own) is used.
 * Keep the template's icon in public/, not as src/app/favicon.ico: Next.js puts a favicon file in
 * src/app/ ahead of metadata `icons`, so the school's favicon would never show.
 */
export function faviconUrl(settings: StorioSettingsResponse | null): string {
  return mediaUrl(settings?.favicon_url) ?? DEFAULT_FAVICON;
}

const DEFAULT_FAVICON = '/favicon.ico';

/**
 * The full settings, for the few fields getLayout's settings leave out (google_site_verification,
 * meta_pixel_id). One cached storio.getSettings() request, only for a real school.
 */
const fullSettings = cache(async function fullSettings(): Promise<Record<string, unknown> | null> {
  const ctx = await resolveTenant();
  if (ctx.isStandalone) return null;
  const settings = await safely(storio.getSettings(ctx.tenantHost));
  return settings ? { ...settings } : null;
});

const googleVerification = async () => text((await fullSettings())?.google_site_verification);

/**
 * The school's analytics ids (rendered by <Analytics>, src/components/site/Analytics.tsx).
 * None in Standalone Preview, so demo browsing is never tracked.
 */
export async function analyticsIds(): Promise<{ ga?: string; gtm?: string; pixel?: string }> {
  const ctx = await resolveTenant();
  if (ctx.isStandalone) return {};
  const { settings } = await loadLayout(ctx);
  const full = await fullSettings();
  return {
    ga: text(settings?.google_analytics_id) ?? text(full?.google_analytics_id),
    gtm: text(settings?.google_tag_manager_id) ?? text(full?.google_tag_manager_id),
    pixel: text(full?.meta_pixel_id),
  };
}

/** Root layout metadata: "<page> | <school name>", defaults, share card, indexing, verification. */
export async function siteMetadata(fallbackTitle: string): Promise<Metadata> {
  const { settings } = await loadLayout(await resolveTenant());
  const seo = schoolSeo(settings, fallbackTitle);
  const verification = seo.googleVerification ?? (await googleVerification());
  const images = seo.ogImage ? [seo.ogImage] : undefined;
  return {
    // metadataBase turns relative URLs (canonical, share images) into the full URLs search engines need.
    metadataBase: new URL(await siteUrl()),
    title: { default: seo.title || seo.siteName, template: `%s | ${seo.siteName}` },
    description: seo.description,
    keywords: seo.keywords.length > 0 ? seo.keywords : undefined,
    applicationName: seo.siteName || undefined,
    icons: { icon: faviconUrl(settings) },
    openGraph: { type: 'website', siteName: seo.siteName || undefined, title: seo.title, description: seo.description, images },
    twitter: { card: images ? 'summary_large_image' : 'summary', title: seo.title, description: seo.description, images },
    robots: seo.allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
    verification: verification ? { google: verification } : undefined,
  };
}

/** Route of an editor page ("/about"), from the manifest. */
function routeOf(pageKey: string): string | undefined {
  return manifest.editorPages.find((page) => page.key === pageKey)?.route;
}

/** A page's SEO title (its editable "seo" section), for breadcrumbs. */
export async function pageTitle(pageKey: string): Promise<string | undefined> {
  const title = (await editorSeo(pageKey)).title;
  return typeof title === 'string' && title ? title : undefined;
}

/** The page's "seo" section as metadata (title, description, keywords, share image). */
async function editorSeo(pageKey: string, fallback: Metadata = {}): Promise<Metadata> {
  try {
    return await getPageMetadata(cms, pageKey, { storage: await serverCmsStorage(), fallback, site: false });
  } catch {
    return fallback;
  }
}

/**
 * Adds the canonical URL and a complete share card. Next.js replaces (doesn't merge) the layout's
 * openGraph when a page sets its own, so the site name and default image are filled in again here.
 */
async function withShareCard(meta: Metadata, path: string, type: 'website' | 'article' = 'website'): Promise<Metadata> {
  const { settings } = await loadLayout(await resolveTenant());
  const seo = schoolSeo(settings);
  const title = typeof meta.title === 'string' ? meta.title : undefined;
  const description = meta.description ?? undefined;
  // An empty "share image" in the editor comes as [] or ['']: fall back to the school's default image.
  const own = [meta.openGraph?.images ?? []].flat().filter((image) => (typeof image === 'string' ? image.trim() !== '' : Boolean(image)));
  const images = own.length > 0 ? own : seo.ogImage ? [seo.ogImage] : undefined;
  return {
    ...meta,
    alternates: { ...meta.alternates, canonical: path },
    // A page's metadata replaces the layout's robots, so the school's "allow indexing" switch is applied here too.
    robots: meta.robots ?? (seo.allowIndexing ? { index: true, follow: true } : { index: false, follow: false }),
    openGraph: { type, siteName: seo.siteName || undefined, url: path, title, description, images },
    twitter: { card: images ? 'summary_large_image' : 'summary', title, description, images },
  };
}

/** A page's metadata: its editable "seo" section, canonical URL and share card. */
export async function pageMetadata(pageKey: string, fallback: Metadata = {}): Promise<Metadata> {
  return withShareCard(await editorSeo(pageKey, fallback), routeOf(pageKey) ?? '/');
}

/**
 * A record page's metadata (/activities/<slug>, /notices/<id>...): the record's own title, summary
 * and image, at its own canonical URL. pageKey (optional) is the editor page whose "seo" section
 * gives the fallback description, keywords and image (for example "<id>-activity-detail").
 */
export async function recordMetadata(
  path: string,
  record: { title: string; description?: string | null; image?: string | null; keywords?: string | null },
  pageKey?: string,
): Promise<Metadata> {
  const base = pageKey ? await editorSeo(pageKey) : {};
  const description = record.description?.trim().slice(0, 160) || base.description || undefined;
  return withShareCard(
    {
      ...base,
      title: record.title,
      description,
      keywords: record.keywords || base.keywords,
      openGraph: record.image ? { images: [record.image] } : base.openGraph,
    },
    path,
    'article',
  );
}
