const test = require('node:test'),
  a = require('node:assert/strict'),
  x = require('./settings-fixture.cjs');
test('Finding counts follow reviewer decisions and edits', () => {
  const {
    docs: [d, m],
  } = x.fixture();
  a.equal(x.findingCounts(m), null);
  a.equal(x.findingCounts(d).resolved, 2);
  a.equal(x.findingCounts(d).dismissed, 1);
  x.decideFinding(d, d.findings[0], 'open');
  x.editMarkdown(d, d.md + '!');
  const c = x.findingCounts(d);
  a.equal(c.open, 1);
  a.equal(c['needs-recheck'], 2);
  a.equal(c.attention, 3);
});
test('Continuation skips missing, Trash and approved revisions then wraps to invalidated approval', () => {
  const {
      docs,
      runs: [r],
    } = x.fixture(),
    next = () => x.continuation(r, docs, docs[0]);
  a.equal(next().eligible, 15);
  a.equal(next().next.lifecycle, 'archived');
  for (const d of docs) x.approveRevision(d, d.revision);
  a.equal(next().next, undefined);
  x.editMarkdown(docs[1], 'new');
  a.equal(next().next, docs[1]);
});
test('Activity retains independent queued and uploading counts and prioritizes storage failure', () => {
  const run = {
    jobs: ['queued', 'synchronizing', 'failed', 'skipped', 'succeeded'].map((status) => ({
      status,
    })),
  };
  a.equal(x.deliveryCounts(run).succeeded, 1);
  a.equal(x.deliveryCounts(run).failed, 1);
  a.equal(
    x.activityText({ items: [{ status: 'processing' }] }, run, true),
    'Storage unavailable · 1 uploading · 1 waiting to upload · 1 converting',
  );
});
test('Copy context compares each remote revision without mutation', () => {
  const {
      docs: [d],
      delivery: s,
    } = x.fixture(),
    old = JSON.stringify(s);
  a.equal(x.copyContext(s, d).filter((c) => c.current).length, 3);
  x.editMarkdown(d, 'updated');
  a.ok(x.copyContext(s, d).every((c) => !c.current));
  a.equal(JSON.stringify(s), old);
});
test('Keep both proposal is case insensitive and a stale name cannot commit', () => {
  const {
      delivery: s,
      docs: [d],
    } = x.fixture(),
    f = s.files.find((v) => v.docId === d.id);
  const q = new x.DeliveryQueue(s, () => {}),
    snap = x.captureDelivery(d, f.destination, f.folder, false);
  q.start([snap]);
  const run = q.current,
    j = run.jobs[0],
    name = x.uniqueCopyName(s, snap);
  a.equal(name, 'retrieval-quality-2.md');
  s.files.push({ ...f, filename: name.toUpperCase() });
  a.equal(q.decide(run, j, j.target, 'keep', name), false);
  a.equal(j.status, 'conflict');
  a.equal(x.uniqueCopyName(s, snap), 'retrieval-quality-3.md');
  a.equal(snap.filename, d.output);
});
test('Bounded excerpts preserve literal HTML, normalized Unicode and multiple terms', () => {
  const p = x.excerptParts('İ\n研究 <img> á ' + 'Q'.repeat(4000), ['研究', '<img>', 'á']);
  a.equal(
    p
      .filter((i) => i[0])
      .map((i) => i[1])
      .join(' '),
    '研究 <img> á',
  );
  a.ok(p.map((i) => i[1]).join('').length < 90);
  a.equal(x.excerptParts('abc', ['?']).length, 0);
});
test('Filter chips reflect stable association IDs, including individual tags', () => {
  const { library: l } = x.fixture(),
    q = {
      format: 'PDF',
      tags: l.tags.slice(0, 2).map((t) => t.id),
      collection: l.collections[0].id,
    };
  const parts = x.filterChips(q, l);
  a.equal(parts.length, 4);
  a.equal(parts[2][0], 'tags:' + q.tags[0]);
  a.match(parts[0][1], /Research/);
});
test('Selection distinguishes visible rows, all matches and manual subset', () => {
  const matches = Array.from({ length: 500 }, (_, i) => i),
    u = { matches, selection: new Set(matches), limit: 60 };
  a.equal(x.selectionExtent(u).rendered, 60);
  a.ok(x.selectionExtent(u).all);
  u.selection.delete(1);
  a.equal(x.selectionExtent(u).all, false);
});
test('Restore destination falls back to active for missing historical metadata', () => {
  a.equal(x.restorationTarget({ lifecycle: 'trash' }), 'active');
  a.equal(x.restorationTarget({ lifecycle: 'trash', previousLifecycle: 'archived' }), 'archived');
});
test('Preparation reports the exact UTF-8 envelope, without mutating durable records', () => {
  const w = x.fixture(),
    before = x.workspaceText(w),
    raw = x.encodeBackup(w),
    meta = x.exportMetadata(raw);
  a.equal(meta.size, Buffer.byteLength(raw));
  a.equal(meta.at, JSON.parse(raw).exportedAt);
  a.equal(x.workspaceText(w), before);
});
