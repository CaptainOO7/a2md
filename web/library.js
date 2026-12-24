// Metadata lives on the editable record. Only deleted identities remain in tombstones.
const libraryKey = (s) =>
  String(s ?? '')
    .normalize('NFC')
    .trim()
    .toLowerCase();
const usableDoc = (d) => !!d && d.lifecycle !== 'trash';
const sourceState = (d) =>
  !d.imported ? 'Mock source' : d.url ? 'Available locally' : 'Original unavailable';
const nowISO = () => new Date().toISOString();
function initializeLibrary(data, documents) {
  const lib = { collections: [], tags: [], deleted: [], ...data };
  const valid = new Set(lib.tags.map((t) => t.id));
  for (const d of documents) {
    if (!['active', 'archived', 'trash'].includes(d.lifecycle)) d.lifecycle = 'active';
    if (!lib.collections.some((c) => c.id === d.collectionId)) d.collectionId = null;
    d.tagIds = [...new Set(Array.isArray(d.tagIds) ? d.tagIds.filter((id) => valid.has(id)) : [])];
    d.createdAt ??= null;
    d.modifiedAt ??= null;
  }
  return lib;
}
function saveName(list, value, id) {
  const name = value.normalize('NFC').trim();
  if (!name) throw Error('Enter a name.');
  if (list.some((x) => x.id !== id && libraryKey(name) === libraryKey(x.name)))
    throw Error('This name is already in use.');
  const item = id ? list.find((x) => x.id === id) : { id: uid(), createdAt: nowISO() };
  if (!id) list.push(item);
  item.name = name;
  return item;
}
function removeName(lib, documents, kind, id) {
  lib[kind] = lib[kind].filter((x) => x.id !== id);
  for (const d of documents) {
    if (kind === 'collections' && d.collectionId === id) d.collectionId = null;
    if (kind === 'tags') d.tagIds = d.tagIds.filter((t) => t !== id);
  }
}
function organize(d, kind, ids) {
  if (!usableDoc(d)) return;
  if (kind === 'move') d.collectionId = ids[0] || null;
  if (kind === 'add') d.tagIds = [...new Set([...d.tagIds, ...ids])];
  if (kind === 'remove') d.tagIds = d.tagIds.filter((id) => !ids.includes(id));
}
function blockingRun(d, conversions, deliveries) {
  const run = deliveries.find((r) => r.jobs.some((j) => j.snapshot.docId === d.id && inFlight(j)));
  if (run) return 'delivery:' + run.id;
  const conversion = conversions.find((r) =>
    r.items.some((i) => i.reviewId === d.id && pending(i)),
  );
  return conversion ? 'visit:' + conversion.id : null;
}
function changeLifecycle(d, action, documents, lib, conversions, deliveries) {
  if (!documents.includes(d)) return false;
  const time = nowISO();
  if ((action === 'trash' || action === 'delete') && blockingRun(d, conversions, deliveries))
    return false;
  if (action === 'archive' && d.lifecycle === 'active') {
    d.lifecycle = 'archived';
    d.archivedAt = time;
  } else if (action === 'restore' && d.lifecycle === 'archived') {
    d.lifecycle = 'active';
    delete d.archivedAt;
  } else if (action === 'trash' && usableDoc(d)) {
    d.previousLifecycle = d.lifecycle;
    d.lifecycle = 'trash';
    d.trashedAt = time;
  } else if (action === 'restore' && d.lifecycle === 'trash') {
    d.lifecycle = d.previousLifecycle === 'archived' ? 'archived' : 'active';
    delete d.previousLifecycle;
    delete d.trashedAt;
  } else if (action === 'delete' && d.lifecycle === 'trash') {
    lib.deleted.push({ id: d.id, name: d.name, output: d.output, deletedAt: time });
    documents.splice(documents.indexOf(d), 1);
  } else return false;
  return true;
}
const librarySort = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
function queryDocuments(lib, documents, q, deliveryStatus) {
  const terms = libraryKey(q.search).split(/\s+/).filter(Boolean);
  const collections = new Map(lib.collections.map((c) => [c.id, c.name]));
  const tags = new Map(lib.tags.map((t) => [t.id, t.name]));
  const hits = new Set();
  const rows = documents.filter((d) => {
    if (
      d.lifecycle !== q.scope ||
      (q.collection && (d.collectionId || 'none') !== q.collection) ||
      (q.format && q.format !== d.type) ||
      (q.source && q.source !== sourceState(d)) ||
      (q.review && reviewLabel(d) !== q.review) ||
      (q.delivery && deliveryStatus(d) !== q.delivery) ||
      q.tags.some((id) => !d.tagIds.includes(id))
    )
      return false;
    if (!terms.length) return true;
    const meta = libraryKey(
      [
        d.name,
        d.output,
        d.type,
        d.size,
        collections.get(d.collectionId),
        ...d.tagIds.map((id) => tags.get(id)),
        reviewLabel(d),
        deliveryStatus(d),
        sourceState(d),
      ].join(' '),
    );
    const missing = terms.filter((t) => !meta.includes(t));
    if (!missing.length) return true;
    const body = libraryKey(d.md);
    if (!missing.every((t) => body.includes(t))) return false;
    hits.add(d.id);
    return true;
  });
  rows.sort((a, b) => {
    const left = a[q.sort],
      right = b[q.sort];
    if ((left == null) !== (right == null)) return left == null ? 1 : -1;
    const order =
      q.sort === 'revision' ? left - right : librarySort.compare(left || '', right || '');
    return order * (q.desc ? -1 : 1) || a.id.localeCompare(b.id);
  });
  return { rows, hits };
}
