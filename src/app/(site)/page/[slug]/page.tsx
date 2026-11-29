import type { Metadata } from 'next';

import { recordMetadata } from '@/lib/seo';
import { notFound } from 'next/navigation';

import { CustomPageView } from '@/components/views/CustomPageView';
import { customPageText, loadCustomPage } from '@/lib/custom-pages';
import { resolveTenant } from '@/lib/tenant';

/**
 * Custom pages (getPageBySlug): pages the school builds itself in the dashboard, at /page/<slug>.
 * Everything on them is school data, so this is not an editor page. An unknown slug returns a
 * real 404 with notFound().
 */
export async function generateMetadata({ params }: PageProps<'/page/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const page = await loadCustomPage(slug, await resolveTenant());
  if (!page) return {};
  return recordMetadata(`/page/${encodeURIComponent(slug)}`, {
    title: page.meta_title || page.title,
    description: page.meta_description || customPageText(page),
    keywords: page.keywords,
    image: page.featured_image,
  });
}

export default async function CustomPage({ params }: PageProps<'/page/[slug]'>) {
  const { slug } = await params;
  const page = await loadCustomPage(slug, await resolveTenant());
  if (!page) notFound();
  return <CustomPageView page={page} />;
}
