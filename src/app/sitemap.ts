import type { MetadataRoute } from 'next';

import manifest from '../../public/storio.template.json';
import { activityPath, loadActivities } from '@/lib/activities';
import { loadBlogs } from '@/lib/blogs';
import { loadJobs } from '@/lib/careers';
import { facilityPath, loadFacilities } from '@/lib/collections';
import { loadCustomPages } from '@/lib/custom-pages';
import { eventPath, loadEvents } from '@/lib/events';
import { loadForms } from '@/lib/forms';
import { loadNotices } from '@/lib/notices';
import { isPreviewRoute } from '@/lib/preview';
import { siteUrl } from '@/lib/seo';
import { resolveTenant } from '@/lib/tenant';

/**
 * /sitemap.xml for the school's domain:
 * - every editor page of this template (routes without [brackets], without the editor-only
 *   preview routes);
 * - every record page: notices, blogs, events, activities, jobs, forms, facilities;
 * - the school's own custom pages (storio.getPages() -> StorioCustomPage[], loadCustomPages).
 *
 * Built per request from the request's host, so each school gets its own URLs. A page type you
 * delete from the template must go from here too. robots.txt (src/app/robots.ts) points here.
 */

type Entry = MetadataRoute.Sitemap[number];

/** The record's last change, when the API sends one (field names differ per record type). */
function lastModified(record: object): string | undefined {
  const fields: Record<string, unknown> = { ...record };
  for (const key of ['updated_at', 'published_at', 'publish_date', 'created_at']) {
    const value = fields[key];
    if (typeof value === 'string' && value) return value;
  }
  return undefined;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const ctx = await resolveTenant();
  const base = await siteUrl();
  const url = (path: string) => `${base}${path === '/' ? '' : path}`;

  const [notices, blogs, events, activities, jobs, forms, facilities, pages] = await Promise.all([
    loadNotices(ctx),
    loadBlogs(ctx),
    loadEvents(ctx),
    loadActivities(ctx),
    loadJobs(ctx),
    loadForms(ctx),
    loadFacilities(ctx),
    loadCustomPages(ctx),
  ]);

  const routes: Entry[] = manifest.editorPages
    .map((page) => page.route)
    .filter((route) => !route.includes('[') && !isPreviewRoute(route))
    .map((route) => ({ url: url(route), changeFrequency: 'weekly', priority: route === '/' ? 1 : 0.7 }));

  const record = (path: string, item: object, changeFrequency: Entry['changeFrequency'] = 'monthly'): Entry => ({
    url: url(path),
    lastModified: lastModified(item),
    changeFrequency,
    priority: 0.5,
  });

  return [
    ...routes,
    ...notices.map((n) => record(`/notices/${n.id}`, n, 'weekly')),
    ...blogs.map((b) => record(`/blogs/${encodeURIComponent(b.slug)}`, b)),
    ...events.map((e) => record(eventPath(e), e)),
    ...activities.map((a) => record(activityPath(a), a)),
    ...jobs.map((j) => record(`/careers/${encodeURIComponent(j.slug)}`, j, 'weekly')),
    ...forms.map((f) => record(`/forms/${encodeURIComponent(f.code)}`, f)),
    ...facilities.map((f) => record(facilityPath(f), f)),
    ...pages.map((p) => record(`/page/${encodeURIComponent(p.slug)}`, p)),
  ];
}
