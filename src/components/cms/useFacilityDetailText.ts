'use client';

import pageDefaults from '@/content/template-0-starter-facility-detail.json';
import { usePageText } from './usePageText';

export type FacilityDetailText = typeof pageDefaults;

/** The editable texts of the page "template-0-starter-facility-detail" (defaults + the school's saved values). */
export function useFacilityDetailText(): FacilityDetailText {
  return usePageText('template-0-starter-facility-detail', pageDefaults);
}
