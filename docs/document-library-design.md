# V0.6.0 · Document library and lifecycle

**Released UI prototype · `v0.6.0-ui-prototype`.** See the [release acceptance record](#v060-release-acceptance). This milestone extends the buildless, browser-local prototype.

## Where work lives

- **Workspace** retains acquisition, sequential conversion and review. The conversion scheduler creates an editable record only on success.
- **Documents** organizes those records. The active view excludes archived and trashed documents. Collection shortcuts show active counts and open the corresponding active filter. The collection selector counts the current lifecycle scope.
- **History** retains conversion results and delivery attempts, including operations involving a deleted document.
- **Cloud files** shows independent, read-only Markdown snapshots. All delivery is simulated in this browser.

## Finding and inspecting a document

Open a filename or click a row for details. Use **Open** for the existing review workspace. Checkboxes control bulk selection independently. The Documents return link preserves the in-memory query, filters, sort, selection, row limit and scroll position. Reload starts a fresh view.

The desktop table aligns filenames, collection and tag summary, revision, review, delivery, date and actions. The optional details panel docks at 1440 CSS pixels and above. Smaller layouts overlay it and drop secondary columns. At tablet width rows stack and the inspector scrolls independently. Sidebar preferences remain separate for each viewport class. The action menu, keyboard-accessible buttons, labeled filters, native dialogs, visible focus, Escape and text status labels support keyboard use. The interface inherits reduced-motion styling.

The inspector shows both filenames, source type and size, availability, lifecycle dates, revision, approval, outstanding demo findings and each destination's path, revision and currency. Follow a copy to inspect its delivered text or open synchronization history. Source availability, conversion outcome, review, delivery and lifecycle remain independent. A failed delivery can coexist with a current or older copy.

## Identity and discovery

`web/library.js` operates on the original document IDs. Each document references zero or one flat collection and a deduplicated array of tag IDs. Collection and tag names are trimmed and NFC-normalized. Lowercase comparison enforces uniqueness within each list. Blank names are rejected. Renaming keeps the ID. Deletion removes associations across all scopes and leaves documents intact. Tags can be created while assigning them.

Search combines whitespace-separated terms with AND. Each term can match a different field, including either filename, collection, tags, type, size, review, delivery, source availability and **current** Markdown. A Markdown match label indicates when metadata alone was insufficient. Search never inspects source bytes or delivered text. The lifecycle, collection, review, delivery, type, availability and all selected tags must also match.

Sort by source or output filename, content modification date, creation date or revision. Unknown dates sort last in either direction. Document ID breaks ties. The list renders 60 rows at a time, with more available on demand. **Select all** covers the entire matching set, including rows beyond that limit. Scope and filter changes clear selection. Refreshes drop hidden IDs. Bulk operations work on the selected matching IDs in display order.

## Lifecycle and historical references

| Action | Result |
| --- | --- |
| Archive | Hides the document from active lists and recent navigation. Review and explicit delivery remain available. Restore returns it to Active. |
| Move to Trash | Records the former scope and time. Retains the complete document for restoration. Blocks review, review-next, delivery and retry. Details are read-only. |
| Restore from Trash | Returns the document to Active or Archived according to its previous scope. |
| Delete permanently | Requires Trash and explicit confirmation. Removes the local working record, organization, session preview URL and cached view state. Retains only ID, filenames and deletion time in the library tombstone. |

Organization and reversible lifecycle actions never advance the content revision, withdraw approval or change an existing delivery. Markdown edits still invalidate current approval and can make a remote copy older. An active, queued or conflict-pending delivery or unfinished conversion pointing to a document blocks Trash and permanent deletion. The confirmation shows exclusions, links to the run and identifies the eligible subset before any partial operation. Archiving can proceed during delivery.

Batch review totals use available local documents. Historical conversion outcomes remain unchanged. Missing local records show **Local document deleted**. Trash references explain where to restore. Neither state recreates a working document. Historical attempts and immutable delivery snapshots may still contain Markdown after deletion. **Permanent deletion is not secure erasure.**

## Delivery and persistence

**Sync selected** reuses V0.5.0 preparation, approved-only selection, explicit draft consent, immutable snapshots, sequential processing and conflict decisions. A library run records its origin without assigning a conversion batch ID. Return to Documents retains the library context. Conversion and synchronization continue independently. Deletion disables retry even for previously failed or interrupted jobs.

`a2md-workspace-v3` retains documents, conversion runs, preferences and delivery data. The library section stores collection and tag definitions and deletion identities. Loading initializes missing lifecycle fields to Active, removes unknown associations and duplicates, leaves unknown times null and preserves existing revisions, decisions, history and remote copies. Repeating migration has the same result. Creation and modification times for new conversions start at completion. Only Markdown edits update the content modification time.

A stored empty document array is valid. Samples appear only on first initialization or explicit import. With no active records the workspace offers import. Storage errors surface a persistent warning. In-memory changes may be lost on reload.

Imported bytes and object URLs are never persisted. Missing originals do not prevent Markdown editing, export or delivery. **Reselect original** checks available name, size, modification time and type metadata before attaching a session-only preview. These checks are advisory and cannot prove byte identity. Reattachment neither converts nor changes revision or review. Presentations remain simulated.

## Reproducing acceptance checks

Use the existing IPv4 localhost preview on port 8000. Run `node --test tests/*.test.cjs` for domain checks. Run `node tests/browser.cjs library` for Chrome interactions or `node tests/browser.cjs library-gallery` to also capture the 34 numbered states. Each uses a disposable profile. The harness checks horizontal overflow and rejects unexpected external requests during delivery and library scenarios.

1. Inspect a 500-record synthetic collection. Search for Retrieval, then spectroscopy. Combine filters, sort and select a filtered set exceeding 60 rows. Assign tags, move documents and return from review.
2. Convert a synthetic PDF and a sample. Deliver another document concurrently. Check the Trash guard and archive it during delivery. Restore through Trash back to Archived, then Active.
3. Reload and try mismatched and matching source metadata. Check that the same approved Markdown survives. Prepare library delivery, filter to approved, then acknowledge drafts. Simulate a failure and a filename conflict.
4. Cancel permanent deletion once, confirm it and reload. Inspect retained Cloud files, batch results and both histories. Check that a failed job cannot retry. Delete all remaining documents, reload and explicitly import a sample. Simulate a storage write error.

Existing Chrome suites cover review, interaction, verification, delivery and their galleries. Browser automation uses synthetic files, simulated jobs and controlled clocks. It does not establish native file-picker, screen-reader, Safari or Firefox behavior. Timings measure a lightweight browser fixture with forced layout, excluding paint and human input. They do not predict production performance.

Production storage, durable original files, multi-user and cross-tab coordination, real providers, retention, secure erasure, semantic indexing and revision history remain deferred.

## Implementation verification

The deterministic run passed 27 tests across conversion, review, synchronization and the library. In one headless Chrome run the 500-document fixture took 15.4 ms to render the initial list, 7.1 ms to search, 16.1 ms to sort, 6.2 ms to select all filtered matches and 8.1 ms to open details. The fixture has 390 active, 55 archived and 55 trashed records. These single observations include synchronous layout and vary by run.

During testing, intermittent localhost connection resets could leave a required script missing. The page now requests its scripts in dependency order and retries a failed request once. All 50 cache-cleared Chrome loads then opened the editor with all four stylesheets. In a separate browser fault-injection check, dropping the first request for `documents.js` recovered and dropping both attempts produced a visible reload instruction. No preview server changes were needed.

The implementation gallery covers 28 desktop, three laptop and three tablet views using synthetic data. Implementation-side checks include PNG integrity and dimensions, viewport overflow and visual inspection.

All nine final Chrome suites passed. The seven earlier suites covered review, interaction, verification, delivery and the three existing galleries. The two new suites exercised library interactions and captured the library gallery. Network monitoring in the delivery and library suites detected no unexpected external requests.

## V0.6.0 release acceptance

The owner approved implementation [`1f5a916`](https://github.com/CaptainOO7/a2md/commit/1f5a9162cc72785d7336bf3f046b02dd2073cd89) with a subjective UI/UX assessment of **9.5/10**. The owner independently reviewed and accepted **34/34 screenshots**, covering 28 desktop (1920 × 1080), three laptop (1280 × 800) and three tablet (768 × 1024) views. No blocking visual defects were identified.

The accepted workflow combines a table-first library and adaptive rows, flat collections, multiple tags, local Markdown and metadata search, an optional inspector and bulk organization. Review, lifecycle and delivery remain independent. Library delivery uses the existing draft acknowledgment, immutable Markdown snapshots, sequential queue and explicit conflict decisions.

Archive preserves the working record. Trash requires restoration to the previous scope before editing or delivery. Active operations block destructive actions. Confirmed permanent deletion removes the local working record and retains identifying metadata for history. Simulated remote copies and historical snapshots may retain Markdown. Permanent deletion is not secure erasure.

### Owner-reviewed examples

| Desktop | Tablet |
| --- | --- |
| [Dense library](v0.6.0/02-dense.png) · [Metadata inspector](v0.6.0/14-inspector.png) | [Adaptive rows](v0.6.0/32-tablet.png) |
| [Bulk selection](v0.6.0/17-selection.png) · [Permanent deletion](v0.6.0/23-delete.png) | |

These files are unchanged copies from the accepted archive. Release checks decoded all 34 images, checked dimensions and non-blank content, verified PNG and ZIP integrity and compared each PNG with its archive entry. The full archive stays outside the repository. New regression captures are separate from owner acceptance evidence.

### Release verification

The release run was separate from the owner's visual review. All 27 deterministic tests passed (five conversion, four review, nine synchronization and nine library). All nine headless Chrome suites passed serially on their first run, with no test harness changes. These were `review`, `interaction`, `verification`, `gallery`, `review-gallery`, `delivery`, `delivery-gallery`, `library` and `library-gallery`. JavaScript syntax and Git whitespace checks passed.

The library checks covered filtered selection beyond the first 60 rows, organization without content changes, mixed eligibility, missing originals, approval warnings, conflict handling, retained copies, blocked retries, empty reload and storage errors. Monitored library and delivery scenarios showed no unexpected external requests. An additional isolated Chrome check used a synthetic approved record generated by the V0.5.0 domain code. Migration preserved Markdown, approval, findings, destination, delivered snapshot and history. Archive, Trash, Cancel, Escape and restoration preserved those records.

Normal startup succeeded. Deliberately dropping one script request exercised the single retry. Dropping both attempts produced visible reload guidance. The existing server configuration was unchanged.

The release run's 500 lightweight synthetic documents took 14.4 ms for initial list rendering, 6.9 ms for search, 14.1 ms for sorting, 5.0 ms for filtered selection and 7.7 ms for inspector opening. Like the earlier observations, these headless Chrome measurements include synchronous layout and exclude painting. They provide no production-scale performance guarantee.

### Limits

Browser-local storage has quotas. Imported bytes are session-only and source reselection uses advisory metadata checks. Search covers local metadata and Markdown without extracting binary content. Conversion, verification and cloud delivery are simulated. Production storage and cross-tab coordination remain deferred. These checks did not cover Safari, Firefox, native operating-system file acquisition or screen readers.

### Deferred improvements

1. Rename “All documents” to “Active documents” or clarify that the view excludes Archived and Trash.
2. Show contextual Markdown excerpts with matching text highlighted.
3. Display active-filter chips, especially for selected tags.
4. State whether each trashed document will return to Active or Archived.
5. Distinguish rendered rows from all filtered matches in large selections.
6. Keep the selected document identity visible while the inspector scrolls.
7. Make collections and tags easier to discover in adaptive tablet rows.

These refinements are non-blocking. The [V0.4.0 review](review-verification-design.md#deferred-improvements) and [V0.5.0 delivery](cloud-synchronization-design.md#deferred-improvements) follow-ups remain open.
