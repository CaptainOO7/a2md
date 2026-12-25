// Delivery owns immutable confirmation data. Only the review document is editable.
const folderKey = (value) => value.normalize('NFC').toLowerCase();
function normalizeFolder(input) {
  if (!input?.trim()) return null;
  const parts = input
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.some((s) => s === '.' || s === '..' || /[\\:*?"<>|\x00-\x1f]/.test(s))) return null;
  return '/' + parts.map((s) => s + '/').join('');
}
function deliveryStore(previous, documents) {
  const store = previous || {
    destinations: [
      {
        id: 'workspace',
        name: 'Demo cloud workspace',
        folders: ['/', '/Documents/', '/Documents/Markdown/', '/Projects/'],
      },
      { id: 'research', name: 'Research vault', folders: ['/', '/Papers/', '/Research notes/'] },
      { id: 'personal', name: 'Personal archive', folders: ['/', '/Reading/', '/Notes/'] },
    ],
    files: [],
    runs: [],
    history: [],
  };
  for (const d of documents) {
    if (d.synced) d.legacySync ??= { destination: d.destination || null };
    delete d.synced;
    delete d.destination;
  }
  for (const run of store.runs)
    for (const job of run.jobs) {
      Object.freeze(job.snapshot);
      if (inFlight(job)) finishDelivery(store, run, job, 'interrupted');
    }
  return store;
}
function reviewSignature(d) {
  return JSON.stringify([
    d.id,
    d.output,
    d.revision,
    d.review,
    d.findings?.map((f) => [f.id, f.status, f.note, f.decisionRevision]),
  ]);
}
function captureDelivery(d, destination, folder, acknowledged) {
  const approved = approvedNow(d);
  if (!destination || !normalizeFolder(folder) || (!approved && !acknowledged))
    throw Error('Check destination and draft consent.');
  return Object.freeze({
    docId: d.id,
    output: d.output,
    filename: d.output,
    md: d.md,
    revision: d.revision,
    review: reviewLabel(d),
    approved,
    signature: reviewSignature(d),
    unresolved: blockers(d).length,
    acknowledged: !approved && acknowledged,
    destination,
    folder: normalizeFolder(folder),
    confirmed: new Date().toISOString(),
  });
}
const inFlight = (j) => ['queued', 'synchronizing', 'conflict'].includes(j.status);
const retryableSync = (j) => ['failed', 'interrupted'].includes(j.status);
const deliveryBusy = (r) => r.jobs.some(inFlight);
const matchesCopy = (file, d) =>
  file.docId === d.id && file.revision === d.revision && file.md === d.md;
function uniqueCopyName(store, s) {
  let name = s.filename,
    i = 2;
  const stem = name.replace(/\.md$/i, '');
  while (remoteAt(store, s, name)) name = stem + '-' + i++ + '.md';
  return name;
}
function copyContext(store, d) {
  return store.files
    .filter((f) => f.docId === d.id)
    .map((f) => ({ file: f, current: matchesCopy(f, d) }));
}
function remoteAt(store, s, filename = s.filename) {
  return store.files.find(
    (f) =>
      f.destination === s.destination &&
      folderKey(f.folder) === folderKey(s.folder) &&
      folderKey(f.filename) === folderKey(filename),
  );
}
function queueDelivery(j, acknowledged) {
  Object.assign(j, {
    status: 'queued',
    attempt: j.attempt + 1,
    attemptId: uid(),
    started: new Date().toISOString(),
    decision: null,
    target: null,
    percent: 0,
    filename: j.snapshot.filename,
    remoteId: null,
    reason: null,
    acknowledged,
  });
}
function finishDelivery(store, r, j, outcome) {
  const s = j.snapshot;
  delete j.failOnce;
  j.status = outcome;
  store.history.unshift(
    Object.freeze({
      id: j.attemptId,
      runId: r.id,
      jobId: j.id,
      docId: s.docId,
      revision: s.revision,
      review: s.review,
      acknowledged: j.acknowledged,
      destination: s.destination,
      folder: s.folder,
      filename: j.filename,
      started: j.started,
      ended: new Date().toISOString(),
      decision: j.decision,
      outcome,
      remoteId: j.remoteId,
      reason: j.reason,
    }),
  );
}
class DeliveryQueue {
  constructor(store, notify = () => {}, clock = globalThis, eligible = () => true) {
    this.eligible = eligible;
    this.store = store;
    this.notify = notify;
    this.clock = clock;
    this.ticket = 0;
  }
  get current() {
    return this.store.runs.find(deliveryBusy);
  }
  start(snapshots, batchId = null, failId = null, fromLibrary = false) {
    if (
      this.current ||
      !snapshots.length ||
      snapshots.some((s) => !this.eligible(s.docId)) ||
      new Set(snapshots.map((s) => s.docId)).size !== snapshots.length
    )
      return;
    const run = {
      id: uid(),
      created: new Date().toISOString(),
      batchId,
      fromLibrary,
      jobs: snapshots.map((snapshot) => {
        const j = { id: uid(), snapshot, attempt: 0, failOnce: snapshot.docId === failId };
        queueDelivery(j, snapshot.acknowledged);
        return j;
      }),
    };
    this.store.runs.unshift(run);
    this.store.latestRun = run.id;
    this.advance(run);
    return run;
  }
  retry(run, ids, acknowledged = false) {
    if (this.current) return;
    const jobs = run.jobs.filter(
      (j) => ids.includes(j.id) && retryableSync(j) && this.eligible(j.snapshot.docId),
    );
    if (!jobs.length) return;
    this.store.latestRun = run.id;
    for (const j of jobs) queueDelivery(j, j.snapshot.acknowledged || acknowledged);
    this.advance(run);
  }
  cancel(run, id) {
    for (const j of run.jobs) {
      if ((id && id !== j.id) || (!inFlight(j) && j.status !== 'interrupted')) continue;
      if (j.status === 'synchronizing') this.stop();
      if (j.status === 'interrupted') queueDelivery(j, false);
      finishDelivery(this.store, run, j, 'canceled');
    }
    this.advance(run);
  }
  stop() {
    this.clock.clearInterval(this.timer);
    this.ticket++;
  }
  advance(run) {
    const j = run.jobs.find(inFlight);
    if (j?.status === 'queued') {
      const existing = remoteAt(this.store, j.snapshot);
      if (existing) {
        j.status = 'conflict';
        j.target = existing.version;
      } else this.upload(run, j);
    }
    this.notify(run);
  }
  checkConflict(run, j) {
    if (this.current !== run || !run.jobs.includes(j) || j.status !== 'conflict') return;
    j.status = 'queued';
    this.advance(run);
  }
  decide(run, j, version, choice, proposal) {
    if (
      this.current !== run ||
      !run.jobs.includes(j) ||
      j.status !== 'conflict' ||
      !['keep', 'replace', 'skip'].includes(choice)
    )
      return;
    const current = remoteAt(this.store, j.snapshot);
    if (!current || version !== current.version || version !== j.target) {
      return this.checkConflict(run, j);
    }
    const proposed = choice === 'keep' ? uniqueCopyName(this.store, j.snapshot) : null;
    if (choice === 'keep' && proposal !== undefined && proposal !== proposed) return false;
    j.decision = choice;
    if (choice === 'skip') {
      finishDelivery(this.store, run, j, 'skipped');
      this.advance(run);
      return;
    }
    if (proposed) j.filename = proposed;
    this.upload(run, j);
    this.notify(run);
  }
  upload(run, j) {
    j.status = 'synchronizing';
    const ticket = ++this.ticket;
    this.timer = this.clock.setInterval(() => {
      if (ticket !== this.ticket || j.status !== 'synchronizing') return;
      j.percent += 5;
      if (j.percent < 100 && !(j.failOnce && j.percent >= 60)) return this.notify(run, true);
      this.stop();
      if (j.failOnce) {
        j.failOnce = false;
        j.reason = 'Simulated connection failure. Retry the saved Markdown.';
        finishDelivery(this.store, run, j, 'failed');
      } else this.commit(run, j);
      this.advance(run);
    }, 200);
  }
  commit(run, j) {
    const s = j.snapshot,
      existing = remoteAt(this.store, s, j.filename);
    // Recheck the destination at commit time, including after an explicit replace.
    if (j.decision === 'replace' ? existing?.version !== j.target : !!existing) {
      Object.assign(j, {
        status: 'queued',
        percent: 0,
        filename: s.filename,
        decision: null,
        target: null,
      });
      return;
    }
    j.remoteId = existing?.id || uid();
    const file = Object.freeze({
      id: j.remoteId,
      version: uid(),
      docId: s.docId,
      destination: s.destination,
      folder: s.folder,
      filename: j.filename,
      revision: s.revision,
      md: s.md,
      review: s.review,
      size: new TextEncoder().encode(s.md).length,
      delivered: new Date().toISOString(),
    });
    if (existing) this.store.files.splice(this.store.files.indexOf(existing), 1);
    this.store.files.unshift(file);
    finishDelivery(this.store, run, j, 'succeeded');
  }
}

function deliveryCounts(run) {
  const counts = {
    queued: 0,
    synchronizing: 0,
    succeeded: 0,
    failed: 0,
    skipped: 0,
    canceled: 0,
    interrupted: 0,
    conflict: 0,
  };
  for (const j of run.jobs) counts[j.status]++;
  return counts;
}
function activityText(conversion, deliveryRun, storageError) {
  const parts = [];
  if (storageError) parts.push('Storage unavailable');
  if (deliveryRun) {
    const c = deliveryCounts(deliveryRun);
    if (c.conflict) parts.push('Delivery conflict');
    if (c.synchronizing) parts.push(c.synchronizing + ' uploading');
    if (c.queued) parts.push(c.queued + ' waiting to upload');
  }
  if (conversion) {
    const processing = conversion.items.filter((i) => i.status === 'processing').length;
    const queued = conversion.items.filter((i) => i.status === 'queued').length;
    if (processing) parts.push(processing + ' converting');
    if (queued) parts.push(queued + ' waiting to convert');
  }
  return parts.join(' · ');
}
