import type { Metadata } from 'next';

import { ActivityDetailView } from '@/components/views/ActivityDetailView';
import { loadActivities, loadActivity } from '@/lib/activities';
import { editorPreviewOnly, previewMetadata } from '@/lib/preview';
import { resolveTenant } from '@/lib/tenant';

/**
 * Editor page "template-10-starter-activity-detail": the activity detail layout with the school's first activity, so the
 * admin can edit its labels in the Storio editor (see src/lib/preview.ts). Visitors are sent to /activities.
 */
export async function generateMetadata(): Promise<Metadata> {
  return previewMetadata('template-10-starter-activity-detail');
}

export default async function ActivityPreviewPage({ searchParams }: PageProps<'/activities/preview'>) {
  await editorPreviewOnly('/activities/preview', '/activities', await searchParams);
  const ctx = await resolveTenant();
  const first = (await loadActivities(ctx))[0];
  const activity = first ? await loadActivity(first.slug || String(first.id), ctx) : null; // the detail call returns the whole record
  return <ActivityDetailView activity={activity} />;
}
