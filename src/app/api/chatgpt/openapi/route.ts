import { z } from 'zod';
import { SITE_URL } from '@/app/seo/site';
import { searchSchema, sections, type Section, slugSchema, updateSchema } from '../content';

function jsonSchema(schema: z.ZodType) {
  const result = z.toJSONSchema(schema, { io: 'input' });
  delete result.$schema;
  return result;
}

const statusSchema = z.enum(['draft', 'published']);
const summarySchema = z.object({
  slug: slugSchema,
  status: statusSchema,
  title: z.string(),
  date: z.string().optional(),
  city: z.string().optional(),
  venue: z.string().optional(),
  year: z.union([z.string(), z.number()]).optional(),
});

function response(section: Section, forWrite = false) {
  const { changes, collection } = sections[section];
  const fields = collection ? { slug: slugSchema, status: statusSchema } : {};
  const result = z.object({ item: z.object({ ...changes.shape, ...fields }), revision: z.string() });
  const schema = collection && !forWrite
    ? z.union([result, z.object({ items: z.array(summarySchema), total: z.number().int() })])
    : result;
  return {
    description: forWrite ? 'Saved editable record and its revision.' : 'Editable record and revision, or matching items for a search.',
    content: { 'application/json': { schema: jsonSchema(schema) } },
  };
}

export function GET() {
  const paths = Object.entries(sections).map(([key, { name, collection }]) => [
    `/api/chatgpt/${key}`,
    {
      get: {
        operationId: `read${name}`,
        summary: collection ? `Find or read ${name.toLowerCase()}` : `Read the ${name.toLowerCase()}`,
        description: collection
          ? 'Search by query or read one record by its exact slug. Read the exact record to obtain a revision before editing.'
          : 'Read the current editable fields and revision before editing.',
        ...(collection && {
          parameters: [
            { name: 'slug', in: 'query', description: 'Exact item slug.', schema: jsonSchema(slugSchema) },
            { name: 'query', in: 'query', description: 'Search words such as a title, city, or year.', schema: jsonSchema(searchSchema) },
          ],
        }),
        responses: {
          '200': response(key as Section),
          '401': { description: 'Content API authentication required.' },
          '404': { description: 'Item not found.' },
          '409': { description: 'More than one record has that slug.' },
        },
      },
      patch: {
        operationId: `update${name}`,
        summary: `Update ${collection ? 'one item in ' : 'the '}${name.toLowerCase()}`,
        description: 'Use the revision from the latest exact read. Send only the changed fields. Show the proposed edit and get the owner’s confirmation before saving.',
        'x-openai-isConsequential': true,
        requestBody: {
          required: true,
          content: { 'application/json': { schema: jsonSchema(updateSchema(key as Section)) } },
        },
        responses: {
          '200': response(key as Section, true),
          '400': { description: 'The request contains invalid or unsupported fields.' },
          '401': { description: 'Content API authentication required.' },
          '404': { description: 'Item not found.' },
          '409': { description: 'The revision is stale or the item slug is ambiguous. Read again before proposing any new write.' },
        },
      },
    },
  ]);

  return Response.json({
    openapi: '3.1.0',
    info: {
      title: 'Parham Behzad Content Editor',
      version: '1.0.0',
      description: 'Read and edit portfolio content using an owner-only credential.',
    },
    servers: [{ url: SITE_URL }],
    security: [{ contentKey: [] }],
    components: { securitySchemes: { contentKey: { type: 'http', scheme: 'bearer' } } },
    paths: Object.fromEntries(paths),
  });
}
