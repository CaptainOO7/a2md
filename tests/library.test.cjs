const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  vm = require('node:vm');
const {
  initializeLibrary,
  saveName,
  removeName,
  organize,
  changeLifecycle,
  queryDocuments,
  initReview,
  approveRevision,
  approvedNow,
  reviewBatch,
  usableDoc,
  DeliveryQueue,
  sourceState,
} = vm.runInNewContext(
  ['conversion', 'review', 'sync', 'library']
    .map((n) => fs.readFileSync(__dirname + '/../web/' + n + '.js', 'utf8'))
    .join('\n') +
    ';({initializeLibrary,saveName,removeName,organize,changeLifecycle,queryDocuments,initReview,approveRevision,approvedNow,reviewBatch,usableDoc,DeliveryQueue,sourceState})',
  { crypto: require('node:crypto'), TextEncoder },
);
function fixture() {
  const d = {
    id: 'one',
    name: 'Research.PDF',
    type: 'PDF',
    size: '8 KB',
    md: 'Deep learning 测试',
    output: 'paper.md',
    revision: 4,
  };
  initReview(d);
  approveRevision(d, 4);
  const docs = [d],
    lib = initializeLibrary(null, docs);
  return {
    d,
    docs,
    lib,
    transition: (a, r = [], s = []) => changeLifecycle(d, a, docs, lib, r, s),
  };
}
test('legacy defaults do not infer dates, membership or approval changes', () => {
  const { d, docs, lib } = fixture();
  assert.equal(d.lifecycle, 'active');
  assert.equal(d.collectionId, null);
  assert.equal(d.tagIds.length, 0);
  assert.equal(d.modifiedAt, null);
  assert.equal(d.createdAt, null);
  const before = JSON.stringify({ docs, lib });
  initializeLibrary(lib, docs);
  assert.equal(JSON.stringify({ docs, lib }), before);
  assert(approvedNow(d));
  d.collectionId = 'missing';
  d.tagIds = ['missing'];
  initializeLibrary(lib, docs);
  assert.equal(d.collectionId, null);
  assert.equal(d.tagIds.length, 0);
  assert.equal(initializeLibrary(null, []).collections.length, 0);
});
test('normalized collection names are unique, flat and removable without removing content', () => {
  const { d, docs, lib } = fixture();
  const c = saveName(lib.collections, ' Café ');
  assert.throws(() => saveName(lib.collections, 'CAFE\u0301'));
  assert.throws(() => saveName(lib.collections, '  '));
  organize(d, 'move', [c.id]);
  saveName(lib.collections, 'Projects', c.id);
  assert.equal(d.collectionId, c.id);
  const other = saveName(lib.collections, 'Other');
  organize(d, 'move', [other.id]);
  assert.equal(d.collectionId, other.id);
  removeName(lib, docs, 'collections', other.id);
  assert.equal(d.collectionId, null);
  assert.equal(docs[0], d);
  assert.equal(d.revision, 4);
  assert(approvedNow(d));
});
test('tags deduplicate, rename, detach individually and delete globally', () => {
  const { d, docs, lib } = fixture();
  const tags = ['AI', 'NLP'].map((x) => saveName(lib.tags, x).id);
  organize(d, 'add', [...tags, ...tags]);
  assert.equal(d.tagIds.length, 2);
  assert.throws(() => saveName(lib.tags, 'nlp', tags[0]));
  saveName(lib.tags, 'ML', tags[0]);
  assert.equal(d.tagIds[0], tags[0]);
  organize(d, 'remove', [tags[1]]);
  removeName(lib, docs, 'tags', tags[0]);
  assert.equal(d.tagIds.length, 0);
  assert(approvedNow(d));
});
test('AND search and combined filters use editable text and all tags', () => {
  const { d, docs, lib } = fixture();
  const tags = ['AI', 'Lab'].map((x) => saveName(lib.tags, x).id);
  organize(d, 'add', tags);
  organize(d, 'move', [saveName(lib.collections, 'Papers').id]);
  const q = {
    scope: 'active',
    sort: 'name',
    search: 'research paper.md AI papers 测试 learning',
    tags,
    source: 'Mock source',
    review: 'Approved',
    delivery: 'Synced',
    format: 'PDF',
    collection: d.collectionId,
  };
  const results = () => queryDocuments(lib, docs, q, () => 'Synced');
  assert(results().hits.has(d.id));
  organize(d, 'remove', [tags[1]]);
  assert.equal(results().rows.length, 0);
  q.tags = [];
  d.md = 'updated';
  assert.equal(results().rows.length, 0);
});
test('sorting is deterministic across ties with unknown dates last in both directions', () => {
  const { d, lib } = fixture();
  const rows = ['z', 'b', 'a'].map((id) => ({
    ...d,
    id,
    createdAt: id === 'z' ? null : '2026-01-01',
  }));
  for (const desc of [false, true]) {
    const sorted = queryDocuments(lib, rows, {
      tags: [],
      scope: 'active',
      sort: 'createdAt',
      desc,
    }).rows;
    assert.equal(sorted.map((x) => x.id).join(''), 'abz');
  }
});
test('archive, trash, prior-scope restoration and batch eligibility preserve approval', () => {
  const { d, docs, transition } = fixture(),
    run = { items: [{ status: 'converted', reviewId: d.id }] };
  assert(!transition('delete'));
  assert(transition('archive'));
  assert(usableDoc(d));
  assert(transition('trash'));
  assert.equal(reviewBatch(run, docs).results.length, 0);
  assert(transition('restore'));
  assert.equal(d.lifecycle, 'archived');
  assert(transition('restore'));
  assert.equal(d.lifecycle, 'active');
  assert(transition('trash'));
  assert(transition('restore'));
  assert.equal(d.lifecycle, 'active');
  assert.equal(reviewBatch(run, docs).approved, 1);
  assert.equal(d.revision, 4);
});
test('active, waiting and paused references prevent destructive operations but permit archive', () => {
  const { d, transition } = fixture();
  for (const status of ['queued', 'processing'])
    assert(!transition('trash', [{ items: [{ status, reviewId: d.id }] }]));
  for (const status of ['queued', 'synchronizing', 'conflict'])
    assert(!transition('trash', [], [{ jobs: [{ status, snapshot: { docId: d.id } }] }]));
  assert(
    transition('archive', [], [{ jobs: [{ status: 'synchronizing', snapshot: { docId: d.id } }] }]),
  );
  assert(transition('trash'));
  assert(
    !transition('delete', [], [{ jobs: [{ status: 'conflict', snapshot: { docId: d.id } }] }]),
  );
});
test('deletion leaves names only, preserves remote and attempts, prevents retry or resurrection', () => {
  const { d, transition, lib, docs } = fixture(),
    snapshot = { docId: d.id, md: d.md };
  const r = { jobs: ['failed', 'interrupted'].map((status) => ({ id: status, status, snapshot })) },
    store = { runs: [r], files: [snapshot], history: [{ docId: d.id }] };
  const q = new DeliveryQueue(
    store,
    () => {},
    null,
    (id) => usableDoc(docs.find((x) => x.id === id)),
  );
  const before = JSON.stringify(store);
  transition('trash');
  q.retry(r, ['failed']);
  assert(transition('delete', [], store.runs));
  q.retry(r, ['interrupted']);
  assert(!q.start([snapshot]));
  assert.equal(JSON.stringify(store), before);
  assert.equal(docs.length, 0);
  assert.equal(lib.deleted[0].id, d.id);
  assert.equal(lib.deleted[0].output, d.output);
  assert(!JSON.stringify(lib.deleted).includes(d.md));
  initializeLibrary(lib, docs);
  assert.equal(docs.length, 0);
});
test('source availability is independent of library scope', () => {
  const { d, transition } = fixture();
  assert.equal(sourceState(d), 'Mock source');
  d.imported = true;
  assert.equal(sourceState(d), 'Original unavailable');
  d.url = 'blob:local';
  transition('archive');
  assert.equal(sourceState(d), 'Available locally');
});
