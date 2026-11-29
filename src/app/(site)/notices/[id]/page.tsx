import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { htmlToText } from '@/components/site/RichText';
import { recordMetadata } from '@/lib/seo';

import { NoticeDetailView } from '@/components/views/NoticeDetailView';
import { loadNotice } from '@/lib/notices';
import { JsonLd } from '@/components/site/JsonLd';
import { articleSchema, recordSchemas } from '@/lib/schema';
import { resolveTenant } from '@/lib/tenant';

/**
 * One notice (Storio record, collection "notice"). Its metadata is built from the record
 * itself (a page "seo" section would give every notice the same title).
 */
export async function generateMetadata({ params }: PageProps<'/notices/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const notice = await loadNotice(id, await resolveTenant());
  if (!notice) return {};
  return recordMetadata(`/notices/${encodeURIComponent(id)}`, { title: notice.title, description: htmlToText(notice.content ?? '') });
}

export default async function NoticeDetailPage({ params }: PageProps<'/notices/[id]'>) {
  const { id } = await params;
  const notice = await loadNotice(id, await resolveTenant());
  if (!notice) notFound(); // a real 404 (src/app/(site)/not-found.tsx)
  const path = `/notices/${encodeURIComponent(id)}`;
  const schemas = await recordSchemas({ path, title: notice.title }, { path: '/notices', pageKey: 'template-0-starter-notices' }, (base) =>
    articleSchema(base, path, { title: notice.title, html: notice.content, published: notice.published_date }, 'NewsArticle'),
  );
  return (
    <>
      <JsonLd data={schemas} />
      <NoticeDetailView notice={notice} />
    </>
  );
}
