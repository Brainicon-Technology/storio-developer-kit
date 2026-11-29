import type { Metadata } from 'next';

import { FormView } from '@/components/views/FormView';
import { loadForm, loadForms } from '@/lib/forms';
import { editorPreviewOnly, previewMetadata } from '@/lib/preview';
import { resolveTenant } from '@/lib/tenant';

/**
 * Editor page "template-10-starter-form-detail": the form detail layout with the school's first form, so the
 * admin can edit its labels in the Storio editor (see src/lib/preview.ts). Visitors are sent to /forms.
 */
export async function generateMetadata(): Promise<Metadata> {
  return previewMetadata('template-10-starter-form-detail');
}

export default async function FormPreviewPage({ searchParams }: PageProps<'/forms/preview'>) {
  await editorPreviewOnly('/forms/preview', '/forms', await searchParams);
  const ctx = await resolveTenant();
  const first = (await loadForms(ctx))[0];
  const form = first ? await loadForm(first.code, ctx) : null; // the detail call returns the elements
  return <FormView form={form} />;
}
