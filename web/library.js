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
    d.lifecycle = restorationTarget(d);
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
  const hits = new Set(),
    matchedTerms = new Map();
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
    matchedTerms.set(d.id, missing);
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
  return { rows, hits, matchedTerms };
}

function filterChips(q, lib) {
  const names = {
    collection: 'Collection',
    review: 'Review',
    delivery: 'Delivery',
    format: 'Format',
    source: 'Source',
  };
  return Object.keys(names)
    .filter((k) => q[k])
    .map((k) => [
      k,
      names[k] +
        ' · ' +
        (k === 'collection'
          ? lib.collections.find((c) => c.id === q[k])?.name || 'Uncollected'
          : q[k]),
    ])
    .concat(q.tags.map((id) => ['tags:' + id, 'Tag · ' + lib.tags.find((t) => t.id === id)?.name]));
}
function selectionExtent(u) {
  const n = u.selection.size,
    total = u.matches.length;
  return { rendered: Math.min(total, u.limit), total, selected: n, all: n > 0 && n === total };
}
function excerptParts(md, terms) {
  const source = md.normalize('NFC').trim(),
    folded = source.toLowerCase();
  // Folded offsets can differ for characters such as capital dotted I.
  const offset = (i) => {
    if (source.length === folded.length) return i;
    let pos = 0,
      n = 0;
    for (const c of source) {
      if (n >= i) break;
      pos += c.length;
      n += c.toLowerCase().length;
    }
    return pos;
  };
  const matches = terms
    .map((t) => [folded.indexOf(t), t])
    .filter(([i]) => i >= 0)
    .sort((a, b) => a[0] - b[0] || b[1].length - a[1].length);
  if (!matches.length) return [];
  const start = offset(matches[0][0]);
  const before = Array.from(source.slice(Math.max(0, start - 22), start))
    .slice(-10)
    .join('');
  const tail = Array.from(source.slice(start, start + 128))
    .slice(0, 60)
    .join('');
  const stop = start + tail.length;
  const parts = [[false, (start > before.length ? '…' : '') + before]];
  let cursor = start;
  for (const [index, term] of matches) {
    const a = offset(index),
      b = Math.min(stop, offset(index + term.length));
    if (a >= stop) break;
    if (a < cursor) continue;
    if (a > cursor) parts.push([false, source.slice(cursor, a)]);
    parts.push([true, source.slice(a, b)]);
    cursor = b;
  }
  parts.push([false, source.slice(cursor, stop) + (stop < source.length ? '…' : '')]);
  return parts;
}

function restorationTarget(d) {
  return d.lifecycle === 'trash' && d.previousLifecycle === 'archived' ? 'archived' : 'active';
}
