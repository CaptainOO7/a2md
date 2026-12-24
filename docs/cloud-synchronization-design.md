# Cloud synchronization and knowledge delivery · V0.5.0

**Released as `v0.5.0-ui-prototype`.** This milestone extends the [V0.4.0 review release](review-verification-design.md#v040-release-acceptance).

## Hybrid workflow

Import → Convert → Review → Verify → Approve → Deliver is the recommended sequence. Reviewers can also send a draft explicitly. Delivery is one-way and Markdown-only. All folders, files, conflicts, attempts and failures are browser-local simulations. There is no provider, login, credential store, upload API or background service.

- From review, **Sync to cloud** opens preparation for the current document. Cancel or Escape creates no job. Confirming closes preparation and leaves the editor available. Follow the header activity button to see detailed progress, results or a paused conflict. **Sync again** prepares the current revision.
- From completed conversion batch results, **Sync selected** opens a shared destination and independent selection. Choose individual files, Select all or Approved only. Only successful review IDs enter the list, in conversion order. Selection never alters review progress. Return to review to address a draft first.
- **Cloud files** reads the simulated registry. Filter by destination and folder or search filenames. Inspect opens a read-only delivered snapshot. Review opens the editable local document. The status beside a document opens its synchronization history. **History → Synchronization** shows attempts across documents. Filter by destination, outcome or filename and open a run to retry or inspect outcomes.

### Approval and consent

Approval of the current revision permits normal confirmation. A reviewed, unreviewed, in-progress or changed revision needs explicit draft acknowledgment. The warning identifies stale approval and counts open or recheck findings. Changing the batch selection resets consent. Confirmation compares selected document IDs, revisions, output names, review metadata and finding decisions with preparation. A mismatch refreshes the gate before another confirmation. Approved-only selection excludes drafts. Sync does not approve, resolve findings, or change copy and export behavior.

## Destination and path rules

| Stable ID | Label | Example folder |
| --- | --- | --- |
| `workspace` | Demo cloud workspace | `/Documents/Markdown/` |
| `research` | Research vault | `/Papers/` |
| `personal` | Personal archive | `/Reading/` |

Choose a known folder or enter a new path. Confirmation creates a missing simulated folder and remembers the last valid destination and folder. Settings can save the same preferences. Trim each segment, collapse redundant slashes and retain a leading and trailing slash. Root is valid. Reject blank input, dot segments, control characters and reserved filename punctuation. Within a destination, folder and filename comparisons use Unicode NFC and lowercase keys. Keep display spelling. The same name in another folder or destination is independent.

## Data and scheduling

`web/sync.js` owns the data model and scheduler. `web/delivery.js` connects that model to the shell and dialogs. `web/delivery.css` uses the existing graphite surfaces, indigo actions, amber warnings and cyan active progress. The conversion scheduler remains independent.

1. A run owns an ordered list of jobs and an optional conversion session ID. Each job gets a stable ID and frozen snapshot at confirmation. The snapshot captures local document ID, output and requested names, exact Markdown, revision, review status and signature, approval, unresolved count, acknowledgment, destination, folder and confirmation time. No source file is included.
2. Only one delivery run can be active. A queued job checks for collisions before synchronizing. A single timer advances simulated progress by five points every 200 ms. A generation counter rejects obsolete callbacks. Ticks update the progress meter independently of editor rendering. A conversion may run concurrently.
3. A conflict pauses the queue. Closing the dialog keeps it paused. **Keep both** uses the first free suffix starting at `-2.md` without renaming the local output. **Replace existing** is explicit authorization to replace only the displayed copy. **Skip this file** records a skipped attempt without writing. The target version is checked at decision time and again at commit. A changed target requires reassessment.
4. Success publishes a remote copy with a stable file ID, fresh version ID, actual path, captured text, delivered revision, document ID, review label, UTF-8 size and completion time. A local copy counts as current only if document ID, revision and text match. The workspace summarizes available copies. Use Cloud files for each distinct path. Editing advances the local revision and preserves older copies. Later approval alone never rewrites a delivered record.
5. Failed, canceled, skipped and interrupted jobs preserve prior copies. Cancel one job or all remaining work. The optional failure fixture fails only the last selected file once, at 60% simulated progress. Retry individually or retry all eligible failed and interrupted jobs after the run stops. Retry uses the original snapshot and rechecks collisions. Changed review or Markdown prompts renewed acknowledgment and shows captured versus current status. Review current opens the local output for a fresh delivery.
6. Each terminal attempt appends a separate record displayed newest first. Records retain attempt, job, run and document IDs, revision, captured status, acknowledgment, path, timestamps, decision, reason, outcome and remote association where available. Start time includes time waiting in the queue. Retry never changes an earlier record.

## Storage and recovery

The `delivery` field extends `a2md-workspace-v3` alongside documents, conversion sessions and preferences. Legacy synchronization flags retain known destination text as unverified history. No remote bytes, revision or time are inferred. A fresh delivery is needed. Earlier document stores remain readable and the original keys stay intact.

Reload restores terminal results and marks queued, synchronizing and conflict jobs interrupted once. No upload resumes automatically. Open **Recover sync** or a historical run and retry or cancel explicitly. Markdown snapshots are independent of expiring source object URLs. Imported sources can still require reselection for conversion. Quota failures show a persistent warning that changes may be lost. Use nonsensitive demo content. Plaintext snapshots, remote copies and history consume local browser storage and have no retention policy.

## Responsive and accessible presentation

Desktop uses compact rows with independent revision, path, state and action groups. Laptop keeps the existing sidebar defaults. Narrow layouts move status and controls to the next row and preserve the single-panel review workspace. Native dialogs constrain focus and scroll within the viewport. Escape closes preparation or a prompt without canceling confirmed work. Explicit cancellation remains available on the run. Text labels accompany colors, progress uses a named native meter and live announcements are limited to state changes. Existing focus and reduced-motion rules apply.

## Reproducible checks

Run with the [local preview](../README.md#run-locally) on port 8000, Node and installed Chrome.

| Command | Coverage |
| --- | --- |
| `node --test tests/*.test.cjs` | Nine delivery tests plus the nine existing scheduler and verification tests |
| `node tests/browser.cjs delivery` | Consent, path selection, concurrency, snapshots, collisions, retries, filters, interruption, storage errors and keyboard behavior |
| `node tests/browser.cjs delivery-gallery` | Same scenario with 30 acceptance states and one additional quick-sync capture across 1920×1080, 1280×800 and 768×1024. The harness prints the temporary directory. |
| `node tests/browser.cjs review` | Existing workspace and real timer simulation, including draft acknowledgment and Cloud files |
| `node tests/browser.cjs interaction` | V0.3.0 migration, file acquisition fixtures, queue and recovery |
| `node tests/browser.cjs verification` | V0.4.0 manual decisions, migration, approval and responsive regression |
| `node tests/browser.cjs gallery` and `node tests/browser.cjs review-gallery` | Earlier milestone visual states |

For manual inspection, send an approved file, edit while sending and inspect the earlier copy. Send again to the same path and exercise each collision decision. Convert a sample, a verification demo and a failure demo together. Select successful outputs, opt into the last-file failure, then edit the failed document before retry. Reload a pending delivery and verify explicit recovery.

The delivery suites use isolated Chrome profiles and a controlled delivery clock for repeatable progress. The browser harness monitors page network requests during those suites and rejects external URLs. The tests use synthetic files and sample content. No Safari, Firefox, native file dialog, system clipboard or screen-reader verification was performed. Real integrations, automatic resync, remote editing, deletion, merging, cross-tab coordination, full revision history and durable processing remain outside scope.

## V0.5.0 release acceptance

### Owner review

The owner independently inspected **30/30** supplied screenshots for implementation `a3b82476355f3561573561b1149342262f81adaa`. The subjective UI/UX assessment was **9.4/10**. No blocking visual defects were identified. The release check verified archive integrity, matched each archived file against the original gallery and confirmed the expected dimensions for all 24 desktop, three laptop and three tablet captures.

The owner accepted single-document and batch synchronization, the soft approval gate, revision-aware delivery, destination and folder management, conflict handling, Cloud files and synchronization history. Acceptance covers the desktop, laptop and tablet layouts.

[Batch preparation](v0.5.0/09-batch.png) · [Conflict choices](v0.5.0/13-conflict.png) · [Cloud files](v0.5.0/19-cloud.png) · [Tablet results](v0.5.0/29-tablet-results.png)

### Final navigation verification

In isolated Chrome tests, confirming quick sync closed preparation and preserved the selected document, source viewer, editor, page, fit mode, layout and split ratio. The header and document showed activity. The detailed page opened on explicit selection. Editing during delivery preserved the original Markdown snapshot and left the newer revision marked **Unsynced changes**. Completion feedback appeared without replacing the editor or its selection. A second scenario switched to another document in three-pane review. Completion left that workspace intact and the results link opened the correct run. Explicit batch confirmation continued to open the queue.

The existing frontend passed without a navigation change. The [supplementary quick-sync capture](v0.5.0/31-quick-sync-review.png) documents this implementation-side check separately from the owner's 30 captures.

### Release regression results

The implementation team ran the checks below separately from the owner's visual review. Two initial Chrome runs timed out during preview loading. Both passed on serial rerun with the original frontend and server configuration.

| Final check | Result |
| --- | --- |
| Node deterministic tests | 18 passed · 5 conversion, 4 review and 9 delivery |
| Chrome review | Passed · viewer, layouts, resizing, wrapping, CJK, gutter, editing and delivery |
| Chrome interaction | Passed · import validation, conversion, cancellation, retries, recovery and storage errors |
| Chrome verification | Passed · approval, legacy edits and destination preferences, responsive workspace and persistence |
| Chrome gallery and review-gallery | Passed · 15 conversion and 29 review captures |
| Chrome delivery and delivery-gallery | Passed · quick sync navigation, concurrent conversion, batch selection, snapshots, all conflict choices, failure, retry, interruption, Cloud files and history |
| JavaScript syntax and Git whitespace | Passed |

The deterministic failure test preserved the previous copy after an unsuccessful replacement. Delivery suites observed no external page requests. No backend or real cloud provider is involved. Only Markdown is delivered. Browser storage limits and single-tab operation still apply. Closing the page interrupts work. Safari, Firefox, native operating-system interactions and screen readers remain unverified.

### Deferred improvements

These seven items are non-blocking and remain unimplemented.

1. Show explicit active upload counts in synchronization summaries.
2. Add contextual bottom status-bar messages during active synchronization.
3. Clarify destination context for document indicators when several destinations exist.
4. Preview the proposed unique filename before confirming Keep both.
5. Move simulated failure controls into a dedicated prototype testing area.
6. Differentiate timestamps and outcomes more clearly in dense attempt history.
7. Distinguish recent documents with identical source filenames.

The [V0.4.0 deferred improvements](review-verification-design.md#deferred-improvements) remain open.
