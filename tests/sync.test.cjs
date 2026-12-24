const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const {
  DeliveryQueue,
  deliveryStore,
  captureDelivery,
  normalizeFolder,
  matchesCopy,
  initReview,
  editMarkdown,
  approveRevision,
} = vm.runInNewContext(
  ['conversion', 'review', 'sync']
    .map((n) => fs.readFileSync(__dirname + '/../web/' + n + '.js', 'utf8'))
    .join('\n') +
    ';({DeliveryQueue,deliveryStore,captureDelivery,normalizeFolder,matchesCopy,initReview,editMarkdown,approveRevision})',
  { crypto: require('node:crypto'), TextEncoder },
);
function rig() {
  const store = deliveryStore(null, []),
    clock = {
      callbacks: [],
      setInterval(cb) {
        this.callbacks.push(cb);
        return cb;
      },
      clearInterval() {},
    },
    queue = new DeliveryQueue(store, () => {}, clock);
  const doc = (id = 'a') => {
    const d = { id, output: id + '.md', md: '# ' + id };
    initReview(d);
    return d;
  };
  const snap = (d, dest = 'workspace', path = '/Notes/') => captureDelivery(d, dest, path, true);
  const finish = () => {
    const fn = clock.callbacks.at(-1);
    for (let i = 0; i < 20; i++) fn();
    return fn;
  };
  return { store, queue, doc, snap, finish };
}
test('normalize paths and require consent for the exact review state', () => {
  const { doc } = rig(),
    d = doc();
  assert.equal(normalizeFolder(' //a / b/ '), '/a/b/');
  for (const x of ['', '../notes', 'a/./c', 'a:b']) assert.equal(normalizeFolder(x), null);
  assert.throws(() => captureDelivery(d, 'personal', '/', false));
  approveRevision(d, 1);
  assert(captureDelivery(d, 'personal', '/', false).approved);
});
test('one active upload, immutable Markdown and revision despite edits and approval', () => {
  const { store, queue, doc, snap, finish } = rig(),
    a = doc(),
    s = snap(a),
    r = queue.start([s, snap(doc('b'))]);
  assert(Object.isFrozen(s));
  assert.equal(queue.start([s]), undefined);
  assert.equal(r.jobs[1].status, 'queued');
  approveRevision(a, 1);
  editMarkdown(a, 'new');
  const old = finish();
  old();
  assert.equal(store.history.length, 1);
  assert.equal(r.jobs[1].percent, 0);
  assert.equal(store.files[0].md, '# a');
  assert(!matchesCopy(store.files[0], a));
  assert.equal(store.files[0].review, 'Not reviewed');
  finish();
  assert(!queue.current);
  assert.equal(store.files.length, 2);
});
test('case-insensitive conflict pauses, keep both allocates suffixes across repeats', () => {
  const { store, queue, doc, snap, finish } = rig(),
    s = snap(doc());
  queue.start([s]);
  finish();
  for (const i of [2, 3]) {
    const r = queue.start([snap(doc('A'), 'workspace', '/NOTES/'), snap(doc('b'))]),
      [j, k] = r.jobs;
    assert.equal(j.status, 'conflict');
    assert.equal(k.status, 'queued');
    queue.decide(r, j, j.target, 'keep');
    queue.decide(r, j, j.target, 'keep');
    finish();
    assert.equal(store.files[0].filename, 'A-' + i + '.md');
    queue.cancel(r);
  }
  assert.equal(store.files.length, 3);
});
test('different folders and destinations coexist. Skip and replace are target-specific', () => {
  const { store, queue, doc, snap, finish } = rig(),
    a = doc();
  for (const s of [snap(a, 'personal'), snap(a, 'workspace', '/'), snap(a)]) {
    queue.start([s]);
    finish();
  }
  const original = store.files[0];
  editMarkdown(a, 'changed');
  for (const action of ['skip', 'replace']) {
    const r = queue.start([snap(a)]),
      j = r.jobs[0];
    queue.decide(r, j, 'wrong', action);
    assert.equal(j.status, 'conflict');
    queue.decide(r, j, j.target, action);
    if (action === 'replace') finish();
    else assert.equal(store.files[0], original);
  }
  assert.equal(store.files.length, 3);
  assert.equal(store.files[0].id, original.id);
  assert.equal(store.files[0].md, 'changed');
  assert.equal(store.files[1].md, '# a');
  assert.equal(store.history.length, 5);
});
test('changed remote version during replace needs a new decision', () => {
  const { store, queue, doc, snap, finish } = rig(),
    s = snap(doc());
  queue.start([s]);
  finish();
  const r = queue.start([s]),
    j = r.jobs[0];
  queue.decide(r, j, j.target, 'replace');
  store.files[0] = { ...store.files[0], version: 'another', md: 'other' };
  finish();
  assert.equal(j.status, 'conflict');
  assert.equal(store.files[0].md, 'other');
  assert.equal(store.history.length, 1);
});
test('cancel waiting, active and remaining without touching successful copies', () => {
  const { store, queue, doc, snap, finish } = rig(),
    r = queue.start(['a', 'b', 'c', 'd'].map((x) => snap(doc(x))));
  finish();
  queue.cancel(r, r.jobs[2].id);
  queue.cancel(r, r.jobs[1].id);
  assert.equal(r.jobs[3].status, 'synchronizing');
  queue.cancel(r);
  queue.cancel(r);
  assert.equal(store.files.length, 1);
  assert.equal(store.history.length, 4);
  assert(!queue.current);
});
test('failure keeps previous copy, retry rechecks conflict and appends one attempt', () => {
  const { store, queue, doc, snap, finish } = rig(),
    a = doc();
  queue.start([snap(a)]);
  finish();
  editMarkdown(a, 'second');
  const r = queue.start([snap(a)], null, a.id),
    j = r.jobs[0];
  queue.decide(r, j, j.target, 'replace');
  const stale = finish();
  assert.equal(store.files[0].md, '# a');
  assert.equal(j.status, 'failed');
  editMarkdown(a, 'third');
  queue.retry(r, [j.id]);
  assert.equal(j.status, 'conflict');
  queue.decide(r, j, j.target, 'replace');
  stale();
  finish();
  stale();
  assert.equal(store.files[0].md, 'second');
  assert.equal(store.history.length, 3);
  assert.equal(store.history[1].outcome, 'failed');
  assert.equal(new Set(store.history.map((h) => h.id)).size, 3);
});
test('reload interrupts active, waiting and paused jobs exactly once, retry is explicit', () => {
  for (const pause of [true, false]) {
    const { store, queue, doc, snap, finish } = rig(),
      s = snap(doc());
    if (pause) {
      queue.start([s]);
      finish();
    }
    queue.start([s, snap(doc('b'))]);
    const restored = deliveryStore(JSON.parse(JSON.stringify(store)), []),
      r = restored.runs[0];
    assert(r.jobs.every((j) => j.status === 'interrupted' && Object.isFrozen(j.snapshot)));
    const before = JSON.stringify(restored);
    deliveryStore(restored, []);
    assert.equal(JSON.stringify(restored), before);
    const next = new DeliveryQueue(restored, () => {}, queue.clock);
    assert(!next.current);
    next.retry(r, [r.jobs[1].id]);
    finish();
    assert.equal(restored.files[0].filename, 'b.md');
  }
});
test('legacy flag never creates a remote revision or attempt', () => {
  const docs = [{ synced: true, destination: 'old path', md: 'local edit' }],
    store = deliveryStore(null, docs);
  assert.equal(docs[0].legacySync.destination, 'old path');
  assert.equal(store.files.length + store.history.length, 0);
  const before = JSON.stringify(docs);
  deliveryStore(store, docs);
  assert.equal(JSON.stringify(docs), before);
});
