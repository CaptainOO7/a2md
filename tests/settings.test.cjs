const { test } = require('node:test'),
  assert = require('node:assert/strict');
const {
  fixture,
  preferences,
  initialView,
  inspectorDefault,
  startupView,
  workspaceText,
  emptyWorkspace,
  decodeBackup,
  encodeBackup,
  replaceWorkspace,
  clearAllowed,
  workGuard,
} = require('./settings-fixture.cjs');
const raw = () => JSON.parse(encodeBackup(fixture()));
test('defaults and migrated destination label, folder spelling and sidebar', () => {
  const p = preferences({
    destination: 'Research vault',
    folder: '/papers',
    sidebarChoice: { desktop: false },
  });
  assert.equal(p.folder, '/Papers/');
  assert.equal(p.destinationId, 'research');
  assert.equal(p.sidebarChoice.desktop, false);
  assert.equal(preferences().layout, 'split');
  assert.equal(preferences().wrapped, true);
  assert.equal(workspaceText(preferences(p)), workspaceText(p));
});
test('invalid values normalize and initial view retains explicit choices', () => {
  const p = preferences({
    density: 1,
    layout: 'grid',
    wrapped: 'false',
    folder: '../bad',
    sidebarChoice: { laptop: 'no' },
  });
  assert.equal(p.density, 'balanced');
  assert.equal(p.layout, 'split');
  assert.equal(p.wrapped, true);
  assert(!('laptop' in p.sidebarChoice));
  const before = initialView(p);
  p.layout = 'source';
  assert.equal(before.mode, 'split');
  assert.equal(initialView(p).mode, 'source');
  assert(inspectorDefault({ ...p, inspector: 'remember' }, true));
  assert(!inspectorDefault({ ...p, inspector: 'closed' }, true));
});
test('startup skips unavailable IDs and prioritizes interrupted conversions', () => {
  const w = fixture();
  w.prefs.lastDocId = w.library.deleted[0].id;
  assert.equal(startupView(w.prefs, w.docs, null).index, 0);
  assert.equal(startupView({ startup: 'new' }, [], null).stage, 'import');
  assert.equal(startupView({ startup: 'documents' }, w.docs, {}).stage, 'run');
});
test('detached backup retains decisions and deleted history, excludes transient handles and simulations', () => {
  const w = fixture();
  w.docs[0].url = 'blob:secret';
  w.runs[0].items[0].demoFailure = true;
  const text = encodeBackup(w);
  assert(!/blob:secret|failOnce|demoFailure/.test(text));
  const b = decodeBackup(text);
  assert.equal(workspaceText(b.workspace), workspaceText(w));
  w.docs[0].md = 'new';
  assert.notEqual(b.workspace.docs[0].md, 'new');
  assert(b.workspace.delivery.files.some((f) => f.docId === w.library.deleted[0].id));
});
test('empty export, restore and clear remain explicit and scoped', () => {
  const w = emptyWorkspace();
  const other = { key: 'preserved' };
  replaceWorkspace(
    fixture(),
    decodeBackup(encodeBackup(w)).workspace,
    2,
    2,
    (text) => (other.owned = text),
  );
  assert.equal(other.key, 'preserved');
  assert.equal(other.owned, workspaceText(w));
  assert(clearAllowed(true, 'CLEAR WORKSPACE'));
  assert(!clearAllowed(false, 'CLEAR WORKSPACE'));
  assert(!clearAllowed(true, 'CLEAR WORKSPACE '));
});
test('malformed and raw local state are rejected', () => {
  for (const text of ['{', workspaceText(fixture()), 'null'])
    assert.throws(() => decodeBackup(text));
});
for (const [name, change] of Object.entries({
  format: (b) => (b.format = 'other'),
  schema: (b) => (b.schemaVersion = 2),
  missing: (b) => delete b.workspace.delivery,
  type: (b) => (b.workspace.docs[0].md = []),
  duplicate: (b) => b.workspace.docs.push(b.workspace.docs[0]),
  association: (b) => (b.workspace.docs[0].collectionId = 'unknown'),
  tags: (b) => (b.workspace.docs[0].tagIds = ['unknown']),
  deleted: (b) => (b.workspace.library.deleted = []),
  lifecycle: (b) => (b.workspace.docs[0].lifecycle = 'pending'),
  approval: (b) => (b.workspace.docs[0].review.approval.revision = 99),
  open: (b) => (b.workspace.docs[0].findings[0].status = 'open'),
  unsafe: (b) => (b.workspace.docs[0].id = '" onclick="alert(1)'),
  runtime: (b) => (b.workspace.docs[0].url = 'data:text/html,bad'),
  nested: (b) => (b.workspace.prefs.sidebarChoice.constructor = {}),
  preference: (b) => (b.workspace.prefs.layout = 'grid'),
  attempt: (b) => (b.workspace.delivery.history[0].jobId = 'wrong'),
  copy: (b) => (b.workspace.delivery.files[0].md += 'x'),
  signature: (b) => (b.workspace.delivery.runs[0].jobs[0].snapshot.signature = '[]'),
  folder: (b) => (b.workspace.prefs.folder = '/Missing/'),
  destination: (b) => (b.workspace.delivery.runs[0].jobs[0].snapshot.destination = 'other'),
}))
  test('reject invalid backup · ' + name, () => {
    const b = raw();
    change(b);
    assert.throws(() => decodeBackup(JSON.stringify(b)));
  });
test('recover unfinished imports and deliveries without resuming work', () => {
  const b = raw(),
    w = b.workspace,
    r = w.runs[0],
    j = w.delivery.runs[0].jobs[0];
  r.items.push({
    ...r.items[0],
    id: 'pending',
    position: 55,
    status: 'queued',
    reviewId: null,
    percent: 0,
  });
  Object.assign(j, {
    status: 'conflict',
    attempt: j.attempt + 1,
    attemptId: 'incoming',
    remoteId: null,
  });
  const restored = decodeBackup(JSON.stringify(b)).workspace;
  assert.equal(restored.runs[0].items.at(-1).status, 'interrupted');
  assert.equal(restored.delivery.history[0].outcome, 'interrupted');
  assert(!workGuard(restored).blocked);
  assert.doesNotThrow(() => encodeBackup(restored));
});
test('stale and blocked replacement cannot write', () => {
  const w = fixture(),
    c = emptyWorkspace();
  let count = 0;
  assert.throws(() => replaceWorkspace(w, c, 2, 3, () => count++));
  for (const s of ['conflict', 'synchronizing', 'queued']) {
    w.delivery.runs[0].jobs[0].status = s;
    assert.throws(() => encodeBackup(w));
    assert.throws(() => replaceWorkspace(w, c, 3, 3, () => count++));
  }
  assert.equal(count, 0);
});
test('validation, serialization and storage failure leave live and durable records unchanged', () => {
  const w = fixture(),
    before = workspaceText(w);
  let durable = before;
  for (const cause of ['invalid', 'serialization', 'quota']) {
    const c = fixture();
    if (cause === 'invalid') c.docs[0].md = false;
    if (cause === 'serialization')
      Object.defineProperty(c, 'toJSON', {
        value: () => {
          throw Error('serialization');
        },
      });
    assert.throws(() =>
      replaceWorkspace(w, c, 1, 1, (raw) => {
        if (cause === 'quota') throw Error('quota');
        durable = raw;
      }),
    );
    assert.equal(workspaceText(w), before);
    assert.equal(durable, before);
  }
});
test('cancel disarms a prepared conversion failure and invalidates the old callback', () => {
  const { ConversionQueue, prepared } = require('./settings-fixture.cjs');
  const queue = new ConversionQueue(
    [],
    () => 'review',
    () => {},
  );
  const run = queue.start([prepared({ name: 'test.pdf', demoFailure: true })]);
  const old = queue.timer;
  queue.cancel(run);
  queue.retry(run);
  old();
  assert.equal(run.items[0].percent, 0);
  for (let n = 0; n < 25; n++) queue.timer();
  assert.equal(run.items[0].status, 'converted');
});
test('delivery arm is scoped, omitted from storage and consumed on cancel or failure', () => {
  const { DeliveryQueue, captureDelivery } = require('./settings-fixture.cjs');
  const { docs, delivery } = fixture();
  let tick;
  const q = new DeliveryQueue(delivery, () => {}, {
    setInterval(fn) {
      tick = fn;
    },
    clearInterval() {
      tick = null;
    },
  });
  const send = (folder) =>
    q.start(
      docs.slice(0, 2).map((d) => captureDelivery(d, 'workspace', folder, false)),
      null,
      docs[1].id,
    );
  const drain = () => {
    for (let i = 0; i < 60; i++) tick?.();
  };
  const first = send('/Projects/');
  assert(!first.jobs[0].failOnce && first.jobs[1].failOnce);
  assert(!workspaceText(delivery).includes('failOnce'));
  const old = tick;
  q.cancel(first);
  assert(!first.jobs[1].failOnce);
  const next = send('/Projects/');
  old();
  assert.equal(next.jobs[0].percent, 0);
  drain();
  assert.equal(next.jobs[0].status, 'succeeded');
  assert.equal(next.jobs[1].status, 'failed');
  q.retry(next, [next.jobs[1].id]);
  drain();
  assert.equal(next.jobs[1].status, 'succeeded');
});

test('conversion and delivery eligibility reconcile independently before any snapshot or write', () => {
  const w = fixture();
  const item = w.runs[0].items[0];
  const job = w.delivery.runs[0].jobs[0];
  const settled = [item.status, job.status];
  let snapshots = 0;
  let writes = 0;
  Object.defineProperty(w, 'toJSON', {
    value() {
      snapshots++;
      return { ...this };
    },
  });
  const checkBlocked = (conversions, uploads) => {
    const guard = workGuard(w);
    assert.equal(guard.conversions, conversions);
    assert.equal(guard.uploads, uploads);
    assert(guard.blocked);
    assert.throws(() => encodeBackup(w), /unfinished/);
    for (const candidate of [emptyWorkspace(), fixture()])
      assert.throws(() => replaceWorkspace(w, candidate, 1, 1, () => writes++), /unfinished/);
    assert.equal(writes, 0);
    assert.equal(snapshots, 0);
  };
  item.status = 'queued';
  checkBlocked(1, 0);
  item.status = 'processing';
  for (const state of ['queued', 'synchronizing', 'conflict']) {
    job.status = state;
    checkBlocked(1, 1);
  }
  item.status = settled[0];
  checkBlocked(0, 1);
  job.status = settled[1];
  assert(!workGuard(w).blocked);
  encodeBackup(w);
  assert.equal(snapshots, 1);
});
