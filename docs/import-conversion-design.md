# a2md V0.3.0 import and conversion

**Approved for release as `v0.3.0-ui-prototype`.** The hybrid workflow retains the [approved V0.2.0 shell](ui-design.md). Conversion and cloud synchronization remain simulated.

## Product decisions

Start with **New document**. Browse for multiple files, drop them on the import screen, paste an image or try a sample. One valid file shows a preparation card. Two or more show an ordered queue. Adding and removing files changes the presentation automatically. The only conversion decision is when to start. There are no engine, OCR or language settings.

- PDF, PPT, PPTX, PNG, JPG, JPEG and WEBP are accepted by extension. Validation checks for nonzero size, a readable byte and object URL creation. Images must decode. PDF and presentation structures are not parsed.
- Rejections appear beside the draft and can be dismissed separately. Matching name, byte count and modification time suggest a duplicate within the draft. This heuristic does not compare content.
- Use the up and down buttons with Enter or Space to reorder. Output names follow the displayed order and reserve existing document and session names case-insensitively. For example, `report.pdf` and `report.pptx` become `report.md` and `report-2.md`. Starting a run freezes its membership and names.
- Processing is sequential. Navigation stays available. A single success opens split review when the conversion view is still visible. Elsewhere, a notification offers the result. Batches finish on a results list when visible. Successful rows can open review before other files finish.
- Review, conversion and sync are independent. Opening an output leaves its reviewed flag unchanged. Only an explicit simulated sync changes its sync status. Editing clears sync.

## Lifecycle and invariants

`web/conversion.js` owns scheduling, transitions, counts, naming and reload recovery. `web/import.js` connects file inputs, views, status announcements and results. `web/app.js` owns the shared shell, persistence and existing editor.

A run has a UUID and ordered items. Each item has a UUID, source name, type, size, optional import metadata and live URL, output name, scheduling position, status, phase, simulated percent, error and optional review ID. The linked review document owns the editable Markdown and immutable initial source text. Its run ID provides the return path. No second editable copy is stored on the queue item.

| From | Event | To |
| --- | --- | --- |
| ready | Start a snapshot of the draft | queued |
| queued | Scheduler selects the first waiting position | processing |
| processing | Last simulated step creates one review document | converted |
| processing | Failure demo reaches extraction | failed |
| queued or processing | Cancel one or cancel remaining | canceled |
| queued or processing | Reload | interrupted |
| failed, canceled or interrupted | Retry with available source | queued |

One timer advances one item by four simulated percentage points every 200 ms. Reading, layout analysis, structured extraction and Markdown generation occupy successive quarters. Browser throttling can extend the duration. A generation token and status guard reject callbacks after cancellation or completion. The scheduler advances independently of DOM changes. A status transition saves the workspace. Intermediate ticks only repaint the active progress display. The batch summary counts states instead of averaging percentages.

## Recovery and navigation

Choose **Failure demo** to add a sample that fails once at 60%. Add another sample after it to verify the next file continues. No ordinary item receives a random failure. Failed, canceled and interrupted items have no review output. Retry resets progress and errors, appends eligible work after waiting items and preserves successful output IDs. Retry all applies only to eligible items. Cancel remaining preserves completed work.

The header shows the active run and finished count. During conversion **New document** returns to that run. The user can switch to recent documents, history or cloud files without pausing work. **History → Conversion sessions** reopens earlier runs, including those without successes. Batch review includes a return action. Reopening documents in the same tab retains editor selection and scroll position, layout, source page and fit preferences where available.

All-success, mixed, all-canceled and all-failed runs have distinct headings. Interrupted work takes precedence when present. A missing local file requires reselection, then an explicit retry. Samples need no local file. A second run cannot start while one is processing.

## Persistence and limitations

The `a2md-workspace-v3` local storage entry contains documents, runs and preferences. On first use the app reads the earlier `a2md-demo-docs` and `a2md-demo-prefs` entries, supplies missing IDs and output names and preserves edits. Earlier entries are left intact. Metadata includes filenames and modification times. Markdown and edits are stored locally in plain text. Use nonsensitive test material.

No file bytes or blob URLs are serialized. A removed draft releases its URL. Session URLs remain available to recovery and review until the browser unloads the page. Closing or reloading loses unstarted drafts and source bytes. Reload marks pending items interrupted without restarting timers. Reselection checks the name, size and modification time, so even a touched copy may require a fresh import. Converted Markdown remains accessible with a labeled mock fallback. PDF display depends on the browser. Presentations use mock previews.

Storage errors show a warning and allow the in-memory workflow to continue. Storage space and memory are finite. There is no cross-tab locking, durable background work, extraction, upload or authentication. Use one active tab per workspace.

## Presentation and accessibility

Reuse the graphite shell and indigo actions. Cyan identifies active work, green indicates success, red highlights failures, and neutral tones describe pending or canceled items. Labels and icons accompany colors. The single view lights scan lines progressively. The batch view emphasizes counts and row actions. Native buttons, labeled progress, visible focus, polite announcements at stage or state changes, and reduced motion support keyboard and assistive technology users. Percent updates are outside live regions.

## Reproducible acceptance checks

With the README preview running, use Node 24 and installed Chrome. The browser scripts launch isolated headless profiles via a local debugging pipe. Set `CHROME_BIN` to select a different Chrome executable. No npm install is needed.

| Command | Coverage |
| --- | --- |
| `node --test tests/conversion.test.cjs` | Deterministic clock, stages, stale callbacks, cancellation, retry ordering, interruption and name collisions |
| `node tests/browser.cjs interaction` | Legacy data, mixed validation, drop and paste events, keyboard reorder, navigation, cancellation, background edits, reselection and storage failure |
| `node tests/browser.cjs review` | Focus, reduced motion, viewer, five layouts, resizing, long CJK edits, wrap alignment, preview, copy payload, real local download, sync and history |
| `node tests/browser.cjs gallery` | File input, sequential mixed run, retry, batch review edits, single completion, interruption, viewport overflow and 15 PNGs in the printed temporary directory |

Browser tests use test fixtures, synthetic clipboard and drag events, and a substitute clipboard writer. Safari, Firefox, native operating-system file acquisition and assistive technology speech remain unverified.

## V0.3.0 release acceptance

The owner reviewed and accepted all 15 screenshots for implementation `2c1057a4a7367419896269fa9cdbb4019f309118` and approved release. The subjective UI/UX rating rose from **8.5/10** for V0.2.0 to **9.0/10**. No blocking visual defects were identified.

| Captures | Accepted views |
| --- | --- |
| 01–04 | Empty import, single and batch preparation, validation feedback |
| 05–06 | Single and sequential batch conversion |
| 07–10 | Mixed results, interrupted recovery, successful results and batch-to-review navigation |
| 11–14 | Laptop preparation, progress and results, plus tablet preparation |
| 15 | V0.2.0 split review regression |

All five deterministic scheduler tests and all three Chrome suites passed during implementation. This acceptance covers the frontend prototype. Closing the page interrupts unfinished conversions. Original file bytes are not persisted, so retrying an imported item after reload requires source reselection. Concurrent tabs do not coordinate changes. Markdown rendering supports a limited subset of formats.

### Deferred improvements

These items do not block release and remain open for future milestones.

- Distinguish duplicate source filenames in Recent documents.
- Improve the display of long output filenames on tablets.
- Refine the status bar wording during preparation.
- Consider hiding zero-count failure categories when every file succeeds.
- Evaluate usability and responsiveness with queues of 20, 50 and 100 documents.
