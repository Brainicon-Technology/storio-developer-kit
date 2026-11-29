'use client';

/*
 * SDK data on this page (loaded on the server, passed in as props):
 *   storio.getCollectionItem<T>('facilities', id)  ->  StorioCollectionItem<T> | null
 *     loadFacility() in src/lib/collections.ts (checks the item, returns Facility | null)
 */

import Link from 'next/link';
import { CmsField, CmsSection } from '@/lib/storio-editor/site';

import { EmptyInEditor } from '@/components/cms/EditorOnly';
import { useFacilitiesText } from '@/components/cms/useFacilitiesText';
import { useFacilityDetailText } from '@/components/cms/useFacilityDetailText';
import { RichText } from '@/components/site/RichText';
import type { Facility } from '@/lib/collections';

/**
 * One item of the "facilities" collection, at /facilities/<id> and at the preview route
 * /facilities/preview. Like the activity page, its labels belong to the editor page
 * "...-facility-detail" (src/lib/preview.ts); the capacity label is shared with the list page.
 * facility is null only on the preview route when the school has no facility yet.
 */
const PAGE = 'template-10-starter-facility-detail';

export function FacilityDetailView({ facility }: { facility: Facility | null }) {
  const { detail } = useFacilityDetailText();
  const { intro } = useFacilitiesText();

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <CmsSection sectionKey="detail" title="Facility page labels" page={PAGE}>
        <Link href="/facilities" className="text-sm font-semibold text-brand">
          <CmsField path="backText" label="Back link">{detail.backText}</CmsField>
        </Link>

        {!facility ? (
          <div className="mt-6">
            <EmptyInEditor source="Collections: facilities" />
          </div>
        ) : (
          <article className="mt-6 space-y-6">
            <h1 className="text-4xl font-extrabold tracking-tight">{facility.data.name}</h1>
            {facility.data.capacity != null && (
              <p className="text-sm">
                <span className="opacity-60">{intro.capacityLabel}: </span>
                <span className="font-semibold">{facility.data.capacity}</span>
              </p>
            )}
            {facility.data.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={facility.data.image} alt="" className="aspect-video w-full rounded-2xl object-cover" />
            )}
            <RichText html={facility.data.description || facility.data.summary || ''} className="space-y-4 text-lg leading-relaxed" />
          </article>
        )}
      </CmsSection>
    </main>
  );
}
