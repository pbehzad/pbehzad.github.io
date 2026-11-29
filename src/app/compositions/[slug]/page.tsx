import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAllCompositions, getCompositionBySlug } from '@/lib/content-manager';
import { getProfile, uniqueBySlug } from '@/services/contentService';
import { JsonLd } from '@/app/seo/JsonLd';
import { compositionStructuredData } from '@/app/seo/structuredData';
import { SiteShell } from '@/app/ui/SiteShell';
import { CompositionArticle } from '@/app/ui/CompositionArticle';
import { formattedTextToPlain } from '@/app/ui/inlineFormatting';

// Pre-rendered; refreshed by every content save and at least hourly. A slug
// added after the build renders on its first visit.
export const dynamic = 'force-static';
export const revalidate = 3600;

const getComposition = cache(getCompositionBySlug);

export async function generateStaticParams() {
  const compositions = await getAllCompositions();
  return uniqueBySlug(compositions).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const composition = await getComposition(slug);
  if (!composition || composition.status !== 'published') return {};
  return {
    title: `${composition.title} — Parham Behzad`,
    description:
      formattedTextToPlain(composition.description) ??
      `${composition.title} (${composition.year.substring(0, 4)}) — ${composition.instruments}`,
    alternates: { canonical: `/compositions/${composition.slug}` },
  };
}

export default async function CompositionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [composition, { data: profile }] = await Promise.all([getComposition(slug), getProfile()]);

  if (!composition || composition.status !== 'published') {
    notFound();
  }

  return (
    <>
      <JsonLd data={compositionStructuredData(composition, profile.name)} />
      <SiteShell brandName={profile.name}>
        <CompositionArticle composition={composition} />
      </SiteShell>
    </>
  );
}
