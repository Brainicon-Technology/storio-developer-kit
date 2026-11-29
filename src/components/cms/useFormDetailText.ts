'use client';

import pageDefaults from '@/content/template-10-starter-form-detail.json';
import { usePageText } from './usePageText';

export type FormDetailText = typeof pageDefaults;

/** The editable texts of the page "template-10-starter-form-detail" (defaults + the school's saved values). */
export function useFormDetailText(): FormDetailText {
  return usePageText('template-10-starter-form-detail', pageDefaults);
}
