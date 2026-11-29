import type { Metadata } from 'next';
import { getAllEvents, getProfile, requireContent } from '@/services/contentService';
import { SiteShell } from '../ui/SiteShell';
import { EventsIndex } from '../ui/EventsIndex';

// Pre-rendered; refreshed by every content save and at least hourly.
export const dynamic = 'force-static';
export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Events — Parham Behzad',
  description: 'Upcoming and past performances and events featuring music by Parham Behzad.',
  alternates: { canonical: '/events' },
};

export default async function EventsPage() {
  const [{ data: profile }, events] = await Promise.all([
    getProfile(),
    getAllEvents().then(requireContent),
  ]);

  return (
    <SiteShell brandName={profile.name}>
      <EventsIndex events={events} />
    </SiteShell>
  );
}
