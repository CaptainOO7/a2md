// Transient selection and layout are isolated by document, never copied into the run.
const toolsByDoc = new Map();
function toolsFor(d) {
  if (!toolsByDoc.has(d.id))
    toolsByDoc.set(d.id, {
      open: inspectorDefault(prefs, prefs.lastInspectorOpen),
      tab: d.inspectorTab === 'findings' ? 'findings' : 'outline',
      filter: 'all',
      selected: null,
      mobile: 'markdown',
      line: 0,
    });
  return toolsByDoc.get(d.id);
}
const tool = () => toolsFor(D());
const overlay = () => narrowNav.matches || mode === 'three';
const actionButton = (label, action, cls = 'secondary', attrs = '') =>
  `<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
function reviewBadge(d) {
  const label = reviewLabel(d);
  const style = approvedNow(d)
    ? 'good'
    : label === 'Changes since approval'
      ? 'changed'
      : label === 'Reviewed'
        ? 'done'
        : label === 'In review'
          ? 'started'
          : '';
  return `<span class="review-badge ${style}" title="Markdown revision ${d.revision}">${label}</span>`;
}
function reviewActions(d) {
  return `<div class="review-actions">${!reviewedNow(d) ? btn('Mark reviewed', 'check', 'mark-reviewed') : ''}${actionButton(I('panel') + 'Verify' + (d.verificationDemo ? ' · ' + findingCounts(d).attention + (findingCounts(d)['needs-recheck'] ? ' to check' : ' open') : ''), 'inspect', 'secondary inspect-toggle', `aria-expanded="${toolsFor(d).open}" aria-controls="inspector" aria-label="Verify${d.verificationDemo ? ' · ' + findingCounts(d).open + ' open, ' + findingCounts(d)['needs-recheck'] + ' require reinspection' : ''}"`)}</div>`;
}
function nextReviewLink(doc) {
  const run = findRun(doc.runId);
  if (!run || run.items.length < 2) return '';
  const { eligible, approved, next } = continuation(run, docs, doc);
  return `<span class="batch-meter">${approved} / ${eligible} approved${approved === eligible ? ' · Review complete' : ''}</span>${next ? actionButton('Review next <span>' + esc(next.output) + '</span>' + I('right'), 'review:' + next.id, 'secondary next-review', 'title="' + esc(next.output) + '"') : ''}`;
}
function batchProgress(run) {
  const { results, reviewed, approved } = reviewBatch(run, docs);
  const next = results.find((d) => !approvedNow(d));
  if (run.items.length < 2) return '';
  if (!results.length)
    return '<div class="batch-progress">No local documents available for review</div>';
  return `<div class="batch-progress"><strong>Review</strong><span>${reviewed} of ${results.length} reviewed</span><span>${approved} approved</span><span>${approved === results.length ? 'Review complete' : results.length - approved + ' awaiting approval'}</span>${next ? btn('Review next · ' + next.output, 'right', 'review:' + next.id, 'secondary next-review') : ''}</div>`;
}
function verificationPaper(number) {
  // These content regions are intrinsic parts of the 500px page. Its transform
  // scales the target, text and focus outline together.
  const region = (id, body) =>
    `<div class="source-region" role="button" tabindex="0" aria-label="Locate ${demoFindings.find((f) => f.id === id).title} in Markdown" data-action="region:${id}">${body}</div>`;
  const first = `<h2>Retrieval quality report</h2><p class="authors">Research notes · Evaluation 04</p>
 <h3>1. Overview</h3><p>We compared two retrieval strategies using a fixed collection of research questions. Each question has a set of relevant passages selected by the evaluation team.</p>
 <h4>1.1 Evaluation set</h4><p>The collection covers policy documents, technical reports and field notes. We used the same prompts for both strategies.</p>
 <h3>2. Results</h3><h4>2.1 Retrieval metrics</h4>${region('recall', '<table><thead><tr><th>Metric</th><th>Baseline</th><th>Candidate</th></tr></thead><tbody><tr><td>Precision</td><td>0.81</td><td>0.89</td></tr><tr><td>Recall</td><td>0.77</td><td>0.83</td></tr><tr><td>F1 score</td><td>0.79</td><td>0.86</td></tr></tbody></table>')}
 <p>The candidate returned fewer unrelated passages, with the largest gains on technical reports.</p>`;
  const second = `<h2>Analysis and next steps</h2><p class="authors">Research notes · Evaluation 04</p>
 <h3>2. Results (continued)</h3>${region('level', '<h4>2.2 Error analysis</h4>')}
 <p>Short queries were more sensitive to ambiguous terms. The baseline often ranked introductory passages ahead of relevant details.</p>
 <h3>3. Recommendations</h3><p>Keep the current evaluation set for the next comparison.</p>
 ${region('paragraph', '<p>Ask two independent reviewers to assess disputed passages before adding them to the reference set.</p>')}
 <h4>3.1 Next steps</h4><ul><li>Expand the set of short queries.</li><li>Repeat the evaluation after indexing changes.</li><li>Record disagreements between reviewers.</li></ul>`;
  return `<article class="paper fixture"><div class="paper-kicker">Research systems &nbsp; / &nbsp; Evaluation 04</div>${number === 1 ? first : second}<div class="paper-foot"><span>Retrieval quality report</span><span>${number} / 2</span></div></article>`;
}
function outlineContent(doc) {
  const { headings } = markdownStructure(doc.md);
  return `<p class="tool-note">Headings in the current Markdown</p><nav class="outline" aria-label="Markdown outline">${headings.map((h) => actionButton(`<small>H${h.level}</small><span>${esc(h.title)}</span>`, 'heading:' + h.line, 'outline-link', `style="--depth:${h.level - 1}" title="Line ${h.line + 1}"`)).join('') || '<p>No Markdown headings yet. Add a heading in the editor to navigate here.</p>'}</nav>`;
}
const findingState = (f) =>
  ({
    open: 'Open',
    resolved: 'Resolved',
    dismissed: 'Dismissed',
    'needs-recheck': 'Reinspection required',
  })[f.status];
function findingBadge(f) {
  const icon = { open: 'info', resolved: 'check', dismissed: 'minus', 'needs-recheck': 'history' }[
    f.status
  ];
  return `<span class="decision-state ${f.status}">${I(icon)}${findingState(f)}</span>`;
}
function matchingFindings(doc, t) {
  return doc.findings.filter(
    (f) =>
      t.filter === 'all' || (t.filter === 'attention' ? outstanding(f) : f.status === t.filter),
  );
}
function findingDetails(f) {
  const actions =
    f.status === 'open'
      ? actionButton('Mark resolved', 'resolve:' + f.id) +
        actionButton('Dismiss', 'dismiss-finding:' + f.id)
      : actionButton(f.status === 'needs-recheck' ? 'Reinspect' : 'Reopen', 'reopen:' + f.id);
  return `<div class="finding-detail"><p>${esc(f.description)}</p>
 ${!f.mapping.available ? '<p class="changed">Markdown anchor changed or ambiguous. Inspect the source manually.</p>' : ''}
 ${f.status === 'needs-recheck' ? '<p class="changed">Markdown changed. Reinspect before deciding again.</p>' : ''}
 ${f.note ? `<p>${f.status === 'dismissed' ? 'Dismissal reason' : 'Previous dismissal reason'} · ${esc(f.note)}</p>` : ''}
 <div class="decision">${compact.matches ? findingNavigation(f) : overlay() ? actionButton('Show context', 'context:' + f.id) : ''}${actions}</div></div>`;
}
function findingsContent(doc) {
  if (!doc.verificationDemo)
    return '<p class="tool-note">Findings unavailable. No automated checks were performed. Review the Markdown manually.</p>';
  const counts = findingCounts(doc);
  const filters = [
    ['all', 'All findings'],
    ['attention', 'Needs attention'],
    ['open', 'Open'],
    ['needs-recheck', 'Reinspection required'],
    ['resolved', 'Resolved'],
    ['dismissed', 'Dismissed'],
  ];
  const list = matchingFindings(doc, tool());
  return `<div class="finding-filter"><div class="finding-counts"><strong>${counts.attention} need attention</strong><span>${counts.open} open · ${counts['needs-recheck']} require reinspection</span><span>${counts.resolved} resolved · ${counts.dismissed} dismissed</span></div><select aria-label="Filter findings" id="finding-filter">${filters.map(([k, label]) => `<option value="${k}" ${tool().filter === k ? 'selected' : ''}>${label} · ${k === 'all' ? doc.findings.length : counts[k]}</option>`).join('')}</select></div>${
    list
      .map((f) => {
        const selected = tool().selected === f.id;
        return `<section class="finding ${selected ? 'picked' : ''}">${actionButton(`<span class="finding-meta"><b class="${f.severity === 'High' ? 'bad' : 'changed'}">${f.severity}</b> · ${f.category}</span><strong>${esc(f.title)}</strong><span class="finding-meta">Page ${f.page} · ${findingBadge(f)}${f.mapping.available ? '' : ' · Unlinked'}</span>`, 'finding:' + f.id, 'finding-button', `aria-expanded="${selected}"`)}${selected ? findingDetails(f) : ''}</section>`;
      })
      .join('') || '<p class="tool-note">No findings match this filter.</p>'
  }`;
}
function reviewFooter(doc) {
  const r = doc.review,
    approved = r.approval,
    n = blockers(doc).length;
  return `<div class="review-footer"><div class="revision"><strong>Revision ${doc.revision}</strong>${reviewBadge(doc)}</div>
 ${r.reviewedAtRevision ? `<small>Reviewed r${r.reviewedAtRevision}${approved ? ` · ${approved.withdrawn ? 'Withdrawn' : 'Approved'} r${approved.revision} · ${new Date(approved.at).toLocaleDateString()}` : ''}</small>` : ''}
 ${n ? `<small class="changed">Before approval · ${findingCounts(doc).open} open · ${findingCounts(doc)['needs-recheck']} require reinspection</small>` : ''}
 ${storageFailed ? '<small class="bad">Storage unavailable · Changes are temporary.</small>' : ''}
 <div class="decision">${!r.started ? actionButton('Start review', 'start-review') : ''}${actionButton(approvedNow(doc) ? 'Approved' : 'Approve revision', 'approve', 'primary', n || approvedNow(doc) ? 'disabled' : '')}</div></div>`;
}
function updateInspector() {
  const panel = $('#inspector'),
    doc = D(),
    t = tool();
  if (!panel) return;
  panel.hidden = !t.open;
  panel.classList.toggle('drawer', overlay());
  $('.inspect-toggle').setAttribute('aria-expanded', t.open);
  if (!t.open) return;
  const top = $('.tool-scroll')?.scrollTop || 0;
  panel.innerHTML = `<div class="pane-head">${I('search')}<strong>Verification</strong><div class="right">${ib('Close inspector', 'close', 'close-inspector')}</div></div>
 <div class="inspector-tabs" role="tablist" aria-label="Verification tools">${['outline', 'findings'].map((k) => actionButton(k === 'outline' ? 'Outline' : 'Findings' + (doc.verificationDemo ? ' · ' + blockers(doc).length : ''), 'tool:' + k, 'tab', `role="tab" id="tab-${k}" aria-controls="tool-content" aria-selected="${t.tab === k}" tabindex="${t.tab === k ? 0 : -1}"`)).join('')}</div>
 <div class="tool-scroll" id="tool-content" role="tabpanel" aria-labelledby="tab-${t.tab}">
 <div class="tool-context">${doc.verificationDemo ? 'Verification demo · Predefined links' : (doc.imported && !doc.url ? 'Original unavailable after reload. ' : '') + 'Manual review · No source mapping or automated verification.'}</div>
 ${t.tab === 'outline' ? outlineContent(doc) : findingsContent(doc)}</div>${reviewFooter(doc)}`;
  $('.tool-scroll').scrollTop = top;
  if ($('#finding-filter'))
    $('#finding-filter').onchange = (e) => {
      t.filter = e.target.value;
      updateInspector();
      $('#finding-filter').focus();
    };
  markSection(t.line);
}
function markSection(line) {
  tool().line = line;
  const links = [...document.querySelectorAll('.outline-link')];
  const current = links.filter((b) => +b.dataset.action.split(':')[1] <= line).at(-1);
  for (const b of links)
    if (b === current) b.setAttribute('aria-current', 'location');
    else b.removeAttribute('aria-current');
}
// A shorter viewport can put the focused action underneath the approval footer.
window.addEventListener('resize', () => {
  const action = document.activeElement.closest('#inspector .finding .decision button');
  if (action) action.scrollIntoView({ block: 'nearest' });
});
function focusFinding(id) {
  const button = $('[data-action="finding:' + id + '"]');
  if (!button) return $('#finding-filter')?.focus();
  const row = button.closest('.finding');
  // Reopening or deciding can change row and footer heights after the inspector redraw.
  const target = row.offsetHeight <= $('.tool-scroll').clientHeight ? row : button;
  target.scrollIntoView({ block: 'nearest' });
  button.focus({ preventScroll: true });
}
function refreshInspector(focus) {
  if (!$('#workspace')) return;
  $('.sub .review-badge').outerHTML = reviewBadge(D());
  $('.review-links').innerHTML = reviewLinks(D());
  $('.review-actions').outerHTML = reviewActions(D());
  updateInspector();
  paintMapping();
  if (focus?.startsWith('finding:')) focusFinding(focus.slice(8));
  else if (focus) focusAction(focus);
}
function bindInspector() {
  updateInspector();
  paintMapping();
  const e = $('#editor');
  if (e) {
    e.addEventListener('selectionchange', () => {
      if (e.isConnected) markSection(e.value.slice(0, e.selectionStart).split('\n').length - 1);
    });
    if (D().verificationDemo)
      e.addEventListener('click', () => {
        // In a single-pane editor a caret click must never hide the text being edited.
        if ($('.paper-scroll')) locateLine(false);
      });
  }
  const preview = $('.rendered');
  if (preview)
    preview.addEventListener('scroll', () => {
      const headings = [...preview.querySelectorAll('[data-line]')];
      const current = headings
        .filter((h) => h.getBoundingClientRect().top <= preview.getBoundingClientRect().top + 48)
        .at(-1);
      if (current) markSection(+current.dataset.line);
    });
}
function paintMapping() {
  document.querySelectorAll('.mapped').forEach((el) => el.classList.remove('mapped'));
  const f = D().findings?.find((x) => x.id === tool().selected);
  if (!f?.mapping.available) return;
  $('[data-action="region:' + f.id + '"]')?.classList.add('mapped');
  const mirror = $('#highlight');
  if (mirror)
    for (let i = f.mapping.start; i <= f.mapping.end; i++)
      mirror.children[i]?.classList.add('mapped');
}
function jumpLine(line, focus = true) {
  const e = $('#editor'),
    row = $('#highlight')?.children[line];
  if (e && row) {
    const offset = e.value
      .split('\n')
      .slice(0, line)
      .reduce((n, l) => n + l.length + 1, 0);
    if (focus) {
      e.focus({ preventScroll: true });
      e.setSelectionRange(offset, offset);
    }
    e.scrollTop = Math.max(0, row.offsetTop - e.clientHeight * 0.25);
    e.scrollLeft = 0;
  } else {
    const h = $('.rendered [data-line="' + line + '"]');
    if (h) {
      h.scrollIntoView({ block: 'nearest' });
      h.focus({ preventScroll: true });
    }
  }
  markSection(line);
}
function navigateHeading(line) {
  const t = tool();
  if (overlay()) t.open = false;
  if (!$('#editor') && !$('.rendered')) {
    if (compact.matches) t.mobile = 'markdown';
    else mode = 'split';
    render();
  } else updateInspector();
  jumpLine(line);
}
function locateLine(force) {
  const e = $('#editor');
  const line = e.value.slice(0, e.selectionStart).split('\n').length - 1;
  const f = D().findings.find(
    (f) => f.mapping.available && line >= f.mapping.start && line <= f.mapping.end,
  );
  if (f) navigateMapping(f.id, 'editor');
  else if (force || tool().open || tool().selected) unmapped();
}
function unmapped() {
  tool().selected = null;
  paintMapping();
  updateInspector();
  toast('No predefined correspondence for this location.');
}
function navigateMapping(id, origin) {
  const t = tool(),
    f = D().findings.find((x) => x.id === id);
  if (!f) return;
  t.selected = id;
  t.tab = 'findings';
  if (origin === 'context' || origin === 'md-context') {
    t.contextTop = $('.tool-scroll')?.scrollTop || 0;
    t.returning = true;
  } else if (origin !== 'finding' && !t.returning) t.filter = 'all';
  const fromEditor = origin === 'editor',
    fromSource = origin === 'region';
  const e = $('#editor'),
    selection = e && [e.selectionStart, e.selectionEnd];
  const needsLayout = compact.matches || !$('.paper-scroll') || !e;
  if (overlay() && origin !== 'finding') t.open = false;
  if (compact.matches)
    t.mobile =
      (fromSource || origin === 'md-context') && f.mapping.available ? 'markdown' : 'source';
  else if (needsLayout) {
    mode = 'split';
    tab = 'editor';
  }
  if (page !== f.page || needsLayout) {
    page = f.page;
    render();
  } else {
    updateInspector();
    paintMapping();
  }
  const region = $('[data-action="region:' + id + '"]');
  if (region) region.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (!f.mapping.available) {
    toast('Markdown anchor changed or ambiguous. Inspect manually.');
    region?.focus({ preventScroll: true });
  } else if (fromEditor) {
    if ($('#editor') && selection) {
      $('#editor').focus({ preventScroll: true });
      $('#editor').setSelectionRange(...selection);
    } else region?.focus({ preventScroll: true });
  } else if ($('#editor')) jumpLine(f.mapping.start);
  else region?.focus({ preventScroll: true });
  if (t.open) {
    $('.picked')?.scrollIntoView({ block: 'nearest' });
    if (origin === 'finding') focusAction('finding:' + id);
  }
  announce(f.title + ' · Source page ' + f.page);
}

function rememberInspector(open) {
  if (prefs.inspector === 'remember') {
    prefs.lastInspectorOpen = open;
    save();
  }
}
function closeInspector() {
  tool().open = false;
  rememberInspector(false);
  updateInspector();
  focusAction('inspect');
}
function confirmReview(kind, f, trigger) {
  const doc = D(),
    revision = doc.revision,
    findingId = f?.id;
  const approve = kind === 'approve',
    dismiss = kind === 'dismiss-finding';
  const heading = approve
    ? 'Approve revision ' + revision + '?'
    : dismiss
      ? 'Dismiss finding'
      : 'Resolve finding';
  const text = approve
    ? `You are accepting the current Markdown for ${esc(doc.output)}. ${doc.verificationDemo ? 'Simulated findings · ' + findingCounts(doc).resolved + ' manually resolved, ' + findingCounts(doc).dismissed + ' dismissed.' : 'No automated verification was performed.'} This does not certify accuracy or source correspondence.${doc.imported && !doc.url ? ' The original source is unavailable.' : ''}`
    : dismiss
      ? esc(f.title) + ' · Record why this discrepancy can be set aside.'
      : '<p><strong>' +
        esc(f.title) +
        '</strong></p><p>Confirm that you have inspected the current Markdown revision and corrected this discrepancy.</p><p>Resolution is recorded as a manual reviewer decision. Automated verification is not performed in this prototype.</p>';
  const modal = $('#modal');
  restoreFocus = trigger;
  modal.innerHTML = `<div class="overlay"><form class="dialog"><h2 id="decision-title">${heading}</h2><div id="decision-description">${approve || dismiss ? `<p>${text}</p>` : text}</div>
 ${dismiss ? '<label class="field">Dismissal reason<textarea id="reason" rows="3" maxlength="500" required></textarea></label>' : ''}
 <div class="dialog-actions">${actionButton('Cancel', 'closemodal', 'secondary', 'type="button"')}<button type="submit" class="primary" id="confirm-decision">${approve ? 'Approve revision' : dismiss ? 'Dismiss finding' : 'Confirm resolved'}</button></div></form></div>`;
  modal.setAttribute('aria-labelledby', 'decision-title');
  modal.setAttribute('aria-describedby', 'decision-description');
  modal.showModal();
  const reason = $('#reason');
  (reason || modal.querySelector('[data-action="closemodal"]')).focus();
  if (reason) reason.oninput = () => reason.setCustomValidity('');
  modal.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    if (reason && !reason.value.trim()) {
      reason.setCustomValidity('Enter a reason.');
      reason.reportValidity();
      return;
    }
    if (!modal.open || !modal.contains(e.currentTarget)) return;
    if (
      doc !== D() ||
      revision !== doc.revision ||
      (!approve &&
        (tool().selected !== findingId ||
          doc.findings.find((item) => item.id === findingId) !== f ||
          f.status !== 'open'))
    ) {
      closeDialog();
      toast('Review context changed. Inspect the current revision again.');
      return;
    }
    const applied = approve
      ? approveRevision(doc, revision)
      : decideFinding(doc, f, dismiss ? 'dismissed' : 'resolved', reason?.value);
    closeDialog();
    if (applied) {
      save();
      refreshInspector();
      if (approve) focusAction('close-inspector');
      else focusFinding(f.id);
      announce(
        storageFailed
          ? 'Decision in memory only.'
          : approve
            ? 'Revision approved.'
            : findingState(f),
      );
    }
  };
}
function saveDecision(message, focus) {
  save();
  refreshInspector(focus);
  announce(storageFailed ? 'Decision in memory only.' : message);
}
document.addEventListener('click', (event) => {
  if (!$('#workspace')) return;
  const b = event.target.closest('[data-action]');
  if (!b) {
    if (event.target.closest('.fixture')) unmapped();
    return;
  }
  const [action, v] = b.dataset.action.split(':');
  const doc = D(),
    t = tool(),
    f = doc.findings?.find((x) => x.id === v);
  switch (action) {
    case 'inspect':
      if (t.open) {
        closeInspector();
        break;
      }
      t.returning = false;
      t.open = true;
      rememberInspector(true);
      updateInspector();
      focusAction('tool:' + t.tab);
      break;
    case 'close-inspector':
      closeInspector();
      break;
    case 'tool':
      t.tab = v;
      doc.inspectorTab = v;
      save();
      updateInspector();
      $('.tool-scroll').scrollTop = 0;
      focusAction('tool:' + v);
      break;
    case 'heading':
      navigateHeading(+v);
      break;
    case 'back-finding':
      t.open = true;
      t.returning = false;
      render();
      $('.tool-scroll').scrollTop = t.contextTop || 0;
      focusAction('finding:' + t.selected);
      $('.picked')?.scrollIntoView({ block: 'nearest' });
      break;
    case 'md-context':
    case 'context':
    case 'finding':
    case 'region':
      navigateMapping(v, action);
      break;
    case 'locate':
      locateLine(true);
      break;
    case 'start-review':
      doc.review.started = true;
      saveDecision('Review started', overlay() ? 'tool:' + t.tab : 'mark-reviewed');
      break;
    case 'mark-reviewed':
      markReviewed(doc);
      saveDecision('Revision ' + doc.revision + ' reviewed', 'inspect');
      break;
    case 'resolve':
    case 'dismiss-finding':
    case 'approve':
      confirmReview(action, f, b);
      break;
    case 'reopen':
      decideFinding(doc, f, 'open');
      t.filter = 'all';
      saveDecision('Finding reopened', 'finding:' + f.id);
      break;
  }
});
document.addEventListener('keydown', (event) => {
  if (!$('#workspace') || $('#modal').open) return;
  const target = event.target;
  if (event.key === 'Escape' && tool().open) {
    event.preventDefault();
    closeInspector();
    return;
  }
  if (target.closest('.source-region') && ['Enter', ' '].includes(event.key)) {
    event.preventDefault();
    target.click();
  }
  if (event.altKey && event.key === 'Enter' && target.id === 'editor' && D().verificationDemo) {
    event.preventDefault();
    locateLine(true);
  }
  if (target.closest('.inspector-tabs') && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    $('#inspector [aria-selected="false"]').click();
  }
  if (event.key === 'Tab' && tool().open && overlay() && target.closest('#inspector')) {
    const controls = [
      ...document.querySelectorAll(
        '#inspector button:not(:disabled):not([tabindex="-1"]),#inspector select',
      ),
    ];
    if (event.shiftKey && target === controls[0]) {
      event.preventDefault();
      controls.at(-1).focus();
    } else if (!event.shiftKey && target === controls.at(-1)) {
      event.preventDefault();
      controls[0].focus();
    }
  }
});

function findingNavigation(f) {
  const list = matchingFindings(D(), tool()),
    i = list.indexOf(f);
  return `<div class="finding-nav">${actionButton('Source', 'context:' + f.id)}${actionButton('Markdown', 'md-context:' + f.id, 'secondary', f.mapping.available ? '' : 'disabled')}${i > 0 ? ib('Previous finding', 'left', 'finding:' + list[i - 1].id) : ''}${i + 1 < list.length ? ib('Next finding', 'right', 'finding:' + list[i + 1].id) : ''}</div>`;
}
