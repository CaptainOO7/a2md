icons.library = '<path d="M4 4v16M8 4v16M12 4v16M16 4l5 15"/>';
icons.more =
  '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>';
icons.filters =
  '<path d="M3 7h5m4 0h9M3 17h10m4 0h4"/><circle cx="10" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>';
const emptyFilters = () => ({
  search: '',
  collection: '',
  review: '',
  delivery: '',
  format: '',
  source: '',
  tags: [],
});
const libraryUI = {
  ...emptyFilters(),
  scope: 'active',
  sort: 'modifiedAt',
  desc: true,
  selection: new Set(),
  detail: null,
  scroll: 0,
  limit: 60,
};
const scopes = { active: 'Active documents', archived: 'Archived', trash: 'Trash' };
const sortLabels = {
  name: 'Original filename',
  output: 'Markdown filename',
  modifiedAt: 'Last modified',
  createdAt: 'Created',
  revision: 'Revision',
};
const libButton = (text, action, cls = 'secondary') => actionButton(esc(text), action, cls);
const groupName = (kind, id) => library[kind].find((x) => x.id === id)?.name;
const libraryBack = (d) =>
  libraryUI.returnId === d.id ? btn('Documents', 'left', 'nav:documents') : '';
const unavailableLabel = (d) =>
  `<small class="missing-local">${d ? 'In Trash · Restore in Documents' : 'Local document deleted'}</small>`;
function reviewReference(id, label = 'Review') {
  const doc = localBy(id);
  return usableDoc(doc) ? btn(label, 'file', 'open:' + id) : unavailableLabel(doc);
}
function historicalRow(d) {
  return `<div class="file-row" data-filename="${esc(libraryKey(d.name + ' ' + d.output))}">${I('file')}<div class="doc-details"><strong>${esc(d.name)}</strong><small>${esc(d.output)}</small></div>${unavailableLabel(d.deletedAt ? null : d)}</div>`;
}
function collectionLinks() {
  return `<div class="collection-links"><div class="section-label">Collections ${ib('Create collection', 'plus', 'create-group:collections')}</div>${library.collections.map((c) => `<button class="nav ${screen === 'documents' && libraryUI.collection === c.id ? 'active' : ''}" title="${esc(c.name)}" data-action="collection:${c.id}">${I('folder')}<span class="label">${esc(c.name)}</span><small>${docs.filter((d) => d.lifecycle === 'active' && d.collectionId === c.id).length}</small></button>`).join('')}${!library.collections.length ? btn('New collection', 'folder', 'create-group:collections', 'nav') : ''}</div>`;
}
function groupOptions(current, filter = false) {
  const count = (id) =>
    docs.filter((d) => d.lifecycle === libraryUI.scope && d.collectionId === id).length;
  return (
    (filter ? option('', 'All collections', current) : '') +
    option(
      filter ? 'none' : '',
      'Uncollected' + (filter ? ' (' + count(null) + ')' : ''),
      current,
    ) +
    library.collections
      .map((x) => option(x.id, x.name + (filter ? ' (' + count(x.id) + ')' : ''), current))
      .join('')
  );
}
function libSelect(key, label, values, selected = libraryUI[key]) {
  return `<select aria-label="${label}" data-field="${key}">${option('', label, selected) + values.map((v) => option(v, v, selected)).join('')}</select>`;
}
function documentsPage() {
  const u = libraryUI;
  const extra = u.tags.length + Number(!!u.source) + Number(!!u.format);
  return `<div class="documents"><div class="library-heading"><h1>Documents</h1><div>${btn('Collections', 'folder', 'manage:collections') + btn('Tags', 'tagIcon', 'manage:tags') + btn('New document', 'plus', 'new', 'primary')}</div></div>
  <div class="scope-strip">${Object.entries(scopes)
    .map(
      ([k, v]) =>
        `<button aria-pressed="${k === u.scope}" data-action="scope:${k}">${v} <span>${docs.filter((d) => d.lifecycle === k).length}</span></button>`,
    )
    .join('')}</div>
  <div class="library-filters"><label>${I('search')}<input id="library-search" type="search" placeholder="Search names, tags or Markdown" aria-label="Search documents" value="${esc(u.search)}"></label>
  <select aria-label="Collection" data-field="collection">${groupOptions(u.collection, true)}</select>
  ${libSelect('review', 'All review states', ['Not reviewed', 'In review', 'Reviewed', 'Approved', 'Changes since approval'])}
  ${libSelect('delivery', 'All delivery states', [...new Set(['Not synced', 'Synced', 'Unsynced changes', ...docs.map(deliveryLabel)])])}
  ${btn('Filters' + (extra ? ' · ' + extra : ''), 'filters', 'filter-library') + libButton('Clear all', 'clear-library', 'clear-library')}</div>
  <div class="filter-chips">${filterChips(u, library)
    .map(([key, label]) =>
      actionButton(
        esc(label) + I('close'),
        'unfilter:' + key,
        'secondary',
        'aria-label="Remove ' + esc(label) + '"',
      ),
    )
    .join('')}</div>
  <div class="library-line"><span id="library-count" role="status"></span><div><select aria-label="Sort by" data-field="sort">${Object.entries(
    sortLabels,
  )
    .map(([k, v]) => option(k, v, u.sort))
    .join(
      '',
    )}</select>${ib(u.desc ? 'Descending, switch to ascending' : 'Ascending, switch to descending', u.desc ? 'down' : 'up', 'sort-order')}</div></div>
  <div id="bulk"></div><div class="library-body"><div class="library-scroll"></div><aside id="metadata" aria-label="Document details" hidden></aside></div></div>`;
}
icons.tagIcon = '<path d="M3 4v7l10 10 8-8L11 3H4z"/><circle cx="8" cy="8" r="1"/>';
const deliveryTone = (d) =>
  ({
    Synced: 'good',
    Synchronizing: 'busy',
    'Unsynced changes': 'changed',
    'Conflict pending': 'changed',
  })[deliveryLabel(d)] || (deliveryLabel(d).startsWith('Sync failed') ? 'bad' : '');
const libDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Unknown';
function excerptHTML(d, terms) {
  return excerptParts(d.md, terms)
    .map(([marked, text]) => (marked ? '<mark>' + esc(text) + '</mark>' : esc(text)))
    .join('');
}
function selectionLabel(u) {
  const { all, selected, total } = selectionExtent(u);
  return all
    ? 'All ' + total + ' matching documents selected'
    : selected + ' of ' + total + ' matches selected';
}
function documentRow(d, hit) {
  const u = libraryUI,
    names = d.tagIds.map((id) => groupName('tags', id));
  return `<tr data-doc="${d.id}" class="${u.detail === d.id ? 'inspected' : ''} ${u.selection.has(d.id) ? 'chosen' : ''}">
  <td><input type="checkbox" aria-label="Select ${esc(d.output)}" data-select="${d.id}" ${u.selection.has(d.id) ? 'checked' : ''}></td>
  <td><button class="doc-name" aria-controls="metadata" aria-expanded="${u.detail === d.id}" data-action="details:${d.id}" title="${esc(d.name + ' · ' + d.output)}">${glyph(d)}<span><strong>${esc(d.name)}</strong><small>${esc(d.output)}</small>${d.lifecycle === 'trash' ? '<small>Restore to ' + (restorationTarget(d) === 'archived' ? 'Archived' : 'Active') + '</small>' : ''}${hit ? '<small class="matched">' + excerptHTML(d, hit) + '</small>' : ''}</span></button></td>
  <td class="col-group"><span title="${esc(groupName('collections', d.collectionId))}">${esc(groupName('collections', d.collectionId) || 'Uncollected')}</span>${names.length ? `<small title="${esc(names.join(', '))}">${esc(names[0])}${names.length > 1 ? ' +' + (names.length - 1) : ''}</small>` : ''}</td>
  <td class="col-revision">r${d.revision}</td>
  <td class="col-review">${reviewBadge(d)}</td>
  <td class="col-status ${deliveryTone(d)}">${esc(deliveryLabel(d))}</td>
  <td class="col-date" title="${d.modifiedAt ? stamp(d.modifiedAt) : 'Unknown'}">${libDate(d.modifiedAt)}</td>
  <td><div class="library-actions">${d.lifecycle === 'trash' ? libButton('Restore', 'restore-doc:' + d.id) : libButton('Open', 'open:' + d.id)}${ib('Actions for ' + d.output, 'more', 'doc-menu:' + d.id)}</div></td></tr>`;
}
function updateLibraryRows() {
  if (screen !== 'documents') return;
  const u = libraryUI,
    list = $('.library-scroll'),
    top = list.scrollTop;
  const focused = list.parentElement.contains(document.activeElement)
    ? document.activeElement
    : null;
  const { rows, matchedTerms } = queryDocuments(library, docs, u, deliveryLabel);
  u.matches = rows.map((d) => d.id);
  const visible = new Set(u.matches);
  for (const id of u.selection) if (!visible.has(id)) u.selection.delete(id);
  if (!visible.has(u.detail)) u.detail = null;
  const filtered = u.search || u.tags.length || u.source || u.format || u.delivery || u.review;
  const empty = filtered
    ? 'No matching documents'
    : u.collection
      ? 'This collection is empty'
      : u.scope === 'trash'
        ? 'Trash is empty'
        : u.scope === 'archived'
          ? 'No archived documents'
          : docs.length
            ? 'No active documents'
            : 'Your document library is empty';
  $('#library-count').textContent =
    selectionExtent(u).rendered +
    ' shown · ' +
    rows.length +
    ' matching document' +
    (rows.length === 1 ? '' : 's') +
    ' · ' +
    (u.desc ? 'Descending' : 'Ascending');
  list.innerHTML = rows.length
    ? `<table class="documents-table"><thead><tr><th scope="col"><input type="checkbox" id="all-matching" aria-label="Select all ${rows.length} matching documents" title="Select all matching documents"></th><th scope="col">Document</th><th scope="col" class="col-group">Collection / tags</th><th scope="col" class="col-revision">Rev.</th><th scope="col" class="col-review">Review</th><th scope="col" class="col-status">Delivery</th><th scope="col" class="col-date">Modified</th><th scope="col">Actions</th></tr></thead><tbody>${rows
        .slice(0, u.limit)
        .map((d) => documentRow(d, matchedTerms.get(d.id)))
        .join(
          '',
        )}</tbody></table>${rows.length > u.limit ? libButton('Show more · ' + (rows.length - u.limit) + ' remaining', 'load-docs', 'secondary load-docs') : ''}`
    : `<div class="library-empty">${I('library')}<h2>${empty}</h2>${filtered || u.collection ? libButton('Clear filters', 'clear-library') : u.scope === 'active' ? btn('New document', 'plus', 'new', 'primary') : '<p>Documents you move here will appear in this view.</p>'}</div>`;
  const column = { name: 2, output: 2, revision: 4, modifiedAt: 7 }[u.sort];
  if (column)
    $(`.documents-table th:nth-child(${column})`)?.setAttribute(
      'aria-sort',
      u.desc ? 'descending' : 'ascending',
    );
  updateSelection();
  showMetadata();
  list.scrollTop = top;
  if (focused) {
    const { action, select } = focused.dataset;
    const target = focused.id
      ? document.getElementById(focused.id)
      : action
        ? list.parentElement.querySelector('[data-action="' + CSS.escape(action) + '"]')
        : select
          ? list.querySelector('[data-select="' + CSS.escape(select) + '"]')
          : null;
    (target || $('#library-search')).focus({ preventScroll: true });
  }
}
function updateSelection() {
  const u = libraryUI,
    count = u.selection.size,
    all = $('#all-matching');
  if (all) {
    all.checked = count === u.matches.length;
    all.indeterminate = !!count && !all.checked;
  }
  $('#bulk').innerHTML = !count
    ? ''
    : `<strong role="status">${selectionLabel(u)}</strong>
  ${u.scope === 'trash' ? libButton('Restore', 'restore-doc') + libButton('Delete permanently', 'delete-doc', 'secondary danger') : libButton('Move', 'move-doc') + libButton('Add tags', 'add-tags') + libButton('Remove tags', 'remove-tags') + libButton(u.scope === 'active' ? 'Archive' : 'Restore', u.scope === 'active' ? 'archive-doc' : 'restore-doc') + libButton('Move to Trash', 'trash-doc') + btn('Sync selected', 'upload', 'library-sync', 'primary')}${ib('Clear selection', 'close', 'clear-selection')}`;
}
function showMetadata(focus = false) {
  const u = libraryUI,
    d = localBy(u.detail),
    panel = $('#metadata');
  panel.hidden = !d;
  for (const button of document.querySelectorAll('.doc-name'))
    button.setAttribute('aria-expanded', button.dataset.action === 'details:' + d?.id);
  if (!d) {
    panel.replaceChildren();
    return;
  }
  const live = usableDoc(d),
    files = delivery.files.filter((f) => f.docId === d.id);
  const info = (label, value) =>
    `<div class="meta-pair"><span>${label}</span><strong>${esc(value)}</strong></div>`;
  const section = (label) => `<h3>${label}</h3>`;
  const scroll = focus ? 0 : panel.querySelector('.meta-scroll')?.scrollTop || 0;
  panel.innerHTML = `<div class="ship-title"><strong>Document details</strong>${ib('Close details', 'close', 'close-details')}</div><div class="meta-name">${glyph(d)}<div><strong title="${esc(d.name)}">${esc(d.name)}</strong><small title="${esc(d.output)}">${esc(d.output)}</small></div></div>
 <div class="meta-scroll">
  ${live ? `<div class="library-actions">${btn('Open', 'file', 'open:' + d.id, 'primary') + btn('Sync', 'upload', 'library-sync:' + d.id) + ib('More actions', 'more', 'doc-menu:' + d.id)}</div>` : '<p>Restore this document from Trash to edit or synchronize it.</p>'}
  ${section('Organization') + info('Lifecycle', d.lifecycle === 'active' ? 'Active' : scopes[d.lifecycle])}
  ${d.archivedAt ? info('Archived', stamp(d.archivedAt)) : ''}
  ${d.trashedAt ? info('Trashed', stamp(d.trashedAt)) + info('Restore to', restorationTarget(d) === 'archived' ? 'Archived' : 'Active') : ''}
  ${live ? `<label>Collection<select id="meta-collection">${groupOptions(d.collectionId || '')}</select></label>` : info('Collection', groupName('collections', d.collectionId) || 'Uncollected')}
  <div class="tag-chips">${d.tagIds.map((id) => `<span>${esc(groupName('tags', id))}${live ? ib('Remove ' + groupName('tags', id), 'close', 'untag:' + id) : ''}</span>`).join('')}${live ? libButton('+ Add tags', 'add-tags:' + d.id, 'clear-library') : ''}</div>
  ${section('Source and revision') + info('Source', d.type + ' · ' + d.size) + info('Availability', sourceState(d))}
  ${live && d.imported && !d.url ? libButton('Reselect original', 'relink:' + d.id) : ''}
  ${info('Created', d.createdAt ? stamp(d.createdAt) : 'Unknown') + info('Modified', d.modifiedAt ? stamp(d.modifiedAt) : 'Unknown') + info('Markdown', 'Revision ' + d.revision)}
  ${section('Review') + info('Status', reviewLabel(d)) + info('Approval', approvedNow(d) ? 'Current revision' : d.review.approval ? 'Previous decision · r' + d.review.approval.revision : 'Not approved') + info('Open or recheck', d.findings ? blockers(d).length : 'Unavailable')}
  ${section('Delivery') + info('Status', deliveryLabel(d))}
  ${files.map((f) => `<button class="remote-detail" data-action="snapshot:${f.id}">${esc(destinationBy(f.destination).name)} · r${f.revision} · ${matchesCopy(f, d) ? 'Current' : 'Older copy'}<small>${esc(f.folder + f.filename)}</small></button>`).join('')}
  ${libButton('Synchronization history', 'audit:' + d.id, 'clear-library')}
  ${live ? `<div class="library-actions">${d.lifecycle === 'active' ? libButton('Archive', 'archive-doc:' + d.id) : libButton('Restore', 'restore-doc:' + d.id)}${libButton('Move to Trash', 'trash-doc:' + d.id)}</div>` : ''}
  </div>`;
  panel.querySelector('.meta-scroll').scrollTop = scroll;
  if (focus) panel.querySelector('button').focus();
}
function bindLibrary() {
  updateLibraryRows();
  const list = $('.library-scroll');
  list.scrollTop = libraryUI.scroll;
  list.onscroll = () => {
    if (list.isConnected) libraryUI.scroll = list.scrollTop;
  };
}
function libraryRender(action) {
  const y = $('.sidebar')?.scrollTop || 0;
  render();
  $('.sidebar').scrollTop = y;
  if (action) focusAction(action);
}
function clearLibrarySelection() {
  libraryUI.selection.clear();
  libraryUI.detail = null;
  libraryUI.limit = 60;
  libraryUI.scroll = 0;
  if ($('.library-scroll')) $('.library-scroll').scrollTop = 0;
}
function commitLibrary(message, action) {
  save();
  libraryRender(action);
  const text = storageFailed ? 'Changes in memory only. Browser storage unavailable.' : message;
  announce(text);
  toast(text);
}
function libraryDialog(trigger, title, body, submit, apply, danger = false) {
  if ($('#modal').open) closeDialog();
  deliveryDialog(
    trigger,
    title,
    `<form id="library-form">${body}<div id="library-error" class="bad" role="alert"></div>
  <div class="dialog-actions">${cancelButton()}${submit ? `<button type="submit" class="${danger ? 'erase' : 'primary'}">${submit}</button>` : ''}</div></form>`,
  );
  $('#library-form').onsubmit = (e) => {
    e.preventDefault();
    if (!apply) return;
    try {
      apply();
    } catch (error) {
      $('#library-error').textContent = error.message;
    }
  };
  $('#library-form input:not([type=checkbox]),#library-form select,#library-form button')?.focus();
}
function finishLibrary(message, action) {
  closeDialog();
  commitLibrary(message, action || 'nav:documents');
}
function manageGroups(trigger, kind) {
  const label = kind === 'tags' ? 'tag' : 'collection';
  const body = `<p>${label === 'tag' ? 'Assign multiple tags to a document.' : 'Each document can belong to one collection.'}</p>${btn('Create ' + label, 'plus', 'create-group:' + kind)}
  <div class="manage-list">${library[kind].map((x) => `<div><span>${esc(x.name)}</span>${libButton('Rename', 'rename-group:' + kind + ':' + x.id)}${libButton('Delete', 'drop-group:' + kind + ':' + x.id)}</div>`).join('')}</div>`;
  libraryDialog(trigger, kind === 'tags' ? 'Tags' : 'Collections', body);
}
function groupDialog(trigger, action, kind, id) {
  const label = kind === 'tags' ? 'tag' : 'collection',
    old = groupName(kind, id);
  if (action === 'drop-group') {
    libraryDialog(
      trigger,
      'Delete ' + label,
      `<p>Delete <strong>${esc(old)}</strong>? ${kind === 'tags' ? 'This tag will be removed from all documents.' : 'Associated documents will become uncollected.'} No documents will be deleted.</p>`,
      'Delete ' + label,
      () => {
        removeName(library, docs, kind, id);
        if (libraryUI.collection === id) libraryUI.collection = '';
        libraryUI.tags = libraryUI.tags.filter((t) => t !== id);
        clearLibrarySelection();
        finishLibrary('Removed ' + label, 'manage:' + kind);
      },
      true,
    );
    return;
  }
  const verb = id ? 'Rename' : 'Create';
  libraryDialog(
    trigger,
    verb + ' ' + label,
    `<label class="field">${label === 'tag' ? 'Tag' : 'Collection'} name<input id="group-name" maxlength="80" value="${esc(old)}"></label>`,
    verb + ' ' + label,
    () => {
      saveName(library[kind], $('#group-name').value, id);
      closeDialog();
      if (screen === 'documents')
        commitLibrary(id ? 'Name updated' : 'Created ' + label, 'manage:' + kind);
      else {
        save();
        $('.sidebar').outerHTML = sidebar();
        focusAction('create-group:collections');
      }
    },
  );
}
function tagChoices(chosen, options = library.tags) {
  return `<div class="tag-options">${options.map((t) => `<label><input type="checkbox" value="${t.id}" ${chosen.includes(t.id) ? 'checked' : ''}>${esc(t.name)}</label>`).join('') || '<small>No tags available</small>'}</div>`;
}
const checkedTags = () =>
  [...document.querySelectorAll('.tag-options input:checked')].map((x) => x.value);
function filterDialog(b) {
  const u = libraryUI;
  libraryDialog(
    b,
    'More filters',
    `<label class="field">Source format${libSelect('format', 'All formats', ['PDF', 'PPT', 'IMG'])}</label><label class="field">Source availability${libSelect('source', 'All sources', ['Mock source', 'Available locally', 'Original unavailable'])}</label><p>Match all selected tags</p>${tagChoices(u.tags)}`,
    'Apply filters',
    () => {
      for (const field of $('#library-form').querySelectorAll('[data-field]'))
        u[field.dataset.field] = field.value;
      u.tags = checkedTags();
      clearLibrarySelection();
      closeDialog();
      libraryRender('filter-library');
    },
  );
}
function organizeDialog(trigger, action, items) {
  const move = action === 'move-doc',
    add = action === 'add-tags',
    label = move ? 'Move to collection' : add ? 'Add tags' : 'Remove tags';
  const count = items.length;
  const options = library.tags.filter((x) => add || items.some((d) => d.tagIds.includes(x.id)));
  const existing = add
    ? options.filter((t) => items.every((d) => d.tagIds.includes(t.id))).map((t) => t.id)
    : [];
  libraryDialog(
    trigger,
    label,
    `<p>${count === 1 ? esc(items[0].output) : selectionLabel(libraryUI)}</p>${move ? `<label class="field">Collection<select id="move-target">${groupOptions(count === 1 ? items[0].collectionId : '')}</select></label>` : tagChoices(existing, options)}
  ${add || move ? `<label class="field">Or create a ${move ? 'collection' : 'tag'}<input maxlength="80" id="new-group" placeholder="New name (optional)"></label>` : ''}`,
    label,
    () => {
      const ids = move ? [$('#move-target').value] : checkedTags();
      if ($('#new-group')?.value) {
        const created = saveName(move ? library.collections : library.tags, $('#new-group').value);
        if (move) ids.length = 0;
        ids.push(created.id);
      }
      if (!ids.length) throw Error('Choose at least one tag.');
      for (const d of items) organize(d, move ? 'move' : add ? 'add' : 'remove', ids);
      finishLibrary(
        count + ' document(s) updated',
        libraryUI.detail ? 'close-details' : 'nav:documents',
      );
    },
  );
}
function lifecycleDialog(trigger, action, items) {
  const verb = {
    archive: 'Archive',
    restore: 'Restore',
    trash: 'Move to Trash',
    delete: 'Delete permanently',
  }[action];
  const block = (d) => ['trash', 'delete'].includes(action) && blockingRun(d, runs, delivery.runs);
  const allowed = items.filter((d) => !block(d)),
    blocked = items.filter(block);
  const name = items.length === 1 ? esc(items[0].output) : selectionLabel(libraryUI);
  const archived = items.filter((d) => restorationTarget(d) === 'archived').length;
  const reason = {
    archive: 'Archived documents remain available for review and synchronization.',
    restore: [
      archived < items.length ? 'Restore to Active · ' + (items.length - archived) : '',
      archived ? 'Restore to Archived · ' + archived : '',
    ]
      .filter(Boolean)
      .join(' / '),
    trash: 'Restore from Trash before editing or synchronizing. Delivered copies are retained.',
    delete:
      'This permanently removes the editable local document and its library metadata. Restoration is impossible. Simulated remote copies, operation history and delivery snapshots remain. This does not erase historical content.',
  }[action];
  const operation = blocked.length ? block(blocked[0]) : null;
  const warning = blocked.length
    ? `<p class="changed">${allowed.length} eligible · ${blocked.length} blocked by active or waiting work. Finish, skip or cancel that work first.</p>${btn('Open active run', 'clock', 'blocked-run')}`
    : '';
  libraryDialog(
    trigger,
    verb,
    `<p><strong>${name}</strong></p><p>${reason}</p>${warning}${blocked.length && allowed.length ? `<p>Only these eligible files will change: ${allowed.map((d) => esc(d.output)).join(', ')}</p>` : ''}`,
    allowed.length ? verb + (items.length > 1 ? ' (' + allowed.length + ')' : '') : '',
    () => {
      if (!allowed.length || allowed.some(block))
        throw Error('The operation changed. Check active work again.');
      const current = D();
      for (const d of allowed) {
        if (!changeLifecycle(d, action, docs, library, runs, delivery.runs))
          throw Error('This document is no longer eligible.');
        if (action === 'delete') {
          for (const r of runs)
            for (const item of r.items) if (item.reviewId === d.id) delete item.url;
          if (d.url) URL.revokeObjectURL(d.url);
          editorPositions.delete(d.id);
          reviewViews.delete(d.id);
          toolsByDoc.delete(d.id);
          if (libraryUI.returnId === d.id) libraryUI.returnId = null;
        }
      }
      active =
        docs.includes(current) && usableDoc(current)
          ? docs.indexOf(current)
          : docs.findIndex((d) => d.lifecycle === 'active');
      if (active < 0 && stage === 'review') stage = 'import';
      if (current !== D()) {
        mode = 'split';
        page = 1;
        fit = 'page';
        tab = 'editor';
        ratio = 50;
      }
      libraryUI.selection.clear();
      libraryUI.detail = null;
      finishLibrary(
        verb + ' · ' + allowed.length + (allowed.length === 1 ? ' document' : ' documents'),
        'scope:' + libraryUI.scope,
      );
    },
    action === 'delete',
  );
  if (operation)
    $('[data-action="blocked-run"]').onclick = () => {
      closeDialog();
      const [type, id] = operation.split(':');
      if (type === 'delivery') showDelivery(deliveryBy(id));
      else showRun(findRun(id));
    };
}
function relinkDialog(b, d) {
  const item = findRun(d.runId)?.items.find((x) => x.reviewId === d.id);
  libraryDialog(
    b,
    'Reselect original',
    `<p>Choose ${esc(d.name)}. ${item?.key ? 'Name, byte size and modification time must match.' : 'Only available metadata can be compared.'} This is an advisory check and cannot prove identical bytes. The Markdown stays unchanged.</p><label class="field">Original file<input type="file" id="original"></label>`,
    'Attach for this session',
    () => {
      const file = $('#original').files[0];
      if (
        !file ||
        file.name !== d.name ||
        (item?.key && item.key !== fileKey(file)) ||
        (item?.bytes != null && item.bytes !== file.size)
      )
        throw Error('Choose the original matching file.');
      const form = $('#library-form');
      form.querySelector('[type=submit]').disabled = true;
      inspectFile(file)
        .then((source) => {
          if (
            !form.isConnected ||
            !usableDoc(d) ||
            d.url ||
            source.type !== d.type ||
            (!item?.key && source.size !== d.size)
          ) {
            URL.revokeObjectURL(source.url);
            if (form.isConnected) throw Error('File metadata does not match.');
            return;
          }
          d.url = source.url;
          if (item) item.url = d.url;
          finishLibrary('Original available for this session', 'close-details');
        })
        .catch((error) => {
          if (form.isConnected) {
            $('#library-error').textContent = error.message;
            form.querySelector('[type=submit]').disabled = false;
          }
        });
    },
  );
}
function rowMenu(b, d) {
  const actions =
    d.lifecycle === 'trash'
      ? ['restore-doc', 'delete-doc']
      : [
          'move-doc',
          'add-tags',
          'remove-tags',
          d.lifecycle === 'active' ? 'archive-doc' : 'restore-doc',
          'trash-doc',
          'library-sync',
        ];
  const labels = {
    'move-doc': 'Move to collection',
    'add-tags': 'Add tags',
    'remove-tags': 'Remove tags',
    'archive-doc': 'Archive',
    'restore-doc': 'Restore',
    'trash-doc': 'Move to Trash',
    'delete-doc': 'Delete permanently',
    'library-sync': 'Synchronize',
  };
  libraryDialog(
    b,
    'Document actions',
    `<p>${esc(d.output)}</p><div class="library-actions">${actions.map((a) => actionButton(labels[a], a + ':' + d.id, 'secondary' + (a === 'delete-doc' ? ' danger' : ''), 'type="button"')).join('')}</div>`,
  );
}
function inspectDocument(id) {
  libraryUI.detail = id;
  for (const row of document.querySelectorAll('[data-doc]'))
    row.classList.toggle('inspected', row.dataset.doc === id);
  showMetadata(true);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]'),
    row = e.target.closest('[data-doc]'),
    u = libraryUI;
  if (!b) {
    if (row && !e.target.closest('input,button')) inspectDocument(row.dataset.doc);
    return;
  }
  const [action, id, key] = b.dataset.action.split(':');
  if (action === 'create-group' && !$('#modal').open) {
    groupDialog(b, action, id);
    return;
  }
  if (screen !== 'documents' || b.disabled) return;
  if (!b.isConnected) return;
  const selection = () =>
    id ? [localBy(id)] : u.matches.filter((x) => u.selection.has(x)).map(localBy);
  switch (action) {
    case 'details':
      inspectDocument(id);
      break;
    case 'close-details': {
      const old = u.detail;
      u.detail = null;
      showMetadata();
      $('.inspected')?.classList.remove('inspected');
      focusAction('details:' + old);
      break;
    }
    case 'clear-selection':
      u.selection.clear();
      updateLibraryRows();
      $('#all-matching')?.focus();
      break;
    case 'unfilter':
      if (id === 'tags') u.tags = u.tags.filter((t) => t !== key);
      else u[id] = '';
      clearLibrarySelection();
      libraryRender('filter-library');
      break;
    case 'clear-library':
      Object.assign(u, emptyFilters());
      clearLibrarySelection();
      libraryRender('clear-library');
      break;
    case 'scope':
      u.scope = id;
      clearLibrarySelection();
      libraryRender('scope:' + id);
      break;
    case 'sort-order':
      u.desc = !u.desc;
      u.scroll = 0;
      libraryRender('sort-order');
      break;
    case 'load-docs':
      u.limit += 60;
      updateLibraryRows();
      focusAction('load-docs');
      break;
    case 'filter-library':
      filterDialog(b);
      break;
    case 'manage':
      manageGroups(b, id);
      break;
    case 'create-group':
    case 'rename-group':
    case 'drop-group':
      groupDialog(restoreFocus, action, id, key);
      break;
    case 'doc-menu':
      rowMenu(b, localBy(id));
      break;
    case 'untag':
      organize(localBy(u.detail), 'remove', [id]);
      commitLibrary('Tag removed', 'close-details');
      break;
    case 'relink':
      relinkDialog(b, localBy(id));
      break;
    case 'move-doc':
    case 'add-tags':
    case 'remove-tags':
      organizeDialog($('#modal').open ? restoreFocus : b, action, selection());
      break;
    case 'archive-doc':
    case 'restore-doc':
    case 'trash-doc':
    case 'delete-doc':
      lifecycleDialog($('#modal').open ? restoreFocus : b, action.split('-')[0], selection());
      break;
    case 'library-sync': {
      const trigger = $('#modal').open ? restoreFocus : b;
      if ($('#modal').open) closeDialog();
      prepareDelivery(trigger, selection(), { fromLibrary: true });
      break;
    }
  }
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action^="collection:"]');
  if (!b) return;
  rememberView();
  screen = 'documents';
  if (compact.matches) collapsed = true;
  Object.assign(libraryUI, emptyFilters(), {
    scope: 'active',
    collection: b.dataset.action.slice(11),
  });
  clearLibrarySelection();
  libraryRender();
});
document.addEventListener('change', (e) => {
  if (screen !== 'documents' || $('#modal').open) return;
  const el = e.target,
    u = libraryUI;
  if (el.id === 'meta-collection') {
    organize(localBy(u.detail), 'move', [el.value]);
    commitLibrary('Collection updated', 'close-details');
    return;
  }
  if (el.dataset.field) {
    u[el.dataset.field] = el.value;
    if (el.dataset.field !== 'sort') clearLibrarySelection();
    u.scroll = 0;
    libraryRender();
    $('[data-field="' + el.dataset.field + '"]').focus();
    return;
  }
  if (el.id === 'all-matching') {
    u.selection = new Set(el.checked ? u.matches : []);
    for (const c of document.querySelectorAll('[data-select]')) {
      c.checked = el.checked;
      c.closest('tr').classList.toggle('chosen', el.checked);
    }
  } else if (el.dataset.select) {
    if (el.checked) u.selection.add(el.dataset.select);
    else u.selection.delete(el.dataset.select);
    el.closest('tr').classList.toggle('chosen', el.checked);
  } else return;
  updateSelection();
});
document.addEventListener('input', (e) => {
  if (e.target.id !== 'library-search') return;
  clearLibrarySelection();
  libraryUI.search = e.target.value;
  updateLibraryRows();
});
document.addEventListener('keydown', (e) => {
  if (screen === 'documents' && libraryUI.detail && e.key === 'Escape' && !$('#modal').open) {
    e.preventDefault();
    $('[data-action="close-details"]').click();
  }
});
