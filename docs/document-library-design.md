# V0.6.0 · Document library and lifecycle

**Implementation complete, pending owner visual and interaction acceptance.** V0.5.0 remains the released baseline. This milestone extends the buildless, browser-local prototype.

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

The implementation gallery covers 28 desktop, three laptop and three tablet views using synthetic data. Implementation-side checks include PNG integrity and dimensions, viewport overflow and visual inspection. Owner acceptance remains pending.

All nine final Chrome suites passed. The seven earlier suites covered review, interaction, verification, delivery and the three existing galleries. The two new suites exercised library interactions and captured the library gallery. Network monitoring in the delivery and library suites detected no unexpected external requests.
