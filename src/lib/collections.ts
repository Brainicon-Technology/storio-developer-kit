import { cache } from 'react';
import { storio, type StorioCollectionItem } from '@storio/template-sdk';

import { DEFAULT_DEMO_DATA } from '@/data/defaultDemoData';
import { byOrder, fromStorio, withDemoFallback, withDemoRecord } from './data';
import { mediaUrl } from './normalize';
import type { TenantContext } from './tenant';

/**
 * ============================================================================
 * Custom collections (dashboard: Collections)
 * ============================================================================
 * A school can create its own record types in the dashboard: "Facilities", "Clubs", "Alumni"...
 * Each collection has a slug and a list of fields (text, number, date, boolean, image, file,
 * richtext, relation). The SDK returns every item as { id, data, order, ... }, where "data" holds
 * the school's fields as plain JSON:
 *
 *   storio.getCollection<T>(slug, { page, pageSize, sortBy, expand, tenantHost })
 *     ->  StorioCollectionResponse<T> | null   ({ count, next, previous, results, schema_version })
 *   storio.getCollectionItem<T>(slug, itemId, { expand, tenantHost })
 *     ->  StorioCollectionItem<T> | null       (itemId is a UUID)
 *
 * The SDK can't know a collection's fields, so <T> is only a promise: TypeScript trusts it, the API
 * doesn't. Keep T as Record<string, unknown> in the call, then check each item at runtime with a
 * guard (isFacilityData) and drop items that don't fit. A school that named a field differently, or
 * has no such collection (the API answers 404 -> null), simply shows an empty page, never a crash.
 *
 * This template expects a collection with the slug "facilities" and the fields below. Tell schools
 * to create it (Collections > New collection) with exactly these field keys. Use this file as the
 * pattern for any other collection: a data type, a guard, a list loader and an item loader.
 *
 * Collection items are school data: they show without a pencil, and the dashboard editor can't edit
 * them in place yet (only notice, blog and event records). The page's own words are page content.
 * ============================================================================
 */

/** Slug of the collection this template reads. */
export const FACILITIES = 'facilities';

/** The fields of one "facilities" item (the collection's field keys). */
export interface FacilityData {
  name: string; // text, required
  summary?: string | null; // text: one line for the card
  description?: string | null; // richtext (HTML, already sanitised by Storio)
  image?: string | null; // image: a URL or a relative /media/ path
  capacity?: number | null; // number: seats, students...
}

export type Facility = StorioCollectionItem<FacilityData>;

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value : null);

/** Runtime check: is this item's data a facility? Returns it cleaned (absolute image URL), or null. */
function toFacility(item: StorioCollectionItem<Record<string, unknown>> | null): Facility | null {
  const data = item?.data;
  const name = text(data?.name);
  if (!item || !data || !name) return null;
  return {
    ...item,
    data: {
      name,
      summary: text(data.summary),
      description: text(data.description),
      image: mediaUrl(data.image) ?? null,
      capacity: typeof data.capacity === 'number' ? data.capacity : null,
    },
  };
}

/** The school's facilities, in the dashboard's order. Unpublished items never come from the public API. */
export async function loadFacilities(ctx: TenantContext): Promise<Facility[]> {
  const response = await fromStorio(ctx, () => storio.getCollection<Record<string, unknown>>(FACILITIES, { pageSize: 100, tenantHost: ctx.tenantHost }));
  const real = response?.results.map(toFacility).filter((item): item is Facility => item !== null) ?? null;
  return byOrder(withDemoFallback(real, DEFAULT_DEMO_DATA.facilities, ctx.isStandalone));
}

/** One facility by its id (a UUID). */
export const loadFacility = cache(async function loadFacility(id: string, ctx: TenantContext): Promise<Facility | null> {
  const real = toFacility(await fromStorio(ctx, () => storio.getCollectionItem<Record<string, unknown>>(FACILITIES, id, { tenantHost: ctx.tenantHost })));
  return withDemoRecord(real, DEFAULT_DEMO_DATA.facilities.find((item) => item.id === id), ctx.isStandalone);
});

export const facilityPath = (item: Facility) => `/facilities/${encodeURIComponent(item.id)}`;
