/**
 * Rule 1 (Tenant DB vs. Standalone Preview) in one place.
 *
 * - Real data present: use it.
 * - Empty, in Standalone Preview: use the demo data, so the design can be previewed.
 * - Empty, for a linked or live tenant: return an empty list. Never show demo data there.
 */
export function withDemoFallback<T>(real: T[] | null | undefined, demo: T[], isStandalone: boolean): T[] {
  if (Array.isArray(real) && real.length > 0) return real;
  return isStandalone ? demo : [];
}

/** The same rule for a single record (for example a notice detail). */
export function withDemoRecord<T>(real: T | null | undefined, demo: T | undefined, isStandalone: boolean): T | null {
  if (real) return real;
  return isStandalone && demo ? demo : null;
}

/** An SDK call that never throws: a network or server error counts as "no data". */
export function safely<T>(request: Promise<T>): Promise<T | null> {
  return request.catch(() => null);
}

/**
 * Calls the SDK for a real school, never in Standalone Preview: there is no school to ask (no
 * backend needed, no network errors in the terminal) and the loader shows demo data instead.
 * A network or server error counts as "no data" (safely). Use it in every loader:
 *
 *   const real = normalizeStaff(await fromStorio(ctx, () => storio.getStaff(ctx.tenantHost)));
 *   return withDemoFallback(real, DEFAULT_DEMO_DATA.staff, ctx.isStandalone);
 */
export function fromStorio<T>(ctx: { isStandalone: boolean }, call: () => Promise<T>): Promise<T | null> {
  if (ctx.isStandalone) return Promise.resolve(null);
  return safely(call());
}

/** Sorts records by their dashboard "order" field (records without one go first). */
export function byOrder<T extends { order?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
