const { test } = require('node:test');
const assert = require('node:assert/strict');
const origin = require('./origin.cjs');
const client = import('../web/v1/client.mjs');
const owner_id = '00000000-0000-4000-8000-000000000001';
const workspace_id = '00000000-0000-4000-8000-000000000002';
const identity = { owner_id, display_name: 'Test' };
const workspace = { workspace_id, owner_id };
const requestId = 'a'.repeat(32);
const proof = 'b'.repeat(64);
const reply = (data, status = 200, csrf = proof) =>
  Response.json(data, { status, headers: { 'X-Request-ID': requestId, 'X-CSRF-Token': csrf } });

test('CDP origin is constrained to loopback HTTP without paths or credentials', () => {
  assert.equal(origin(), 'http://127.0.0.1:8000/');
  assert.equal(origin('http://127.0.0.1:18081/'), 'http://127.0.0.1:18081/');
  for (const url of ['https://example.invalid', 'http://127.0.0.1:80', 'http://127.0.0.1:65536',
    'http://127.0.0.1:18081/other', 'http://127.0.0.1:18081@other', 'http://localhost:18081'])
    assert.throws(() => origin(url));
});

test('Shanghai presentation is independent of the browser timezone', async () => {
  const { shanghai } = await client;
  assert.equal(shanghai('2027-01-01T15:01:32.699536Z'), '23:01:32');
  assert.equal(shanghai('2027-01-01T16:00:00Z'), '00:00:00');
});

test('workspace identity and initialization IDs must agree', async () => {
  const { validateWorkspace } = await client;
  validateWorkspace(identity, workspace, workspace);
  assert.throws(() => validateWorkspace(identity, workspace, { ...workspace, owner_id: workspace_id }));
  assert.throws(() => validateWorkspace(identity, workspace, { ...workspace, workspace_id: owner_id }));
});

test('same-origin cookie, in-memory proof and empty workspace POST', async (t) => {
  const { Client } = await client;
  const api = new Client();
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push([url, init]);
    return url.endsWith('/me') ? reply(identity) : reply(workspace, 201);
  });
  await api.request('me');
  await api.request('workspace/initialize');
  const [path, init] = calls[1];
  assert.equal(path, '/api/v1/workspace/initialize');
  assert.equal(init.method, 'POST');
  assert.equal(init.credentials, 'same-origin');
  assert.equal(init.redirect, 'error');
  assert.equal(init.headers['X-CSRF-Token'], proof);
  assert.equal(init.body, undefined);
  assert.equal(init.signal.aborted, false);
  api.close();
  assert.equal(init.signal.aborted, true);
});

test('read retries once, mutations never retry, errors preserve safe correlation', async (t) => {
  const { Client } = await client;
  const api = new Client();
  const mock = t.mock.method(globalThis, 'fetch', async () =>
    reply({ code: 'service_unavailable', detail: 'sensitive' }, 503));
  const check = (e) => e.status === 503 && e.requestId === requestId &&
    e.code === 'service_unavailable' && !e.message.includes('sensitive');
  await assert.rejects(api.request('me'), check);
  await assert.rejects(api.request('workspace/initialize'), check);
  assert.equal(mock.mock.callCount(), 3);
});

test('obsolete responses are rejected even when transport ignores cancellation', async (t) => {
  const { Client } = await client;
  const api = new Client();
  let release;
  t.mock.method(globalThis, 'fetch', () => new Promise((resolve) => { release = resolve; }));
  const pending = api.request('me');
  api.close();
  release(reply(identity));
  await assert.rejects(pending, { name: 'AbortError' });
});

test('missing proof and malformed summaries fail closed', async (t) => {
  const { Client } = await client;
  const api = new Client();
  t.mock.method(globalThis, 'fetch', async () => reply(identity, 200, ''));
  await assert.rejects(api.request('me'));
  await assert.rejects(api.request('workspace'));
});
