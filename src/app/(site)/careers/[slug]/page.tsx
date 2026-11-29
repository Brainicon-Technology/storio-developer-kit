import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { JobDetailView } from '@/components/views/JobDetailView';
import { htmlToText } from '@/components/site/RichText';
import { loadJob } from '@/lib/careers';
import { recordMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/site/JsonLd';
import { jobPostingSchema, recordSchemas } from '@/lib/schema';
import { resolveTenant } from '@/lib/tenant';

/**
 * One job. Not an editor page: its labels and fallback SEO come from the editor page
 * "template-0-starter-job-detail", edited at /careers/preview (src/lib/preview.ts).
 */
export async function generateMetadata({ params }: PageProps<'/careers/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const job = await loadJob(slug, await resolveTenant());
  if (!job) return {};
  return recordMetadata(`/careers/${encodeURIComponent(slug)}`, { title: job.title, description: htmlToText(job.description) }, 'template-0-starter-job-detail');
}

export default async function JobDetailPage({ params }: PageProps<'/careers/[slug]'>) {
  const { slug } = await params;
  const job = await loadJob(slug, await resolveTenant());
  if (!job) notFound(); // a real 404 (src/app/(site)/not-found.tsx)
  const path = `/careers/${encodeURIComponent(slug)}`;
  const schemas = await recordSchemas({ path, title: job.title }, { path: '/careers', pageKey: 'template-0-starter-careers' }, (base, schoolName) =>
    jobPostingSchema(base, path, job, schoolName),
  );
  return (
    <>
      <JsonLd data={schemas} />
      <JobDetailView job={job} />
    </>
  );
}
