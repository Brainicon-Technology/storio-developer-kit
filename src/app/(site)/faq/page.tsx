import type { Metadata } from 'next';

import { FaqView } from '@/components/views/FaqView';
import { loadFaqs } from '@/lib/faqs';
import { pageMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/site/JsonLd';
import { faqSchema } from '@/lib/schema';
import { resolveTenant } from '@/lib/tenant';

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata('template-0-starter-faq');
}

export default async function FaqPage() {
  const faqs = await loadFaqs(await resolveTenant());
  return (
    <>
      <JsonLd data={faqSchema(faqs)} />
      <FaqView faqs={faqs} />
    </>
  );
}
