const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  vm = require('node:vm'),
  fs = require('node:fs');
const {
  initReview,
  approveRevision,
  approvedNow,
  markReviewed,
  reviewLabel,
  reviewBatch,
  decideFinding,
  editMarkdown,
  markdownStructure,
  demoMarkdown,
} = vm.runInNewContext(
  fs.readFileSync(__dirname + '/../web/review.js', 'utf8') +
    ';({initReview,approveRevision,approvedNow,markReviewed,reviewLabel,reviewBatch,decideFinding,editMarkdown,markdownStructure,demoMarkdown})',
);
function fixture(id = 'demo', verificationDemo = true) {
  const d = { id, verificationDemo, md: demoMarkdown, synced: true };
  initReview(d);
  return d;
}
test('outline hierarchy, repeated headings, both fences, long CJK and empty content', () => {
  const text = [
    '# Title',
    '## Repeat',
    '### ' + '文'.repeat(200),
    '#### A',
    '##### B',
    '###### C',
    '~~~md',
    '## hidden',
    '~~~',
    '````',
    '## hidden',
    '```',
    '### hidden',
    '````',
    '## Repeat',
    'Setext',
    '===',
  ].join('\n');
  const h = markdownStructure(text).headings;
  assert.equal(h.map((x) => x.level).join(''), '12345621');
  assert.equal(h[6].line, 14);
  assert.equal(text.slice(h[6].offset, h[6].offset + 9), '## Repeat');
  assert.equal(markdownStructure('body').headings.length, 0);
});
test('exact demo anchors fail closed when removed, fenced or duplicated', () => {
  for (const f of fixture().findings) {
    for (const value of [
      demoMarkdown.replace(f.anchor, 'edited'),
      demoMarkdown + '\n' + f.anchor,
      '~~~\n' + demoMarkdown + '\n~~~',
    ]) {
      const d = fixture();
      editMarkdown(d, value);
      assert.equal(d.findings.find((x) => x.id === f.id).mapping.available, false);
    }
  }
});
test('explicit decisions, reason retention, recheck and stale confirmation guard', () => {
  const d = fixture();
  const [a, b, c] = d.findings;
  assert.equal(approveRevision(d, 1), false);
  assert.equal(decideFinding(d, a, 'dismissed', '  '), false);
  assert(decideFinding(d, a, 'dismissed', 'intentional'));
  assert(decideFinding(d, b, 'resolved'));
  assert(decideFinding(d, c, 'resolved'));
  assert(approveRevision(d, 1));
  assert(d.synced);
  assert(!editMarkdown(d, d.md));
  assert(approvedNow(d));
  editMarkdown(d, d.md + '\n');
  editMarkdown(d, demoMarkdown);
  assert.equal(reviewLabel(d), 'Changes since approval');
  assert(d.synced); // Review logic no longer owns the legacy delivery flag.
  assert.equal(d.review.approval.revision, 1);
  assert.equal(d.revision, 3);
  assert(d.findings.every((f) => f.status === 'needs-recheck'));
  assert.equal(a.note, 'intentional');
  assert(!approveRevision(d, 3));
  for (const f of d.findings) {
    assert(decideFinding(d, f, 'open'));
    assert(decideFinding(d, f, 'resolved'));
  }
  assert(!approveRevision(d, 1));
  assert(approveRevision(d, 3));
  assert(decideFinding(d, b, 'open'));
  assert(!approvedNow(d));
  assert(decideFinding(d, b, 'resolved'));
  assert(!approvedNow(d));
});
test('manual acceptance is independent from sync and conversion, excludes unsuccessful items', () => {
  const docs = ['one', 'two', 'three'].map((id) => fixture(id, false));
  assert(!docs[0].findings);
  assert.equal(reviewLabel(docs[0]), 'Not reviewed');
  const run = {
    items: ['converted', 'failed', 'converted', 'canceled', 'interrupted', 'converted'].map(
      (status, i) => ({ status, reviewId: ['two', null, 'three', null, null, 'one'][i] }),
    ),
  };
  markReviewed(docs[0]);
  approveRevision(docs[1], 1);
  let n = reviewBatch(run, docs);
  assert.equal(n.results.length, 3);
  assert.equal(n.reviewed, 2);
  assert.equal(n.approved, 1);
  assert.equal(n.remaining.length, 1);
  editMarkdown(docs[1], 'changed');
  n = reviewBatch(run, docs);
  assert.equal(n.approved, 0);
  assert.equal(n.reviewed, 1);
  assert.equal(n.remaining[0].id, 'two');
  assert.equal(n.remaining.length, 2);
});
