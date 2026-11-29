'use client';

import pageDefaults from '@/content/template-0-starter-facilities.json';
import { usePageText } from './usePageText';

export type FacilitiesText = typeof pageDefaults;

/** The editable texts of the page "template-0-starter-facilities" (defaults + the school's saved values). */
export function useFacilitiesText(): FacilitiesText {
  return usePageText('template-0-starter-facilities', pageDefaults);
}
