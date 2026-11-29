import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { cp, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

const root = process.cwd();
const require = createRequire(import.meta.url);

async function availablePort() {
  const listener = createServer();
  listener.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const { port } = listener.address();
  await new Promise((resolve) => listener.close(resolve));
  return port;
}

async function startTestSite(t) {
  const directory = await mkdtemp(join(tmpdir(), 'chatgpt-content-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await Promise.all([
    cp(join(root, '.next'), join(directory, '.next'), {
      recursive: true,
      filter: (path) => path !== join(root, '.next', 'cache'),
    }),
    cp(join(root, 'scripts/fixtures/content'), join(directory, 'content-data'), { recursive: true }),
    cp(join(root, 'package.json'), join(directory, 'package.json')),
    cp(join(root, 'next.config.ts'), join(directory, 'next.config.ts')),
    symlink(join(root, 'node_modules'), join(directory, 'node_modules')),
  ]);

  const eventsPath = join(directory, 'content-data/events.json');
  const events = JSON.parse(await readFile(eventsPath, 'utf8'));
  events[0].legacy_field = 'preserve this';
  events.push(...['first', 'second'].map((id) => ({ ...events[0], id, slug: 'duplicate' })));
  await writeFile(eventsPath, JSON.stringify(events));

  const port = await availablePort();
  const key = randomBytes(32).toString('hex');
  const child = spawn(process.execPath, [
    require.resolve('next/dist/bin/next'), 'start', '--hostname', '127.0.0.1', '--port', String(port),
  ], {
    cwd: directory,
    env: {
      ...process.env,
      CONTENT_STORAGE: 'local',
      CHATGPT_CONTENT_API_KEY: key,
      ADMIN_PASSWORD: randomBytes(32).toString('hex'),
      ADMIN_JWT_SECRET: randomBytes(32).toString('hex'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', (chunk) => { log += chunk; });
  child.stderr.on('data', (chunk) => { log += chunk; });
  t.after(async () => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const stopped = once(child, 'exit');
    child.kill();
    await stopped;
  });

  const base = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 100 && child.exitCode === null; attempt++) {
    const health = await fetch(`${base}/api/chatgpt/openapi`).catch(() => null);
    if (health?.ok) return { base, key, eventsPath };
    await delay(100);
  }
  assert.fail(`Test server did not serve the action schema. Run the production build first.\n${log}`);
}

test('GPT Actions read and edit content through the production Next server', { timeout: 60_000 }, async (t) => {
  const { base, key, eventsPath } = await startTestSite(t);
  const api = `${base}/api/chatgpt`;
  const authorization = { Authorization: `Bearer ${key}` };
  const read = (section, query = '') => fetch(`${api}/${section}${query}`, { headers: authorization });
  const patch = (section, body) => fetch(`${api}/${section}`, {
    method: 'PATCH',
    headers: { ...authorization, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  await t.test('OpenAPI registers read and confirmed write operations', async () => {
    const spec = await (await fetch(`${api}/openapi`)).json();
    assert.equal(spec.openapi, '3.1.0');
    assert.equal(spec.servers[0].url, 'https://www.parhambehzad.com');
    assert.equal(spec.components.securitySchemes.contentKey.scheme, 'bearer');
    for (const section of ['events', 'compositions', 'texts', 'profile', 'contact']) {
      const operations = spec.paths[`/api/chatgpt/${section}`];
      assert.ok(operations.get.operationId);
      assert.equal(operations.patch['x-openai-isConsequential'], true);
      const schema = operations.patch.requestBody.content['application/json'].schema;
      assert.ok(schema.required.includes('revision'));
      assert.ok(schema.required.includes('changes'));
      assert.equal(schema.properties.changes.additionalProperties, false);
    }
  });

  await t.test('authentication, search, and record selection', async () => {
    assert.equal((await fetch(`${api}/events`)).status, 401);
    const unauthorized = await fetch(`${api}/events`, { method: 'PATCH', headers: { Authorization: 'Bearer invalid' } });
    assert.equal(unauthorized.status, 401);
    assert.match(unauthorized.headers.get('Cache-Control'), /no-store/);
    assert.deepEqual((await (await read('events', '?query=fixture')).json()).items.map(({ slug }) => slug), [
      'fixture-event', 'duplicate', 'duplicate',
    ]);
    assert.equal((await read('events', '?slug=missing')).status, 404);
    assert.equal((await read('events', '?slug=duplicate')).status, 409);
    assert.equal((await read('profile', '?slug=unexpected')).status, 400);
  });

  await t.test('a scoped event edit preserves fields, refreshes the page, and rejects stale writes', async () => {
    const page = `${base}/events/fixture-event`;
    const exact = await read('events', '?slug=fixture-event');
    assert.equal(exact.status, 200);
    const { item, revision } = await exact.json();
    assert.equal(item.status, 'published');
    assert.ok((await (await fetch(page)).text()).includes(item.venue));

    const update = { slug: 'fixture-event', revision };
    assert.equal((await patch('events', { ...update, changes: { html_content: 'unsafe' } })).status, 400);
    assert.equal((await patch('events', { ...update, changes: { status: 'draft' } })).status, 400);
    assert.equal((await patch('events', { ...update, changes: { date: '2026-02-30' } })).status, 400);
    assert.equal((await patch('events', { ...update, changes: {} })).status, 400);

    const firstVenue = 'GPT Action Test Venue A';
    const secondVenue = 'GPT Action Test Venue B';
    const writes = await Promise.all([firstVenue, secondVenue].map((venue) => patch('events', {
      ...update, changes: { venue },
    })));
    assert.deepEqual(writes.map((response) => response.status).sort(), [200, 409]);
    const saved = await writes.find((response) => response.ok).json();
    assert.notEqual(saved.revision, revision);
    assert.deepEqual(saved.item, { ...item, venue: saved.item.venue });
    assert.ok([firstVenue, secondVenue].includes(saved.item.venue));
    const rendered = await fetch(page);
    assert.equal(rendered.status, 200);
    assert.ok((await rendered.text()).includes(saved.item.venue));
    const records = JSON.parse(await readFile(eventsPath, 'utf8'));
    assert.equal(records[0].legacy_field, 'preserve this');
    assert.notEqual(records[0].updated_at, records[1].updated_at);

    const noOp = await patch('events', { ...update, revision: saved.revision, changes: { venue: saved.item.venue } });
    assert.equal(noOp.status, 200);
    assert.equal((await noOp.json()).revision, saved.revision);
  });

  await t.test('compositions, text metadata, profile, and contact edits use the same contract', async () => {
    for (const [section, slug, field, value] of [
      ['compositions', 'fixture-composition', 'instruments', 'Flute and viola'],
      ['texts', 'fixture-text', 'description', 'An updated abstract'],
      ['profile', null, 'bio', 'A revised composer biography.'],
      ['contact', null, 'availability_status', 'Available for new projects.'],
    ]) {
      const exact = await read(section, slug ? `?slug=${slug}` : '');
      assert.equal(exact.status, 200);
      const { item, revision } = await exact.json();
      const response = await patch(section, { ...(slug && { slug }), revision, changes: { [field]: value } });
      assert.equal(response.status, 200);
      const saved = await response.json();
      assert.notEqual(saved.revision, revision);
      assert.deepEqual(saved.item, { ...item, [field]: value });
    }
  });
});
