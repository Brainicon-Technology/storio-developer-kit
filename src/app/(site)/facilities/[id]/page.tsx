import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { FacilityDetailView } from '@/components/views/FacilityDetailView';
import { htmlToText } from '@/components/site/RichText';
import { facilityPath, loadFacility } from '@/lib/collections';
import { recordMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/site/JsonLd';
import { recordSchemas } from '@/lib/schema';
import { resolveTenant } from '@/lib/tenant';

/**
 * One facility (getCollectionItem, by its UUID). Not an editor page (the editor lists [id] pages
 * only for notice, blog and event): its labels and fallback SEO come from the editor page
 * "template-0-starter-facility-detail", edited at /facilities/preview (src/lib/preview.ts).
 */
export async function generateMetadata({ params }: PageProps<'/facilities/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const facility = await loadFacility(id, await resolveTenant());
  if (!facility) return {};
  return recordMetadata(
    `/facilities/${encodeURIComponent(id)}`,
    { title: facility.data.name, description: facility.data.summary || htmlToText(facility.data.description ?? ''), image: facility.data.image },
    'template-0-starter-facility-detail',
  );
}

export default async function FacilityPage({ params }: PageProps<'/facilities/[id]'>) {
  const { id } = await params;
  const facility = await loadFacility(id, await resolveTenant());
  if (!facility) notFound(); // unknown, unpublished or not a facility: a real 404
  const schemas = await recordSchemas({ path: facilityPath(facility), title: facility.data.name }, { path: '/facilities', pageKey: 'template-0-starter-facilities' });
  return (
    <>
      <JsonLd data={schemas} />
      <FacilityDetailView facility={facility} />
    </>
  );
}
