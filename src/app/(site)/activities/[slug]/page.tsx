import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { ActivityDetailView } from '@/components/views/ActivityDetailView';
import { htmlToText } from '@/components/site/RichText';
import { activityImage, activitySummary, loadActivity } from '@/lib/activities';
import { recordMetadata } from '@/lib/seo';
import { resolveTenant } from '@/lib/tenant';

/**
 * One activity. Not an editor page (the editor lists [slug] pages only for notice, blog and
 * event): its labels and fallback SEO come from the editor page "template-0-starter-activity-detail",
 * which the admin edits at /activities/preview (src/lib/preview.ts).
 */
export async function generateMetadata({ params }: PageProps<'/activities/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const activity = await loadActivity(slug, await resolveTenant());
  if (!activity) return {};
  return recordMetadata(
    `/activities/${encodeURIComponent(slug)}`,
    { title: activity.title, description: activitySummary(activity) || htmlToText(activity.content), image: activityImage(activity) },
    'template-0-starter-activity-detail',
  );
}

export default async function ActivityDetailPage({ params }: PageProps<'/activities/[slug]'>) {
  const { slug } = await params;
  const activity = await loadActivity(slug, await resolveTenant());
  if (!activity) notFound(); // a real 404 (src/app/(site)/not-found.tsx)
  return <ActivityDetailView activity={activity} />;
}
