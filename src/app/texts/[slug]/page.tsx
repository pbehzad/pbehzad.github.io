import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAllTexts,
  getProfile,
  getTextBySlug,
  requireContent,
  uniqueBySlug,
} from '@/services/contentService';
import { getTextHtml } from '@/lib/text-content-manager';
import { JsonLd } from '@/app/seo/JsonLd';
import { textStructuredData } from '@/app/seo/structuredData';
import { SiteShell } from '@/app/ui/SiteShell';
import { TextArticle } from '@/app/ui/TextArticle';
import { formattedTextToPlain } from '@/app/ui/inlineFormatting';

// Pre-rendered; refreshed by every content save and at least hourly. A slug
// added after the build renders on its first visit.
export const dynamic = 'force-static';
export const revalidate = 3600;

const getText = cache(async (slug: string) => requireContent(await getTextBySlug(slug)));

export async function generateStaticParams() {
  const texts = requireContent(await getAllTexts());
  return uniqueBySlug(texts).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const text = await getText(slug);
  if (!text || text.status !== 'published') return {};
  return {
    title: `${text.title} — Parham Behzad`,
    description:
      formattedTextToPlain(text.description) ??
      text.abstract ??
      `${text.title} (${text.year}) — ${text.type}`,
    alternates: { canonical: `/texts/${text.slug}` },
  };
}

export default async function TextPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [text, { data: profile }] = await Promise.all([getText(slug), getProfile()]);

  if (!text || text.status !== 'published') {
    notFound();
  }

  const contentHtml = text.content_file ? await getTextHtml(text.content_file) : null;

  return (
    <>
      <JsonLd data={textStructuredData(text, profile.name)} />
      <SiteShell brandName={profile.name}>
        <TextArticle text={text} contentHtml={contentHtml} />
      </SiteShell>
    </>
  );
}
