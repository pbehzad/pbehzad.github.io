import type { Metadata } from 'next';
import { getContactInfo, getProfile } from '@/services/contentService';
import { SiteShell } from '../ui/SiteShell';
import { ContactView } from '../ui/ContactView';

// Pre-rendered; refreshed by every content save and at least hourly.
export const dynamic = 'force-static';
export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Contact — Parham Behzad',
  description: 'Get in touch with composer Parham Behzad.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  // Both throw when their file is missing or invalid; a failed read must not
  // be cached as an empty page (see `requireContent`).
  const [{ data: profile }, { data: contact }] = await Promise.all([
    getProfile(),
    getContactInfo(),
  ]);

  return (
    <SiteShell brandName={profile.name}>
      <ContactView contact={contact} />
    </SiteShell>
  );
}
