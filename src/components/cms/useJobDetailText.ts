'use client';

import pageDefaults from '@/content/template-0-starter-job-detail.json';
import { usePageText } from './usePageText';

export type JobDetailText = typeof pageDefaults;

/** The editable texts of the page "template-0-starter-job-detail" (defaults + the school's saved values). */
export function useJobDetailText(): JobDetailText {
  return usePageText('template-0-starter-job-detail', pageDefaults);
}
