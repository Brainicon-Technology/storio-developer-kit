'use client';

import pageDefaults from '@/content/template-10-starter-activity-detail.json';
import { usePageText } from './usePageText';

export type ActivityDetailText = typeof pageDefaults;

/** The editable texts of the page "template-10-starter-activity-detail" (defaults + the school's saved values). */
export function useActivityDetailText(): ActivityDetailText {
  return usePageText('template-10-starter-activity-detail', pageDefaults);
}
