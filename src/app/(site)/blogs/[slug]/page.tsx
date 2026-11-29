import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { recordMetadata } from '@/lib/seo';

import { BlogDetailView } from '@/components/views/BlogDetailView';
import { htmlToText } from '@/components/site/RichText';
import { loadBlog } from '@/lib/blogs';
import { JsonLd } from '@/components/site/JsonLd';
import { articleSchema, recordSchemas } from '@/lib/schema';
import { resolveTenant } from '@/lib/tenant';

/** One blog post (collection "blog"). Metadata comes from the post itself. */
export async function generateMetadata({ params }: PageProps<'/blogs/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const post = await loadBlog(slug, await resolveTenant());
  if (!post) return {};
  return recordMetadata(`/blogs/${encodeURIComponent(slug)}`, {
    title: post.title,
    description: post.summary || htmlToText(post.content),
    image: post.featured_image_url,
  });
}

export default async function BlogDetailPage({ params }: PageProps<'/blogs/[slug]'>) {
  const { slug } = await params;
  const post = await loadBlog(slug, await resolveTenant());
  if (!post) notFound(); // a real 404 (src/app/(site)/not-found.tsx)
  const path = `/blogs/${encodeURIComponent(slug)}`;
  const schemas = await recordSchemas({ path, title: post.title }, { path: '/blogs', pageKey: 'template-0-starter-blogs' }, (base) =>
    articleSchema(base, path, { title: post.title, html: post.content, summary: post.summary, image: post.featured_image_url, published: post.published_at }, 'BlogPosting'),
  );
  return (
    <>
      <JsonLd data={schemas} />
      <BlogDetailView post={post} />
    </>
  );
}
