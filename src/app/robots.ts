import type { MetadataRoute } from 'next';

import { loadLayout } from '@/lib/site';
import { schoolSeo, siteUrl } from '@/lib/seo';
import { resolveTenant } from '@/lib/tenant';

/**
 * /robots.txt for the school's domain.
 *
 * - The school turned indexing off (dashboard: Settings > SEO, settings.allow_indexing = false):
 *   disallow everything. The root layout also marks every page noindex (siteMetadata).
 * - Otherwise: allow all, except the editor-only preview routes and the promotion click counter,
 *   and point to the sitemap.
 * - Standalone Preview (localhost, demo data): disallow everything, so demo content is never indexed.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const ctx = await resolveTenant();
  const { settings } = await loadLayout(ctx);
  const base = await siteUrl();

  if (ctx.isStandalone || !schoolSeo(settings).allowIndexing) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }

  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/*/preview', '/promotions/'] },
    sitemap: `${base}/sitemap.xml`,
  };
}
