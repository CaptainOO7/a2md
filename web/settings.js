const categories = {
  general: ['General', 'gear', 'Choose how a2md opens and how lists appear in this browser.'],
  editor: [
    'Workspace & Editor',
    'split',
    'Set the starting view for documents you open for the first time.',
  ],
  conversion: ['Conversion', 'file', 'How a2md processes a single document or a batch.'],
  review: [
    'Review & Verification',
    'check',
    'Choose how verification opens. Review decisions are always yours.',
  ],
  delivery: [
    'Delivery',
    'cloud',
    'Choose a default location for future simulated Markdown deliveries.',
  ],
  storage: [
    'Storage & Backup',
    'download',
    'Manage local data and make a portable copy of this workspace.',
  ],
  tools: [
    'Prototype Tools',
    'code',
    'Run repeatable scenarios with the existing simulated workflows.',
  ],
  about: ['About', 'info', 'Application version, capabilities and storage boundaries.'],
};
let sectionId = 'general',
  returnScreen = 'workspace',
  restoreToken = 0;
function initializeStorage() {
  if (readFailure) return;
  const data = workspaceData();
  const target = destinationBy(prefs.destinationId);
  if (!target.folders.includes(prefs.folder)) target.folders.push(prefs.folder);
  for (const run of runs) for (const item of run.items) delete item.demoFailure;
  for (const run of delivery.runs) for (const job of run.jobs) delete job.failOnce;
  const legacy = ['a2md-demo-docs', 'a2md-demo-prefs'];
  try {
    const oldKeys = legacy.filter((k) => localStorage.getItem(k) !== null);
    if (!restored && !oldKeys.length) return;
    const raw = workspaceText(data);
    if (raw !== localStorage.getItem(storageKey)) {
      // Preserve the previous value if the stored structure cannot be migrated.
      if (restored && (!Array.isArray(restored.docs) || !Array.isArray(restored.runs)))
        throw Error();
      if (!save()) return;
    }
    for (const key of oldKeys) localStorage.removeItem(key);
  } catch {
    storageFailed = true;
  }
}
function enterSettings(section = 'general') {
  if (screen !== 'settings') {
    rememberView();
    returnScreen = screen;
  }
  screen = 'settings';
  sectionId = section;
  if (compact.matches) collapsed = true;
  render();
  focusAction();
}
function sectionBody(title, body, css = '') {
  return `<section class="pref-group ${css}"><h2>${title}</h2><div class="pref-rows">${body}</div></section>`;
}
function settingRow(title, note, value = '') {
  return `<div class="pref-row"><div><strong>${title}</strong><p>${note}</p></div>${value}</div>`;
}
const settingsButton = (title, id, cls = 'secondary') =>
  actionButton(title, id, cls, 'type="button"');
function selectSetting(label, key, options, chosen = prefs[key]) {
  return `<select data-pref="${key}" aria-label="${label}">${Object.entries(options)
    .map(([id, text]) => option(id, text, String(chosen)))
    .join('')}</select>`;
}
function preferenceRow(title, note, key, options, value) {
  return settingRow(title, note, selectSetting(title, key, options, value));
}
function generalSettings() {
  const width = widthClass();
  return (
    sectionBody(
      'Startup',
      preferenceRow(
        'Startup view',
        'Choose where to begin when the application loads.',
        'startup',
        { last: 'Last workspace', documents: 'Documents', new: 'New document' },
      ),
    ) +
    sectionBody(
      'Interface',
      preferenceRow('Interface density', 'Adjust document and history row spacing.', 'density', {
        balanced: 'Balanced',
        compact: 'Compact',
      }) +
        preferenceRow(
          'Application sidebar',
          'Applies to this ' + width + ' viewport only.',
          'sidebar',
          { auto: 'Automatic', expanded: 'Expanded', collapsed: 'Collapsed' },
          sidebarChoice[width] === undefined
            ? 'auto'
            : sidebarChoice[width]
              ? 'collapsed'
              : 'expanded',
        ) +
        settingRow(
          'Appearance',
          'The prototype uses a dark graphite palette.',
          '<span class="pref-value">Dark</span>',
        ) +
        settingRow(
          'Motion',
          'Follows your system accessibility preference.',
          '<span class="pref-value" id="motion-label">' +
            (matchMedia('(prefers-reduced-motion: reduce)').matches
              ? 'Reduced'
              : 'System default') +
            '</span>',
        ),
    ) +
    sectionBody(
      'Preferences',
      settingRow(
        'Restore defaults',
        'Keep documents, review decisions, history and delivered copies.',
        settingsButton('Reset preferences', 'reset-prefs'),
      ),
    )
  );
}
function editorSettings() {
  return (
    sectionBody(
      'Review workspace',
      preferenceRow('Default layout', 'Tablet layouts show one panel at a time.', 'layout', {
        source: 'Source',
        split: 'Split',
        markdown: 'Markdown',
        editorpreview: 'Edit + preview',
        three: '3 panes',
      }),
    ) +
    sectionBody(
      'Source viewer',
      preferenceRow('Page fitting', 'Browser-native PDF viewers manage their own zoom.', 'fit', {
        page: 'Fit page',
        width: 'Fit width',
        actual: 'Actual size',
      }) +
        preferenceRow('Page thumbnails', 'Show navigation thumbnails when available.', 'thumbs', {
          true: 'Show',
          false: 'Hide',
        }),
    ) +
    sectionBody(
      'Markdown editor',
      preferenceRow('Soft wrapping', 'Wrap long lines without changing the Markdown.', 'wrapped', {
        true: 'Enabled',
        false: 'Disabled',
      }),
    ) +
    noteBox(
      'Existing documents keep their current view while this tab is open. Your content and review decisions stay unchanged.',
    )
  );
}
function noteBox(text, kind = '') {
  return `<div class="pref-note ${kind}">${I('info')}<div>${text}</div></div>`;
}
function policyList(rows) {
  return rows.map(([a, b]) => settingRow(a, b)).join('');
}
function conversionSettings() {
  return (
    noteBox(
      'Simulated conversion · Files stay in this browser. Imported content is not extracted.',
    ) +
    sectionBody(
      'Processing',
      policyList([
        [
          'Sequential queue',
          'Files run one at a time in the order shown. Each file can be canceled or retried.',
        ],
        [
          'Background navigation',
          'Continue working while conversion runs. Closing this page interrupts unfinished work.',
        ],
        [
          'Adaptive completion',
          'A single result opens in review if you stay on the conversion screen. Batches finish with a results list.',
        ],
      ]),
    ) +
    sectionBody(
      'Preparation',
      settingRow(
        'Minimal configuration',
        'Select files and check their output names. No OCR, engine setup or automatic delivery.',
        settingsButton('New document', 'new'),
      ),
    )
  );
}
function reviewSettings() {
  return (
    sectionBody(
      'Verification inspector',
      preferenceRow(
        'Initial visibility',
        'Remember uses your last explicit open or close choice for new review contexts.',
        'inspector',
        { remember: 'Remember last state', closed: 'Closed by default', open: 'Open by default' },
      ),
    ) +
    sectionBody(
      'Review rules',
      policyList([
        [
          'Explicit source mapping',
          'Only the verification demo has predefined source links. Select a finding or mapped region to navigate.',
        ],
        [
          'Revision-bound approval',
          'Approval applies to one Markdown revision. Editing requires reapproval and reinspection of addressed findings.',
        ],
        [
          'Finding decisions',
          'Confirm corrections manually or dismiss each discrepancy with a reason before approval.',
        ],
        [
          'Individual batch review',
          'Each document needs its own review decision. Delivery is independent of approval.',
        ],
      ]),
    ) +
    noteBox('Verification is simulated. No automated accuracy check is performed.')
  );
}
function deliverySettings() {
  const target = destinationBy(prefs.destinationId);
  return (
    sectionBody(
      'Preferred location',
      preferenceRow(
        'Destination',
        'You can override this during delivery.',
        'destinationId',
        Object.fromEntries(delivery.destinations.map((d) => [d.id, d.name])),
      ) +
        preferenceRow(
          'Preferred folder',
          'Choose an existing folder or create one below.',
          'folder',
          Object.fromEntries(target.folders.map((p) => [p, p])),
        ) +
        `<form id="folder-form"><label for="new-folder">Create a folder in ${esc(target.name)}</label><div><input id="new-folder" aria-describedby="folder-error" placeholder="/Projects/Research/" required maxlength="512">${actionButton('Create and select', 'folder-submit', 'secondary', 'type="submit"')}</div><small id="folder-error" role="alert"></small></form>`,
    ) +
    sectionBody(
      'Simulated destinations',
      delivery.destinations
        .map((d) =>
          settingRow(
            esc(d.name),
            esc(
              d.id === target.id
                ? 'Preferred · ' + prefs.folder
                : d.folders.length + ' folders including root',
            ),
            settingsButton(
              d.id === target.id ? 'Browse folders' : 'Use destination',
              'prefer:' + d.id,
            ),
          ),
        )
        .join(''),
    ) +
    sectionBody(
      'Delivery rules',
      policyList([
        [
          'Markdown only',
          'One-way simulated delivery with sequential processing and explicit resynchronization. Unapproved drafts require acknowledgment.',
        ],
        [
          'Conflicts and history',
          'Choose Keep both, Replace existing or Skip. Global and document histories retain previous attempts.',
        ],
      ]),
    ) +
    noteBox(
      'Changes apply to future preparations. Captured jobs and delivered copies keep their original paths.',
    )
  );
}
function workspaceCounts(w) {
  const counts = [
    ['Active', w.docs.filter((d) => d.lifecycle === 'active').length],
    ['Archived', w.docs.filter((d) => d.lifecycle === 'archived').length],
    ['Trash', w.docs.filter((d) => d.lifecycle === 'trash').length],
    ['Collections', w.library.collections.length],
    ['Tags', w.library.tags.length],
    ['Delivered copies', w.delivery.files.length],
    ['Snapshots', w.delivery.runs.reduce((n, r) => n + r.jobs.length, 0)],
    ['Conversion runs', w.runs.length],
    ['Delivery attempts', w.delivery.history.length],
  ];
  return counts;
}
function restoreComparison(incoming) {
  const before = workspaceCounts(workspaceData());
  return `<table class="restore-table"><thead><tr><th>Workspace</th><th>Current</th><th>Incoming</th></tr></thead><tbody>${workspaceCounts(
    incoming,
  )
    .map(
      ([label, val], i) =>
        `<tr><th scope="row">${label}</th><td>${before[i][1]}</td><td>${val}</td></tr>`,
    )
    .join('')}</tbody></table>`;
}
function statsMarkup(w) {
  const counts = workspaceCounts(w);
  return `<dl class="storage-stats">${counts.map(([k, n]) => `<div><dt>${k}</dt><dd>${n}</dd></div>`).join('')}</dl>`;
}
function guardContent({ conversions, uploads: count, blocked } = workGuard(workspaceData())) {
  if (!blocked) return '';
  return noteBox(
    `<strong>Export, restore and clear are paused</strong><p>${conversions} unfinished conversion items · ${count} unfinished deliveries. Finish or cancel the work first.${uploads.current?.jobs.some((j) => j.status === 'conflict') ? ' A filename conflict needs your decision.' : ''}</p>${conversions ? settingsButton('Open conversion', 'visit:' + scheduler.current.id) : ''} ${count ? settingsButton('Open delivery', 'delivery:' + uploads.current.id) : ''}`,
    'caution',
  );
}
function storageSettings() {
  const w = workspaceData();
  const guard = workGuard(w);
  const managementButton = (label, action, style = 'secondary') =>
    actionButton(label, action, style, guard.blocked ? 'type="button" disabled' : 'type="button"');
  return (
    guardContent(guard) +
    sectionBody(
      'Browser storage',
      settingRow(
        'Estimated workspace size',
        'UTF-8 JSON estimate, subject to browser capacity. Physical disk use may differ.',
        `<span class="pref-value">${bytes(workspaceSize(w))}</span>`,
      ) + statsMarkup(w),
    ) +
    noteBox(
      'Markdown, metadata and simulated Cloud files exist only in this browser. Clearing site data can remove everything. Original PDFs, presentations and images are excluded. There is no remote backup.',
    ) +
    sectionBody(
      'Workspace backup',
      settingRow(
        'Export workspace',
        'Readable JSON includes sensitive content and snapshots. <a href="https://github.com/CaptainOO7/a2md/blob/main/docs/settings-application-management-design.md#data-and-portable-backups" rel="noopener noreferrer" target="_blank">Backup format and limits ↗</a>',
        managementButton('Export workspace', 'export-workspace', 'primary'),
      ) +
        settingRow(
          'Restore workspace',
          'Validate a backup and preview it before full replacement.',
          managementButton('Restore workspace', 'restore-workspace'),
        ),
    ) +
    sectionBody(
      'Danger zone',
      settingRow(
        'Reset preferences',
        'Restore defaults without removing your documents.',
        settingsButton('Reset preferences', 'reset-prefs'),
      ) +
        settingRow(
          'Clear workspace',
          'Remove local documents, history, simulated deliveries and preferences.',
          managementButton('Clear workspace', 'clear-workspace', 'secondary danger'),
        ),
      'danger-group',
    )
  );
}
function refreshManagement() {
  if (screen === 'settings' && ['storage', 'tools'].includes(sectionId) && $('.settings-content')) {
    const top = $('.settings-scroll').scrollTop,
      focus = document.activeElement.dataset.action;
    $('.settings-content').innerHTML = sectionId === 'storage' ? storageSettings() : toolSettings();
    $('.settings-scroll').scrollTop = top;
    if (!$('#modal').open && focus) {
      // Header links share these action IDs and are themselves replaced on completion.
      const content = $('.settings-content');
      const control = content.querySelector('[data-action="' + CSS.escape(focus) + '"]:enabled');
      if (control) control.focus({ preventScroll: true });
      else if (focus.startsWith('visit:') || focus.startsWith('delivery:'))
        content.querySelector('button:enabled')?.focus();
      else focusAction(focus);
    }
  }
}
function toolCandidates() {
  const selection = (libraryUI.matches || [])
    .filter((id) => libraryUI.selection.has(id))
    .map(localBy)
    .filter(usableDoc);
  if (selection.length) return { list: selection, batch: { fromLibrary: true } };
  if (selectedRun?.items.length > 1) {
    const list = reviewBatch(selectedRun, docs).results;
    if (list.length) return { list, batch: selectedRun };
  }
  return { list: docs.filter(usableDoc), batch: { fromLibrary: true } };
}
const conflictFile = () =>
  delivery.files.find((f) => usableDoc(localBy(f.docId)) && f.filename === localBy(f.docId).output);
function toolSettings() {
  const count = toolCandidates().list.length,
    copy = conflictFile();
  return (
    noteBox(
      'Browser-local simulation · Demo documents are added to preparation. Existing Markdown is never replaced.',
    ) +
    sectionBody(
      'Sample documents',
      settingRow(
        'Document intelligence',
        'Add the standard sample to the conversion queue.',
        settingsButton('Add sample', 'fixture:sample'),
      ) +
        settingRow(
          'Verification demo',
          'Compare retrieval-quality.pdf with three predefined discrepancies.',
          settingsButton('Add verification demo', 'fixture:demo'),
        ),
    ) +
    sectionBody(
      'Deterministic scenarios',
      settingRow(
        'Conversion failure',
        'Add a sample that fails once. Remove it before conversion to cancel.',
        settingsButton('Add failure demo', 'fixture:failure'),
      ) +
        settingRow(
          'Delivery failure',
          `Fail the last selected file once. The next dialog lets you choose from ${count} documents and cancel the simulation.`,
          settingsButton('Prepare failure', 'simulate-failure'),
        ) +
        settingRow(
          'Filename conflict',
          copy
            ? 'Request the existing path for ' +
                esc(copy.filename) +
                ' to compare the three conflict choices.'
            : 'Deliver one copy first, then return here to request the same path.',
          settingsButton(copy ? 'Prepare conflict' : 'Prepare first copy', 'simulate-conflict'),
        ),
    )
  );
}
function aboutSettings() {
  return (
    `<div class="about-name">${I('logo')}<div><strong>a2md</strong><p>V0.8.0 · UI prototype · Pending owner acceptance</p></div></div>` +
    sectionBody(
      'Document intelligence workspace',
      policyList([
        [
          'Import and organize',
          'Prepare PDFs, presentations and images. Search local Markdown and manage collections, tags, archive and Trash.',
        ],
        [
          'Review and deliver',
          'Edit Markdown, inspect predefined findings and approve individual revisions before optional delivery.',
        ],
        [
          'Local storage',
          'Browser storage retains Markdown and history subject to capacity. Original source bytes expire when the page closes.',
        ],
      ]),
    ) +
    noteBox(
      'Conversion, verification and cloud delivery are simulated. This prototype has no backend or real provider connections.',
    ) +
    '<a class="repo-link" href="https://github.com/CaptainOO7/a2md" target="_blank" rel="noopener noreferrer">CaptainOO7/a2md on GitHub ↗</a>'
  );
}
const settingsSections = {
  general: generalSettings,
  editor: editorSettings,
  conversion: conversionSettings,
  review: reviewSettings,
  delivery: deliverySettings,
  storage: storageSettings,
  tools: toolSettings,
  about: aboutSettings,
};
function settingsPage() {
  const [title, , summary] = categories[sectionId];
  return `<div class="settings-shell"><nav class="settings-rail" aria-label="Settings categories"><h2>Settings</h2>${Object.entries(
    categories,
  )
    .map(([id, [label, icon]]) =>
      actionButton(
        I(icon) + esc(label),
        'section:' + id,
        'settings-tab',
        id === sectionId ? 'aria-current="page"' : '',
      ),
    )
    .join('')}</nav>
 <div class="settings-scroll"><div class="settings-inner"><div class="settings-top">${settingsButton(I('left') + 'Back', 'settings-back', 'text-btn')}<span id="pref-feedback" role="status">${storageFailed ? 'Storage unavailable' : 'Browser-local preferences'}</span></div>
 <label class="settings-picker">Settings<select id="category-picker" aria-label="Settings category">${Object.entries(
   categories,
 )
   .map(([id, [label]]) => option(id, label, sectionId))
   .join('')}</select></label>
 <h1>${esc(title)}</h1><p class="settings-summary">${summary}</p><div class="settings-content">${settingsSections[sectionId]()}</div></div></div></div>`;
}
function settingsRefresh(focus, message) {
  const top = $('.settings-scroll').scrollTop;
  render();
  $('.settings-scroll').scrollTop = top;
  if (focus) $(focus)?.focus({ preventScroll: true });
  if (message) {
    const feedback = $('#pref-feedback');
    const row = $(focus)?.closest('.pref-row');
    if (row) row.firstElementChild.append(feedback);
    feedback.textContent = storageFailed ? 'Save failed · Previous preferences retained' : message;
    announce(feedback.textContent);
    feedback.classList.add(storageFailed ? 'bad' : 'good');
  }
}
function applyPreferences(next, resetSidebar = false) {
  const previous = prefs;
  prefs = preferences(next, delivery.destinations);
  if (!save()) prefs = previous;
  sidebarChoice = prefs.sidebarChoice;
  if (resetSidebar) collapsed = sidebarChoice[widthClass()] ?? narrowNav.matches;
}
function updatePreference(key, value) {
  const next = { ...prefs, sidebarChoice: { ...sidebarChoice } };
  if (key === 'sidebar') {
    if (value === 'auto') delete next.sidebarChoice[widthClass()];
    else next.sidebarChoice[widthClass()] = value === 'collapsed';
  } else if (key === 'destinationId') {
    const target = destinationBy(value);
    if (!target) return;
    next.destinationId = target.id;
    next.folder = target.folders[1] || '/';
  } else if (key === 'folder') {
    if (!destinationBy(prefs.destinationId).folders.includes(value)) return;
    next.folder = value;
  } else if (['wrapped', 'thumbs'].includes(key)) {
    if (!['true', 'false'].includes(value)) return;
    next[key] = value === 'true';
  } else if (preferenceChoices[key]?.includes(value)) next[key] = value;
  else return;
  applyPreferences(next, key === 'sidebar');
  settingsRefresh('[data-pref="' + key + '"]', 'Saved locally');
}
document.addEventListener('change', (e) => {
  if (screen !== 'settings' || $('#modal').open) return;
  const el = e.target;
  if (el.id === 'category-picker') {
    enterSettings(el.value);
    $('#category-picker').focus();
  }
  if (el.dataset.pref) updatePreference(el.dataset.pref, el.value);
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'new-folder') {
    e.target.removeAttribute('aria-invalid');
    $('#folder-error').textContent = '';
  }
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'folder-form') return;
  e.preventDefault();
  const value = normalizeFolder($('#new-folder').value),
    target = destinationBy(prefs.destinationId);
  if (!value) {
    $('#new-folder').setAttribute('aria-invalid', 'true');
    $('#folder-error').textContent =
      'Enter a valid folder path without . or .. segments or reserved characters.';
    return;
  }
  const existing = target.folders.find((p) => folderKey(p) === folderKey(value));
  if (!existing) target.folders.push(value);
  applyPreferences({ ...prefs, folder: existing || value });
  if (storageFailed && !existing) target.folders.pop();
  settingsRefresh(
    '[data-pref="folder"]',
    existing ? 'Existing folder selected' : 'Folder saved locally',
  );
});

function managementDialog(b, title, content, primary = '') {
  deliveryDialog(
    b,
    title,
    content +
      '<div class="bad" role="alert" id="manage-error"></div><div class="dialog-actions">' +
      cancelButton() +
      primary +
      '</div>',
  );
  $('#modal .dialog').classList.add('manage-dialog');
  $('#modal [data-action="closemodal"].secondary').focus();
}
function showBlock(b) {
  const body = guardContent();
  if (!body) return false;
  if ($('#modal').open) closeDialog();
  managementDialog(b, 'Unfinished operations', body);
  return true;
}
function downloadBackup(b) {
  if (showBlock(b)) return;
  try {
    const raw = encodeBackup(workspaceData());
    const a = document.createElement('a');
    const meta = exportMetadata(raw);
    a.download = 'a2md-workspace-backup-' + meta.at.slice(0, 10) + '.json';
    a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    const status = $('#backup-feedback') || $('#pref-feedback');
    status.textContent =
      'Export prepared · ' + stamp(meta.at) + ' · ' + meta.size.toLocaleString() + ' bytes';
    announce(status.textContent);
  } catch (error) {
    const status = $('#manage-error') || $('#pref-feedback');
    status.textContent = 'Export failed. ' + error.message;
  }
}
function managementSafeguard() {
  return `<div class="backup-offer">${settingsButton('Export current workspace', 'safeguard')}<small id="backup-feedback" role="status">Optional · Readable JSON may include sensitive content.</small></div>`;
}
function confirmReplacement(b, backup, filename) {
  if (showBlock(b)) return;
  if ($('#modal').open) closeDialog();
  const clear = !backup,
    epoch = stateEpoch,
    token = ++restoreToken;
  const text = clear ? 'Clear workspace' : 'Restore and replace workspace';
  managementDialog(
    b,
    text,
    (clear
      ? '<p>Remove all local documents, collections, tags, review decisions, history, snapshots and simulated Cloud files. Preferences return to defaults.</p>' +
        statsMarkup(workspaceData()) +
        '<p>This is not secure erasure. Other browser data is unaffected.</p>'
      : '<p class="replace-warning">Replace all local documents, history, preferences and simulated Cloud files with <strong>' +
        esc(filename) +
        '</strong>. Records absent from the backup will be removed. Original files are excluded. Export the current workspace first if you need a copy.</p>') +
      managementSafeguard() +
      `<label class="replace-ack"><input id="replace-ack" type="checkbox">I understand that ${clear ? 'the current workspace will be cleared' : 'the backup will replace this workspace'} and I may lose data.</label>` +
      (clear
        ? '<label class="field">Type CLEAR WORKSPACE to confirm<input id="clear-text" autocomplete="off" spellcheck="false"></label>'
        : ''),
    `<button type="button" class="erase" disabled id="commit-workspace">${text}</button>`,
  );
  const button = $('#commit-workspace'),
    ack = $('#replace-ack'),
    typed = $('#clear-text');
  const permitted = () => (clear ? clearAllowed(ack.checked, typed.value) : ack.checked);
  const update = () => (button.disabled = !permitted());
  ack.onchange = update;
  if (typed) typed.oninput = update;
  button.onclick = () => {
    if (replacing || !button.isConnected || token !== restoreToken || !permitted()) return;
    if (showBlock(b)) return;
    try {
      replaceWorkspace(
        workspaceData(),
        clear ? emptyWorkspace() : backup.workspace,
        epoch,
        stateEpoch,
        (raw) => localStorage.setItem(storageKey, raw),
      );
    } catch (e) {
      $('#manage-error').textContent =
        'Workspace unchanged. ' +
        (e.name === 'QuotaExceededError'
          ? 'Browser storage is full. Free space and try again.'
          : e.message);
      return;
    }
    replacing = true;
    button.disabled = true;
    location.reload();
  };
}
function chooseBackup(b) {
  if (showBlock(b)) return;
  managementDialog(
    b,
    'Restore workspace',
    `<p>Select an a2md JSON backup. Validation runs locally before replacement. Only backup schema 1 is supported.</p><label class="field">Workspace backup · Maximum ${backupSizeLabel}<input type="file" id="restore-file" aria-describedby="manage-error" accept=".json,application/json"></label><div id="restore-preview" role="status"></div>`,
    '<button type="button" id="continue-restore" disabled class="primary">Review replacement</button>',
  );
  const file = $('#restore-file'),
    next = $('#continue-restore'),
    preview = $('#restore-preview');
  file.onchange = async () => {
    const selected = file.files[0],
      token = ++restoreToken;
    next.disabled = true;
    next.onclick = null;
    preview.replaceChildren();
    file.removeAttribute('aria-invalid');
    $('#manage-error').textContent = '';
    if (!selected) return;
    const current = () => token === restoreToken && file.isConnected && file.files[0] === selected;
    try {
      checkBackup(selected.size <= backupLimit, 'Backup exceeds ' + backupSizeLabel + '.');
      const raw = await selected.text();
      if (!current()) return;
      const backup = decodeBackup(raw),
        previewEpoch = stateEpoch;
      preview.innerHTML = `<strong class="good">Validated · ${esc(selected.name)}</strong><p>${esc(stamp(backup.exportedAt))} · V${esc(backup.applicationVersion)} · Schema ${backup.schemaVersion}</p>${restoreComparison(backup.workspace)}<p class="changed">Equal counts do not imply identical records. Full replacement removes records absent from the backup. Original files require reselection.</p>`;
      next.disabled = false;
      next.onclick = () => {
        if (current() && previewEpoch !== stateEpoch) {
          next.disabled = true;
          $('#manage-error').textContent = 'Workspace changed. Select the file again.';
          file.value = '';
          return;
        }
        if (current()) confirmReplacement(b, backup, selected.name);
      };
    } catch (error) {
      if (current()) {
        file.setAttribute('aria-invalid', 'true');
        $('#manage-error').textContent = 'Validation failed. ' + error.message;
      }
    }
  };
  file.focus();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b || b.disabled) return;
  const [action, id] = b.dataset.action.split(':');
  if (action === 'tools-link') {
    enterSettings('tools');
    return;
  }
  if (screen !== 'settings') return;
  if ($('#modal').open && ['visit', 'delivery'].includes(action)) closeDialog();
  switch (action) {
    case 'settings-back':
      screen = returnScreen;
      render();
      focusAction('settings');
      break;
    case 'section':
      enterSettings(id);
      focusAction('section:' + id);
      break;
    case 'prefer':
      if (prefs.destinationId === id) $('[data-pref=folder]').focus();
      else updatePreference('destinationId', id);
      break;
    case 'reset-prefs': {
      managementDialog(
        b,
        'Reset preferences',
        '<p>Restore application defaults, including sidebar and delivery preferences. Documents, decisions, folders, delivery copies and history are preserved.</p>',
        '<button id="reset-confirm" class="primary">Reset preferences</button>',
      );
      $('#reset-confirm').onclick = () => {
        closeDialog();
        applyPreferences(preferences(), true);
        settingsRefresh('[data-action=reset-prefs]', 'Defaults saved locally');
      };
      break;
    }
    case 'export-workspace':
    case 'safeguard':
      downloadBackup(b);
      break;
    case 'restore-workspace':
      chooseBackup(b);
      break;
    case 'clear-workspace':
      confirmReplacement(b);
      break;
    case 'fixture':
      if (scheduler.current) {
        showRun(scheduler.current);
        toast('Finish the current conversion first.');
        break;
      }
      screen = 'workspace';
      stage = 'import';
      sample(id === 'failure', id === 'demo');
      break;
    case 'simulate-failure': {
      const { list, batch } = toolCandidates();
      if (!list.length) {
        toast('Add a sample or restore a document first.');
        break;
      }
      prepareDelivery(b, list, batch, { failure: true });
      break;
    }
    case 'simulate-conflict': {
      const copy = conflictFile(),
        doc = copy ? localBy(copy.docId) : docs.find(usableDoc);
      if (!doc) {
        toast('Convert a sample or restore a document first.');
        break;
      }
      prepareDelivery(
        b,
        [doc],
        null,
        copy || { destination: prefs.destinationId, folder: prefs.folder },
      );
      break;
    }
  }
});
