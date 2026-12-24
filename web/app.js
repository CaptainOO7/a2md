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
    synced: false,
  },
  {
    name: 'product-roadmap.pptx',
    type: 'PPT',
    size: '1.8 MB',
    pages: 3,
    md: '# Product Roadmap\n\n## Overview\n\nA focused roadmap for the next product release.\n\n## Priorities\n\n- Reliable document import\n- Structured extraction\n- Seamless cloud integration\n\n## Timeline\n\n| Phase | Goal |\n| --- | --- |\n| Q1 | Discovery |\n| Q2 | Launch |',
    synced: true,
  },
  {
    name: 'meeting-notes.png',
    type: 'IMG',
    size: '842 KB',
    pages: 1,
    md: '# Meeting Notes\n\n## Discussion\n\n- Confirm document workflow\n- Review conversion quality\n- Prepare next iteration\n\n## Action items\n\n- Refine workspace UX\n- Validate export format',
    synced: false,
  },
];
let docs = seeds.map((d) => ({ ...d }));
try {
  let x = JSON.parse(localStorage.getItem('a2md-demo-docs'));
  if (Array.isArray(x) && x.length) docs = x;
} catch {}
docs.forEach((d) => {
  if (!d.sourceMD) d.sourceMD = d.md;
});
const compact = matchMedia('(max-width: 900px)');
let fit = 'page',
  wrapped = true,
  observer,
  restoreFocus;
let active = 0,
  screen = 'workspace',
  stage = 'review',
  mode = 'split',
  tab = 'editor',
  collapsed = compact.matches,
  thumbs = true,
  page = 1,
  zoom = 100,
  ratio = 50,
  queue = [],
  progress = 0,
  job = 0,
  toastTimer;
let prefs = { destination: 'Demo cloud workspace', folder: '/Documents/Markdown/' };
try {
  prefs = { ...prefs, ...JSON.parse(localStorage.getItem('a2md-demo-prefs')) };
} catch {}
const D = () => docs[active];
const nameMD = (d) => d.name.replace(/\.[^.]+$/, '') + '.md';
const glyph = (d) =>
  '<span class="fileglyph ' +
  (d.type === 'PPT' ? 'ppt' : d.type === 'IMG' ? 'img' : '') +
  '">' +
  esc(d.type) +
  '</span>';
function save() {
  try {
    localStorage.setItem('a2md-demo-docs', JSON.stringify(docs.map(({ url, ...d }) => d)));
    localStorage.setItem('a2md-demo-prefs', JSON.stringify(prefs));
  } catch {}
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
  return (
    '<aside class="sidebar ' +
    (collapsed ? 'collapsed' : '') +
    '">' +
    btn('New document', 'plus', 'new', 'primary').replace(
      '<span>New document</span>',
      '<span class="label">New document</span>',
    ) +
    '<div class="nav-list">' +
    [
      ['workspace', 'grid', 'Workspace'],
      ['history', 'history', 'History'],
      ['cloud', 'cloud', 'Cloud files'],
    ]
      .map(
        ([s, i, l]) =>
          '<button class="nav ' +
          (screen === s ? 'active' : '') +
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
    '</div><div><div class="section-label">Recent documents</div><div class="recents">' +
    docs
      .slice(0, 8)
      .map(
        (d, i) =>
          '<button class="recent ' +
          (active === i && screen === 'workspace' && stage === 'review' ? 'active' : '') +
          '" aria-label="' +
          esc(d.name) +
          '" data-action="open:' +
          i +
          '" title="' +
          esc(d.name) +
          '">' +
          glyph(d) +
          '<span class="doc-details"><strong>' +
          esc(d.name) +
          '</strong><small>' +
          (d.synced ? 'Synced' : pageLabel(d)) +
          '</small></span></button>',
      )
      .join('') +
    '</div></div><div class="sidebar-end"><button class="nav" aria-label="Settings" data-action="settings" title="Settings">' +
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
    '</span><span>a<em>2</em>md</span></div><span class="crumb">Document workspace</span></div><div class="top-right"><button class="prototype inline" aria-describedby="disclosure" data-action="explain">' +
    I('info') +
    'Prototype mode</button><span id="disclosure" hidden>Files stay in this browser. Conversion and cloud sync are simulated.</span><button class="avatar" data-action="settings" aria-label="Workspace settings">W</button></div></header>'
  );
}
function status() {
  return (
    '<footer class="status"><div class="inline">' +
    I(stage === 'processing' ? 'clock' : 'check') +
    '<span>' +
    (screen !== 'workspace'
      ? 'Workspace ready'
      : stage === 'processing'
        ? 'Simulated conversion in progress'
        : stage === 'import'
          ? 'Ready to import'
          : D().synced
            ? 'Cloud sync simulated'
            : 'Conversion complete') +
    '</span></div><span>UTF-8 · Markdown</span></footer>'
  );
}
function render() {
  observer?.disconnect();
  const previous = document.activeElement.dataset.action;
  const old = $('#editor');
  const position =
    old && old.dataset.doc === String(active) && old.value === D().md
      ? [old.selectionStart, old.selectionEnd, old.scrollTop, old.scrollLeft]
      : null;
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
          : processingView()
      : listView()) +
    '</main></div>' +
    status() +
    '</div>';
  if (stage === 'review' && screen === 'workspace') bindReview();
  if (stage === 'import' && screen === 'workspace') bindDrop();
  bindResize();
  const editor = $('#editor');
  if (editor && position) {
    editor.setSelectionRange(position[0], position[1]);
    editor.scrollTop = position[2];
    editor.scrollLeft = position[3];
  }
  for (const button of document.querySelectorAll('.tab,.thumb')) {
    button.setAttribute('aria-pressed', button.classList.contains('active'));
  }
  if ($('[data-action="thumbs"]')) {
    $('[data-action="prev"]').disabled = page === 1;
    $('[data-action="next"]').disabled = page === D().pages;
  }
  const toggle = $('[data-action="collapse"]');
  toggle.setAttribute('aria-expanded', !collapsed);
  if (previous)
    document
      .querySelector('[data-action="' + CSS.escape(previous) + '"]')
      ?.focus({ preventScroll: true });
}
compact.onchange = () => {
  collapsed = compact.matches;
  render();
};
function showHint(b) {
  const hint = $('#hint');
  hint.hidden = true;
  if (!b) return;
  const rect = b.getBoundingClientRect();
  hint.textContent =
    b.dataset.action === 'explain'
      ? $('#disclosure').textContent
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

function tag(d) {
  return (
    '<span class="tag ' +
    (d.synced ? '' : 'unsynced') +
    '">' +
    I(d.synced ? 'check' : 'clock') +
    (d.synced ? 'Synced' : 'Not synced') +
    '</span>'
  );
}
function review() {
  let d = D();
  let panes =
    mode === 'source'
      ? ['source']
      : mode === 'markdown'
        ? ['editor']
        : mode === 'preview'
          ? ['preview']
          : mode === 'editorpreview'
            ? ['editor', 'preview']
            : mode === 'three'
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
    '</div></div></div><div class="head-actions">' +
    btn('Export .md', 'download', 'download') +
    btn(d.synced ? 'Sync again' : 'Sync to cloud', 'upload', 'sync', 'primary') +
    '</div></div><div class="viewbar"><div class="seg" aria-label="View layout">' +
    [
      ['source', 'file', 'Source'],
      ['split', 'split', 'Split'],
      ['markdown', 'code', 'Markdown'],
      ['editorpreview', 'eye', 'Edit + preview'],
      ['three', 'three', '3 panes'],
    ]
      .map(
        ([m, i, l]) =>
          '<button class="mode ' +
          (mode === m ? 'active' : '') +
          '" aria-pressed="' +
          (mode === m) +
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
    '</div><span class="view-label">' +
    esc(nameMD(d)) +
    '</span></div><div class="workspace" id="workspace">' +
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
    '</div>'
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
    (pdf ? 'Local PDF · Browser viewer' : image ? 'Local image' : 'Mock preview') +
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
  let extra = d.type === 'PDF' && d.name === seeds[0].name && page === 1;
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
    preview = forcePreview || (tab === 'preview' && mode !== 'editorpreview' && mode !== 'three');
  return (
    '<div class="pane-head">' +
    I(preview ? 'eye' : 'code') +
    '<strong>' +
    (forcePreview ? 'Rendered preview' : 'Markdown') +
    '</strong><div class="right">' +
    (!forcePreview && mode !== 'three' && mode !== 'editorpreview'
      ? '<div class="tabs"><button class="tab ' +
        (!preview ? 'active' : '') +
        '" data-action="tab:editor">Editor</button><button class="tab ' +
        (preview ? 'active' : '') +
        '" data-action="tab:preview">Preview</button></div>'
      : '') +
    (!preview ? ib('Word wrap', 'wrap', 'wrap', wrapped) : '') +
    ib('Copy Markdown', 'copy', 'copy') +
    '</div></div>' +
    (preview
      ? '<div class="rendered" id="' +
        (forcePreview ? 'rendered-extra' : 'rendered-main') +
        '">' +
        markdown(d.md) +
        '</div>'
      : '<div class="editor-wrap"><div class="numbers" aria-hidden="true" id="numbers"></div><div class="codebox"><div id="highlight" aria-hidden="true"></div><textarea data-doc="' +
        active +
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
  let lines = md.split('\n'),
    out = '',
    list = false;
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i];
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
    let h = l.match(/^(#{1,6}) (.*)/);
    if (h) {
      let n = h[1].length;
      out += '<h' + n + '>' + inline(h[2]) + '</h' + n + '>';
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
    D().md = e.value;
    D().synced = false;
    save();
    update();
    $('.main-head .tag').outerHTML = tag(D());
    if ($('#rendered-extra')) $('#rendered-extra').innerHTML = markdown(e.value);
    document
      .querySelectorAll('.words')
      .forEach(
        (w) => (w.textContent = e.value.trim().split(/\s+/).filter(Boolean).length + ' words'),
      );
    $('.recent.active small').textContent = pageLabel(D());
    $('.status').outerHTML = status();
    const sync = $('[data-action="sync"]');
    sync.lastElementChild.textContent = sync.title = 'Sync to cloud';
    sync.setAttribute('aria-label', sync.title);
  };
  update();
  return measure;
}
function importView() {
  return (
    '<div class="empty-wrap"><div class="center-card"><h1>Convert a document</h1><p>Import a PDF, presentation, or image to create editable Markdown.</p><div class="drop" id="drop" tabindex="0" role="button" aria-label="Select source files"><div class="bigicon">' +
    I('upload') +
    '</div><strong>Drop files here</strong><small>PDF, PPT, PPTX, PNG, JPG, WEBP</small>' +
    btn('Browse files', 'folder', 'browse', 'primary') +
    '</div><div class="queue">' +
    queue
      .map(
        (d, i) =>
          '<div class="file-row">' +
          glyph(d) +
          '<div class="doc-details"><strong>' +
          esc(d.name) +
          '</strong><small>' +
          esc(d.size) +
          ' · Ready to convert</small></div>' +
          ib('Remove file', 'close', 'remove:' + i) +
          '</div>',
      )
      .join('') +
    '</div><div class="queue-actions">' +
    btn('Try a sample', 'file', 'sample') +
    '<button class="primary" data-action="convert" ' +
    (!queue.length ? 'disabled' : '') +
    '>' +
    I('code') +
    'Convert ' +
    (queue.length ? '(' + queue.length + ')' : '') +
    '</button></div><p style="font-size:12px;margin-top:17px">Prototype: imported files stay in your browser. Output is simulated, not extracted from the source.</p></div></div>'
  );
}
function bindDrop() {
  let drop = $('#drop');
  drop.addEventListener('dragover', (e) => {
    e.preventDefault();
    drop.classList.add('drag');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    addFiles(e.dataTransfer.files);
  });
  drop.addEventListener('click', (e) => {
    if (!e.target.closest('button')) $('#file').click();
  });
  drop.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      $('#file').click();
    }
  });
}
function addFiles(files) {
  for (let f of files) {
    let ext = f.name.split('.').pop().toLowerCase();
    let type =
      ext === 'pdf'
        ? 'PDF'
        : ['ppt', 'pptx'].includes(ext)
          ? 'PPT'
          : f.type.startsWith('image/')
            ? 'IMG'
            : null;
    if (!type) {
      toast('Unsupported file: ' + f.name);
      continue;
    }
    queue.push({
      name: f.name,
      type,
      size:
        f.size > 1048576
          ? (f.size / 1048576).toFixed(1) + ' MB'
          : Math.max(1, Math.round(f.size / 1024)) + ' KB',
      imported: true,
      pages: null,
      md:
        '# ' +
        f.name.replace(/\.[^.]+$/, '') +
        '\n\n## Simulated conversion\n\nThis is placeholder Markdown for the selected source file. Actual extraction is not implemented in this prototype.\n\n## Review\n\n- Edit this Markdown\n- Preview formatted output\n- Export or simulate cloud synchronization',
      synced: false,
      url: URL.createObjectURL(f),
    });
  }
  render();
}
function processingView() {
  let step = Math.min(3, Math.floor(progress / 25));
  return (
    '<div class="processing-wrap"><div class="center-card" style="max-width:490px"><div class="scan"><div class="scan-doc">' +
    Array.from({ length: 7 }, () => '<i></i>').join('') +
    '</div><div class="scanline"></div></div><h1 style="font-size:26px">Converting document</h1><p>' +
    esc(queue[0]?.name || 'Document') +
    ' · Simulated processing</p><div class="inline" style="justify-content:space-between"><span id="process-label">Preparing conversion</span><span id="percent">' +
    progress +
    '%</span></div><div class="progress-track"><div class="progress-fill" id="progress-fill" style="width:' +
    progress +
    '%"></div></div><div class="steps" id="steps">' +
    steps(step) +
    '</div><button class="secondary" data-action="cancel">Cancel conversion</button></div></div>'
  );
}
const stepNames = [
  'Reading source document',
  'Analyzing page layout',
  'Extracting structured content',
  'Generating Markdown',
];
function steps(step) {
  return stepNames
    .map(
      (n, i) =>
        '<div class="step"><span class="' +
        (i < step ? 'done' : i === step ? 'current' : '') +
        '">' +
        I(i < step ? 'check' : i === step ? 'clock' : 'file') +
        '</span>' +
        n +
        '<span class="row-end" style="font-size:12px">' +
        (i < step ? 'Complete' : i === step ? 'Processing' : 'Pending') +
        '</span></div>',
    )
    .join('');
}
function start() {
  stage = 'processing';
  progress = 0;
  let token = ++job;
  render();
  let tick = setInterval(() => {
    if (token !== job) {
      clearInterval(tick);
      return;
    }
    progress = Math.min(100, progress + 4);
    if ($('#percent')) {
      $('#percent').textContent = progress + '%';
      $('#progress-fill').style.width = progress + '%';
      let step = Math.min(3, Math.floor(progress / 25));
      $('#process-label').textContent = stepNames[step];
      $('#steps').innerHTML = steps(step);
    }
    if (progress === 100) {
      clearInterval(tick);
      docs = [...queue.map((d) => ({ ...d, sourceMD: d.md })), ...docs];
      queue = [];
      active = 0;
      page = 1;
      zoom = 100;
      fit = 'page';
      stage = 'review';
      screen = 'workspace';
      mode = 'split';
      tab = 'editor';
      save();
      render();
      toast('Sample Markdown ready for review');
    }
  }, 170);
}
function listView() {
  let cloud = screen === 'cloud',
    data = docs.map((d, i) => ({ d, i })).filter(({ d }) => !cloud || d.synced);
  return (
    '<div class="list-page"><h1>' +
    (cloud ? 'Cloud files' : 'Conversion history') +
    '</h1><input class="searchbox" id="search" placeholder="Search documents" aria-label="Search documents"><div id="list">' +
    (data.length
      ? data
          .map(
            ({ d, i }) =>
              '<div class="file-row" data-filename="' +
              esc(d.name.toLowerCase()) +
              '">' +
              glyph(d) +
              '<div class="doc-details"><strong>' +
              esc(cloud ? nameMD(d) : d.name) +
              '</strong><small>' +
              esc(cloud ? d.destination || prefs.folder : d.size + ' · ' + pageLabel(d)) +
              '</small></div>' +
              tag(d) +
              btn('Open', 'file', 'open:' + i) +
              '</div>',
          )
          .join('')
      : '<p >No simulated cloud uploads yet.</p>') +
    '</div></div>'
  );
}
function dialog(kind) {
  restoreFocus = document.activeElement;
  let sync = kind === 'sync';
  $('#modal').innerHTML =
    '<div class="overlay"><div class="dialog" role="dialog" aria-modal="true" aria-label="' +
    (sync ? 'Cloud synchronization' : 'Settings') +
    '"><div class="inline" style="justify-content:space-between"><h2>' +
    (sync ? 'Sync to cloud' : 'Workspace settings') +
    '</h2>' +
    ib('Close', 'close', 'closemodal') +
    '</div><p>' +
    (sync
      ? 'Upload ' +
        esc(nameMD(D())) +
        ' to a simulated cloud destination. No network upload will occur.'
      : 'Configure the mock workspace destination.') +
    '</p><label class="field">Cloud destination<select id="destination">' +
    ['Demo cloud workspace', 'Research vault', 'Personal archive']
      .map((x) => '<option ' + (prefs.destination === x ? 'selected' : '') + '>' + x + '</option>')
      .join('') +
    '</select></label><label class="field">Destination folder<input id="folder" value="' +
    esc(prefs.folder) +
    '"></label><div class="dialog-actions"><button class="secondary" data-action="closemodal">Cancel</button><button class="primary" data-action="' +
    (sync ? 'confirmsync' : 'saveprefs') +
    '">' +
    I(sync ? 'upload' : 'check') +
    (sync ? 'Simulate upload' : 'Save settings') +
    '</button></div></div></div>';
  $('#modal').showModal();
  $('#destination').focus();
}
function sync() {
  prefs.destination = $('#destination').value;
  prefs.folder = $('#folder').value || '/';
  let d = D();
  $('#modal .dialog').innerHTML =
    '<h2>Synchronizing Markdown</h2><p>' +
    esc(nameMD(d)) +
    ' · Simulated upload</p><div class="progress-track"><div class="progress-fill" id="syncprogress" style="width:15%"></div></div>';
  setTimeout(() => {
    if ($('#syncprogress')) $('#syncprogress').style.width = '75%';
  }, 300);
  setTimeout(() => {
    d.synced = true;
    d.destination = prefs.destination + ' · ' + prefs.folder;
    save();
    closeDialog();
    render();
    toast('Simulated sync complete · ' + nameMD(d));
  }, 1050);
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
      $('.sidebar').classList.toggle('collapsed', collapsed);
      b.setAttribute('aria-expanded', !collapsed);
      break;
    case 'nav':
      if (stage === 'processing') {
        toast('Finish or cancel the current conversion first');
        return;
      }
      if (compact.matches) collapsed = true;
      screen = v;
      render();
      break;
    case 'new':
      ++job;
      screen = 'workspace';
      if (compact.matches) collapsed = true;
      stage = 'import';
      queue = [];
      render();
      break;
    case 'open':
      ++job;
      if (compact.matches) collapsed = true;
      active = +v;
      page = 1;
      zoom = 100;
      fit = 'page';
      screen = 'workspace';
      stage = 'review';
      render();
      break;
    case 'mode':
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
    case 'browse':
      $('#file').click();
      break;
    case 'sample':
      queue.push({ ...seeds[0], name: 'sample-research.pdf' });
      render();
      break;
    case 'remove':
      queue.splice(+v, 1);
      render();
      break;
    case 'convert':
      if (queue.length) start();
      break;
    case 'cancel':
      ++job;
      if (compact.matches) collapsed = true;
      stage = 'import';
      render();
      break;
    case 'sync':
    case 'settings':
      dialog(a);
      break;
    case 'closemodal':
      closeDialog();
      break;
    case 'confirmsync':
      sync();
      break;
    case 'saveprefs':
      prefs.destination = $('#destination').value;
      prefs.folder = $('#folder').value;
      save();
      closeDialog();
      toast('Settings saved locally');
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
$('#file').addEventListener('change', (e) => {
  addFiles(e.target.files);
  e.target.value = '';
});
document.addEventListener('paste', (e) => {
  if (stage === 'import' && screen === 'workspace' && e.clipboardData.files.length) {
    e.preventDefault();
    addFiles(e.clipboardData.files);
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
  $('#modal').close();
  $('#modal').replaceChildren();
  restoreFocus?.focus();
}
$('#modal').oncancel = (e) => {
  e.preventDefault();
  if (!$('#syncprogress')) closeDialog();
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') $('#hint').hidden = true;
});
render();
