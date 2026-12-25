const delivery = deliveryStore(restored?.delivery, docs);
const uploads = new DeliveryQueue(delivery, deliveryChanged, globalThis, (id) =>
  usableDoc(localBy(id)),
);
const destinationBy = (id) => delivery.destinations.find((x) => x.id === id);
const localBy = (id) => docs.find((x) => x.id === id);
const deliveryBy = (id) => delivery.runs.find((x) => x.id === id);
const currentCopy = (d) => delivery.files.find((f) => matchesCopy(f, d));
const stamp = (value) =>
  new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' });
const bytes = (n) => (n < 1024 ? n + ' B' : (n / 1024).toFixed(1) + ' KB');
const pathOf = (f) => destinationBy(f.destination).name + ' · ' + f.folder + f.filename;
let viewedDelivery, historyDoc;
const syncButton = (d) =>
  delivery.files.some((f) => f.docId === d.id) ? 'Sync again' : 'Sync to cloud';
const syncNames = {
  queued: 'Waiting',
  synchronizing: 'Synchronizing',
  conflict: 'Conflict pending',
  succeeded: 'Synced',
  failed: 'Sync failed',
  canceled: 'Canceled',
  interrupted: 'Interrupted',
  skipped: 'Skipped',
};
const statusTone = (s) =>
  ({
    succeeded: 'good',
    failed: 'bad',
    synchronizing: 'busy',
    conflict: 'changed',
    interrupted: 'changed',
  })[s] || '';
function deliveryLabel(d) {
  const job = uploads.current?.jobs.find((j) => j.snapshot.docId === d.id && inFlight(j));
  if (job) return syncNames[job.status];
  const last = delivery.history.find((a) => a.docId === d.id);
  if (last?.outcome === 'failed')
    return currentCopy(d)
      ? 'Sync failed · Copy current'
      : delivery.files.some((f) => f.docId === d.id)
        ? 'Sync failed · Older copy'
        : 'Sync failed';
  if (last?.outcome === 'interrupted') return 'Interrupted';
  if (currentCopy(d)) return 'Synced';
  if (delivery.files.some((f) => f.docId === d.id)) return 'Unsynced changes';
  return d.legacySync ? 'Legacy · Unverified' : 'Not synced';
}
function tag(d) {
  const label = deliveryLabel(d),
    copies = copyContext(delivery, d);
  const detail =
    ' · Local r' +
    d.revision +
    (copies.length
      ? copies
          .map(
            ({ file, current }) =>
              ' · ' + pathOf(file) + ' · r' + file.revision + (current ? ' current' : ' older'),
          )
          .join('')
      : d.legacySync
        ? ' · Legacy unverified'
        : ' · No delivered copies');
  return `<button class="tag ${label === 'Synced' ? '' : label === 'Synchronizing' ? 'busy' : 'unsynced'}" data-action="audit:${d.id}" title="Synchronization history${esc(detail)}" aria-label="${label} · Synchronization history${esc(detail)}">${I(label === 'Synced' ? 'check' : 'history')}${label}</button>`;
}
const deliveryTotal = (r) => r.jobs.filter((j) => !inFlight(j)).length + '/' + r.jobs.length;
function deliveryLink() {
  const r = uploads.current || deliveryBy(delivery.latestRun) || delivery.runs[0];
  if (!r) return '';
  const label = deliveryBusy(r)
    ? (r.jobs.some((j) => j.status === 'conflict') ? 'Conflict' : 'Synchronizing') +
      ' · ' +
      deliveryTotal(r)
    : r.jobs.some((j) => j.status === 'interrupted')
      ? 'Recover sync'
      : 'Sync results';
  return btn(
    label,
    'cloud',
    'delivery:' + r.id,
    'secondary delivery-link' + (label.startsWith('Synchronizing') ? ' busy' : ''),
  );
}
function showDelivery(r) {
  rememberView();
  if (compact.matches) collapsed = true;
  if ($('#toast .toast') && !$('#toast button')) $('#toast').replaceChildren();
  viewedDelivery = r;
  screen = 'deliveries';
  render();
  focusAction();
}
function deliveryChanged(run, tick) {
  if (!tick) refreshManagement();
  const here = screen === 'deliveries' && viewedDelivery === run;
  if (tick) {
    const j = run.jobs.find((j) => j.status === 'synchronizing');
    if (here && $('#upload-meter')) {
      $('#upload-meter').value = j.percent;
      $('#upload-value').textContent = j.percent + '%';
    }
    return;
  }
  if (!deliveryBusy(run)) {
    const c = deliveryCounts(run);
    operationFinished('Delivery finished · ' + c.succeeded + ' synced · ' + c.failed + ' failed');
  }
  save();
  $('#delivery-link').innerHTML = deliveryLink();
  const activeTag = $('.main-head .tag');
  if (activeTag) {
    const focused = activeTag === document.activeElement;
    activeTag.outerHTML = tag(D());
    if (focused) $('.main-head .tag').focus();
    const b = $('[data-action="sync"]');
    b.lastElementChild.textContent = b.title = syncButton(D());
    b.setAttribute('aria-label', b.title);
  }
  for (const b of document.querySelectorAll('.recent'))
    b.querySelector('small').textContent = recentStatus(localBy(b.dataset.action.slice(5)));
  if (here) {
    const old = document.activeElement.dataset.action,
      top = $('.dispatch').scrollTop;
    $('.main').innerHTML = deliveryPage();
    $('.dispatch').scrollTop = top;
    if (old && !$('#modal').open && !document.activeElement.closest('.top,.sidebar'))
      focusAction(old);
  }
  if (screen === 'cloud' || screen === 'activity') refreshRecords();
  if (screen === 'documents') updateLibraryRows();
  if (screen === 'history')
    document
      .querySelectorAll('.file-row .tag')
      .forEach((b) => (b.outerHTML = tag(localBy(b.dataset.action.slice(6)))));
  const conflict = run.jobs.some((j) => j.status === 'conflict');
  const msg = conflict
    ? 'Conflict pending · Choose a resolution'
    : deliveryBusy(run)
      ? 'Synchronizing · ' + deliveryTotal(run)
      : 'Sync finished · ' +
        run.jobs.filter((j) => j.status === 'succeeded').length +
        ' of ' +
        run.jobs.length +
        ' synced';
  announce(msg);
  if (!here && (conflict || !deliveryBusy(run))) toast(msg);
}
function deliveryDialog(trigger, title, content, wide = false) {
  restoreFocus = trigger;
  const m = $('#modal');
  m.innerHTML = `<div class="overlay"><section class="dialog ship-dialog ${wide ? 'wide' : ''}"><div class="ship-title"><h2 id="ship-title">${title}</h2>${ib('Close', 'close', 'closemodal')}</div>${content}</section></div>`;
  m.setAttribute('aria-labelledby', 'ship-title');
  const description = m.querySelector('.ship-dialog > p');
  if (description) {
    description.id ||= 'ship-description';
    m.setAttribute('aria-describedby', description.id);
  } else m.removeAttribute('aria-describedby');
  m.showModal();
}
const option = (id, label, chosen) =>
  `<option value="${esc(id)}" ${chosen === id ? 'selected' : ''}>${esc(label)}</option>`;
const destinations = (id) => delivery.destinations.map((d) => option(d.id, d.name, id)).join('');
const ackBox = (msg) =>
  `<div class="draft-note">${esc(msg)}<label><input type="checkbox" id="ack">I understand and accept this delivery.</label></div>`;
const cancelButton = () => actionButton('Cancel', 'closemodal', 'secondary', 'type="button"');
const canResend = (j) => usableDoc(localBy(j.snapshot.docId));
const canRetryDelivery = (j) => retryableSync(j) && canResend(j);
function prepareDelivery(trigger, documents, batch = null, simulation = null) {
  if (documents.some((d) => !usableDoc(d)))
    return toast('Only available local documents can be synchronized.');
  if (!documents.length) return;
  if (uploads.current) {
    showDelivery(uploads.current);
    toast('One synchronization run is active.');
    return;
  }
  const dest =
    destinationBy(simulation?.destination || prefs.destinationId) ||
    delivery.destinations.find((d) => d.name === prefs.destination) ||
    delivery.destinations[0];
  const row = (d) =>
    `<div class="ship-source">${batch ? `<input type="checkbox" data-pick="${d.id}" aria-label="Include ${esc(d.output)}" checked>` : I('file')}<div><strong>${esc(d.output)}</strong><small data-review="${d.id}"></small></div></div>`;
  deliveryDialog(
    trigger,
    batch ? 'Sync selected documents' : 'Sync to cloud',
    `
    <p>Simulated delivery · Markdown only. Files stay in this browser.</p>
    ${batch ? '<div class="ship-controls"><button class="secondary" id="pick-all">Select all</button><button class="secondary" id="approved-only">Approved only</button><span id="selection-summary"></span></div>' : ''}
    <div class="pick-list">${documents.map(row).join('')}</div>
    <label class="field">Destination<select id="destination">${destinations(dest.id)}</select></label>
    <div class="folder-pair"><label class="field">Browse folders<select id="browse-folders"></select></label>
    <label class="field">Folder path<input id="folder" value="${esc(simulation?.folder || prefs.folder)}" placeholder="/Documents/"></label></div>
    <div class="target-path" id="paths"></div>
    <div id="gate" aria-live="polite"></div><div id="ship-error" role="alert"></div>
    ${simulation?.failure ? '<div class="draft-note" id="armed">Failure armed · Last selected file in this delivery only. <button type="button" class="secondary" id="disarm">Disarm</button></div>' : ''}
    <div class="dialog-actions">${batch ? btn('Return to review', 'file', 'backreview') : ''}${cancelButton()}${btn(batch ? 'Sync selected' : 'Sync document', 'upload', 'confirmsync', 'primary')}</div>`,
    !!batch,
  );
  const destination = $('#destination'),
    folder = $('#folder'),
    browse = $('#browse-folders'),
    confirm = $('[data-action="confirmsync"]');
  let armed = !!simulation?.failure;
  if ($('#disarm'))
    $('#disarm').onclick = () => {
      armed = false;
      $('#armed').textContent = 'Failure disarmed. Normal delivery applies.';
    };
  const picks = [...document.querySelectorAll('[data-pick]')];
  const chosen = () => documents.filter((d, i) => !batch || picks[i].checked);
  let approvedOnly = false,
    signature;
  function folders() {
    const known = destinationBy(destination.value).folders;
    browse.innerHTML =
      option('', 'Custom folder', '') +
      known.map((path) => option(path, path, folder.value)).join('');
  }
  function path() {
    const dir = normalizeFolder(folder.value),
      target = destinationBy(destination.value);
    return target?.folders.find((x) => dir && folderKey(x) === folderKey(dir)) || dir;
  }
  function validate() {
    const dir = path(),
      selected = chosen(),
      target = destinationBy(destination.value);
    const error = !target
      ? 'Choose a destination.'
      : !dir
        ? 'Enter a folder such as /Notes/. Avoid reserved characters and dot segments.'
        : !selected.length
          ? 'Select at least one converted document.'
          : '';
    $('#ship-error').textContent = error;
    confirm.disabled = !!error || !!($('#ack') && !$('#ack').checked);
    browse.value = target?.folders.includes(dir) ? dir : '';
    $('#paths').innerHTML =
      !dir || !target
        ? ''
        : `<span>${target.folders.includes(dir) ? 'Delivery path' : 'Create folder on confirmation'} · ${esc(target.name)}</span>${selected.map((d) => `<div>${esc(dir + d.output)}</div>`).join('')}`;
  }
  function refresh() {
    documents.forEach((d, i) => {
      if (approvedOnly) picks[i].checked = approvedNow(d);
      $('[data-review="' + d.id + '"]').textContent =
        'Revision ' +
        d.revision +
        ' · ' +
        reviewLabel(d) +
        (d.legacySync && !currentCopy(d) ? ' · Legacy sync unverified' : '');
    });
    const selected = chosen(),
      drafts = selected.filter((d) => !approvedNow(d)),
      n = selected.length;
    signature = JSON.stringify(selected.map(reviewSignature));
    if (batch)
      $('#selection-summary').textContent =
        n + ' selected · ' + (n - drafts.length) + ' approved · ' + drafts.length + ' unapproved';
    const issues = drafts.reduce((a, d) => a + blockers(d).length, 0);
    const warning =
      (drafts.some((d) => d.review.approval) ? 'Current content is no longer approved. ' : '') +
      (batch
        ? drafts.length + (drafts.length === 1 ? ' unapproved draft.' : ' unapproved drafts.')
        : 'This revision has not been approved.') +
      ' Source accuracy is unverified.' +
      (issues ? ' ' + issues + ' unresolved finding' + (issues === 1 ? '' : 's') + '.' : '');
    $('#gate').innerHTML = drafts.length
      ? ackBox(warning)
      : batch && approvedOnly
        ? '<p>Only approved revisions are included. Drafts are excluded.</p>'
        : '';
    if ($('#ack')) $('#ack').onchange = validate;
    validate();
  }
  if (batch) {
    $('#pick-all').onclick = () => {
      approvedOnly = false;
      picks.forEach((p) => (p.checked = true));
      refresh();
    };
    $('#approved-only').onclick = () => {
      approvedOnly = true;
      refresh();
    };
    picks.forEach(
      (p) =>
        (p.onchange = () => {
          approvedOnly = false;
          refresh();
        }),
    );
    $('[data-action="backreview"]').onclick = () => {
      closeDialog();
      openReview(chosen().find((d) => !approvedNow(d)) || documents[0]);
    };
  }
  folder.oninput = validate;
  browse.onchange = () => {
    folder.value = browse.value;
    validate();
    folder.focus();
  };
  destination.onchange = () => {
    if (!destinationBy(destination.value)) return validate();
    folder.value = destinationBy(destination.value).folders[1];
    folders();
    validate();
  };
  folders();
  refresh();
  destination.focus();
  confirm.onclick = () => {
    if (!confirm.isConnected) return;
    if (
      signature !== JSON.stringify(chosen().map(reviewSignature)) ||
      (!batch && screen === 'workspace' && D() !== documents[0])
    ) {
      refresh();
      $('#ship-error').textContent = 'Review or revision changed. Check the selection again.';
      return;
    }
    validate();
    if (confirm.disabled || uploads.current) return;
    const dir = path(),
      target = destinationBy(destination.value),
      selected = chosen();
    const snapshots = selected.map((d) => captureDelivery(d, target.id, dir, !!$('#ack')?.checked));
    const failId = armed ? selected.at(-1).id : null;
    armed = false;
    if (!target.folders.includes(dir)) target.folders.push(dir);
    if (!simulation)
      Object.assign(prefs, { folder: dir, destinationId: target.id, destination: target.name });
    closeDialog();
    const run = uploads.start(snapshots, batch?.id, failId, !!batch?.fromLibrary);
    if (batch) showDelivery(run);
    else if (run.jobs[0].status === 'conflict') conflictDialog(trigger, run, run.jobs[0]);
  };
}
function conflictDialog(trigger, run, j) {
  const s = j.snapshot,
    file = remoteAt(delivery, s),
    version = j.target,
    proposal = uniqueCopyName(delivery, s);
  if (!file || file.version !== version) {
    uploads.checkConflict(run, j);
    return;
  }
  deliveryDialog(
    trigger,
    'File already exists',
    `<p>Choose how to handle this simulated conflict. Closing leaves the queue paused.</p>
  <div class="target-path">${esc(pathOf(s))}</div>
  <div class="comparison"><div><small>Existing copy</small><strong>Revision ${file.revision}</strong>${bytes(file.size)} · ${stamp(file.delivered)}</div>
  <div><small>Incoming Markdown</small><strong>Revision ${s.revision}</strong>${bytes(new TextEncoder().encode(s.md).length)} · ${stamp(s.confirmed)}</div></div>
  <div class="keep-proposal"><strong>Keep both · ${esc(proposal)}</strong><div class="target-path">${esc(pathOf({ ...s, filename: proposal }))}</div><p>Replace overwrites the existing simulated copy. Skip preserves it and continues without delivery.</p></div>
  <div class="dialog-actions">${actionButton('Skip this file', 'skip') + actionButton('Replace existing', 'replace') + actionButton('Keep both', 'keep', 'primary')}</div>`,
  );
  for (const choice of ['keep', 'replace', 'skip'])
    $('[data-action="' + choice + '"]').onclick = () => {
      closeDialog();
      if (uploads.decide(run, j, version, choice, proposal) === false) {
        conflictDialog(trigger, run, j);
        const notice = document.createElement('p');
        notice.className = 'changed';
        notice.setAttribute('role', 'alert');
        notice.textContent = 'Filename changed. Confirm the updated path.';
        $('.keep-proposal').prepend(notice);
        return;
      }
      if (j.status === 'conflict') toast('Target changed. Review the conflict again.');
      if (screen === 'deliveries') focusAction();
    };
  $('[data-action="keep"]').focus();
}
function retryDialog(trigger, r, id) {
  if (uploads.current) return showDelivery(uploads.current);
  const jobs = r.jobs.filter((j) => canRetryDelivery(j) && (!id || j.id === id));
  if (!jobs.length) return;
  const current = (j) => localBy(j.snapshot.docId);
  const signature = () => JSON.stringify(jobs.map((j) => reviewSignature(current(j))));
  const before = signature();
  const changed = jobs.find((j) => reviewSignature(current(j)) !== j.snapshot.signature);
  const warn = changed || jobs.some((j) => !j.snapshot.approved);
  deliveryDialog(
    trigger,
    'Retry saved delivery',
    `<p>Retry the original Markdown and destination. Conflicts will be checked again.</p><div class="pick-list">${jobs.map((j) => `<div class="ship-source"><div><strong>${esc(pathOf(j.snapshot))}</strong><small>Captured r${j.snapshot.revision} · ${j.snapshot.review} <br>Current r${current(j).revision} · ${reviewLabel(current(j))}</small></div></div>`).join('')}</div>
  ${warn ? ackBox(changed ? 'Review or content changed. Retry sends the saved snapshot, even if an earlier revision.' : 'This retry includes unapproved Markdown.') : ''}
  <div class="dialog-actions">${btn('Review current', 'file', 'reviewcurrent')}${cancelButton()}${btn('Retry delivery', 'upload', 'retrydelivery', 'primary')}</div>`,
  );
  $('[data-action="reviewcurrent"]').onclick = () => {
    closeDialog();
    openReview(current(changed || jobs[0]));
  };
  const confirm = $('[data-action="retrydelivery"]');
  if (warn) {
    confirm.disabled = true;
    $('#ack').onchange = () => (confirm.disabled = !$('#ack').checked);
  }
  confirm.onclick = () => {
    if (!confirm.isConnected || confirm.disabled) return;
    const ack = !!$('#ack')?.checked;
    closeDialog();
    if (before !== signature()) return retryDialog(trigger, r, id);
    uploads.retry(
      r,
      jobs.map((j) => j.id),
      ack,
    );
    focusAction();
  };
}
function deliveryPage() {
  const r = viewedDelivery,
    busy = deliveryBusy(r),
    counts = deliveryCounts(r);
  const title = counts.conflict
    ? 'Synchronization paused'
    : busy
      ? 'Synchronization in progress'
      : counts.interrupted
        ? 'Synchronization interrupted'
        : counts.succeeded === r.jobs.length
          ? 'Synchronization complete'
          : 'Synchronization finished';
  const row = (j) => {
    const s = j.snapshot;
    const decision =
      j.status === 'succeeded' && j.decision
        ? j.decision === 'keep'
          ? 'Kept both'
          : 'Replaced existing copy'
        : '';
    const actions = [
      j.status === 'conflict' ? btn('Resolve', 'file', 'conflict:' + j.id, 'primary') : '',
      !busy && canRetryDelivery(j) ? btn('Retry', 'history', 'retryship:' + j.id) : '',
      inFlight(j) || j.status === 'interrupted'
        ? ib('Cancel delivery', 'close', 'stopship:' + j.id)
        : '',
      reviewReference(s.docId),
    ].join('');
    return `<li class="ship-row">${I('file')}<div><strong>${esc(j.filename)}</strong><small>Revision ${s.revision} · ${s.review} at confirmation</small>
    ${j.reason ? `<small class="bad">${esc(j.reason)}</small>` : ''}</div><div class="ship-path">${esc(destinationBy(s.destination).name)}<small>${esc(s.folder + j.filename)}</small></div>
    <div class="${statusTone(j.status)}">${syncNames[j.status]}${decision ? `<small>${decision}</small>` : ''}${j.status === 'synchronizing' ? ` <span id="upload-value">${j.percent}%</span><progress id="upload-meter" aria-label="Simulated delivery progress" max="100" value="${j.percent}"></progress>` : ''}</div>
    <div class="ship-controls">${actions}</div></li>`;
  };
  const keys = [
    'succeeded',
    'synchronizing',
    'failed',
    'queued',
    'conflict',
    'skipped',
    'canceled',
    'interrupted',
  ];
  return `<div class="dispatch"><section><div class="ship-title"><h1>${title}</h1><strong>${deliveryTotal(r)} finished</strong></div>
  <p>Simulated Markdown delivery · ${esc(destinationBy(r.jobs[0].snapshot.destination).name)} · ${stamp(r.created)}</p>
  <div class="ship-counts">${keys
    .filter((k, i) => counts[k] || i < 5)
    .map(
      (k) =>
        `<span class="${counts[k] ? statusTone(k) : ''}"><b>${counts[k] || 0}</b> ${{ synchronizing: 'Uploading', conflict: 'Conflicts', failed: 'Failed' }[k] || syncNames[k]}</span>`,
    )
    .join('')}</div>
  ${counts.interrupted ? '<p class="changed">The page closed before delivery finished. Retry saved revisions or cancel them.</p>' : ''}
  <ol class="ship-list">${r.jobs.map(row).join('')}</ol>
  <div class="ship-actions">${r.fromLibrary ? btn('Return to documents', 'library', 'nav:documents') : r.batchId ? btn('Batch results', 'history', 'visit:' + r.batchId) : reviewReference(r.jobs[0].snapshot.docId, 'Return to review')}
  ${busy ? btn('Cancel remaining', 'close', 'stopship') : `${r.jobs.filter(canRetryDelivery).length > 1 ? btn('Retry all eligible', 'history', 'retryship') : ''}${r.jobs.some(canResend) ? btn('Sync again', 'upload', 'again') : ''}`}
  ${btn('Cloud files', 'cloud', 'nav:cloud', 'primary')}</div></section></div>`;
}
function historyTabs() {
  return `<div class="ship-controls history-tabs">${actionButton('Conversion', 'nav:history', screen === 'history' ? 'primary' : 'secondary')}${actionButton('Synchronization', 'audit', screen === 'activity' ? 'primary' : 'secondary')}</div>`;
}
const remoteFilters = { cloud: {}, activity: {} };
function remotePage() {
  const log = screen === 'activity',
    filter = remoteFilters[screen];
  const d = log && (localBy(historyDoc) || library.deleted.find((x) => x.id === historyDoc));
  return `<div class="dispatch"><section><div class="ship-title"><h1>${log ? 'Synchronization history' : 'Cloud files'}</h1>${log ? btn('Cloud files', 'cloud', 'nav:cloud') : btn('Sync history', 'history', 'audit')}</div>
  <p>Simulated storage · ${log ? 'Individual attempts, newest first' : 'Read-only Markdown copies'} · Local to this browser</p>
  ${log ? historyTabs() : ''}${d ? `<div class="ship-controls">${reviewReference(d.id, 'Back to review')}<strong>${esc(d.output)}</strong>${btn('All documents', 'history', 'audit')}</div>` : ''}
  ${d && usableDoc(d) ? copyList(d) : ''}
  <div class="ship-tools"><input id="remote-search" placeholder="Search Markdown files" aria-label="Search Markdown files" value="${esc(filter.q)}">
  <select id="remote-destination" aria-label="Filter destination">${option('', 'All destinations', filter.dest) + destinations(filter.dest)}</select>
  ${log ? `<select id="remote-outcome" aria-label="Filter outcome">${option('', 'All outcomes', filter.outcome) + ['succeeded', 'failed', 'skipped', 'canceled', 'interrupted'].map((k) => option(k, syncNames[k], filter.outcome)).join('')}</select>` : '<select id="remote-folder" aria-label="Filter folder">' + folderOptions(filter) + '</select>'}</div>
  <div id="records">${recordRows()}</div></section></div>`;
}
function folderOptions(filter) {
  const paths = new Set(
    delivery.destinations
      .filter((d) => !filter.dest || filter.dest === d.id)
      .flatMap((d) => d.folders),
  );
  return (
    option('', 'All folders', filter.folder) +
    [...paths].map((p) => option(p, p, filter.folder)).join('')
  );
}
function recordRows() {
  const log = screen === 'activity',
    f = remoteFilters[screen],
    rows = log ? delivery.history : delivery.files;
  const visible = rows.filter(
    (x) =>
      (!log || !historyDoc || x.docId === historyDoc) &&
      (!f.dest || x.destination === f.dest) &&
      (!f.folder || folderKey(x.folder) === folderKey(f.folder)) &&
      (!f.outcome || f.outcome === x.outcome) &&
      folderKey(x.filename).includes(folderKey(f.q || '')),
  );
  const legacy = docs.filter((d) => d.legacySync && (!log || !historyDoc || historyDoc === d.id));
  const notice = legacy.length
    ? `<details class="legacy"><summary>Legacy sync unverified · ${legacy.length} document(s)</summary><p>Earlier sync flags have no saved copy. Sync again to deliver a known revision.</p>${legacy.map((d) => `<p>${esc(d.output)} · ${esc(d.legacySync.destination || 'Unknown destination')}</p>`).join('')}</details>`
    : '';
  const items = visible
    .map((x) => {
      const d = localBy(x.docId);
      const extra = log
        ? `Attempt · <time datetime="${esc(x.started)}">${stamp(x.started)}</time> · ended <time datetime="${esc(x.ended)}">${stamp(x.ended)}</time>${x.decision ? ' · ' + { keep: 'Keep both', replace: 'Replace existing', skip: 'Skip' }[x.decision] : ''}`
        : stamp(x.delivered) + ' · ' + bytes(x.size);
      return `<li class="ship-row remote-row">${I('file')}<div><strong>${esc(x.filename)}</strong><small>Revision ${x.revision} · ${esc(x.review)}${log && x.acknowledged ? ' · Warning acknowledged' : ''}</small><small>${extra}</small></div>
    <div>${esc(destinationBy(x.destination).name)}<small>${esc(x.folder)}</small></div>
    <div class="${log ? statusTone(x.outcome) : usableDoc(d) && matchesCopy(x, d) ? 'good' : 'changed'}">${log ? '<span class="attempt-outcome">' + I({ succeeded: 'check', failed: 'info', skipped: 'right', canceled: 'close', interrupted: 'clock' }[x.outcome]) + syncNames[x.outcome] + '</span>' : !usableDoc(d) ? 'Delivered r' + x.revision : matchesCopy(x, d) ? 'Current' : 'Older copy · local r' + d.revision}</div>
    <div class="ship-controls">${log ? btn('Run', 'history', 'delivery:' + x.runId) : btn('Inspect', 'eye', 'snapshot:' + x.id)}${reviewReference(x.docId)}</div></li>`;
    })
    .join('');
  return (
    notice +
    (items
      ? `<ul class="ship-list">${items}</ul>`
      : `<div class="ship-empty">${I(log ? 'history' : 'cloud')}${rows.length ? 'No matching records. Try another filter.' : log ? 'No synchronization attempts yet.' : 'No Markdown delivered yet. Sync a document from review.'}</div>`)
  );
}
function refreshRecords() {
  $('#records').innerHTML = recordRows();
}
document.addEventListener('input', (e) => {
  if (!e.target.id.startsWith('remote-')) return;
  const filter = remoteFilters[screen];
  filter[
    {
      'remote-search': 'q',
      'remote-destination': 'dest',
      'remote-folder': 'folder',
      'remote-outcome': 'outcome',
    }[e.target.id]
  ] = e.target.value;
  if (e.target.id === 'remote-destination' && screen === 'cloud') {
    filter.folder = '';
    $('#remote-folder').innerHTML = folderOptions(filter);
  }
  refreshRecords();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b || b.disabled) return;
  const [a, id] = b.dataset.action.split(':');
  const r = viewedDelivery;
  switch (a) {
    case 'deliver': {
      const batch = findRun(id);
      prepareDelivery(b, reviewBatch(batch, docs).results, batch);
      break;
    }
    case 'again':
      prepareDelivery(
        b,
        r.jobs.filter(canResend).map((j) => localBy(j.snapshot.docId)),
        r.fromLibrary ? { fromLibrary: true } : findRun(r.batchId),
      );
      break;
    case 'delivery':
      if ($('#modal').open) closeDialog();
      showDelivery(deliveryBy(id));
      break;
    case 'stopship':
      uploads.cancel(r, id);
      break;
    case 'conflict':
      conflictDialog(
        b,
        r,
        r.jobs.find((j) => j.id === id),
      );
      break;
    case 'retryship':
      retryDialog(b, r, id);
      break;
    case 'audit':
      rememberView();
      historyDoc = id;
      screen = 'activity';
      remoteFilters.activity = {};
      render();
      focusAction();
      break;
    case 'snapshot': {
      const file = delivery.files.find((f) => f.id === id);
      deliveryDialog(
        b,
        'Delivered Markdown',
        `<p>Read-only simulated copy · Revision ${file.revision} · ${esc(file.review)} at confirmation</p><div class="target-path">${esc(pathOf(file))}</div><pre class="copy-text" tabindex="0">${esc(file.md)}</pre><div class="dialog-actions">${usableDoc(localBy(file.docId)) ? btn('Review local document', 'file', 'localcopy') : unavailableLabel(localBy(file.docId))}</div>`,
        true,
      );
      if (usableDoc(localBy(file.docId)))
        $('[data-action="localcopy"]').onclick = () => {
          closeDialog();
          openReview(localBy(file.docId));
        };
      break;
    }
  }
});

function copyList(d) {
  const copies = copyContext(delivery, d);
  return `<section class="copy-context"><strong>Delivered copies · Local revision ${d.revision}</strong>${copies.map(({ file, current }) => actionButton(esc(pathOf(file)) + ' · r' + file.revision + ' · ' + (current ? 'Current' : 'Older copy'), 'snapshot:' + file.id, 'remote-detail')).join('') || (d.legacySync ? 'Legacy synchronization unverified' : 'No delivered copies')}</section>`;
}
