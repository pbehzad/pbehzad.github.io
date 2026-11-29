import type { Metadata } from 'next';
import { getAllEvents, getProfile, requireContent } from '@/services/contentService';
import { JsonLd } from './seo/JsonLd';
import { websiteStructuredData } from './seo/structuredData';
import { HomeView } from './ui/HomeView';
import { SiteShell } from './ui/SiteShell';

// Pre-rendered; refreshed by every content save and at least hourly.
export const dynamic = 'force-static';
export const revalidate = 3600;

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default async function Home() {
  const [{ data: profile }, events] = await Promise.all([
    getProfile(),
    getAllEvents().then(requireContent),
  ]);

  return (
    <>
      <JsonLd data={websiteStructuredData(profile.name)} />
      <SiteShell brandName={profile.name} isHome>
        <HomeView name={profile.name} events={events} />
      </SiteShell>
    </>
  );
}
