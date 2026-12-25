const scheduler = new ConversionQueue(runs, createResult, sessionChanged);
// A draft stays separate from immutable run membership. Files only live in
// this tab, via object URLs shared by the run and its successful review.
let draft = [],
  issues = [],
  checking = 0,
  reselection = null;
const currentView = () => screen === 'workspace' && stage === 'import';
const lookingAt = (run) => screen === 'workspace' && stage === 'run' && selectedRun === run;
const announce = (text) => ($('#announcements').textContent = text);
const fileKey = (f) => JSON.stringify([f.name, f.size, f.lastModified]);
const longName = (name) => '<strong title="' + esc(name) + '">' + esc(name) + '</strong>';
const findRun = (id) => runs.find((r) => r.id === id);
const resultFor = (d) => docs.find((doc) => doc.id === d.reviewId);
const canRetry = (d) => unsuccessful(d) && available(d);

function nameDraft() {
  const names = new Set(
    [...docs, ...runs.flatMap((r) => r.items)].map((d) => d.output.toLowerCase()),
  );
  draft.forEach((d, i) => {
    d.position = i + 1;
    d.output = reserveName(d.name, names);
  });
}
function focusAction(action) {
  const control =
    action && document.querySelector('[data-action="' + CSS.escape(action) + '"]:not(:disabled)');
  const destination = control || $('.main h1');
  if (!destination) return;
  if (!control) destination.tabIndex = -1;
  destination.focus({ preventScroll: true });
}
function refresh(action) {
  const top = $('.flow')?.scrollTop || 0;
  const previous = document.activeElement.dataset.action;
  render();
  if ($('.flow')) $('.flow').scrollTop = top;
  focusAction(action || previous);
}
function draftChanged(message, focus) {
  nameDraft();
  if (currentView()) refresh(focus);
  announce(message);
}
function sample(fail, demo = false) {
  const seed = seeds[0];
  draft.push(
    prepared({
      verificationDemo: demo,
      name: demo ? 'retrieval-quality.pdf' : fail ? 'extraction-demo.pdf' : 'sample-research.pdf',
      size: demo ? 'Verification demo' : seed.size,
      type: seed.type,
      pages: demo ? 2 : seed.pages,
      demoFailure: fail,
    }),
  );
  draftChanged('Sample added. ' + draft.length + ' ready.', 'convert');
}
function rejectFile(name, message) {
  issues.push({ id: uid(), name, message });
}
async function inspectFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  const type = {
    pdf: 'PDF',
    ppt: 'PPT',
    pptx: 'PPT',
    png: 'IMG',
    jpg: 'IMG',
    jpeg: 'IMG',
    webp: 'IMG',
  }[ext];
  if (!['PDF', 'PPT', 'IMG'].includes(type) || !file.name.includes('.'))
    throw Error('Unsupported format. Choose a PDF, presentation or supported image.');
  if (!file.size) throw Error('Empty file. Choose a copy that contains data.');
  let url;
  try {
    await file.slice(0, 1).arrayBuffer();
    url = URL.createObjectURL(file);
    if (type === 'IMG') {
      const image = new Image();
      image.src = url;
      await image.decode();
    }
  } catch {
    if (url) URL.revokeObjectURL(url);
    throw Error('Cannot read this file. Choose a readable local copy.');
  }
  const size =
    file.size < 1024
      ? file.size + ' B'
      : file.size < 1048576
        ? Math.ceil(file.size / 1024) + ' KB'
        : (file.size / 1048576).toFixed(1) + ' MB';
  return { name: file.name, type, size, bytes: file.size, key: fileKey(file), imported: true, url };
}
// Serialize acquisition to preserve picker order even when image decoding is slow.
let acquisition = Promise.resolve();
function addFiles(files) {
  const selection = Array.from(files);
  if (!selection.length) return;
  checking++;
  if (currentView()) refresh();
  acquisition = acquisition.then(async () => {
    const previous = issues.length;
    for (const file of selection) {
      if (draft.some((d) => d.key === fileKey(file))) {
        rejectFile(
          file.name,
          'Likely duplicate. The name, size and modification time match a queued file.',
        );
        continue;
      }
      try {
        draft.push(prepared(await inspectFile(file)));
      } catch (error) {
        rejectFile(file.name, error.message);
      }
    }
    checking--;
    draftChanged(
      draft.length + ' ready. ' + (issues.length - previous) + ' rejected.',
      draft.length ? 'convert' : 'browse',
    );
  });
  return acquisition;
}
async function restoreSource(run, item, file) {
  if (!file || available(item) || !unsuccessful(item)) return;
  try {
    if (fileKey(file) !== item.key)
      throw Error('Select the original file with matching name, size and modification time.');
    const source = await inspectFile(file);
    if (available(item)) {
      URL.revokeObjectURL(source.url);
      return;
    }
    item.url = source.url;
    delete item.selectionError;
    announce('Source restored. Retry is available.');
  } catch (error) {
    item.selectionError = error.message;
    announce(error.message);
  }
  if (lookingAt(run)) refresh((available(item) ? 'retry:' : 'restore:') + item.id);
}
function createResult(run, item) {
  const md = item.imported
    ? '# ' +
      item.name.replace(/\.[^.]+$/, '') +
      '\n\n## Simulated conversion\n\nThis is placeholder Markdown. No content was extracted from the source.\n\n## Review\n\n- Edit the Markdown\n- Preview the result\n- Export or simulate sync'
    : item.verificationDemo
      ? demoMarkdown
      : seeds[0].md;
  const doc = {
    id: uid(),
    runId: run.id,
    verificationDemo: !!item.verificationDemo,
    name: item.name,
    output: item.output,
    size: item.size,
    type: item.type,
    imported: item.imported,
    url: item.url,
    pages: item.pages,
    md,
    sourceMD: md,
    reviewed: false,
  };
  // Keep the current document selected while new results enter Recent documents.
  initReview(doc);
  doc.createdAt = doc.modifiedAt = nowISO();
  Object.assign(doc, { collectionId: null, tagIds: [], lifecycle: 'active' });
  docs.unshift(doc);
  active++;
  return doc.id;
}
const reviewViews = new Map();
function rememberView() {
  if (!$('.workspace')) return;
  reviewViews.set(D().id, { mode, tab, ratio, page, zoom, fit, thumbs, wrapped });
}
function openReview(doc) {
  if (!usableDoc(doc)) {
    toast(doc ? 'Restore this document from Trash first.' : 'Local document deleted');
    return;
  }
  if (screen === 'documents') libraryUI.returnId = doc.id;
  rememberView();
  active = docs.indexOf(doc);
  if (compact.matches) collapsed = true;
  screen = 'workspace';
  stage = 'review';
  ({ mode, tab, ratio, page, zoom, fit, thumbs, wrapped } =
    reviewViews.get(doc.id) || initialView(prefs));
  if (prefs.lastDocId !== doc.id) {
    prefs.lastDocId = doc.id;
    save();
  }
  render();
  focusAction();
}
function showRun(run) {
  if (!run) return;
  rememberView();
  selectedRun = run;
  screen = 'workspace';
  stage = 'run';
  if (compact.matches) collapsed = true;
  render();
  focusAction();
}
function runLink() {
  const run = scheduler.current || runs[0];
  if (!run) return '';
  const n = totals(run);
  const label = running(run)
    ? 'Converting · ' + n.finished + '/' + n.total
    : run.items.length === 1 && n.converted && usableDoc(resultFor(run.items[0]))
      ? 'Open result'
      : run.items.length === 1 && n.converted
        ? 'Conversion result'
        : run.items.length > 1
          ? 'Batch results'
          : 'Recovery';
  return btn(
    label,
    running(run) ? 'clock' : 'history',
    'visit:' + run.id,
    'secondary run-entry' + (running(run) ? ' busy' : ''),
  );
}
function batchLink(doc) {
  const run = findRun(doc.runId);
  return run?.items.length > 1
    ? btn(
        running(run) ? 'Back to batch' : 'Back to batch results',
        'left',
        'visit:' + run.id,
        'secondary batch-back',
      )
    : '<span class="view-label">' + esc(doc.output) + '</span>';
}
function historyRuns() {
  if (!runs.length) return '';
  return (
    '<details class="archives"><summary>Conversion sessions (' +
    runs.length +
    ')</summary>' +
    runs
      .map(
        (r) =>
          '<button data-action="visit:' +
          r.id +
          '">' +
          longName(r.items[0].name) +
          ' · ' +
          r.items.length +
          ' file(s) · ' +
          outcome(r) +
          '</button>',
      )
      .join('') +
    '</details>'
  );
}
function sessionChanged(run, tick) {
  if (!tick) refreshManagement();
  const item = run.items.find((d) => d.status === 'processing');
  if (tick) {
    if (lookingAt(run)) paintProgress(item);
    return;
  }
  if (!item)
    operationFinished(
      outcome(run) +
        ' · ' +
        totals(run).converted +
        ' converted · ' +
        totals(run).failed +
        ' failed',
    );
  save();
  const n = totals(run);
  const single = n.total === 1;
  const message = outcome(run) + ' · ' + n.converted + ' of ' + n.total + ' converted';
  announce(item ? message + '. Processing ' + item.name : message);
  if (lookingAt(run)) {
    if (single && n.converted) {
      openReview(resultFor(run.items[0]));
      $('.workspace').classList.add('switching');
      toast('Conversion complete · ' + run.items[0].output);
    } else refresh();
    return;
  }
  // Never replace an editor, search field or modal while a background run advances.
  $('#run-link').innerHTML = runLink();
  if (n.converted || screen === 'history') {
    const sidebarScroll = $('.sidebar').scrollTop;
    $('.sidebar').outerHTML = sidebar();
    $('.sidebar').scrollTop = sidebarScroll;
    if (screen === 'history') {
      const expanded = $('.archives')?.open;
      const query = $('#search').value,
        focused = document.activeElement === $('#search'),
        top = $('.list-page').scrollTop;
      $('.main').innerHTML = listView();
      if ($('.archives')) $('.archives').open = !!expanded;
      $('#search').value = query;
      $('#search').dispatchEvent(new Event('input', { bubbles: true }));
      if (focused) $('#search').focus();
      $('.list-page').scrollTop = top;
    }
  }
  if (stage === 'run' && screen === 'workspace' && selectedRun !== run && !item) {
    $('.main').innerHTML = runView(selectedRun);
  }
  if (stage === 'review' && screen === 'workspace') {
    const back = $('.batch-back');
    if (back)
      $('.review-links').innerHTML = libraryBack(D()) + batchLink(D()) + nextReviewLink(D());
  }
  if (screen === 'documents') updateLibraryRows();
  if (!item) {
    clearTimeout(toastTimer);
    $('#toast').innerHTML =
      '<div class="toast">' +
      esc(message) +
      btn(single && n.converted ? 'Open result' : 'View results', 'right', 'visit:' + run.id) +
      ib('Dismiss', 'close', 'dismissnotice') +
      '</div>';
  }
}
function paintProgress(item) {
  const meter = $('#meter');
  if (!meter) return;
  meter.value = item.percent;
  $('#percent').textContent = item.percent + '%';
  if ($('#process-label').textContent !== phases[item.phase]) {
    $('#process-label').textContent = phases[item.phase];
    if ($('#steps')) $('#steps').innerHTML = stepList(item);
    announce(phases[item.phase]);
  }
  document
    .querySelectorAll('.scan-doc i')
    .forEach((el, i) => el.classList.toggle('lit', i < item.percent * 0.08));
}
function progressBar(d) {
  return (
    '<div class="meter-label"><span id="process-label">' +
    phases[d.phase] +
    '</span><span id="percent">' +
    d.percent +
    '%</span></div><progress aria-label="Simulated progress" id="meter" value="' +
    d.percent +
    '" max="100"></progress>'
  );
}
function stepList(item) {
  return phases
    .map((text, i) => {
      const done = i < item.phase,
        now = i === item.phase;
      return (
        '<div class="step ' +
        (done ? 'good' : now ? 'busy' : '') +
        '">' +
        I(done ? 'check' : now ? 'clock' : 'file') +
        text +
        '<small class="row-end">' +
        (done ? 'Complete' : now ? 'Processing' : 'Pending') +
        '</small></div>'
      );
    })
    .join('');
}
function scanning(d) {
  return (
    '<div class="flow"><section class="flow-inner single-run"><div class="scan" aria-hidden="true"><div class="scan-doc">' +
    Array.from(
      { length: 8 },
      (_, i) => '<i class="' + (i < d.percent * 0.08 ? 'lit' : '') + '"></i>',
    ).join('') +
    '</div><div class="scanline"></div></div><h1>Converting document</h1><p class="filename">' +
    esc(d.name) +
    '</p><p>Simulated progress · You can leave this view.</p>' +
    progressBar(d) +
    '<div id="steps" class="steps">' +
    stepList(d) +
    '</div>' +
    btn('Cancel conversion', 'close', 'cancel:' + d.id) +
    '</section></div>'
  );
}
function transformIcon() {
  return (
    '<div class="transform" aria-hidden="true">' +
    glyph({ type: 'PDF' }) +
    glyph({ type: 'PPT' }) +
    glyph({ type: 'IMG' }) +
    '<span class="route">' +
    I('right') +
    '</span><span class="md-mark">' +
    I('code') +
    ' md</span></div>'
  );
}
function draftRow(d, i) {
  const move = (dir, label, disabled) =>
    ib('Move ' + d.name + ' ' + label, dir, 'move' + dir + ':' + d.id).replace(
      '<button',
      '<button ' + (disabled ? 'disabled' : ''),
    );
  return (
    '<li class="item">' +
    (draft.length > 1 ? '<span class="order">' + (i + 1) + '</span>' : '') +
    glyph(d) +
    '<div class="file-meta">' +
    longName(d.name) +
    '<small>' +
    esc(d.size) +
    ' · ' +
    esc(d.name.split('.').pop().toUpperCase()) +
    (d.demoFailure ? ' · Fails once in this demo' : '') +
    '</small></div><div class="output">' +
    I('right') +
    longName(d.output) +
    '</div><span class="state good">' +
    I('check') +
    'Ready</span><div class="tools">' +
    (draft.length > 1
      ? move('up', 'up', i === 0) + move('down', 'down', i === draft.length - 1)
      : '') +
    ib('Remove ' + d.name, 'close', 'remove:' + d.id) +
    '</div></li>'
  );
}
function importView() {
  const n = draft.length;
  const errors = issues
    .map(
      (e) =>
        '<div class="issue">' +
        I('info') +
        '<div>' +
        longName(e.name) +
        '<small>' +
        esc(e.message) +
        '</small></div>' +
        ib('Dismiss ' + e.name, 'close', 'dismiss:' + e.id) +
        '</div>',
    )
    .join('');
  const picker = btn(
    n ? 'Add files' : 'Browse files',
    n ? 'plus' : 'folder',
    'browse',
    n ? 'secondary' : 'primary',
  );
  const prepare = n
    ? '<div class="queue-title"><strong>' +
      n +
      ' ' +
      (n === 1 ? 'document' : 'documents') +
      ' ready</strong>' +
      picker +
      '</div><ol class="items">' +
      draft.map(draftRow).join('') +
      '</ol>'
    : '<div id="drop" class="drop"><div class="bigicon">' +
      I('upload') +
      '</div><strong>Drop files here</strong><small>or paste an image from your clipboard</small>' +
      picker +
      '</div>';
  const convert = btn(
    n === 1 ? 'Convert to Markdown' : 'Convert ' + n + ' files',
    'code',
    'convert',
    'primary',
  );
  return (
    '<div class="flow" id="intake"><section class="flow-inner ' +
    (!n ? 'empty-import' : '') +
    '"><div class="flow-title"><div><h1>Convert documents</h1><p>Turn PDFs, PowerPoint slides and images into Markdown.</p></div>' +
    transformIcon() +
    '</div>' +
    prepare +
    (checking ? '<p>Checking selected files…</p>' : '') +
    errors +
    '<div class="flow-actions"><div class="examples">' +
    btn('Try a sample', 'file', 'sample') +
    btn('Prototype tools', 'gear', 'tools-link', 'text-btn') +
    '</div>' +
    (n
      ? checking
        ? convert.replace('<button', '<button disabled')
        : convert
      : '<small>PDF · PPT / PPTX · PNG · JPG / JPEG · WEBP</small>') +
    '</div><div class="local-note">' +
    I('info') +
    'Files stay in this browser. Conversion is simulated.' +
    (n ? ' Drop or paste more files here.' : '') +
    '</div></section></div>'
  );
}
function resultRow(run, d, i) {
  const converted = d.status === 'converted',
    busy = d.status === 'processing',
    missing = !available(d);
  const label = d.status === 'queued' ? 'Waiting' : d.status[0].toUpperCase() + d.status.slice(1);
  let action = '';
  if (converted && !usableDoc(resultFor(d))) action = unavailableLabel(resultFor(d));
  else if (converted)
    action = btn(
      resultFor(d).review.started ? 'Resume review' : 'Review',
      'right',
      'review:' + d.reviewId,
    );
  else if (pending(d)) action = btn('Cancel', 'close', 'cancel:' + d.id);
  else if (missing) action = btn('Reselect file', 'folder', 'restore:' + d.id);
  else action = btn('Retry', 'history', 'retry:' + d.id);
  if (unsuccessful(d) && scheduler.current && scheduler.current !== run)
    action = '<small>Another run is active</small>';
  const detail = converted ? d.output : busy ? '' : d.error || d.size;
  const note = missing
    ? converted
      ? 'Original unavailable after reload.'
      : 'Reselect the original file to retry.'
    : '';
  return (
    '<li class="item ' +
    d.status +
    '"><span class="order">' +
    (i + 1) +
    '</span>' +
    glyph(d) +
    '<div class="file-meta">' +
    longName(d.name) +
    (busy ? progressBar(d) : '<small title="' + esc(detail) + '">' + esc(detail) + '</small>') +
    (note ? '<small>' + note + '</small>' : '') +
    (d.selectionError ? '<small class="bad">' + esc(d.selectionError) + '</small>' : '') +
    '</div>' +
    (converted && usableDoc(resultFor(d)) ? reviewBadge(resultFor(d)) : '') +
    '<span class="state ' +
    (converted ? 'good' : busy ? 'busy' : d.status === 'failed' ? 'bad' : '') +
    '">' +
    I(converted ? 'check' : busy || d.status === 'queued' ? 'clock' : 'info') +
    label +
    '</span><div class="tools">' +
    action.replace(
      /aria-label="([^"]+)"/,
      (_, label) => 'aria-label="' + label + ' ' + esc(d.name) + '"',
    ) +
    '</div></li>'
  );
}
function runView(run) {
  const n = totals(run),
    activeRun = running(run),
    first = run.items.find((d) => d.reviewId && usableDoc(resultFor(d)));
  if (activeRun && n.total === 1) return scanning(run.items[0]);
  const eligible = run.items.filter(canRetry).length;
  const counts = [
    ['converted', 'Converted'],
    ['processing', 'Processing'],
    ['queued', 'Waiting'],
    ['failed', 'Failed'],
    ['canceled', 'Canceled'],
    ['interrupted', 'Interrupted'],
  ].filter(([key]) =>
    activeRun
      ? n[key] || ['converted', 'processing', 'queued'].includes(key)
      : !['processing', 'queued'].includes(key),
  );
  const summary = counts
    .map(
      ([key, label]) =>
        '<span class="' +
        (!n[key]
          ? ''
          : key === 'processing'
            ? 'busy'
            : key === 'converted'
              ? 'good'
              : key === 'failed'
                ? 'bad'
                : '') +
        '"><b>' +
        n[key] +
        '</b> ' +
        label +
        '</span>',
    )
    .join('');
  const retry =
    eligible > 1 && (!scheduler.current || scheduler.current === run)
      ? btn('Retry all unsuccessful (' + eligible + ')', 'history', 'retryall')
      : '';
  const actions = activeRun
    ? btn('Cancel remaining', 'close', 'cancelall')
    : (first && n.total > 1 ? btn('Sync selected', 'upload', 'deliver:' + run.id) : '') +
      btn('New conversion', 'plus', 'new') +
      (first ? btn('Review first document', 'right', 'review:' + first.reviewId, 'primary') : '');
  return (
    '<div class="flow"><section class="flow-inner"><div class="flow-title"><div><h1>' +
    outcome(run) +
    '</h1><p>Simulated conversion · ' +
    (activeRun ? 'Files are processed one at a time.' : 'Results stay in this browser.') +
    '</p></div><strong class="finished">' +
    (activeRun ? n.finished : n.converted) +
    ' of ' +
    n.total +
    (activeRun ? ' finished' : ' converted') +
    '</strong></div><div class="counts">' +
    summary +
    '</div>' +
    batchProgress(run) +
    '<ol class="items">' +
    run.items.map((d, i) => resultRow(run, d, i)).join('') +
    '</ol><div class="flow-actions">' +
    retry +
    '<div class="run-actions">' +
    actions +
    '</div></div></section></div>'
  );
}
icons.up = '<path d="m6 15 6-6 6 6"/>';
icons.down = '<path d="m6 9 6 6 6-6"/>';
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const [action, id] = button.dataset.action.split(':');
  const index = draft.findIndex((d) => d.id === id);
  const run = selectedRun;
  const item = run?.items.find((d) => d.id === id);
  switch (action) {
    case 'new':
      rememberView();
      $('#toast').replaceChildren();
      if (scheduler.current) {
        showRun(scheduler.current);
        toast('One conversion is already active. Finish or cancel it to start another.');
        return;
      }
      screen = 'workspace';
      stage = 'import';
      if (compact.matches) collapsed = true;
      render();
      focusAction('browse');
      break;
    case 'browse':
      reselection = null;
      $('#file').multiple = true;
      $('#file').click();
      break;
    case 'sample':
      sample(false);
      break;
    case 'remove': {
      if (index < 0) return;
      const [removed] = draft.splice(index, 1);
      if (removed.url) URL.revokeObjectURL(removed.url);
      const next = draft[index] || draft.at(-1);
      draftChanged(removed.name + ' removed.', next ? 'remove:' + next.id : 'browse');
      break;
    }
    case 'dismiss':
      issues = issues.filter((e) => e.id !== id);
      refresh('browse');
      break;
    case 'moveup':
    case 'movedown': {
      const to = index + (action === 'moveup' ? -1 : 1);
      if (index < 0 || !draft[to]) return;
      [draft[index], draft[to]] = [draft[to], draft[index]];
      const direction = to === 0 ? 'movedown' : to === draft.length - 1 ? 'moveup' : action;
      draftChanged(draft[to].name + ' moved to position ' + (to + 1), direction + ':' + id);
      break;
    }
    case 'convert': {
      if (checking || !currentView() || scheduler.current) return;
      nameDraft();
      const started = scheduler.start(draft);
      if (!started) return;
      draft = [];
      issues = [];
      showRun(started);
      break;
    }
    case 'cancel':
    case 'cancelall':
      scheduler.cancel(run, id);
      break;
    case 'retry':
    case 'retryall':
      scheduler.retry(run, id);
      break;
    case 'restore':
      if (!item) return;
      reselection = { run, item };
      $('#file').multiple = false;
      $('#file').click();
      break;
    case 'visit': {
      const target = findRun(id);
      if (!target) return;
      if (target.items.length === 1 && usableDoc(resultFor(target.items[0])))
        openReview(resultFor(target.items[0]));
      else showRun(target);
      $('#toast').replaceChildren();
      break;
    }
    case 'review':
      openReview(docs.find((d) => d.id === id));
      break;
    case 'dismissnotice':
      $('#toast').replaceChildren();
      break;
  }
});
$('#file').onchange = (event) => {
  const files = Array.from(event.target.files);
  event.target.value = '';
  if (reselection) restoreSource(reselection.run, reselection.item, files[0]);
  else addFiles(files);
  reselection = null;
};
document.addEventListener('paste', (event) => {
  if (!currentView() || $('#modal').open) return;
  const images = Array.from(event.clipboardData.files).filter((file) =>
    file.type.startsWith('image/'),
  );
  if (images.length) {
    event.preventDefault();
    addFiles(images);
  }
});
for (const type of ['dragover', 'drop', 'dragleave'])
  document.addEventListener(type, (event) => {
    if (!Array.from(event.dataTransfer.types).includes('Files')) return;
    event.preventDefault();
    if (!currentView() || $('#modal').open) return;
    $('#intake').classList.toggle('drag', type === 'dragover');
    if (type === 'drop') addFiles(event.dataTransfer.files);
  });
initializeStorage();
$('#storage-warning').hidden = !storageFailed;
render();
