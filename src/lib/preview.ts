import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { isCmsPreviewRequest } from '@/lib/storio-editor/server';
import { pageMetadata } from './seo';
import { resolveTenant } from './tenant';

/**
 * ============================================================================
 * Preview routes: editing the labels of a detail page the editor can't list
 * ============================================================================
 * The Storio editor lists a [slug] / [id] page only for notice, blog and event records. Other
 * detail pages (/activities/[slug], /careers/[slug], /forms/[code]) get a fixed preview route
 * instead, which is a normal editor page:
 *
 *   /activities/preview   editor page "<id>-activity-detail"   shows the school's first activity
 *
 * The admin picks "Activity detail" in the editor's page menu, sees a real activity in the detail
 * layout and edits its labels in place. The labels are shared: /activities/<any slug> reads the
 * same page ("<id>-activity-detail"), so one edit changes every activity page. The record itself
 * (title, photo, text) is school data, edited in the dashboard's Activities section.
 *
 * Visitors never see a preview route: outside the editor (and outside Standalone) it redirects to
 * the list page, and it is left out of the sitemap and of search engines.
 * A record whose slug is "preview" can't be opened (the fixed route wins over [slug]).
 * ============================================================================
 */

/** Redirects visitors to the list page; the editor's preview iframe (?cms_preview=1) and Standalone get through. */
export async function editorPreviewOnly(path: string, listPath: string, searchParams: Record<string, string | string[] | undefined>) {
  if ((await resolveTenant()).isStandalone) return;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) if (typeof value === 'string') query.set(key, value);
  if (!isCmsPreviewRequest({ url: `http://preview${path}?${query}`, headers: await headers() })) redirect(listPath);
}

/** A preview route's metadata: its editable "seo" section, never indexed. */
export async function previewMetadata(pageKey: string): Promise<Metadata> {
  return { ...(await pageMetadata(pageKey)), robots: { index: false, follow: false } };
}

/** True for a preview route (left out of the sitemap). */
export const isPreviewRoute = (route: string) => route.endsWith('/preview');
