import type { Schema } from '@/lib/schema';

/**
 * Renders structured data (schema.org JSON-LD) for search engines: one <script> per object.
 * A server component: the data is built on the server from school data (src/lib/schema.ts).
 *
 * The JSON is escaped ("<" becomes <), so a school's text can never close the <script> tag.
 */
export function JsonLd({ data }: { data: Schema | Schema[] | null | undefined }) {
  const items = (Array.isArray(data) ? data : [data]).filter((item): item is Schema => Boolean(item));
  return (
    <>
      {items.map((item, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, '\\u003c') }} />
      ))}
    </>
  );
}
