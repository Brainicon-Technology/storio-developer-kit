import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { JobDetailView } from '@/components/views/JobDetailView';
import { htmlToText } from '@/components/site/RichText';
import { loadJob } from '@/lib/careers';
import { pageMetadata } from '@/lib/seo';
import { resolveTenant } from '@/lib/tenant';

/**
 * One job. Not an editor page: its labels and fallback SEO come from the editor page
 * "template-10-starter-job-detail", edited at /careers/preview (src/lib/preview.ts).
 */
export async function generateMetadata({ params }: PageProps<'/careers/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const job = await loadJob(slug, await resolveTenant());
  if (!job) return {};
  const base = await pageMetadata('template-10-starter-job-detail');
  return { ...base, title: job.title, description: htmlToText(job.description).slice(0, 160) || base.description };
}

export default async function JobDetailPage({ params }: PageProps<'/careers/[slug]'>) {
  const { slug } = await params;
  const job = await loadJob(slug, await resolveTenant());
  if (!job) notFound(); // a real 404 (src/app/(site)/not-found.tsx)
  return <JobDetailView job={job} />;
}
