import type { Metadata } from 'next';

import { FacilitiesView } from '@/components/views/FacilitiesView';
import { loadFacilities } from '@/lib/collections';
import { pageMetadata } from '@/lib/seo';
import { resolveTenant } from '@/lib/tenant';

/** The school's "facilities" custom collection (getCollection). See src/lib/collections.ts. */
export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata('template-10-starter-facilities');
}

export default async function FacilitiesPage() {
  const facilities = await loadFacilities(await resolveTenant());
  return <FacilitiesView facilities={facilities} />;
}
