import type { Composition, Event, Profile, Text } from '@/data/types';
import { formattedTextToPlain } from '../ui/inlineFormatting';
import { SITE_URL } from './site';

const SCHEMA_CONTEXT = 'https://schema.org';

/**
 * One schema.org object. Properties left `undefined` are dropped by
 * `JSON.stringify`, so optional content does not appear.
 */
export type StructuredData = {
  '@context'?: typeof SCHEMA_CONTEXT;
  '@type': string;
  [property: string]: unknown;
};

/** One identifier for the site owner, so every page names the same person. */
const PERSON_ID = `${SITE_URL}/#person`;

function pageUrl(path: string) {
  return `${SITE_URL}${path}`;
}

function textOrUndefined(value: string | null | undefined) {
  return value?.trim() || undefined;
}

function personReference(name: string): StructuredData {
  return { '@type': 'Person', '@id': PERSON_ID, name };
}

/** Home: the site's name, which search results may show beside its URL. */
export function websiteStructuredData(name: string): StructuredData {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'WebSite',
    name,
    url: pageUrl('/'),
  };
}

/** About: the composer. */
export function personStructuredData(profile: Profile): StructuredData {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'Person',
    '@id': PERSON_ID,
    name: profile.name,
    url: pageUrl('/'),
    jobTitle: textOrUndefined(profile.title),
    description: textOrUndefined(profile.tagline),
  };
}

export function compositionStructuredData(
  composition: Composition,
  composerName: string,
): StructuredData {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'MusicComposition',
    name: composition.title,
    url: pageUrl(`/compositions/${composition.slug}`),
    composer: personReference(composerName),
    // `year` holds a full date such as 2025-06-01; the page states the year only.
    dateCreated: composition.year.match(/^\d{4}/)?.[0],
    description: formattedTextToPlain(composition.description),
  };
}

/** Name, start date, and a located place are what event results require. */
export function eventStructuredData(event: Event): StructuredData {
  const ensemble = textOrUndefined(event.ensemble);
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'MusicEvent',
    name: event.title,
    url: pageUrl(`/events/${event.slug}`),
    startDate: event.date.trim(),
    location: {
      '@type': 'Place',
      name: event.venue,
      address: {
        '@type': 'PostalAddress',
        addressLocality: event.city,
        addressCountry: textOrUndefined(event.country),
      },
    },
    performer: ensemble ? { '@type': 'PerformingGroup', name: ensemble } : undefined,
    description: formattedTextToPlain(event.description),
  };
}

export function textStructuredData(text: Text, authorName: string): StructuredData {
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': text.type === 'paper' ? 'ScholarlyArticle' : 'Article',
    headline: text.title,
    url: pageUrl(`/texts/${text.slug}`),
    author: personReference(authorName),
    datePublished: String(text.year),
    description: formattedTextToPlain(text.description) ?? textOrUndefined(text.abstract),
  };
}
