// Deterministic clock, including deliberate delivery after clearInterval.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
function setup() {
  const timers = new Set(),
    outputs = [];
  const api = vm.runInNewContext(
    fs.readFileSync(__dirname + '/../web/conversion.js', 'utf8') +
      '\n;({ConversionQueue,prepared,totals,outcome,recover,reserveName})',
    {
      crypto: require('node:crypto').webcrypto,
      setInterval(fn) {
        timers.add(fn);
        return fn;
      },
      clearInterval(fn) {
        timers.delete(fn);
      },
    },
  );
  const queue = new api.ConversionQueue(
    [],
    (_, item) => {
      outputs.push(item.id);
      return 'doc-' + item.id;
    },
    (run) => {
      assert.ok(api.totals(run).processing <= 1);
      assert.ok(timers.size <= 1);
    },
  );
  function tick(n) {
    for (let i = 0; i < n; i++) for (const timer of [...timers]) timer();
  }
  return { ...api, queue, tick, outputs };
}
test('immutable membership, four stages, no competing run, stale completion ignored', () => {
  const { prepared, queue, tick, outputs, outcome } = setup();
  const draft = [prepared({}), prepared({})];
  const run = queue.start(draft),
    old = queue.timer;
  draft[0].name = 'mutated';
  draft.pop();
  assert.equal(run.items.length, 2);
  assert.equal(run.items[0].name, undefined);
  assert.equal(queue.start([prepared({})]), undefined);
  for (const [ticks, phase] of [
    [1, 0],
    [6, 1],
    [6, 2],
    [6, 3],
  ]) {
    tick(ticks);
    assert.equal(run.items[0].phase, phase);
    assert.equal(run.items[1].percent, 0);
  }
  tick(6);
  old();
  tick(25);
  old();
  assert.deepEqual(
    outputs,
    run.items.map((d) => d.id),
  );
  assert.equal(outcome(run), 'Conversion complete');
});
test('cancel waiting, active and remaining, then retry without duplicating output', () => {
  const { prepared, queue, tick, outputs, totals } = setup();
  const r = queue.start([1, 2, 3, 4, 5].map(() => prepared({})));
  tick(27);
  const old = queue.timer;
  queue.cancel(r, r.items[3].id);
  queue.cancel(r, r.items[1].id);
  old();
  assert.equal(r.items[2].status, 'processing');
  assert.equal(r.items[2].percent, 0);
  queue.cancel(r);
  assert.equal(totals(r).canceled, 4);
  assert.equal(outputs.length, 1);
  queue.retry(r);
  queue.retry(r);
  old();
  tick(100);
  assert.equal(totals(r).converted, 5);
  assert.equal(new Set(outputs).size, 5);
  assert.equal(outputs.length, 5);
});
test('failed sample continues, retry joins the tail once', () => {
  const { prepared, queue, tick, outputs, outcome } = setup();
  const r = queue.start([prepared({ demoFailure: true }), prepared({}), prepared({})]);
  tick(15);
  assert.equal(r.items[0].reviewId, null);
  assert.equal(r.items[0].status, 'failed');
  queue.retry(r, r.items[0].id);
  tick(75);
  assert.deepEqual(outputs, [r.items[1].id, r.items[2].id, r.items[0].id]);
  assert.equal(outcome(r), 'Conversion complete');
});
test('recovery requires real bytes, retains converted documents and never restarts itself', () => {
  const { prepared, queue, tick, recover, ConversionQueue, outcome } = setup();
  const r = queue.start([
    prepared({}),
    prepared({ imported: true, url: 'blob:test' }),
    prepared({}),
  ]);
  tick(27);
  const restored = recover([structuredClone(r)]);
  const other = new ConversionQueue(
    [restored],
    () => '',
    () => {},
  );
  assert.equal(other.current, undefined);
  assert.equal(outcome(restored), 'Conversion interrupted');
  other.retry(restored);
  assert.equal(restored.items[1].status, 'interrupted');
  assert.equal(restored.items[2].status, 'processing');
  assert.equal(restored.items[0].reviewId, r.items[0].reviewId);
});
test('collision handling is deterministic and case insensitive', () => {
  const { reserveName } = setup();
  const names = new Set();
  assert.deepEqual(
    ['report.pdf', 'report.pptx', 'REPORT.jpg'].map((n) => reserveName(n, names)),
    ['report.md', 'report-2.md', 'REPORT-3.md'],
  );
});
