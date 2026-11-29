import type { Metadata } from 'next';

import { FacilityDetailView } from '@/components/views/FacilityDetailView';
import { loadFacilities } from '@/lib/collections';
import { editorPreviewOnly, previewMetadata } from '@/lib/preview';
import { resolveTenant } from '@/lib/tenant';

/**
 * Editor page "template-10-starter-facility-detail": the facility detail layout with the school's
 * first facility, so the admin can edit its labels in the Storio editor (see src/lib/preview.ts).
 * Visitors are sent to /facilities.
 */
export async function generateMetadata(): Promise<Metadata> {
  return previewMetadata('template-10-starter-facility-detail');
}

export default async function FacilityPreviewPage({ searchParams }: PageProps<'/facilities/preview'>) {
  await editorPreviewOnly('/facilities/preview', '/facilities', await searchParams);
  const [facility = null] = await loadFacilities(await resolveTenant()); // list items carry every field
  return <FacilityDetailView facility={facility} />;
}
