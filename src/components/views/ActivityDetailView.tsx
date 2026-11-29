'use client';

/*
 * SDK data on this page (loaded on the server, passed in as props):
 *   storio.getActivityDetail(slug)  ->  StorioActivityItem | null
 *     loadActivity() in src/lib/activities.ts
 */

import Link from 'next/link';
import type { StorioActivityItem } from '@storio/template-sdk';
import { CmsField, CmsSection } from '@/lib/storio-editor/site';

import { useActivityDetailText } from '@/components/cms/useActivityDetailText';
import { EmptyInEditor } from '@/components/cms/EditorOnly';
import { RichText } from '@/components/site/RichText';
import { activityDate, activityImage, activitySummary } from '@/lib/activities';
import { formatDate } from '@/lib/format';

/**
 * One activity (getActivityDetail), at /activities/<slug> and at the preview route /activities/preview.
 *
 * The Storio editor lists a [slug] page only for notice, blog and event records, so the labels
 * belong to the editor page "...-activity-detail", whose route is /activities/preview (see
 * src/lib/preview.ts). The admin edits them there, on the school's first activity; every
 * /activities/<slug> page shows the same labels. activity is null only on the preview route when
 * the school has no activity yet.
 */
const PAGE = 'template-10-starter-activity-detail';

export function ActivityDetailView({ activity }: { activity: StorioActivityItem | null }) {
  const { detail } = useActivityDetailText();
  const image = activity ? activityImage(activity) : '';

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <CmsSection sectionKey="detail" title="Activity page labels" page={PAGE}>
        <Link href="/activities" className="text-sm font-semibold text-brand">
          <CmsField path="backText" label="Back link">{detail.backText}</CmsField>
        </Link>

        {!activity ? (
          <div className="mt-6">
            <EmptyInEditor source="Activities" />
          </div>
        ) : (
        <article className="mt-6 space-y-6">
          <h1 className="text-4xl font-extrabold tracking-tight">{activity.title}</h1>
          {activityDate(activity) && <p className="text-sm opacity-60">{formatDate(activityDate(activity))}</p>}
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="aspect-video w-full rounded-2xl object-cover" />
          )}
          <RichText html={activity.content || activitySummary(activity)} className="space-y-4 text-lg leading-relaxed" />
        </article>
        )}
      </CmsSection>
    </main>
  );
}
