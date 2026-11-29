import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { recordMetadata } from '@/lib/seo';

import { BlogDetailView } from '@/components/views/BlogDetailView';
import { htmlToText } from '@/components/site/RichText';
import { loadBlog } from '@/lib/blogs';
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
  return <BlogDetailView post={post} />;
}
