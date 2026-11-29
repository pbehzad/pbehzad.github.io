import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  authenticate,
  ContentActionError,
  readContent,
  searchSchema,
  sections,
  type Section,
  slugSchema,
  updateContent,
  updateSchema,
} from '../content';

type Context = { params: Promise<{ section: string }> };

async function handle(request: NextRequest, context: Context, action: (section: Section) => Promise<unknown>) {
  try {
    authenticate(request);
    const { section } = await context.params;
    if (!Object.hasOwn(sections, section)) throw new ContentActionError(404, 'Unknown content section.');
    return NextResponse.json(await action(section as Section));
  } catch (error) {
    if (error instanceof ContentActionError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Content storage is temporarily unavailable.' }, { status: 503 });
  }
}

const readSchema = z.object({ slug: slugSchema.optional(), query: searchSchema.optional() });

export function GET(request: NextRequest, context: Context) {
  return handle(request, context, async (section) => {
    const params = request.nextUrl.searchParams;
    const parsed = readSchema.safeParse({
      slug: params.get('slug') ?? undefined,
      query: params.get('query') ?? undefined,
    });
    if (!parsed.success) throw new ContentActionError(400, 'Provide a valid slug or search query.');

    const { slug, query } = parsed.data;
    if ((slug && query) || (!sections[section].collection && (slug || query))) {
      throw new ContentActionError(400, 'Use either a slug or a query for a collection, and neither for a profile or contact page.');
    }
    return readContent(section, slug, query);
  });
}

export function PATCH(request: NextRequest, context: Context) {
  return handle(request, context, async (section) => {
    const body: unknown = await request.json().catch(() => {
      throw new ContentActionError(400, 'Send a valid JSON request body.');
    });
    const parsed = updateSchema(section).safeParse(body);
    if (!parsed.success) {
      const detail = parsed.error.issues.map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`).join('. ');
      throw new ContentActionError(400, detail);
    }
    return updateContent(section, parsed.data);
  });
}
