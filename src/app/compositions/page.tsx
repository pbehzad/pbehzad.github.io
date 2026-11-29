import type { Metadata } from 'next';
import { getAllCompositions, getProfile, requireContent } from '@/services/contentService';
import { SiteShell } from '../ui/SiteShell';
import { WorksIndex } from '../ui/WorksIndex';

// Pre-rendered; refreshed by every content save and at least hourly.
export const dynamic = 'force-static';
export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Compositions — Parham Behzad',
  description: 'Works and compositions by Parham Behzad — composer exploring emergent musical systems, ecological sound practices, and participatory performance.',
  alternates: { canonical: '/compositions' },
};

export default async function CompositionsPage() {
  const [{ data: profile }, compositions] = await Promise.all([
    getProfile(),
    getAllCompositions().then(requireContent),
  ]);

  return (
    <SiteShell brandName={profile.name}>
      <WorksIndex compositions={compositions} />
    </SiteShell>
  );
}
