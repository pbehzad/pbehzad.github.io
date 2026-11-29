import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import {
  compositionSchema,
  compositionsArraySchema,
  contactSchema,
  eventSchema,
  eventsArraySchema,
  profileSchema,
  textSchema,
  textsArraySchema,
} from '@/data/schemas';
import { getStorageAdapter } from '@/lib/storage-adapter';

const webUrl = z.url({ protocol: /^https?$/ }).nullable().optional();

export const sections = {
  events: {
    name: 'Events',
    collection: true,
    schema: eventsArraySchema,
    changes: eventSchema.pick({
      title: true, venue: true, city: true, country: true, role: true,
      program: true, ensemble: true, description: true,
    }).extend({ date: z.iso.date(), url: webUrl }).partial().strict(),
  },
  compositions: {
    name: 'Compositions',
    collection: true,
    schema: compositionsArraySchema,
    changes: compositionSchema.pick({
      title: true, year: true, instruments: true, duration: true, description: true,
    }).partial().strict(),
  },
  texts: {
    name: 'Texts',
    collection: true,
    schema: textsArraySchema,
    changes: textSchema.pick({
      title: true, year: true, type: true, description: true, abstract: true, published_in: true,
    }).extend({ external_url: webUrl }).partial().strict(),
  },
  profile: {
    name: 'Profile',
    collection: false,
    schema: profileSchema,
    changes: profileSchema.pick({ name: true, bio: true }).extend({
      title: z.string(),
      subtitle: z.string(),
      tagline: z.string(),
      specializations: z.array(z.string()),
    }).partial().strict(),
  },
  contact: {
    name: 'Contact',
    collection: false,
    schema: contactSchema,
    changes: contactSchema.omit({ updated_at: true }).partial().strict(),
  },
};

export type Section = keyof typeof sections;
type ContentRecord = Record<string, unknown>;

export const slugSchema = z.string().min(1).max(200);
export const searchSchema = z.string().trim().min(1).max(200);

export function updateSchema(section: Section) {
  const { collection, changes } = sections[section];
  const fields = {
    revision: z.string().regex(/^[a-f0-9]{64}$/).describe('The revision returned by the latest read.'),
    changes: changes.refine((value) => Object.keys(value).length > 0, 'At least one field is required'),
  };
  return collection ? z.strictObject({ ...fields, slug: slugSchema }) : z.strictObject(fields);
}

export class ContentActionError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function sha256(value: string) {
  return createHash('sha256').update(value).digest();
}

export function authenticate(request: Request) {
  const expected = process.env.CHATGPT_CONTENT_API_KEY;
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!expected || expected.length < 32 || !token || !timingSafeEqual(sha256(token), sha256(expected))) {
    throw new ContentActionError(401, 'Valid content API credentials are required.');
  }
}

async function readRecords(section: Section) {
  const definition = sections[section];
  const storage = getStorageAdapter();
  const filename = `${section}.json`;
  const file = await storage.readFile(filename);
  if (!file) throw new ContentActionError(503, 'Content is temporarily unavailable.');

  // Validate the existing file while retaining fields outside the editing API.
  const document: unknown = JSON.parse(file.content);
  definition.schema.parse(document);
  const records = (definition.collection ? document : [document]) as ContentRecord[];
  const revision = sha256(file.content).toString('hex');
  return { storage, filename, sha: file.sha, records, revision };
}

function findRecord(records: ContentRecord[], slug?: string) {
  if (slug === undefined) return records[0];
  const matches = records.filter((record) => record.slug === slug);
  if (matches.length === 0) throw new ContentActionError(404, 'No item has that slug.');
  if (matches.length > 1) throw new ContentActionError(409, 'Multiple items have that slug. Resolve the duplicate in the content repository first.');
  return matches[0];
}

function editableRecord(section: Section, record: ContentRecord) {
  const fields = Object.keys(sections[section].changes.shape);
  return {
    ...(sections[section].collection && { slug: record.slug, status: record.status ?? 'published' }),
    ...Object.fromEntries(fields.filter((field) => Object.hasOwn(record, field)).map((field) => [field, record[field]])),
  };
}

export async function readContent(section: Section, slug?: string, query?: string) {
  const { records, revision } = await readRecords(section);
  if (!sections[section].collection || slug !== undefined) {
    return { item: editableRecord(section, findRecord(records, slug)), revision };
  }

  const words = query?.toLowerCase().split(/\s+/) ?? [];
  const matches = records.map(({ slug, title, date, venue, city, year, status }) => ({
    slug, title, date, venue, city, year, status: status ?? 'published',
  })).filter((item) => {
    const searchable = Object.values(item).join(' ').toLowerCase();
    return words.every((word) => searchable.includes(word));
  });
  return { items: matches.slice(0, 20), total: matches.length };
}

const pendingUpdates = new Map<Section, Promise<unknown>>();

type ContentUpdate = { slug?: string; revision: string; changes: Record<string, unknown> };

export async function updateContent(section: Section, update: ContentUpdate) {
  // Queue writes in this process. The storage SHA also protects production
  // writes from changes made by another instance or directly in GitHub.
  const previous = pendingUpdates.get(section) ?? Promise.resolve();
  const pending = previous.catch(() => undefined).then(async () => {
    const snapshot = await readRecords(section);
    const conflict = new ContentActionError(409, 'Content changed since it was read. Read it again before updating.');
    if (snapshot.revision !== update.revision) throw conflict;

    const target = findRecord(snapshot.records, update.slug);
    const changes = Object.fromEntries(Object.entries(update.changes).filter(([key, value]) => (
      JSON.stringify(target[key]) !== JSON.stringify(value)
    )));
    if (!Object.keys(changes).length) return { item: editableRecord(section, target), revision: snapshot.revision };

    Object.assign(target, changes, { updated_at: new Date().toISOString() });
    const document = sections[section].collection ? snapshot.records : target;
    sections[section].schema.parse(document);
    const content = JSON.stringify(document, null, 2);
    try {
      await snapshot.storage.writeFile(snapshot.filename, content, snapshot.sha);
    } catch (error) {
      const latest = await readRecords(section);
      if (latest.revision !== snapshot.revision) throw conflict;
      throw error;
    }
    return { item: editableRecord(section, target), revision: sha256(content).toString('hex') };
  });
  pendingUpdates.set(section, pending);
  try {
    return await pending;
  } finally {
    if (pendingUpdates.get(section) === pending) pendingUpdates.delete(section);
  }
}
