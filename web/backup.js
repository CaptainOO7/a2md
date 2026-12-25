// Portable backups have their own schema. Never hydrate live state while validating.
const backupFormat = 'a2md-workspace-backup',
  backupLimit = 32 * 1024 * 1024;
function workGuard(w) {
  const conversions = w.runs.flatMap((r) => r.items).filter(pending).length;
  const uploads = w.delivery.runs.flatMap((r) => r.jobs).filter(inFlight).length;
  return { conversions, uploads, blocked: !!(conversions || uploads) };
}
function requireIdle(w) {
  if (workGuard(w).blocked) throw Error('Finish or cancel unfinished operations first.');
}
function checkBackup(ok, message = 'Invalid record or relationship.') {
  if (!ok) throw Error(message);
}
const textValue = (x) => typeof x === 'string',
  positive = (x) => Number.isSafeInteger(x) && x > 0;
const safeId = (x) =>
  textValue(x) && /^[a-zA-Z0-9_-]{1,128}$/.test(x) && !Object.hasOwn(Object.prototype, x);
const iso = (x) =>
  textValue(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString() === x;
const isRecord = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const checkTypes = {
  str: textValue,
  name: (x) => textValue(x) && x.trim().length > 0,
  id: safeId,
  date: iso,
  bool: (x) => typeof x === 'boolean',
  num: positive,
  zero: (x) => Number.isSafeInteger(x) && x >= 0,
  list: Array.isArray,
  obj: isRecord,
  type: (x) => ['PDF', 'PPT', 'IMG'].includes(x),
  percent: (x) => Number.isInteger(x) && x >= 0 && x <= 100,
  review: (x) =>
    ['Not reviewed', 'In review', 'Reviewed', 'Approved', 'Changes since approval'].includes(x),
  decision: (x) => ['keep', 'skip', 'replace'].includes(x),
  folder: (x) => textValue(x) && normalizeFolder(x) === x,
};
// ? permits absence, ~ permits null. Reject unknown keys even inside nested records.
function shape(row, definition) {
  checkBackup(isRecord(row), 'Expected a record.');
  const allowed = new Set();
  for (const field of definition.split(' ')) {
    const [key, kind] = field.split(':');
    allowed.add(key);
    if (!Object.hasOwn(row, key) && kind.includes('?')) continue;
    if (row[key] === null && kind.includes('~')) continue;
    checkBackup(checkTypes[kind.replace(/[?~]/g, '')](row[key]), 'Missing or invalid ' + key + '.');
  }
  checkBackup(
    Object.keys(row).every((k) => allowed.has(k)),
    'Unexpected field in backup.',
  );
}
function indexRecords(rows) {
  const index = new Map();
  for (const r of rows) {
    checkBackup(safeId(r?.id) && !index.has(r.id), 'Duplicate or invalid identity.');
    index.set(r.id, r);
  }
  return index;
}
function verifyReview(d) {
  const r = d.review;
  shape(r, 'started:bool reviewedAtRevision:~num approval:~obj');
  checkBackup(!r.reviewedAtRevision || (r.started && r.reviewedAtRevision <= d.revision));
  if (r.approval) {
    shape(r.approval, 'revision:num at:date withdrawn:?bool');
    checkBackup(
      r.started && r.reviewedAtRevision >= r.approval.revision && r.approval.revision <= d.revision,
      'Invalid approval revision.',
    );
  }
  if (!d.verificationDemo) {
    checkBackup(!d.findings);
    return;
  }
  checkBackup(
    d.findings?.length === demoFindings.length && d.pages === 2 && !d.imported && d.type === 'PDF',
  );
  d.findings.forEach((f, i) => {
    shape(
      f,
      'id:id category:name severity:name title:name page:num description:name anchor:name status:name note:str decisionRevision:~num mapping:obj',
    );
    checkBackup(
      Object.entries(demoFindings[i]).every(([key, v]) => f[key] === v),
      'Unknown verification fixture.',
    );
    checkBackup(
      ['open', 'resolved', 'dismissed', 'needs-recheck'].includes(f.status) &&
        (!f.decisionRevision || f.decisionRevision <= d.revision),
    );
    checkBackup(f.status !== 'dismissed' || f.note.trim());
    checkBackup(
      f.status === 'open' ||
        (f.status === 'needs-recheck'
          ? f.decisionRevision && f.decisionRevision < d.revision
          : f.decisionRevision === d.revision),
    );
    shape(f.mapping, 'revision:num available:bool start:~zero end:~zero');
  });
  checkBackup(
    !r.approval ||
      r.approval.withdrawn ||
      r.approval.revision !== d.revision ||
      !blockers(d).length,
    'Open findings on approved revision.',
  );
  validateMappings(d);
}
function verifyLibrary(w) {
  const l = w.library;
  shape(l, 'collections:list tags:list deleted:list');
  const identities = indexRecords([...w.docs, ...l.deleted]);
  const groups = indexRecords(l.collections),
    tags = indexRecords(l.tags);
  for (const list of [l.collections, l.tags]) {
    const names = new Set();
    for (const g of list) {
      shape(g, 'id:id name:name createdAt:date');
      const key = libraryKey(g.name);
      checkBackup(!names.has(key) && g.name === g.name.trim().normalize('NFC'));
      names.add(key);
    }
  }
  for (const x of l.deleted) shape(x, 'id:id name:name output:name deletedAt:date');
  for (const d of w.docs) {
    shape(
      d,
      'id:id name:name type:type output:name size:str md:str sourceMD:str pages:?num imported:?bool verificationDemo:?bool reviewed:bool revision:num review:obj findings:?list inspectorTab:?str legacySync:?obj runId:?id lifecycle:str collectionId:~id tagIds:list createdAt:~date modifiedAt:~date archivedAt:?date trashedAt:?date previousLifecycle:?str',
    );
    checkBackup((d.imported || d.pages) && (!d.pages || d.pages <= 1000));
    checkBackup(!d.inspectorTab || ['outline', 'findings'].includes(d.inspectorTab));
    if (d.legacySync) shape(d.legacySync, 'destination:~str');
    checkBackup(['active', 'archived', 'trash'].includes(d.lifecycle), 'Invalid lifecycle.');
    checkBackup(
      d.lifecycle === 'trash'
        ? d.trashedAt && ['active', 'archived'].includes(d.previousLifecycle)
        : !d.trashedAt && !d.previousLifecycle,
    );
    checkBackup(
      !!d.archivedAt === (d.lifecycle === 'archived' || d.previousLifecycle === 'archived'),
    );
    checkBackup(
      (!d.collectionId || groups.has(d.collectionId)) &&
        new Set(d.tagIds).size === d.tagIds.length &&
        d.tagIds.every((id) => tags.has(id)),
      'Missing collection or tag.',
    );
    verifyReview(d);
  }
  return identities;
}
function verifyConversions(w, identities) {
  const runs = indexRecords(w.runs),
    results = new Set(),
    items = new Set();
  for (const r of w.runs) {
    shape(r, 'id:id items:list');
    checkBackup(r.items.length);
    const positions = new Set();
    for (const d of r.items) {
      shape(
        d,
        'id:id name:name output:name size:str type:type pages:?num imported:?bool verificationDemo:?bool bytes:?num key:?str status:name position:num percent:percent phase:~zero error:~str reviewId:~id selectionError:?str',
      );
      checkBackup(!items.has(d.id) && !positions.has(d.position) && (!d.phase || d.phase < 4));
      items.add(d.id);
      positions.add(d.position);
      checkBackup(
        ['queued', 'processing', 'converted', 'failed', 'canceled', 'interrupted'].includes(
          d.status,
        ),
        'Invalid conversion status.',
      );
      if (d.status === 'converted') {
        const doc = identities.get(d.reviewId);
        checkBackup(
          doc &&
            !results.has(doc.id) &&
            doc.output === d.output &&
            doc.name === d.name &&
            (doc.deletedAt || doc.runId === r.id) &&
            d.percent === 100,
          'Invalid converted document link.',
        );
        results.add(doc.id);
      } else checkBackup(!d.reviewId);
    }
  }
  for (const doc of w.docs) if (doc.runId) checkBackup(results.has(doc.id));
  return runs;
}
function verifyDelivery(w, docsById, conversions) {
  const store = w.delivery;
  shape(store, 'destinations:list files:list history:list runs:list latestRun:?id');
  const targets = indexRecords(store.destinations),
    files = indexRecords(store.files),
    runs = indexRecords(store.runs),
    attempts = indexRecords(store.history);
  checkBackup(targets.size === 3 && (!store.latestRun || runs.has(store.latestRun)));
  for (const base of deliveryStore(null, []).destinations) {
    const d = targets.get(base.id);
    shape(d, 'id:id name:name folders:list');
    checkBackup(
      d.name === base.name &&
        base.folders.every((path) => d.folders.includes(path)) &&
        d.folders.every(checkTypes.folder) &&
        new Set(d.folders.map(folderKey)).size === d.folders.length,
      'Invalid destination or folder.',
    );
  }
  const location = (x) =>
    checkBackup(
      targets.get(x.destination)?.folders.includes(x.folder) && docsById.has(x.docId),
      'Unknown destination, folder or document.',
    );
  const paths = new Set(),
    jobs = new Map(),
    activeAttempts = new Set(),
    delivered = new Set();
  for (const f of store.files) {
    shape(
      f,
      'id:id version:id docId:id destination:id folder:folder filename:name revision:num md:str review:review size:zero delivered:date',
    );
    location(f);
    const key = JSON.stringify([f.destination, folderKey(f.folder), folderKey(f.filename)]);
    checkBackup(!paths.has(key) && f.size === new TextEncoder().encode(f.md).length);
    paths.add(key);
  }
  for (const r of store.runs) {
    shape(r, 'id:id created:date batchId:~id fromLibrary:?bool jobs:list');
    checkBackup(r.jobs.length && (!r.batchId || (!r.fromLibrary && conversions.has(r.batchId))));
    const selected = new Set();
    for (const j of r.jobs) {
      shape(
        j,
        'id:id snapshot:obj attempt:num attemptId:id started:date status:name decision:~decision target:~id percent:percent filename:name remoteId:~id reason:~str acknowledged:bool',
      );
      const s = j.snapshot;
      shape(
        s,
        'docId:id output:name filename:name md:str revision:num review:review approved:bool signature:name unresolved:zero acknowledged:bool destination:id folder:folder confirmed:date',
      );
      location(s);
      const doc = docsById.get(s.docId);
      checkBackup(
        doc.output === s.output &&
          s.output === s.filename &&
          (s.revision !== doc.revision || s.md === doc.md) &&
          (doc.deletedAt || s.revision <= doc.revision) &&
          (!r.batchId || conversions.get(r.batchId).items.some((d) => d.reviewId === s.docId)),
      );
      checkBackup(
        s.approved === (s.review === 'Approved') && (s.approved ? !s.unresolved : s.acknowledged),
      );
      const sig = JSON.parse(s.signature);
      checkBackup(
        Array.isArray(sig) && sig[0] === s.docId && sig[1] === s.output && sig[2] === s.revision,
      );
      const captured = { revision: s.revision, review: sig[3], md: s.md };
      checkBackup(sig.length === 5);
      if (sig[4] !== null) {
        Object.assign(captured, { verificationDemo: true, pages: 2, type: 'PDF' });
        captured.findings = sig[4].map(([id, status, note, decisionRevision], i) => ({
          ...demoFindings[i],
          id,
          status,
          note,
          decisionRevision,
          mapping: { revision: s.revision, available: false, start: null, end: null },
        }));
      }
      verifyReview(captured);
      checkBackup(reviewLabel(captured) === s.review && blockers(captured).length === s.unresolved);
      checkBackup(!selected.has(s.docId) && !jobs.has(j.id) && !activeAttempts.has(j.attemptId));
      selected.add(s.docId);
      activeAttempts.add(j.attemptId);
      checkBackup(
        [
          'queued',
          'synchronizing',
          'conflict',
          'succeeded',
          'failed',
          'canceled',
          'skipped',
          'interrupted',
        ].includes(j.status),
        'Invalid delivery status.',
      );
      if (inFlight(j)) checkBackup(!doc.deletedAt && usableDoc(doc) && !attempts.has(j.attemptId));
      else
        checkBackup(
          attempts.get(j.attemptId)?.outcome === j.status &&
            attempts.get(j.attemptId)?.jobId === j.id,
        );
      jobs.set(j.id, { r, j, count: 0 });
    }
  }
  for (const a of store.history) {
    shape(
      a,
      'id:id runId:id jobId:id docId:id revision:num review:review acknowledged:bool destination:id folder:folder filename:name started:date ended:date decision:~decision outcome:name remoteId:~id reason:~str',
    );
    const link = jobs.get(a.jobId);
    checkBackup(link?.r.id === a.runId, 'Missing attempt job.');
    link.count++;
    const { j } = link,
      s = j.snapshot;
    checkBackup(
      ['docId', 'revision', 'review', 'folder', 'destination'].every((k) => a[k] === s[k]) &&
        ['succeeded', 'failed', 'canceled', 'skipped', 'interrupted'].includes(a.outcome),
    );
    if (j.attemptId === a.id)
      checkBackup(
        j.remoteId === a.remoteId && j.filename === a.filename && j.decision === a.decision,
      );
    if (a.outcome === 'succeeded') {
      const f = files.get(a.remoteId);
      checkBackup(
        f &&
          f.destination === a.destination &&
          folderKey(f.folder) === folderKey(a.folder) &&
          folderKey(f.filename) === folderKey(a.filename),
        'Missing delivered copy.',
      );
      if (!delivered.has(f.id)) {
        checkBackup(
          f.docId === a.docId &&
            f.revision === s.revision &&
            f.md === s.md &&
            f.review === s.review,
          'Delivered content does not match the snapshot.',
        );
        delivered.add(f.id);
      }
    } else checkBackup(!a.remoteId);
  }
  checkBackup(delivered.size === files.size);
  for (const { j, count } of jobs.values()) checkBackup(j.attempt === count + Number(inFlight(j)));
}
function verifyWorkspace(w) {
  shape(w, 'docs:list library:obj runs:list delivery:obj prefs:obj');
  const identities = verifyLibrary(w),
    runs = verifyConversions(w, identities);
  verifyDelivery(w, identities, runs);
  const expected = preferences(w.prefs, w.delivery.destinations);
  checkBackup(
    w.delivery.destinations
      .find((t) => t.id === expected.destinationId)
      .folders.includes(expected.folder),
  );
  checkBackup(
    isRecord(w.prefs.sidebarChoice) &&
      Object.entries(w.prefs.sidebarChoice).every(([k, v]) => expected.sidebarChoice[k] === v),
  );
  checkBackup(
    Object.keys(w.prefs).length === Object.keys(expected).length &&
      Object.keys(expected).every((k) => k === 'sidebarChoice' || expected[k] === w.prefs[k]),
    'Unsupported preferences.',
  );
  checkBackup(!w.prefs.lastDocId || identities.has(w.prefs.lastDocId));
  return w;
}
function decodeBackup(raw) {
  checkBackup(
    textValue(raw) &&
      raw.length <= backupLimit &&
      new TextEncoder().encode(raw).length <= backupLimit,
    'Backup exceeds ' + backupSizeLabel + '.',
  );
  let b;
  try {
    b = JSON.parse(raw);
  } catch {
    throw Error('Invalid JSON. Choose a complete a2md backup.');
  }
  shape(b, 'format:str schemaVersion:num applicationVersion:name exportedAt:date workspace:obj');
  checkBackup(b.format === backupFormat, 'This file is not an a2md workspace backup.');
  checkBackup(b.schemaVersion === 1, 'Unsupported backup schema. Choose schema 1.');
  checkBackup(/^\d+\.\d+\.\d+$/.test(b.applicationVersion), 'Invalid application version.');
  const w = verifyWorkspace(b.workspace);
  recover(w.runs);
  deliveryStore(w.delivery, w.docs);
  return b;
}
function encodeBackup(w) {
  requireIdle(w);
  const raw = JSON.stringify({
    format: backupFormat,
    schemaVersion: 1,
    applicationVersion: '0.8.0',
    exportedAt: nowISO(),
    workspace: JSON.parse(workspaceText(w)),
  });
  decodeBackup(raw);
  return raw;
}
function replaceWorkspace(live, candidate, since, current, write) {
  requireIdle(live);
  checkBackup(since === current, 'Workspace changed. Review the replacement again.');
  verifyWorkspace(candidate);
  requireIdle(candidate);
  const raw = workspaceText(candidate);
  write(raw);
}
const clearAllowed = (ack, value) => ack && value === 'CLEAR WORKSPACE';

const backupSizeLabel = backupLimit / (1024 * 1024) + ' MiB';
function exportMetadata(raw) {
  return { at: JSON.parse(raw).exportedAt, size: new TextEncoder().encode(raw).length };
}
