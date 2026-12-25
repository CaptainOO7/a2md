const $ = (s) => document.querySelector(s),
  esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
const icons = {
  logo: '<path fill="#686AE8" stroke="none" d="M2 1h12l6 6v15H2z"/><path stroke="white" stroke-width="2" d="M13 2v6h6M6 14h12m-4-4 4 4-4 4"/>',
  wrap: '<path d="M3 5h18M3 11h14a4 4 0 0 1 0 8h-5m3-3-3 3 3 3M3 17h4"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  history: '<path d="M3 12a9 9 0 1 1 2.5 6.2M3 5v7h7M12 7v5l3 2"/>',
  cloud: '<path d="M7 18a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8z"/>',
  upload: '<path d="M7 18a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8h-2M12 21V12m-4 4 4-4 4 4"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  file: '<path d="M5 3h9l5 5v13H5zM14 3v5h5M8 13h8m-8 4h6"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  split: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>',
  three: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/>',
  minus: '<path d="M5 12h14"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  fit: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="m9 3-1 3-3 1v3l-2 2 2 2v3l3 1 1 3h6l1-3 3-1v-3l2-2-2-2V7l-3-1-1-3z"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  folder: '<path d="M3 6h7l2 2h9v12H3z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
};
const I = (n) =>
  '<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24">' +
  (icons[n] || icons.file) +
  '</svg></span>';
const btn = (label, icon, action, cls = 'secondary') =>
  '<button class="' +
  cls +
  '" aria-label="' +
  esc(label) +
  '" data-action="' +
  action +
  '" title="' +
  esc(label) +
  '">' +
  I(icon) +
  '<span>' +
  esc(label) +
  '</span></button>';
const ib = (label, icon, action, pressed) =>
  '<button class="iconbtn" aria-label="' +
  esc(label) +
  '" title="' +
  esc(label) +
  '" data-action="' +
  action +
  '"' +
  (pressed === undefined ? '' : ' aria-pressed="' + pressed + '"') +
  '>' +
  I(icon) +
  '</button>';
const defaultMD =
  '# Document Intelligence\n\n*Research brief · December 2026*\n\n## Abstract\n\nThis report presents a framework for transforming complex documents into structured, reusable Markdown. The approach preserves document hierarchy, tables, and key relationships.\n\n## Methodology\n\n- Document parsing and layout analysis\n- Text and table extraction\n- Semantic structure reconstruction\n- Markdown generation and validation\n\n## Results\n\nThe conversion retains the logical structure of the source document while producing a portable, human-readable format.\n\n| Metric | Result |\n| --- | --- |\n| Layout recognition | 96% |\n| Text extraction | 98% |\n| Table accuracy | 94% |\n\n## Conclusion\n\nStructured Markdown enables efficient review, editing, and downstream processing.';
const seeds = [
  {
    name: 'document-intelligence.pdf',
    type: 'PDF',
    size: '2.4 MB',
    pages: 4,
    md: defaultMD,
  },
  {
    name: 'product-roadmap.pptx',
    type: 'PPT',
    size: '1.8 MB',
    pages: 3,
    md: '# Product Roadmap\n\n## Overview\n\nA focused roadmap for the next product release.\n\n## Priorities\n\n- Reliable document import\n- Structured extraction\n- Seamless cloud integration\n\n## Timeline\n\n| Phase | Goal |\n| --- | --- |\n| Q1 | Discovery |\n| Q2 | Launch |',
  },
  {
    name: 'meeting-notes.png',
    type: 'IMG',
    size: '842 KB',
    pages: 1,
    md: '# Meeting Notes\n\n## Discussion\n\n- Confirm document workflow\n- Review conversion quality\n- Prepare next iteration\n\n## Action items\n\n- Refine workspace UX\n- Validate export format',
  },
];
const storageKey = 'a2md-workspace-v3';
let storageFailed = false;
function readLocal(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    storageFailed = true;
    return null;
  }
}
const restored = readLocal(storageKey);
let docs = restored?.docs || readLocal('a2md-demo-docs');
if (!Array.isArray(docs))
  docs = !restored && docs == null && !storageFailed ? seeds.map((d) => ({ ...d })) : [];
const library = initializeLibrary(restored?.library, docs);
const runs = Array.isArray(restored?.runs) ? restored.runs : [];
const taken = new Set();
for (const d of docs) {
  delete d.url;
  d.id ??= uid();
  d.reviewed ??= false;
  initReview(d);
  d.sourceMD ??= d.md;
  d.output ??= reserveName(d.name, taken);
  taken.add(d.output.toLowerCase());
}
let selectedRun = recover(runs);

const compact = matchMedia('(max-width: 900px)');
const narrowNav = matchMedia('(max-width: 1439px)');
let prefs = preferences(
  restored?.prefs || readLocal('a2md-demo-prefs'),
  restored?.delivery?.destinations,
);
let sidebarChoice = prefs.sidebarChoice;
const initial = startupView(prefs, docs, selectedRun);
const widthClass = () => (compact.matches ? 'tablet' : narrowNav.matches ? 'laptop' : 'desktop');
let fit = prefs.fit,
  wrapped = prefs.wrapped,
  observer,
  restoreFocus;
let active = initial.index,
  screen = initial.screen,
  stage = initial.stage,
  mode = prefs.layout,
  tab = 'editor',
  collapsed = sidebarChoice[widthClass()] ?? narrowNav.matches,
  thumbs = prefs.thumbs,
  page = 1,
  zoom = 100,
  ratio = 50,
  toastTimer;
let stateEpoch = 0,
  replacing = false;
if (restored && (!Array.isArray(restored.docs) || !Array.isArray(restored.runs)))
  storageFailed = true;
const readFailure = storageFailed;
const workspaceData = () => ({ docs, runs, prefs, delivery, library });
const D = () => docs[active];
const nameMD = (d) => d.output;
const glyph = (d) =>
  '<span class="fileglyph ' +
  (d.type === 'PPT' ? 'ppt' : d.type === 'IMG' ? 'img' : '') +
  '">' +
  esc(d.type) +
  '</span>';
function save() {
  if (replacing || readFailure) return false;
  stateEpoch++;
  try {
    localStorage.setItem(storageKey, workspaceText(workspaceData()));
    storageFailed = false;
  } catch {
    storageFailed = true;
  }
  $('#storage-warning').hidden = !storageFailed;
  refreshStatus();
  return !storageFailed;
}
function toast(msg) {
  clearTimeout(toastTimer);
  $('#toast').innerHTML = '<div class="toast">' + I('info') + esc(msg) + '</div>';
  toastTimer = setTimeout(() => ($('#toast').innerHTML = ''), 3500);
}
function pageLabel(d) {
  return d.imported
    ? d.url && d.type !== 'PPT'
      ? 'Local ' + (d.type === 'IMG' ? 'image' : 'PDF')
      : 'Mock preview'
    : d.pages + ' ' + (d.pages === 1 ? 'page' : 'pages');
}
function sidebar() {
  const visible = docs.filter((d) => d.lifecycle === 'active').slice(0, 8);
  const context = new Map(visible.map((d) => [d, recentContext(d, visible)]));
  return (
    '<aside class="sidebar ' +
    (collapsed ? 'collapsed' : '') +
    '">' +
    btn('New document', 'plus', 'new', 'primary').replace(
      '<span>New document</span>',
      '<span class="label">New document</span>',
    ) +
    '<nav aria-label="Workspaces" class="nav-list">' +
    [
      ['workspace', 'grid', 'Workspace'],
      ['documents', 'library', 'Documents'],
      ['history', 'history', 'History'],
      ['cloud', 'cloud', 'Cloud files'],
    ]
      .map(
        ([s, i, l]) =>
          '<button class="nav ' +
          (screen === s || (screen === 'activity' && s === 'history') ? 'active' : '') +
          '" aria-label="' +
          l +
          '" data-action="nav:' +
          s +
          '" title="' +
          l +
          '">' +
          I(i) +
          '<span class="label">' +
          l +
          '</span></button>',
      )
      .join('') +
    '</nav>' +
    collectionLinks() +
    '<div><div class="section-label">Recent documents</div><div class="recents">' +
    visible
      .map(
        (d, i) =>
          '<button class="recent ' +
          (D()?.id === d.id && screen === 'workspace' && stage === 'review' ? 'active' : '') +
          '" aria-label="' +
          esc([d.name, context.get(d), deliveryLabel(d)].filter(Boolean).join(' · ')) +
          '" data-action="open:' +
          d.id +
          '" title="' +
          esc([d.name, context.get(d)].filter(Boolean).join(' · ')) +
          '">' +
          glyph(d) +
          '<span class="doc-details"><strong>' +
          esc(d.name) +
          '</strong><small>' +
          esc(context.get(d) || deliveryLabel(d)) +
          '</small></span></button>',
      )
      .join('') +
    '</div></div><div class="sidebar-end"><button class="nav ' +
    (screen === 'settings' ? 'active' : '') +
    '" aria-label="Settings"  data-action="settings" title="Settings">' +
    I('gear') +
    '<span class="label">Settings</span></button></div></aside>'
  );
}
function header() {
  return (
    '<header class="top"><div class="top-left">' +
    ib('Toggle sidebar', 'panel', 'collapse') +
    '<div class="brand"><span class="mark">' +
    I('logo') +
    '</span><span>a<em>2</em>md</span></div><span class="crumb">Document workspace</span></div><div class="top-right"><span id="delivery-link">' +
    deliveryLink() +
    '</span><span id="run-link">' +
    runLink() +
    '</span><button class="prototype inline" aria-describedby="disclosure" data-action="explain">' +
    I('info') +
    'Prototype mode</button><span id="disclosure" hidden>Files stay in this browser. Conversion and cloud sync are simulated.</span><button class="avatar" data-action="settings" aria-label="Workspace settings">W</button></div></header>'
  );
}
let lastOutcome = '',
  outcomeTimer;
function operationFinished(message) {
  lastOutcome = message;
  clearTimeout(outcomeTimer);
  outcomeTimer = setTimeout(() => {
    lastOutcome = '';
    refreshStatus();
  }, 6000);
}
function refreshStatus() {
  const foot = $('.status');
  if (!foot) return;
  const value = currentStatus();
  if (foot.querySelector('.inline span:last-child')?.textContent === value) return;
  foot.outerHTML = status();
}
function currentStatus() {
  const activeText = activityText(scheduler.current, uploads.current, storageFailed);
  if (activeText) return activeText;
  if (lastOutcome) return lastOutcome;
  if (screen === 'deliveries' && viewedDelivery) {
    const c = deliveryCounts(viewedDelivery);
    return 'Delivery finished · ' + c.succeeded + ' synced · ' + c.failed + ' failed';
  }
  if (screen !== 'workspace') return 'Workspace ready';
  return stage === 'run'
    ? outcome(selectedRun)
    : stage === 'import'
      ? 'Ready to import'
      : 'Conversion complete';
}
function status() {
  const activeText = activityText(scheduler.current, uploads.current, storageFailed);
  return `<footer class="status"><div class="inline ${activeText ? 'working' : ''}">${I(storageFailed ? 'info' : activeText ? 'clock' : 'check')}<span>${esc(currentStatus())}</span></div><span>UTF-8 · Markdown</span></footer>`;
}
function recentContext(d, visible = docs.filter((x) => x.lifecycle === 'active').slice(0, 8)) {
  const same = visible.filter((x) => libraryKey(x.name) === libraryKey(d.name));
  if (same.length < 2) return '';
  const copies = same.filter((x) => libraryKey(x.output) === libraryKey(d.output));
  return copies.length > 1 ? d.output + ' · Copy ' + (copies.indexOf(d) + 1) : d.output;
}
const recentStatus = (d) => recentContext(d) || deliveryLabel(d);
function reviewLinks(d) {
  return (
    (compact.matches && tool().returning && !tool().open
      ? btn('Back to finding', 'left', 'back-finding')
      : '') +
    libraryBack(d) +
    batchLink(d) +
    nextReviewLink(d)
  );
}
// Remember native editor selection and scroll across workspace navigation.
const editorPositions = new Map();
function render() {
  document.body.classList.toggle('dense', prefs.density === 'compact');
  observer?.disconnect();
  const previous = document.activeElement.dataset.action;
  const old = $('#editor');
  if (old)
    editorPositions.set(old.dataset.doc, [
      old.selectionStart,
      old.selectionEnd,
      old.scrollTop,
      old.scrollLeft,
    ]);
  const position = editorPositions.get(D()?.id);
  $('#hint').hidden = true;
  $('#app').innerHTML =
    '<div class="app">' +
    header() +
    '<div class="shell">' +
    sidebar() +
    '<main class="main">' +
    (screen === 'workspace'
      ? stage === 'review'
        ? review()
        : stage === 'import'
          ? importView()
          : runView(selectedRun)
      : listView()) +
    '</main></div>' +
    status() +
    '</div>';
  $('.sidebar .nav.active')?.setAttribute('aria-current', 'page');
  if (screen === 'documents') bindLibrary();
  if (stage === 'review' && screen === 'workspace') {
    bindReview();
    bindInspector();
  }

  bindResize();
  const editor = $('#editor');
  if (editor && position) {
    editor.setSelectionRange(position[0], position[1]);
    editor.scrollTop = position[2];
    editor.scrollLeft = position[3];
  }
  for (const button of document.querySelectorAll('.tabs .tab,.thumb')) {
    button.setAttribute('aria-pressed', button.classList.contains('active'));
  }
  if ($('[data-action="thumbs"]')) {
    $('[data-action="prev"]').disabled = page === 1;
    $('[data-action="next"]').disabled = page === D().pages;
  }
  const toggle = $('[data-action="collapse"]');
  toggle.setAttribute('aria-expanded', !collapsed);
  if (previous && screen !== 'documents' && screen !== 'settings')
    document
      .querySelector('[data-action="' + CSS.escape(previous) + '"]')
      ?.focus({ preventScroll: true });
}
function adaptWorkspace() {
  collapsed = sidebarChoice[widthClass()] ?? narrowNav.matches;
  render();
}
compact.onchange = adaptWorkspace;
narrowNav.onchange = adaptWorkspace;
function showHint(b) {
  const hint = $('#hint');
  hint.hidden = true;
  if (!b) return;
  const rect = b.getBoundingClientRect();
  hint.textContent =
    b.dataset.action === 'explain'
      ? $('#disclosure').textContent
      : b.matches('.recent')
        ? b.title
        : b.getAttribute('aria-label') || b.title;
  hint.hidden = false;
  hint.style.left = Math.max(6, Math.min(innerWidth - hint.offsetWidth - 6, rect.right + 6)) + 'px';
  hint.style.top = Math.min(innerHeight - hint.offsetHeight - 6, rect.bottom + 4) + 'px';
}
for (const type of ['focusin', 'pointerover'])
  document.addEventListener(type, (e) => {
    const b = e.target.closest('.sidebar button,.prototype');
    if (
      b &&
      (type === 'pointerover' || b.matches(':focus-visible')) &&
      (collapsed || b.matches('.recent,.prototype'))
    )
      showHint(b);
  });
for (const type of ['focusout', 'pointerout', 'scroll'])
  document.addEventListener(
    type,
    (e) => {
      if (type !== 'pointerout' || !e.target.closest('button')?.contains(e.relatedTarget))
        $('#hint').hidden = true;
    },
    true,
  );

function review() {
  let d = D();
  const layout = compact.matches ? toolsFor(d).mobile : mode;
  let panes =
    layout === 'source'
      ? ['source']
      : layout === 'markdown'
        ? ['editor']
        : layout === 'preview'
          ? ['preview']
          : layout === 'editorpreview'
            ? ['editor', 'preview']
            : layout === 'three'
              ? ['source', 'editor', 'preview']
              : ['source', 'editor'];
  return (
    '<div class="main-head"><div class="inline">' +
    glyph(d) +
    '<div><h1 title="' +
    esc(d.name) +
    '">' +
    esc(d.name) +
    '</h1><div class="sub">' +
    pageLabel(d) +
    ' <span>·</span> ' +
    esc(d.size) +
    ' <span>·</span> ' +
    tag(d) +
    '<span>·</span>' +
    reviewBadge(d) +
    '</div></div></div><div class="head-actions">' +
    reviewActions(d) +
    btn('Export .md', 'download', 'download') +
    btn(syncButton(d), 'upload', 'sync', 'primary') +
    '</div></div><div class="viewbar"><div class="seg" aria-label="View layout">' +
    (compact.matches
      ? [
          ['source', 'file', 'Source'],
          ['markdown', 'code', 'Markdown'],
          ['preview', 'eye', 'Preview'],
        ]
      : [
          ['source', 'file', 'Source'],
          ['split', 'split', 'Split'],
          ['markdown', 'code', 'Markdown'],
          ['editorpreview', 'eye', 'Edit + preview'],
          ['three', 'three', '3 panes'],
        ]
    )
      .map(
        ([m, i, l]) =>
          '<button class="mode ' +
          (layout === m ? 'active' : '') +
          '" aria-pressed="' +
          (layout === m) +
          '" data-action="mode:' +
          m +
          '" title="' +
          l +
          '">' +
          I(i) +
          l +
          '</button>',
      )
      .join('') +
    '</div>' +
    '<div class="review-links">' +
    reviewLinks(d) +
    '</div>' +
    '</div><div class="review-body"><div class="workspace" id="workspace">' +
    panes
      .map(
        (p, i) =>
          (i
            ? '<div class="divider" tabindex="0" role="separator" aria-orientation="vertical" aria-label="Resize panels"></div>'
            : '') +
          '<section class="pane" style="' +
          (panes.length === 2 ? 'flex:' + (i === 0 ? ratio : 100 - ratio) : '') +
          '">' +
          (p === 'source' ? sourcePane() : p === 'preview' ? outputPane(true) : outputPane(false)) +
          '</section>',
      )
      .join('') +
    '</div><aside id="inspector" aria-label="Verification inspector" hidden></aside></div>'
  );
}

function sourcePane() {
  const d = D(),
    pdf = d.url && d.type === 'PDF',
    image = d.url && d.type === 'IMG';
  const count = d.imported ? 1 : d.pages;
  const pages = count > 1;
  const modes = [
    ['page', 'Fit page'],
    ['width', 'Fit width'],
    ['actual', 'Actual size'],
  ];
  const selector =
    '<select id="fit" aria-label="Source scale">' +
    modes
      .map(
        ([id, label]) =>
          '<option value="' +
          id +
          '" ' +
          (fit === id ? 'selected' : '') +
          '>' +
          label +
          '</option>',
      )
      .join('') +
    '<option disabled hidden ' +
    (fit === 'manual' ? 'selected' : '') +
    '>Custom</option></select>';
  const thumbnails =
    pages && thumbs
      ? '<div class="thumbs">' +
        Array.from(
          { length: count },
          (_, i) =>
            '<button aria-label="Page ' +
            (i + 1) +
            '" class="thumb ' +
            (page === i + 1 ? 'active' : '') +
            '" data-action="page:' +
            (i + 1) +
            '"><div class="mini">' +
            Array.from(
              { length: 9 },
              (_, j) => '<span style="width:' + (j % 4 === 0 ? 75 : 100) + '%"></span>',
            ).join('') +
            '</div>' +
            (i + 1) +
            '</button>',
        ).join('') +
        '</div>'
      : '';
  return (
    '<div class="pane-head">' +
    I('file') +
    '<strong>Source document</strong><div class="right">' +
    (pages ? ib('Toggle page thumbnails', 'panel', 'thumbs', thumbs) : '') +
    (pdf ? '' : selector) +
    '</div></div><div class="source-body">' +
    thumbnails +
    '<div class="paper-scroll">' +
    (pdf ? paper(d) : '<div class="sheet">' + paper(d) + '</div>') +
    '</div></div><div class="pane-foot">' +
    (pages
      ? '<div class="inline">' +
        ib('Previous page', 'left', 'prev') +
        '<span>' +
        page +
        ' / ' +
        count +
        '</span>' +
        ib('Next page', 'right', 'next') +
        '</div>'
      : '') +
    '<span class="origin">' +
    (pdf
      ? 'Local PDF · Browser viewer'
      : image
        ? 'Local image'
        : d.imported && !d.url
          ? 'Mock · Source unavailable'
          : 'Mock preview') +
    '</span>' +
    (pdf
      ? ''
      : '<div class="inline">' +
        ib('Zoom out', 'minus', 'zoomout') +
        '<span id="scale"></span>' +
        ib('Zoom in', 'plus', 'zoomin') +
        '</div>') +
    '</div>'
  );
}
function scalePaper() {
  // Scale intrinsic content inside a separate scroll footprint. Transforms alone
  // would leave the unscaled page in the parent's scrollable area.
  const view = $('.paper-scroll'),
    sheet = $('.sheet');
  if (!sheet) return;
  const content = sheet.firstElementChild;
  const w = content.naturalWidth || content.offsetWidth,
    h = content.naturalHeight || content.offsetHeight;
  if (!w || !h) return;
  const style = getComputedStyle(view);
  const width =
      (view.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)) / w,
    height =
      (view.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) / h;
  const factor =
    fit === 'page'
      ? Math.min(width, height)
      : fit === 'width'
        ? width
        : fit === 'actual'
          ? 1
          : zoom / 100;
  if (factor <= 0) return;
  zoom = factor * 100;
  sheet.style.width = Math.floor(w * factor) + 'px';
  sheet.style.height = Math.floor(h * factor) + 'px';
  content.style.transform = 'scale(' + factor + ')';
  $('#scale').textContent = Math.round(zoom) + '%';
  $('#fit').value = fit;
}
function changeFit(value) {
  fit = value;
  $('.paper-scroll').scrollTo(0, 0);
  scalePaper();
}
function paper(d) {
  if (d.verificationDemo) return verificationPaper(page);
  d = { ...d, md: d.sourceMD || d.md };
  if (d.url && d.type === 'IMG') return '<img alt="Imported source" src="' + esc(d.url) + '">';
  if (d.url && d.type === 'PDF')
    return (
      '<object aria-label="Imported PDF" data="' +
      esc(d.url) +
      '" type="application/pdf">PDF preview unavailable in this browser.</object>'
    );
  let title =
    d.md
      .split('\n')
      .find((l) => l.startsWith('# '))
      ?.slice(2) || d.name;
  let sections = ['Abstract', 'Methodology', 'Results', 'Conclusion'];
  let content = page === 1 ? d.md : d.md.split('## ')[page] || d.md;
  let pars = content
    .split('\n')
    .filter(
      (l) =>
        l.trim() &&
        !l.startsWith('#') &&
        !l.startsWith('|') &&
        !l.startsWith('-') &&
        !l.startsWith('*'),
    );
  let extra = !d.imported && d.type === 'PDF' && d.sourceMD === defaultMD && page === 1;
  return (
    '<article class="paper"><div class="paper-kicker">' +
    (d.type === 'PPT'
      ? 'Product presentation'
      : d.type === 'IMG'
        ? 'Scanned document'
        : 'Research brief') +
    '</div><h2>' +
    esc(page === 1 ? title : sections[page - 1] || title) +
    '</h2><p class="authors">' +
    (d.imported ? 'Imported file · Mock preview' : 'Document Systems Lab · December 2026') +
    '</p><h3>' +
    esc(page === 1 ? (extra ? 'Abstract' : 'Overview') : sections[page - 1] || 'Overview') +
    '</h3><p>' +
    esc(
      pars[0] ||
        'Illustrative source preview for the prototype. No source extraction was performed.',
    ) +
    '</p>' +
    (extra
      ? '<h3>Methodology</h3><p>Our pipeline transforms unstructured documents into a standardized representation using a four-stage process.</p><ul><li>Document parsing and layout analysis</li><li>Text and table extraction</li><li>Semantic structure reconstruction</li><li>Markdown generation and validation</li></ul><h3>Results</h3><div class="paper-chart">' +
        [77, 91, 85, 97].map((v) => '<div class="bar" style="height:' + v + '%"></div>').join('') +
        '</div><figure style="margin:0"><figcaption>Figure 1. Conversion quality by extraction stage</figcaption></figure><p style="margin-top:12px">' +
        esc(pars[1]) +
        '</p>'
      : '<h3>Key points</h3><ul>' +
        d.md
          .split('\n')
          .filter((l) => l.startsWith('- '))
          .slice(0, 6)
          .map((l) => '<li>' + esc(l.slice(2)) + '</li>')
          .join('') +
        '</ul>') +
    '<div class="paper-foot"><span>' +
    esc(d.name) +
    '</span><span>' +
    page +
    '</span></div></article>'
  );
}
function outputPane(forcePreview) {
  let d = D(),
    preview =
      forcePreview ||
      (!compact.matches && tab === 'preview' && mode !== 'editorpreview' && mode !== 'three');
  return (
    '<div class="pane-head">' +
    I(preview ? 'eye' : 'code') +
    '<strong>' +
    (forcePreview ? 'Rendered preview' : 'Markdown') +
    '</strong><div class="right">' +
    (!compact.matches && !forcePreview && mode !== 'three' && mode !== 'editorpreview'
      ? '<div class="tabs"><button class="tab ' +
        (!preview ? 'active' : '') +
        '" data-action="tab:editor">Editor</button><button class="tab ' +
        (preview ? 'active' : '') +
        '" data-action="tab:preview">Preview</button></div>'
      : '') +
    (!preview ? ib('Word wrap', 'wrap', 'wrap', wrapped) : '') +
    (!preview && d.verificationDemo
      ? ib('Locate source for current line (Alt+Enter)', 'search', 'locate')
      : '') +
    ib('Copy Markdown', 'copy', 'copy') +
    '</div></div>' +
    (preview
      ? '<div class="rendered" id="' +
        (forcePreview ? 'rendered-extra' : 'rendered-main') +
        '">' +
        markdown(d.md) +
        '</div>'
      : '<div class="editor-wrap"><div class="numbers" aria-hidden="true" id="numbers"></div><div class="codebox"><div id="highlight" aria-hidden="true"></div><textarea data-doc="' +
        d.id +
        '" id="editor" aria-label="Markdown editor" spellcheck="false" wrap="' +
        (wrapped ? 'soft' : 'off') +
        '"></textarea></div></div>') +
    '<div class="pane-foot"><span>' +
    esc(nameMD(d)) +
    '</span><span class="words">' +
    d.md.trim().split(/\s+/).filter(Boolean).length +
    ' words</span></div>'
  );
}
function markdown(md) {
  const { lines, code, headings } = markdownStructure(md);
  const byLine = new Map(headings.map((h) => [h.line, h]));
  let out = '',
    list = false;
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i];
    if (code.has(i)) {
      if (list) {
        out += '</ul>';
        list = false;
      }
      out += '<pre>' + esc(l) + '</pre>';
      continue;
    }
    if (l.startsWith('- ')) {
      if (!list) {
        out += '<ul>';
        list = true;
      }
      out += '<li>' + inline(l.slice(2)) + '</li>';
      continue;
    }
    if (list) {
      out += '</ul>';
      list = false;
    }
    if (l.startsWith('|') && lines[i + 1]?.match(/^\|\s*[-:]/)) {
      let cells = (x) => x.split('|').slice(1, -1);
      out +=
        '<table><thead><tr>' +
        cells(l)
          .map((c) => '<th>' + inline(c.trim()) + '</th>')
          .join('') +
        '</tr></thead><tbody>';
      i += 2;
      while (i < lines.length && lines[i].startsWith('|')) {
        out +=
          '<tr>' +
          cells(lines[i])
            .map((c) => '<td>' + inline(c.trim()) + '</td>')
            .join('') +
          '</tr>';
        i++;
      }
      i--;
      out += '</tbody></table>';
      continue;
    }
    const h = byLine.get(i);
    if (h) {
      const n = h.level;
      out += '<h' + n + ' tabindex="-1" data-line="' + i + '">' + inline(h.title) + '</h' + n + '>';
      if (h.setext) i++;
    } else if (l.trim()) out += '<p>' + inline(l) + '</p>';
  }
  return out + (list ? '</ul>' : '');
}
function inline(s) {
  return esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

// One mirror row per logical line. Identical type and available width let the
// browser break words for both layers. Scrolling only translates the mirror.
function bindReview() {
  const e = $('#editor'),
    view = $('.paper-scroll');
  const measure = e ? bindEditor(e) : null;
  observer = new ResizeObserver(() => {
    scalePaper();
    measure?.();
  });
  if (view) {
    observer.observe(view);
    if ($('#fit')) $('#fit').onchange = (event) => changeFit(event.target.value);
    const image = view.querySelector('img');
    if (image) {
      image.onload = scalePaper;
      image.onerror = () => {
        if (image.isConnected) view.textContent = 'Image preview unavailable in this browser.';
      };
    }
    scalePaper();
  }
  if (e) observer.observe(e);
}
function bindEditor(e) {
  const mirror = $('#highlight'),
    numbers = $('#numbers');
  e.value = D().md;
  function scroll() {
    mirror.style.transform = 'translate(' + -e.scrollLeft + 'px,' + -e.scrollTop + 'px)';
    numbers.style.transform = 'translateY(' + -e.scrollTop + 'px)';
  }
  // Read all row heights before writing any gutter styles, including empty rows.
  function measure() {
    mirror.style.width = e.clientWidth + 'px';
    const heights = Array.from(mirror.children, (row) => row.offsetHeight);
    heights.forEach((height, i) => (numbers.children[i].style.height = height + 'px'));
    scroll();
  }
  function cursor() {
    mirror.querySelector('.current')?.classList.remove('current');
    if (e.selectionStart !== e.selectionEnd) return;
    const line = e.value.slice(0, e.selectionStart).split('\n').length - 1;
    mirror.children[line]?.classList.add('current');
  }
  function update() {
    const lines = e.value.split('\n');
    numbers.innerHTML = lines.map((_, i) => '<div>' + (i + 1) + '</div>').join('');
    mirror.innerHTML = lines
      .map(
        (l) =>
          '<div class="' +
          (l.startsWith('#')
            ? 'syntax-head'
            : l.startsWith('-')
              ? 'syntax-list'
              : l.startsWith('|') || l.startsWith('*')
                ? 'syntax-meta'
                : '') +
          '">' +
          esc(l) +
          '</div>',
      )
      .join('');
    measure();
    cursor();
  }
  e.onscroll = scroll;
  e.onselectionchange = cursor;
  e.onfocus = cursor;
  $('[data-action="wrap"]').onclick = (event) => {
    wrapped = !wrapped;
    e.wrap = wrapped ? 'soft' : 'off';
    event.currentTarget.setAttribute('aria-pressed', wrapped);
    e.scrollLeft = 0;
    measure();
    if (e.selectionStart === e.selectionEnd) {
      const activeRow = mirror.children[e.value.slice(0, e.selectionStart).split('\n').length - 1];
      if (activeRow.offsetTop < e.scrollTop || activeRow.offsetTop > e.scrollTop + e.clientHeight)
        e.scrollTop = activeRow.offsetTop - 16;
    }
  };
  e.oninput = () => {
    if (!editMarkdown(D(), e.value)) return;
    D().modifiedAt = nowISO();
    save();
    update();
    $('.main-head .tag').outerHTML = tag(D());
    if ($('#rendered-extra')) $('#rendered-extra').innerHTML = markdown(e.value);
    document
      .querySelectorAll('.words')
      .forEach(
        (w) => (w.textContent = e.value.trim().split(/\s+/).filter(Boolean).length + ' words'),
      );
    const recent = $('.recent.active small');
    if (recent) recent.textContent = recentStatus(D());
    $('.status').outerHTML = status();
    const sync = $('[data-action="sync"]');
    sync.lastElementChild.textContent = sync.title = syncButton(D());
    sync.setAttribute('aria-label', sync.title);
    refreshInspector();
  };
  update();
  return measure;
}
function listView() {
  if (screen === 'settings') return settingsPage();
  if (screen === 'documents') return documentsPage();
  if (screen === 'deliveries') return deliveryPage();
  if (screen === 'cloud' || screen === 'activity') return remotePage();
  const data = [...docs, ...library.deleted];
  return (
    '<div class="list-page"><h1>' +
    'Conversion history' +
    '</h1>' +
    historyTabs() +
    historyRuns() +
    '<input class="searchbox" id="search" placeholder="Search documents" aria-label="Search documents"><div id="list">' +
    (data.length
      ? data
          .map((d) =>
            d.deletedAt || d.lifecycle === 'trash'
              ? historicalRow(d)
              : '<div class="file-row" data-filename="' +
                esc(d.name.toLowerCase()) +
                '">' +
                glyph(d) +
                '<div class="doc-details"><strong>' +
                esc(d.name) +
                '</strong><small>' +
                esc(d.size + ' · ' + pageLabel(d)) +
                '</small></div>' +
                tag(d) +
                btn('Open', 'file', 'open:' + d.id) +
                '</div>',
          )
          .join('')
      : '<p >No local documents yet.</p>') +
    '</div></div>'
  );
}
function bindResize() {
  const panes = [...document.querySelectorAll('.pane')];
  document.querySelectorAll('.divider').forEach((div) => {
    const a = div.previousElementSibling,
      b = div.nextElementSibling;
    function adjust(start, width, total, delta) {
      const min = Math.min(300, total / 2);
      const next = Math.max(min, Math.min(total - min, width + delta));
      panes.forEach(
        (p, i) => (p.style.flex = String(p === a ? next : p === b ? total - next : start[i])),
      );
      if (panes.length === 2) ratio = (next / total) * 100;
      div.setAttribute('aria-valuenow', Math.round((next / total) * 100));
    }
    function begin() {
      const widths = panes.map((p) => p.getBoundingClientRect().width);
      const width = widths[panes.indexOf(a)],
        total = width + widths[panes.indexOf(b)];
      return (delta) => adjust(widths, width, total, delta);
    }
    div.setAttribute(
      'aria-valuenow',
      Math.round((100 * a.offsetWidth) / (a.offsetWidth + b.offsetWidth)),
    );
    div.onpointerdown = (e) => {
      e.preventDefault();
      const resize = begin();
      div.setPointerCapture(e.pointerId);
      div.onpointermove = (x) => resize(x.clientX - e.clientX);
      div.onlostpointercapture = () => (div.onpointermove = null);
    };
    div.onkeydown = (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      begin()(e.key === 'ArrowLeft' ? -20 : 20);
    };
  });
}
document.addEventListener('click', async (e) => {
  let b = e.target.closest('[data-action]');
  if (!b || b.disabled) return;
  let [a, v] = b.dataset.action.split(':');
  switch (a) {
    case 'explain':
      showHint(b);
      break;
    case 'collapse':
      collapsed = !collapsed;
      if (!compact.matches) {
        sidebarChoice[widthClass()] = collapsed;
        const control = $('[data-pref="sidebar"]');
        if (control) control.value = collapsed ? 'collapsed' : 'expanded';
        save();
      }
      $('.sidebar').classList.toggle('collapsed', collapsed);
      b.setAttribute('aria-expanded', !collapsed);
      break;
    case 'nav':
      rememberView();
      if (compact.matches) collapsed = true;
      screen = v;
      if (v === 'workspace' && stage === 'review' && !usableDoc(D())) stage = 'import';
      render();
      break;
    case 'open':
      openReview(docs.find((d) => d.id === v));
      break;
    case 'mode':
      if (compact.matches) {
        toolsFor(D()).mobile = v;
        render();
        focusAction('mode:' + v);
        break;
      }
      mode = v;
      tab = 'editor';
      ratio = 50;
      render();
      $('.workspace').classList.add('switching');
      break;
    case 'tab':
      tab = v;
      render();
      $('.workspace').classList.add('switching');
      break;
    case 'page':
      page = +v;
      render();
      break;
    case 'prev':
      page = Math.max(1, page - 1);
      render();
      break;
    case 'next':
      page = Math.min(D().pages, page + 1);
      render();
      break;
    case 'zoomout':
      zoom = Math.max(1, zoom / 1.15);
      changeFit('manual');
      break;
    case 'zoomin':
      zoom = Math.min(1600, zoom * 1.15);
      changeFit('manual');
      break;
    case 'thumbs':
      thumbs = !thumbs;
      render();
      break;
    case 'settings':
      enterSettings();
      break;
    case 'sync':
      prepareDelivery(b, [D()]);
      break;
    case 'closemodal':
      closeDialog();
      break;
    case 'copy':
      try {
        await navigator.clipboard.writeText(D().md);
        toast('Markdown copied');
      } catch {
        toast('Clipboard unavailable. Select text in the editor to copy.');
      }
      break;
    case 'download': {
      let url = URL.createObjectURL(new Blob([D().md], { type: 'text/markdown;charset=utf-8' })),
        link = document.createElement('a');
      link.href = url;
      link.download = nameMD(D());
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Markdown export prepared');
      break;
    }
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'search') {
    let q = e.target.value.toLowerCase();
    document
      .querySelectorAll('[data-filename]')
      .forEach((d) => (d.hidden = !d.dataset.filename.includes(q)));
  }
});
function closeDialog() {
  $('#modal').onsubmit = null;
  $('#modal').close();
  $('#modal').removeAttribute('aria-labelledby');
  $('#modal').removeAttribute('aria-describedby');
  $('#modal').replaceChildren();
  restoreFocus?.focus();
}
$('#modal').oncancel = (e) => {
  e.preventDefault();
  closeDialog();
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') $('#hint').hidden = true;
});
