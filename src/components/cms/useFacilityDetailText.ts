'use client';

import pageDefaults from '@/content/template-10-starter-facility-detail.json';
import { usePageText } from './usePageText';

export type FacilityDetailText = typeof pageDefaults;

/** The editable texts of the page "template-10-starter-facility-detail" (defaults + the school's saved values). */
export function useFacilityDetailText(): FacilityDetailText {
  return usePageText('template-10-starter-facility-detail', pageDefaults);
}
