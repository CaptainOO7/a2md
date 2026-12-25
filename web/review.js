// Review decisions belong to the editable document. Conversion items keep only its ID.
const demoMarkdown = `# Retrieval quality report

*Research notes · Evaluation 04*

## Overview

We compared two retrieval strategies using a fixed collection of research questions. Each question has a set of relevant passages selected by the evaluation team.

### Evaluation set

The collection covers policy documents, technical reports and field notes. We used the same prompts for both strategies.

## Results

### Retrieval metrics

| Metric | Baseline | Candidate |
| --- | --- | --- |
| Precision | 0.81 | 0.89 |
| F1 score | 0.79 | 0.86 |

The candidate returned fewer unrelated passages, with the largest gains on technical reports.

#### Error analysis

Short queries were more sensitive to ambiguous terms. The baseline often ranked introductory passages ahead of relevant details.

## Recommendations

Keep the current evaluation set for the next comparison.

### Next steps

- Expand the set of short queries.
- Repeat the evaluation after indexing changes.
- Record disagreements between reviewers.`;

const demoFindings = [
  {
    id: 'recall',
    category: 'Table structure',
    severity: 'High',
    title: 'Missing Recall row',
    page: 1,
    description:
      'The source lists Recall between Precision and F1 score. The Markdown table omits the row. Compare 0.77 and 0.83.',
    anchor:
      '| Metric | Baseline | Candidate |\n| --- | --- | --- |\n| Precision | 0.81 | 0.89 |\n| F1 score | 0.79 | 0.86 |',
  },
  {
    id: 'level',
    category: 'Document hierarchy',
    severity: 'Medium',
    title: 'Incorrect heading level',
    page: 2,
    description:
      'Error analysis is a peer of Retrieval metrics under Results. The Markdown uses H4 instead of H3.',
    anchor: '#### Error analysis',
  },
  {
    id: 'paragraph',
    category: 'Content completeness',
    severity: 'High',
    title: 'Missing review paragraph',
    page: 2,
    description:
      'The second paragraph under Recommendations calls for independent review of disputed passages. It is missing before Next steps.',
    anchor: 'Keep the current evaluation set for the next comparison.',
  },
];

function initReview(doc) {
  doc.revision ??= 1;
  doc.review ??= { started: false, reviewedAtRevision: null, approval: null };
  if (doc.verificationDemo && !doc.findings) {
    doc.findings = demoFindings.map((f) => ({
      ...f,
      status: 'open',
      note: '',
      decisionRevision: null,
    }));
  }
  validateMappings(doc);
}
const outstanding = (f) => f.status === 'open' || f.status === 'needs-recheck';
const blockers = (doc) => (doc.findings || []).filter(outstanding);
const reviewedNow = (doc) => doc.review.reviewedAtRevision === doc.revision;
const approvedNow = (doc) =>
  doc.review.approval?.revision === doc.revision &&
  !doc.review.approval.withdrawn &&
  !blockers(doc).length;
const needsReview = (doc) => !reviewedNow(doc) || Boolean(doc.review.approval && !approvedNow(doc));
function reviewLabel(doc) {
  if (approvedNow(doc)) return 'Approved';
  if (doc.review.approval && doc.review.approval.revision !== doc.revision)
    return 'Changes since approval';
  if (reviewedNow(doc)) return 'Reviewed';
  return doc.review.started ? 'In review' : 'Not reviewed';
}
function reviewBatch(run, documents) {
  const byId = new Map(documents.map((d) => [d.id, d]));
  const results = run.items
    .filter((item) => item.status === 'converted')
    .map((item) => byId.get(item.reviewId))
    .filter((d) => d && d.lifecycle !== 'trash');
  return {
    results,
    reviewed: results.filter(reviewedNow).length,
    approved: results.filter(approvedNow).length,
    remaining: results.filter(needsReview),
  };
}
function markReviewed(doc) {
  doc.review.started = true;
  doc.review.reviewedAtRevision = doc.revision;
  doc.reviewed = true;
}
function approveRevision(doc, revision) {
  if (!revision || revision !== doc.revision || blockers(doc).length) return false;
  markReviewed(doc);
  doc.review.approval = { revision, at: new Date().toISOString() };
  return true;
}
function editMarkdown(doc, value) {
  if (value === doc.md) return false;
  doc.md = value;
  doc.revision++;
  doc.reviewed = false;
  // A missing block can be restored anywhere. Exact anchors alone cannot prove
  // an edit was unrelated, so every addressed demo finding gets a new check.
  for (const f of doc.findings || []) if (!outstanding(f)) f.status = 'needs-recheck';
  validateMappings(doc);
  return true;
}
function decideFinding(doc, f, status, note = '') {
  if (!doc.findings?.includes(f)) return false;
  if (status === 'open') {
    if (f.status === 'open') return false;
    if (approvedNow(doc)) doc.review.approval.withdrawn = true;
  } else {
    if (f.status !== 'open' || !['resolved', 'dismissed'].includes(status)) return false;
    if (status === 'dismissed' && !note.trim()) return false;
    if (status === 'dismissed') f.note = note.trim();
  }
  f.status = status;
  f.decisionRevision = doc.revision;
  doc.review.started = true;
  return true;
}

// Outline entries and preview targets share source line numbers, even for repeated titles.
function markdownStructure(md) {
  const headings = [],
    code = new Set(),
    lines = md.split('\n');
  let fence = null,
    offset = 0;
  lines.forEach((line, index) => {
    const mark = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      code.add(index);
      if (mark && mark[1][0] === fence[0] && mark[1].length >= fence.length && !mark[2].trim())
        fence = null;
    } else if (mark) {
      fence = mark[1];
      code.add(index);
    } else {
      const h = line.match(/^ {0,3}(#{1,6})(?:[ \t]+(.*)|$)/);
      if (h)
        headings.push({
          line: index,
          offset,
          level: h[1].length,
          title: (h[2] || '').replace(/[ \t]+#+[ \t]*$/, '').trim() || 'Untitled heading',
        });
      else if (
        index &&
        /^ {0,3}(=+|-+)\s*$/.test(line) &&
        lines[index - 1].trim() &&
        !code.has(index - 1) &&
        headings.at(-1)?.line !== index - 1 &&
        !/^ {0,3}[-*+] /.test(lines[index - 1])
      ) {
        headings.push({
          line: index - 1,
          offset: offset - lines[index - 1].length - 1,
          level: line.includes('=') ? 1 : 2,
          title: lines[index - 1].trim(),
          setext: true,
        });
      }
    }
    offset += line.length + 1;
  });
  return { headings, code, lines };
}
function validateMappings(doc) {
  if (!doc.verificationDemo) return;
  const { lines, code } = markdownStructure(doc.md);
  for (const f of doc.findings) {
    const expected = f.anchor.split('\n');
    const matches = [];
    lines.forEach((line, i) => {
      if (line === expected[0] && expected.every((part, j) => part === lines[i + j]))
        matches.push(i);
    });
    const start = matches[0];
    const valid = matches.length === 1 && !code.has(start);
    f.mapping = {
      revision: doc.revision,
      available: valid,
      start: valid ? start : null,
      end: valid ? start + expected.length - 1 : null,
    };
  }
}

function findingCounts(doc) {
  if (!doc.verificationDemo) return null;
  const counts = { open: 0, resolved: 0, dismissed: 0, 'needs-recheck': 0 };
  for (const f of doc.findings) counts[f.status]++;
  return { ...counts, attention: counts.open + counts['needs-recheck'] };
}
function continuation(run, documents, current) {
  const { results, approved } = reviewBatch(run, documents);
  const i = results.indexOf(current);
  const order = i < 0 ? results : [...results.slice(i + 1), ...results.slice(0, i)];
  return { eligible: results.length, approved, next: order.find((d) => !approvedNow(d)) };
}
