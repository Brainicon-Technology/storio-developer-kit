import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { FacilityDetailView } from '@/components/views/FacilityDetailView';
import { htmlToText } from '@/components/site/RichText';
import { loadFacility } from '@/lib/collections';
import { pageMetadata } from '@/lib/seo';
import { resolveTenant } from '@/lib/tenant';

/**
 * One facility (getCollectionItem, by its UUID). Not an editor page (the editor lists [id] pages
 * only for notice, blog and event): its labels and fallback SEO come from the editor page
 * "template-10-starter-facility-detail", edited at /facilities/preview (src/lib/preview.ts).
 */
export async function generateMetadata({ params }: PageProps<'/facilities/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const facility = await loadFacility(id, await resolveTenant());
  if (!facility) return {};
  const base = await pageMetadata('template-10-starter-facility-detail');
  const description = facility.data.summary || htmlToText(facility.data.description ?? '').slice(0, 160);
  return { ...base, title: facility.data.name, description: description || base.description };
}

export default async function FacilityPage({ params }: PageProps<'/facilities/[id]'>) {
  const { id } = await params;
  const facility = await loadFacility(id, await resolveTenant());
  if (!facility) notFound(); // unknown, unpublished or not a facility: a real 404
  return <FacilityDetailView facility={facility} />;
}
