import type { Metadata } from 'next';

import { JobDetailView } from '@/components/views/JobDetailView';
import { loadJob, loadJobs } from '@/lib/careers';
import { editorPreviewOnly, previewMetadata } from '@/lib/preview';
import { resolveTenant } from '@/lib/tenant';

/**
 * Editor page "template-10-starter-job-detail": the job detail layout with the school's first job, so the
 * admin can edit its labels in the Storio editor (see src/lib/preview.ts). Visitors are sent to /careers.
 */
export async function generateMetadata(): Promise<Metadata> {
  return previewMetadata('template-10-starter-job-detail');
}

export default async function JobPreviewPage({ searchParams }: PageProps<'/careers/preview'>) {
  await editorPreviewOnly('/careers/preview', '/careers', await searchParams);
  const ctx = await resolveTenant();
  const first = (await loadJobs(ctx))[0];
  const job = first ? await loadJob(first.slug || String(first.id), ctx) : null; // the detail call returns the whole record
  return <JobDetailView job={job} />;
}
