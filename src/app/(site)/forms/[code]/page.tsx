import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { FormView } from '@/components/views/FormView';
import { loadForm } from '@/lib/forms';
import { recordMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/site/JsonLd';
import { recordSchemas } from '@/lib/schema';
import { resolveTenant } from '@/lib/tenant';

/**
 * One form (getForm). Not an editor page: its labels and fallback SEO come from the editor page
 * "template-0-starter-form-detail", edited at /forms/preview (src/lib/preview.ts).
 */
export async function generateMetadata({ params }: PageProps<'/forms/[code]'>): Promise<Metadata> {
  const { code } = await params;
  const form = await loadForm(code, await resolveTenant());
  if (!form) return {};
  return recordMetadata(
    `/forms/${encodeURIComponent(code)}`,
    { title: form.title, description: form.description, image: form.header_image_data?.file_url },
    'template-0-starter-form-detail',
  );
}

export default async function FormPage({ params }: PageProps<'/forms/[code]'>) {
  const { code } = await params;
  const form = await loadForm(code, await resolveTenant());
  if (!form) notFound(); // closed or unknown form: a real 404
  const schemas = await recordSchemas({ path: `/forms/${encodeURIComponent(code)}`, title: form.title }, { path: '/forms', pageKey: 'template-0-starter-forms' });
  return (
    <>
      <JsonLd data={schemas} />
      <FormView form={form} />
    </>
  );
}
