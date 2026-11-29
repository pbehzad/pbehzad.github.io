import type { Metadata } from 'next';
import { getProfile } from '@/services/contentService';
import { getPublicMediaUrl } from '@/lib/media-storage';
import { JsonLd } from '../seo/JsonLd';
import { personStructuredData } from '../seo/structuredData';
import { SiteShell } from '../ui/SiteShell';
import { AboutView } from '../ui/AboutView';

// Pre-rendered; refreshed by every content save and at least hourly.
export const dynamic = 'force-static';
export const revalidate = 3600;

const FALLBACK_DESCRIPTION =
  'Parham Behzad is a composer exploring emergent musical systems, ecological sound practices, and participatory performance.';

export async function generateMetadata(): Promise<Metadata> {
  const metadata: Metadata = {
    title: 'About — Parham Behzad',
    alternates: { canonical: '/about' },
  };
  try {
    const { data: profile } = await getProfile();
    const bio = profile?.bio ?? '';
    const snippet = bio.slice(0, 160).replace(/\n/g, ' ').trim();
    return { ...metadata, description: snippet || FALLBACK_DESCRIPTION };
  } catch {
    return { ...metadata, description: FALLBACK_DESCRIPTION };
  }
}

export default async function AboutPage() {
  const { data: profile } = await getProfile();

  const sections = (profile.about_sections ?? [])
    .filter((section) => section.visible)
    .map((section) => ({
      ...section,
      link_url: section.link_url ? getPublicMediaUrl(section.link_url) : section.link_url,
    }));

  return (
    <>
      <JsonLd data={personStructuredData(profile)} />
      <SiteShell brandName={profile.name}>
        <AboutView profile={profile} sections={sections} />
      </SiteShell>
    </>
  );
}
