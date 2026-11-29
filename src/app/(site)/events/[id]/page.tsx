import { notFound } from 'next/navigation';
import type { Metadata } from 'next';

import { recordMetadata } from '@/lib/seo';

import { EventDetailView } from '@/components/views/EventDetailView';
import { htmlToText } from '@/components/site/RichText';
import { eventImage, eventPath, loadEvent } from '@/lib/events';
import { JsonLd } from '@/components/site/JsonLd';
import { eventSchema, recordSchemas } from '@/lib/schema';
import { resolveTenant } from '@/lib/tenant';

/** One event (collection "event"), by id. Metadata comes from the event itself. */
export async function generateMetadata({ params }: PageProps<'/events/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const event = await loadEvent(id, await resolveTenant());
  if (!event) return {};
  return recordMetadata(`/events/${encodeURIComponent(id)}`, { title: event.title, description: event.excerpt || htmlToText(event.content) });
}

export default async function EventDetailPage({ params }: PageProps<'/events/[id]'>) {
  const { id } = await params;
  const event = await loadEvent(id, await resolveTenant());
  if (!event) notFound(); // a real 404 (src/app/(site)/not-found.tsx)
  const path = eventPath(event);
  const schemas = await recordSchemas({ path, title: event.title }, { path: '/events', pageKey: 'template-0-starter-events' }, (base) =>
    eventSchema(base, path, event, eventImage(event) || undefined),
  );
  return (
    <>
      <JsonLd data={schemas} />
      <EventDetailView event={event} />
    </>
  );
}
