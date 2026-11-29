import type { Metadata } from 'next';
import { getAllTexts, getProfile, requireContent } from '@/services/contentService';
import { SiteShell } from '../ui/SiteShell';
import { TextsIndex } from '../ui/TextsIndex';

// Pre-rendered; refreshed by every content save and at least hourly.
export const dynamic = 'force-static';
export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Texts — Parham Behzad',
  description: 'Texts and essays by Parham Behzad on music, aesthetics, notation, and composition.',
  alternates: { canonical: '/texts' },
};

export default async function TextsPage() {
  const [{ data: profile }, texts] = await Promise.all([
    getProfile(),
    getAllTexts().then(requireContent),
  ]);

  return (
    <SiteShell brandName={profile.name}>
      <TextsIndex texts={texts} />
    </SiteShell>
  );
}
