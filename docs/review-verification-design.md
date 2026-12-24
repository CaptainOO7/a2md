# Document review and verification · V0.4.0

**Pending visual and interaction acceptance.** The [V0.3.0 release](import-conversion-design.md#v030-release-acceptance) remains the approved baseline.

## Review choices

The default workspace opens source and Markdown side by side. Opening a document leaves it **Not reviewed**. **Mark reviewed** records the current revision directly. **Verify** opens an optional inspector. **Start review** records **In review** without completing it. Closing the inspector or switching its tools leaves the editor mounted. Navigation, copying, downloading and simulated synchronization require no approval.

The Outline tab describes editable Markdown. It recognizes ATX levels 1–6 and simple Setext headings, excludes backtick and tilde fences and uses logical lines and offsets to distinguish duplicate names. Editing updates the list. Select a heading to move the caret or focus the rendered heading. The current section follows cursor or preview position where available. An empty outline gives guidance. This small parser and the existing preview support a subset of Markdown.

## Reproduce the verification demo

Choose **New document → Verification demo → Convert to Markdown**, then **Verify → Findings**. Add the demo again for a fresh copy. Each conversion gets its own document ID, editable output and decisions. The immutable two-page retrieval report and its three discrepancies are fixtures.

| ID | Category and severity | Source | Initial Markdown anchor |
| --- | --- | --- | --- |
| recall | Table structure · High | Page 1 lists Recall values 0.77 and 0.83 | Metrics table without Recall |
| level | Document hierarchy · Medium | Page 2 places Error analysis alongside Retrieval metrics | H4 instead of H3 |
| paragraph | Content completeness · High | Page 2 requests independent review of disputed passages | Recommendation immediately before the omission |

Choose a finding to locate both sides. Activate the corresponding page region with a click, Enter or Space. In the editor use the mapped line or **Alt+Enter** to locate its source. On a drawer use **Show context** to uncover the workspace. Each region wraps actual content inside the scaled page, so its border follows the same transform, scroll and fit calculations. The Markdown tint is painted on the existing logical-line mirror without changing text or line geometry. Scrolling stays independent.

An exact, unique block outside fenced code is required. Validation records the revision and line range. Missing, edited or ambiguous anchors remove the link and explain why. A matching block can become available again. For an omission the adjacent anchor identifies context only. Users can still decide a finding manually. No extraction, AI analysis, confidence estimate or automatic correction runs. Other documents support manual acceptance and outline navigation. Automated findings and source links are unavailable even if the browser can display the original.

## Decisions and revisions

Filter by all, open (including rechecks), resolved or dismissed. The count includes both blocking states. Confirm **Mark resolved** or supply a nonblank dismissal reason. Reopen an addressed item to return it to open and withdraw any current approval. Decisions retain their revision and dismissal note. Editing never resolves a finding.

Every changed Markdown value advances the integer revision from its initial value of 1, including a change back to earlier text. Identical input and display operations leave it unchanged. Any content edit clears sync and changes all addressed demo findings to **needs-recheck**. An omission could be restored anywhere, so checking only anchor lines cannot safely preserve a decision. **Reinspect** returns the item to open for another explicit decision.

**Reviewed** applies to the recorded review revision. **Approve revision** requires a current revision and no open or recheck findings. Confirmation checks the revision again, completes review and records **Approved** with a timestamp. This records personal acceptance of the Markdown. It certifies no source accuracy. The dialog discloses manual review when verification is unavailable. After editing, **Changes since approval** preserves the last approval until replaced. Approval and sync never trigger each other. There is no revision archive, diff, bulk approval or real cloud policy.

## Batch and storage

Join converted session items to documents by review ID in queue order. Count reviewed and approved independently for the current revision. Approvals count toward both. Remaining work includes unreviewed revisions and stale or withdrawn approvals needing renewal. Review next skips unsuccessful items and completed work. Returning to results preserves edits. Background conversion still uses the V0.3.0 scheduler.

The existing `a2md-workspace-v3` entry retains documents, preferences and sessions. Existing documents gain defaults on load without inferring review or approval. Markdown stays on its document. No second editable session copy is created. Each demo carries its own findings, notes and mapping validation. The selected tool and sidebar choices persist. Drawer visibility and temporary selection are session UI state. Storage errors show a warning and decisions can remain in memory only. Imported bytes and object URLs do not survive reload. Interrupted jobs still require reselection for missing imported sources. Multiple tabs are uncoordinated.

## Layout and keyboard access

- At 1440 CSS pixels and above the inspector can dock. Three panes use an overlay.
- Laptops default to collapsed navigation and a drawer. Sidebar choices are separate by width class.
- At 900 CSS pixels and below, switch among Source, Markdown and Preview. Returning to desktop restores its workspace mode. All five desktop layouts remain available.

Use Tab and visible focus to reach actions, arrow keys to switch inspector tabs and Escape to close dialogs or the inspector. Closing restores focus. Text labels accompany severity and status colors, important decisions are announced and reduced-motion preferences apply.

## Reproducible acceptance checks

Run from the repository with the local preview on port 8000 and Chrome available.

| Command | Coverage |
| --- | --- |
| `node --test tests/*.test.cjs` | Scheduler, outline, anchor validation, decisions, revision guards and batch counts |
| `node tests/browser.cjs verification` | Migration, manual approval, duplicate headings, editor retention, background conversion, mapping geometry, dismissal, reload, invalidation, reapproval, review order, responsive preferences, Escape and storage warning |
| `node tests/browser.cjs review` | Viewer, layouts, keyboard resizing, wrapping, CJK, gutter, clipboard payload, download and simulated sync |
| `node tests/browser.cjs interaction` | Import validation, queue, cancellation, recovery, source reselection and persistence |
| `node tests/browser.cjs gallery` | V0.3.0 visual regression states |
| `node tests/browser.cjs review-gallery` | 23 PNGs across desktop, laptop and tablet, including mixed results and ordinary imports |

Inspect the table, heading and paragraph against the source, edit an approved revision, then check its individual batch counts. Confirm the drawer leaves controls reachable and narrow layouts avoid page overflow. Automated Chrome checks use isolated profiles and synthetic file events. Native file dialogs, system clipboard integration, screen readers, Safari and Firefox remain unverified. Owner acceptance is pending.
