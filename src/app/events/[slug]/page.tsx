import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAllEvents,
  getEventBySlug,
  getProfile,
  requireContent,
  uniqueBySlug,
} from '@/services/contentService';
import { JsonLd } from '@/app/seo/JsonLd';
import { eventStructuredData } from '@/app/seo/structuredData';
import { SiteShell } from '@/app/ui/SiteShell';
import { EventArticle } from '@/app/ui/EventArticle';
import { formattedTextToPlain } from '@/app/ui/inlineFormatting';

// Pre-rendered; refreshed by every content save and at least hourly. A slug
// added after the build renders on its first visit.
export const dynamic = 'force-static';
export const revalidate = 3600;

const getEvent = cache(async (slug: string) => requireContent(await getEventBySlug(slug)));

export async function generateStaticParams() {
  const events = requireContent(await getAllEvents());
  return uniqueBySlug(events).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event || event.status !== 'published') return {};
  return {
    title: `${event.title} — Parham Behzad`,
    description:
      formattedTextToPlain(event.description) ??
      `${event.date} — ${[event.venue, event.city].filter(Boolean).join(', ')}`,
    alternates: { canonical: `/events/${event.slug}` },
  };
}

export default async function EventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [event, { data: profile }] = await Promise.all([getEvent(slug), getProfile()]);

  if (!event || event.status !== 'published') {
    notFound();
  }

  return (
    <>
      <JsonLd data={eventStructuredData(event)} />
      <SiteShell brandName={profile.name}>
        <EventArticle event={event} />
      </SiteShell>
    </>
  );
}
