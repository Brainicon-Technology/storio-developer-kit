'use client';

import pageDefaults from '@/content/template-10-starter-job-detail.json';
import { usePageText } from './usePageText';

export type JobDetailText = typeof pageDefaults;

/** The editable texts of the page "template-10-starter-job-detail" (defaults + the school's saved values). */
export function useJobDetailText(): JobDetailText {
  return usePageText('template-10-starter-job-detail', pageDefaults);
}
