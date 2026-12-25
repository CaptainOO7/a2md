# UX consolidation and quality refinement · V0.8.0

[V0.8.0 release acceptance](#v080-release-acceptance) builds on the V0.7.0 baseline at `cb2a3a7d9780404f2224cb20e1edd7874f31f865`. The [27-item traceability matrix](ux-consolidation-backlog.md) records 24 implemented refinements, D05 verified and closed, and R04 and R05 deferred.

## Work packages

- A, `8ff17c6`, covers the eleven P1 interactions across verification, batch continuation, destination detail, conflict previews, library discovery and selection, and restore comparison.
- B, `7264823`, covers nine P2 and four P3 refinements to activity, history, recent names, lifecycle, organization and settings.
- C, `f1166f8`, covers keyboard state, labels, linked validation feedback, narrow layouts, context retention and Unicode excerpts.
- D adds browser and domain checks, benchmark fixtures, phone layout corrections, navigation semantics, status refresh precision and these records. The five implementation commits are preserved in the release history.

## Interaction rules

The graphite surfaces, indigo actions, cyan active context and shared focus rings remain. Use text and icons to distinguish decisions. Reserve destructive emphasis for irreversible replacement or deletion. Conversion, revision, approval, delivery, lifecycle, source availability and local persistence remain independent.

**Review.** Attention is open plus reinspection required. Decisions remain manual. The inspector counts all states even when its list is filtered. The entry and approval block show a compact breakdown. All edited, addressed demo findings still need reinspection. Tablet navigation links the selected finding to its page and, where unambiguous, its Markdown block. Back restores the selection, filter and list context. Adjacent navigation follows the filter. Missing anchors stay unavailable. Ordinary documents have no automated result. Batch progress uses available converted records, including archived ones, and skips missing or trashed records. Review next wraps in queue order, excluding the current document and current approvals. It never advances on its own.

**Delivery.** The document status opens copy details including the current local revision, delivered paths, remote revisions and relationships. The scheduler and dialog share one case-insensitive unique-name calculation. A changed suffix requires a new choice and the target version must still match. The snapshot remains immutable. Run progress counts terminal outcomes separately from success. The footer prioritizes storage warnings, then presents simultaneous delivery and conversion counts, then a short-lived terminal summary, then the current view. Progress ticks do not create a new announcement for each percent. Attempt start and end use the existing timestamps, with an icon and text for outcome. Duplicate recent names use output context and, for equal outputs, a list-relative ordinal. IDs remain authoritative.

**Library.** Search uses existing NFC, case-insensitive AND tokens against metadata and current Markdown. Only terms missing from metadata require body matching. For rendered hits, take bounded context around the earliest missing term, escape text and mark literal matches. Distant or repeated occurrences may fall outside that window. No binary search or full-document row rendering. Chips project the existing filters. Search, scope and filter changes clear selection. Sorting and progressive loading preserve it. Returning from review preserves library context and filters out IDs no longer eligible. Select all covers all matching IDs, including those beyond the first 60. Bulk dialogs identify the scope and explain mixed eligibility. Trash restoration retains the previous lifecycle with Active as fallback. Both filenames remain above independently scrolling details. Tablet rows surface collection and a compact tag summary.

**Settings.** Restore compares nine current and validated incoming counts. Equal counts cannot establish identity. Acknowledgment, epoch validation, shared unfinished-job guards, safe single-key replacement and exact typed clearing remain. Export feedback derives the timestamp and UTF-8 byte count from the prepared JSON without adding durable fields. The documentation link opens GitHub only on explicit navigation. The file selector shares the 32 MiB validator limit. Dark is read-only. Auto-save feedback moves to the affected row and restores previous preferences on rejected writes. The existing Prototype Tools reuse the original conversion, verification and delivery mechanisms. Ordinary sample loading remains in Import.

## Chrome-first acceptance policy

Chrome is the primary target and its full regression suite remains mandatory. Microsoft Edge is secondary. Edge smoke testing was optional and was not run. Microsoft Edge compatibility is scheduled for V0.9.0. Safari, Firefox and actual VoiceOver interaction remain unverified until pre-production readiness. They are outside the V0.8.0 release gate. Keyboard, semantic accessibility, responsive layout and reduced-motion checks remain required.

### Final refinement evidence

The owner accepted all three refinements and authorized release. The following table records the implementation-side Chrome checks.

| Check | Finding and adjustment | Evidence from Chrome |
|---|---|---|
| Q01 · Laptop controls | Reopening the table finding at 1280×800 left about 16 CSS pixels of the action row below the scroll boundary. After a decision, reveal the selected row, or its heading if the row exceeds the viewport. Leave a focus inset and keep a focused action visible during resizing. | Q01-laptop-keyboard and Q01-compact-keyboard. At 1280×800 and after resizing to 1024×768 all three actions fit above the approval footer. Tab, Shift+Tab, Enter, Escape and focus restoration were checked. |
| Q02 · Dismissal history | A saved reason previously looked like a current decision after reopening. Only a dismissed finding displays “Dismissal reason”. Open, resolved and reinspection states use “Previous dismissal reason” when a note exists. No record or decision rules changed. | Q02-current-dismissal and Q02-reopened. Checked reopening, resolution, editing, reinspection and a fresh dismissal with a replacement note. |
| Q03 · Narrow clear dialog | The existing dialog scrolls vertically at 320×640. The only layout correction keeps two-digit counts together. | Q03-clear-top and Q03-clear-bottom. Reverse tabbing from Cancel reveals Close, heading and consequences. Forward tabbing reaches export, acknowledgment, text input and Cancel. The phrase alone leaves the button disabled. With both guards satisfied the final action receives focus. Escape preserves the stored workspace and returns focus. |

Run `node tests/browser.cjs acceptance-gallery` against the existing preview. The suite seeds a disposable profile and never confirms clearing. During development, the initial compact resize check exposed a second loss of visibility after the height changed. The focused control now scrolls into view. One initial test incorrectly expected a disabled button to receive pointer hits. The corrected check verifies the disabled geometry and checks hit testing with the action enabled.

Final Chrome-first rerun on macOS 27.2 with Chrome 159.0.8154.113 passed 69 of 69 deterministic tests and all 12 original browser suites listed below. The seven additional suite names were `consolidation`, `consolidation-gallery`, `accessibility`, `responsive`, `performance`, `zoom` and `acceptance-gallery`. All passed, including native zoom at 125%, 150% and 200%. The startup checks passed with zero, one and two dropped requests. The backup run downloaded 49,741 bytes and verified equality after replacement. During implementation the two regression groups used independent disposable profiles. The release verification below ran serially. Review, verification and review-gallery ran again after the resize adjustment. No unexpected external requests were observed in monitored scenarios. No new browser, provider, storage mechanism or dependency was added.

The final evidence package preserves all 55 original PNGs byte for byte and adds six reviewed captures. The original 39-inspector and tablet return shots predate these changes. Refer to the Q-series for the revised states. The earlier Safari and Firefox slots remain deferred. No replacement browser images were substituted.

## Compatibility and verification

Environment recorded on macOS 27.2 (26B123). Google Chrome 159.0.8154.113 ran headlessly through the existing Node CDP pipe with a new disposable user-data directory per run. The Chrome-first policy above supersedes the earlier cross-browser acceptance condition.

| Workflow | Chrome | Safari 27.2 (22625.2.8.11.9) | Firefox | Edge |
|---|---|---|---|---|
| Startup, workspace navigation and persistence | Passed | Deferred | Deferred | V0.9.0, untested |
| Import, sequential conversion, cancellation and retry | Passed with samples and synthetic inputs | Deferred | Deferred | V0.9.0, untested |
| Editor geometry, CJK, wrap, preview, fit and layouts | Passed | Deferred | Deferred | V0.9.0, untested |
| Findings, manual decisions, approval and invalidation | Passed | Deferred | Deferred | V0.9.0, untested |
| Draft gate, destinations, conflict paths, retry and history | Passed | Deferred | Deferred | V0.9.0, untested |
| Search, chips, progressive selection, lifecycle and inspection | Passed | Deferred | Deferred | V0.9.0, untested |
| Preferences, download, replacement, rejected write and clearing | Passed | Deferred | Deferred | V0.9.0, untested |
| Keyboard, dialogs, focus and adaptive layouts | Representative checks passed | Deferred | Deferred | V0.9.0, untested |

Safari WebDriver refused a session because remote automation was disabled. Firefox was not installed. No surrogate browser was counted. No system settings, installed browser profiles, dependencies or preview configuration changed. Chrome used actual browser downloads, CDP file input selection, synthetic files and drag events, scripted clicks, CDP key and pointer events, plus touch emulation. Clipboard payload tests used a substitute. Native picker operation, real touch hardware, system clipboard integration and native PDF viewer controls were outside this evidence. CDP Network monitoring on delivery, library, settings, backup and new workflow tests observed no unexpected page requests. This check covers attached page targets and excludes browser infrastructure traffic.

### Test reproduction

Use the existing preview on `http://127.0.0.1:8000/` and run `node --test tests/*.test.cjs`. All 59 prior tests and 10 in `consolidation.test.cjs` passed. Run `node tests/browser.cjs NAME` for each suite.

- Existing suites passed individually in the serial regression sequence and targeted reruns. The names are `review`, `interaction`, `verification`, `gallery`, `review-gallery`, `delivery`, `delivery-gallery`, `library`, `library-gallery`, `settings`, `backup` and `settings-gallery`.
- New `consolidation`, `consolidation-gallery`, `accessibility`, `responsive` and `performance` passed. Run `zoom` with an additional argument of `1.25`, `1.5` or `2`. These checks set only an isolated Chrome profile's initial zoom and verify actual DPR, CSS width and visual viewport scale. A separate disposable startup check passed normal order, one dropped settings script followed by successful retry, and repeated failure with visible reload guidance.
- Backup downloaded 49,741 bytes in the recorded run. Restored durable data matched the exported fixture with 17 working records, 11 remote copies, 12 attempts and one tombstone. Invalid inputs, quota rejection, concurrent and stale guards, source reselection, unrelated storage, cancellation and empty reload passed.
- During iteration the unique-name tooltip regressed. It now prefers the existing filename title and adds duplicate context only when needed. The new documentation link added a keyboard stop. The backup suite now asserts it before checking Reset preferences. The restore selector test checks all nine comparison rows and About checks the pending version. The 500-record fixture moved intact to `dense.cjs`. The consolidation fixture was corrected to use an existing conflict folder, reload after quota injection, use a valid workspace for export, wait out transient toasts and use a still-mapped heading for tablet jumps. The corrected Recall table has an unavailable original anchor. The first 320 px pass found 10 px of overflow and inspection found compressed lifecycle controls. Narrow layouts now constrain the grid, wrap controls, protect scope height and put row actions on a separate line. All affected checks passed on rerun.

### Accessibility and viewport evidence

Primary captures 01–46 are Chrome at DPR 1. Desktop 1920×1080 and 1440×900, laptop 1280×800 and 1024×768, tablet 768×1024 and landscape 1024×768 were checked. A separate touch-emulated tap opened Documents. Smartphone checks at 390×844, 375×812 and 320×640 cover basic navigation, review bounds and guarded clearing. Vertical scrolling, shortened labels and a scrollable operation bar may be required. A full smartphone editor redesign is deferred. Native zoom checks at 125%, 150% and 200% yielded CSS viewports 1536×794, 1280×662 and 960×496. The 1920×993 PNGs include fractional DPR rounding. Review and library bounds passed. Both management dialogs remained reachable.

The Chrome accessibility tree exposed the restore dialog name and description and disabled confirmation. Keyboard checks exercised entry, expanded details, mixed selection, tabs, focus restoration, native disabled actions, file errors and Escape. Status and alert regions were inspected without measuring speech. Reduced motion was emulated. Against the panel, token contrast samples were 15.98 for primary text, 10.44 for secondary, 6.35 for muted, 8.03 for accent, 11.35 for warning, 10.18 for green and 9.82 for cyan, all relative to 1. These spot checks do not establish accessibility conformance.

The original external gallery contains 46 primary Chrome PNGs and nine additional phone and zoom checks with an HTML gallery, Markdown inspection log and hashes. PNG dimensions, CRCs, decoded nonblank pixels and archive contents were checked. Safari 47–49 and Firefox 50–52 remain absent. No scores or cross-browser passes are inferred.

### Outstanding compatibility checks

Use disposable browser workspaces for Edge in V0.9.0 and for Safari and Firefox at pre-production readiness. For each actual browser record OS, version, viewport, pass or failure and observed differences per table row. Use 1280×800 where possible. Capture review, a highlighted Markdown search and validated restore counts in each browser. Test real file selection, drag-and-drop, object URLs, native PDF behavior, Unicode wrapping, downloads and local restore. Compare the exported and restored records and verify empty reload only in the disposable profile.

VoiceOver 10 was unavailable for observed speech testing. For each step record spoken names, roles, current and disabled state, focus movement, errors and announcements. Check Escape and focus return before accepting any modal.

1. Change a Settings preference and confirm saved or failure feedback.
2. Search Documents, select a subset, then select every filtered match.
3. Open a demo finding and inspect available actions and anchor status.
4. Resolve with confirmation or dismiss with a reason.
5. Check blocked approval, then explicitly approve an eligible revision.
6. Trigger a conflict and read the proposed Keep both path and replacement consequence.
7. Select a backup, inspect both count columns and the replacement warning.
8. Inspect the clear acknowledgment, exact text requirement and disabled action, then cancel.

## Comparative performance

Same Chrome version, preview, 1920×1080 and synthetic fixture for both runs. Two warm-up cycles then nine measured cycles in one disposable profile per revision. Each cycle resets scope and measures the first 60 rendered rows. The fixture includes PDF, presentation and image metadata, five collections, seven tags, 390 active, 55 archived and 55 trashed records with short Markdown and varied review and delivery states. Timings use `performance.now()` around synchronous interactions and force layout with `offsetHeight`. They exclude painting, navigation startup and network. Values are median milliseconds with observed min–max.

| Operation | Released V0.7.0 | V0.8.0 |
|---|---|---|
| Initial table render | 11.9 (11.5–17.9) | 12.6 (11.2–21.5) |
| Filename search | 5.4 (5.1–9.8) | 5.6 (4.9–6.4) |
| Markdown search | 10.4 (9.5–17.8) | 11.9 (10.8–15.9) |
| Combined filters | 2.0 (1.7–2.9) | 2.1 (1.8–4.0) |
| Name sort | 12.6 (12.1–19.3) | 12.4 (11.9–15.9) |
| All active matches | 2.3 (2.2–2.5) | 2.4 (2.3–2.7) |
| Inspector | 3.7 (3.5–3.9) | 3.9 (3.6–4.1) |
| Excerpt strings and ID lookup | Absent | 0.3 (0.2–0.4) |

Markdown search added 1.5 ms at the median. A second V0.8 run observed 12.2 ms. The string-only probe excludes DOM insertion and layout and cannot attribute the entire change. Excerpts are built only for rendered body matches, with bounded output. Duplicate recent-name checks are restricted to the eight displayed records. No full index or additional persistence writes were introduced. These are lightweight prototype observations, with overlapping ranges and no production-scale guarantee.

## Preserved limits

The single browser-local key remains `a2md-workspace-v3`. Portable `a2md-workspace-backup` schema 1 remains unchanged, with application metadata 0.8.0. Readable JSON may contain sensitive text and retained historical snapshots. Original bytes are neither persisted nor backed up. Reselection uses advisory metadata. Replacement requires a supported schema and sufficient browser capacity. Export, restore and clear wait for unfinished work to settle. There is no merging, automatic remote backup, cross-tab transaction, guaranteed crash durability, secure erasure or production storage. Conversion, verification and one-way Markdown delivery remain simulated. R04 revision history and comparisons and R05 granular reinspection remain architectural deferrals.

## V0.8.0 release acceptance

### Owner decision

The owner authorized `v0.8.0-ui-prototype` after independent inspection of **61/61** screenshots and rated the experience **9.7/10**. No blocking visual defects were identified. The accepted implementation is `76367298aecd34a64341bbefffcb170f0ca4b45f`. All 55 original screenshots were preserved byte for byte and all six supplementary captures were accepted. Q01 laptop action visibility and keyboard access, Q02 previous dismissal wording and Q03 vertical reachability at 320 CSS pixels were accepted.

The [traceability matrix](ux-consolidation-backlog.md) covers 11 P1, nine P2 and four P3 refinements. D05 was verified and closed. R04 comprehensive revision history and R05 granular reinspection invalidation remain deferred. Browser-local storage, the existing backup schema and simulated conversion, verification and Markdown delivery remain unchanged.

### Release verification

The release run used disposable headless Chrome 159.0.8154.113 profiles on macOS 27.2. All 69 deterministic tests and all 19 browser suites passed serial release verification. The twelve original suites and seven additional suites are listed above. Native zoom passed at 125%, 150% and 200%. The separate startup check covered normal dependency order, one dropped request and persistent failure. JavaScript syntax and Git whitespace checks passed. The only application change after acceptance removed the pending-approval suffix from About. Its release assertion checks the exact version label.

The accepted `a2md-v0.8.0-acceptance.zip` has SHA-256 `9a8ebba787a81cff6fa88c986eb98dab60f00ba164b4b6728f78095c5f912fb0`. All 63 manifest entries matched. The separately indexed release gallery retains the same 61 PNGs. Both archives remain outside Git.

### Representative screenshots

- [Laptop finding actions and keyboard focus](v0.8.0/Q01-laptop-keyboard.png)
- [Keep both path preview](v0.8.0/12-keep.png)
- [Highlighted local Markdown search](v0.8.0/18-excerpt.png)
- [Restore count comparison](v0.8.0/25-comparison.png)
- [Tablet finding context](v0.8.0/44-context.png)

### Next approved milestone

**V0.9.0 — Microsoft Edge Compatibility and Quality Assurance** will use the actual Microsoft Edge installation on the owner's MacBook Air to check the accepted V0.8.0 prototype. Preserve the visual design system and existing workflows. No new feature development or redesign is planned. Edge is untested in this release. Safari, Firefox and actual VoiceOver interaction checks remain deferred to pre-production readiness.
