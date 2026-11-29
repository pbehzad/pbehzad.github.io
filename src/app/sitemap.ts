import type { MetadataRoute } from 'next';
import {
  getAllCompositions,
  getAllEvents,
  getAllTexts,
  getContactInfo,
  getProfile,
  requireContent,
  uniqueBySlug,
} from '@/services/contentService';
import { SITE_URL } from './seo/site';

// Pre-rendered; refreshed by every content save and at least hourly.
export const dynamic = 'force-static';
export const revalidate = 3600;

/**
 * The newest `updated_at` among the items: when a page built from them last
 * changed. Search engines only use `lastModified` while it stays accurate, so
 * it comes from the content and never from the time the sitemap is read.
 */
function lastChanged(items: readonly { updated_at: string }[]): Date | undefined {
  const times = items.map((item) => Date.parse(item.updated_at)).filter(Number.isFinite);
  return times.length ? new Date(Math.max(...times)) : undefined;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Any failed read throws, so a failure can never produce a shorter sitemap
  // (see `requireContent`).
  const [compositions, events, texts, { data: profile }, { data: contact }] = await Promise.all([
    getAllCompositions().then(requireContent),
    getAllEvents().then(requireContent),
    getAllTexts().then(requireContent),
    getProfile(),
    getContactInfo(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    // The home page's content is its preview of events.
    { url: SITE_URL, lastModified: lastChanged(events), changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE_URL}/about`, lastModified: lastChanged([profile]), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE_URL}/compositions`, lastModified: lastChanged(compositions), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/events`, lastModified: lastChanged(events), changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE_URL}/texts`, lastModified: lastChanged(texts), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/contact`, lastModified: lastChanged([contact]), changeFrequency: 'yearly', priority: 0.5 },
  ];

  const compositionRoutes: MetadataRoute.Sitemap = uniqueBySlug(compositions).map((c) => ({
    url: `${SITE_URL}/compositions/${c.slug}`,
    lastModified: lastChanged([c]),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  const eventRoutes: MetadataRoute.Sitemap = uniqueBySlug(events).map((e) => ({
    url: `${SITE_URL}/events/${e.slug}`,
    lastModified: lastChanged([e]),
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  // Only texts with managed bodies have in-app detail pages.
  const textRoutes: MetadataRoute.Sitemap = uniqueBySlug(texts)
    .filter((t) => t.content_file || t.pdf_url)
    .map((t) => ({
      url: `${SITE_URL}/texts/${t.slug}`,
      lastModified: lastChanged([t]),
      changeFrequency: 'monthly',
      priority: 0.6,
    }));

  return [...staticRoutes, ...compositionRoutes, ...eventRoutes, ...textRoutes];
}
