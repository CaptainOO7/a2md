// The scheduler owns one timer. Views observe changes but never advance a run.
const phases = [
  'Reading source document',
  'Analyzing document layout',
  'Extracting structured content',
  'Generating Markdown',
];
const pending = (d) => ['queued', 'processing'].includes(d.status);
const unsuccessful = (d) => ['failed', 'canceled', 'interrupted'].includes(d.status);
const available = (d) => !d.imported || Boolean(d.url);
const uid = () => crypto.randomUUID();
const running = (run) => run.items.some(pending);
function totals(run) {
  const counts = { converted: 0, processing: 0, queued: 0, failed: 0, canceled: 0, interrupted: 0 };
  for (const item of run.items) counts[item.status]++;
  counts.total = run.items.length;
  counts.finished = counts.total - counts.processing - counts.queued;
  return counts;
}
function outcome(run) {
  const n = totals(run);
  if (n.finished < n.total) return 'Conversion in progress';
  if (n.interrupted) return 'Conversion interrupted';
  if (n.canceled === n.total) return 'Conversion canceled';
  if (n.failed === n.total) return 'Conversion failed';
  return n.converted === n.total ? 'Conversion complete' : 'Conversion finished';
}
function reserveName(source, taken) {
  const stem = source.replace(/\.[^.]+$/, '') || 'document';
  let name = stem + '.md',
    i = 2;
  while (taken.has(name.toLowerCase())) name = stem + '-' + i++ + '.md';
  taken.add(name.toLowerCase());
  return name;
}
function prepared(source) {
  return {
    ...source,
    id: uid(),
    status: 'ready',
    percent: 0,
    phase: null,
    error: null,
    reviewId: null,
  };
}
function recover(runs) {
  let interrupted = null;
  for (const run of runs)
    for (const item of run.items) {
      delete item.url;
      if (pending(item)) {
        item.status = 'interrupted';
        item.error = 'Conversion stopped when the page closed.';
        interrupted = run;
      }
    }
  return interrupted;
}
class ConversionQueue {
  constructor(runs, complete, notify) {
    this.runs = runs;
    this.complete = complete;
    this.notify = notify;
    this.timer = null;
    this.generation = 0;
  }
  get current() {
    return this.runs.find(running);
  }
  start(items) {
    if (this.current || !items.length || items.some((d) => d.status !== 'ready' || !available(d)))
      return;
    const run = {
      id: uid(),
      items: items.map((d, i) => ({ ...d, position: i + 1, status: 'queued' })),
    };
    this.runs.unshift(run);
    this.advance(run);
    return run;
  }
  retry(run, id) {
    if (this.current && this.current !== run) return;
    const retry = run.items.filter((d) => (!id || id === d.id) && unsuccessful(d) && available(d));
    if (!retry.length) return;
    let tail = Math.max(...run.items.map((d) => d.position));
    for (const d of retry)
      Object.assign(d, {
        position: ++tail,
        status: 'queued',
        percent: 0,
        phase: null,
        error: null,
      });
    this.advance(run);
  }
  cancel(run, id) {
    if (this.current !== run) return;
    for (const item of run.items) {
      if (!pending(item) || (id && item.id !== id)) continue;
      if (item.status === 'processing') this.stop();
      delete item.demoFailure;
      item.status = 'canceled';
      item.error = 'Canceled before completion.';
    }
    this.advance(run);
  }
  stop() {
    clearInterval(this.timer);
    this.timer = null;
    this.generation++;
  }
  advance(run) {
    if (!run.items.some((d) => d.status === 'processing')) {
      const item = run.items
        .filter((d) => d.status === 'queued')
        .sort((a, b) => a.position - b.position)[0];
      if (item) {
        item.status = 'processing';
        item.phase = 0;
        const ticket = ++this.generation;
        this.timer = setInterval(() => {
          if (ticket !== this.generation || item.status !== 'processing') return;
          item.percent += 4;
          item.phase = Math.min(3, Math.floor(item.percent / 25));
          if (item.demoFailure && item.percent >= 60) {
            this.stop();
            item.demoFailure = false;
            item.status = 'failed';
            item.error = 'Simulated extraction failure. Retry to complete this sample.';
          } else if (item.percent === 100) {
            this.stop();
            item.reviewId = this.complete(run, item);
            item.status = 'converted';
          } else {
            this.notify(run, true);
            return;
          }
          this.advance(run);
        }, 200);
      }
    }
    this.notify(run, false);
  }
}
