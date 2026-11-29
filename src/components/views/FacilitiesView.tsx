'use client';

/*
 * SDK data on this page (loaded on the server, passed in as props):
 *   storio.getCollection<T>('facilities', { pageSize })  ->  StorioCollectionResponse<T> | null
 *     loadFacilities() in src/lib/collections.ts (checks each item, returns Facility[])
 */

import Link from 'next/link';
import { CmsField, CmsSection } from '@/lib/storio-editor/site';

import { useFacilitiesText } from '@/components/cms/useFacilitiesText';
import { facilityPath, type Facility } from '@/lib/collections';

const PAGE = 'template-10-starter-facilities';

/**
 * The school's "facilities" custom collection (dashboard: Collections). Each item's fields
 * (item.data.name, .summary, .image...) are school data: no pencil. The page's own words are
 * page content. A school without the collection sees the empty text.
 */
export function FacilitiesView({ facilities }: { facilities: Facility[] }) {
  const { intro } = useFacilitiesText();

  return (
    <main className="mx-auto max-w-6xl px-6 py-16">
      <CmsSection sectionKey="intro" title="Facilities" page={PAGE}>
        <header className="mb-10 max-w-2xl space-y-2">
          <h1 className="text-4xl font-extrabold tracking-tight">
            <CmsField path="title" label="Title">{intro.title}</CmsField>
          </h1>
          <p className="opacity-80">
            <CmsField path="text" label="Text">{intro.text}</CmsField>
          </p>
        </header>

        {facilities.length === 0 ? (
          <p className="rounded-xl border border-black/10 p-4 opacity-70">
            <CmsField path="emptyText" label="Empty text">{intro.emptyText}</CmsField>
          </p>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {facilities.map((item) => (
              <li key={item.id} className="overflow-hidden rounded-2xl border border-black/10 bg-surface">
                {item.data.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.data.image} alt="" className="aspect-video w-full object-cover" />
                )}
                <div className="space-y-2 p-5">
                  <h2 className="text-xl font-semibold">{item.data.name}</h2>
                  {item.data.summary && <p className="text-sm opacity-80">{item.data.summary}</p>}
                  {item.data.capacity != null && (
                    <p className="text-sm">
                      <span className="opacity-60">
                        <CmsField path="capacityLabel" label="Capacity label">{intro.capacityLabel}</CmsField>:{' '}
                      </span>
                      {item.data.capacity}
                    </p>
                  )}
                  <Link href={facilityPath(item)} className="inline-block text-sm font-semibold text-brand">
                    <CmsField path="readMoreText" label="Details link">{intro.readMoreText}</CmsField>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CmsSection>
    </main>
  );
}
