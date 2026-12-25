# Workspace settings and application management · V0.7.0

Released as `v0.7.0-ui-prototype` following the [V0.6.0 library baseline](document-library-design.md#v060-release-acceptance). See [release acceptance](#v070-release-acceptance). This build adds no backend, provider integration or authentication.

## Settings workspace

Open Settings at the foot of the application sidebar. Back returns to the previous workspace. The category rail and content scroll independently. Laptop navigation uses the existing sidebar breakpoint at 1439 CSS pixels. At 900 pixels and below, a labeled category selector replaces the rail. Dialogs use the existing modal, keyboard focus containment, Escape and focus return. Appearance stays dark and motion follows the system preference.

| Category | Behavior |
| --- | --- |
| General | Start in the last review workspace, Documents or New document. Choose balanced or compact list density and automatic, expanded or collapsed navigation by viewport class. Reset preferences after confirmation. |
| Workspace & Editor | Initialize Source, Split, Markdown, Edit + preview or 3 panes. Choose Fit page, Fit width or Actual size, thumbnails and soft wrap. Native PDF controls remain browser-managed. |
| Conversion | Describe the fixed sequential, navigable, adaptive simulation with minimal configuration. |
| Review & Verification | Choose closed, open or remember for the inspector. Explicit demo mappings, manual finding decisions, reinspection, revision approval and individual batch review remain mandatory where applicable. |
| Delivery | Select a mock namespace and folder or create a validated folder. Show the fixed delivery rules. |
| Storage & Backup | Inspect local data, export, validate a replacement, reset preferences or clear the workspace. |
| Prototype Tools | Add samples and prepare one-shot scenarios through the existing workflows. |
| About | Show version, UI prototype status, supported capabilities, repository link and simulation boundaries. |

## Preferences and migration

The existing `a2md-workspace-v3` JSON record owns `docs`, `runs`, `library`, `delivery` and `prefs`. On V0.6.0 upgrade, keep the records and identities, normalize known preferences and fill missing defaults. Preserve the selected destination by ID or legacy name, derive the label from that ID and reconcile a valid older path with its namespace. Preserve sidebar choices by viewport. The two older fallback keys `a2md-demo-docs` and `a2md-demo-prefs` are retired only after the consolidated record is present. A valid empty document list stays empty. Repeated initialization compares serialized data before writing. A read failure blocks ordinary saves. This migration assumes a structurally valid supported workspace and does not repair arbitrary damaged browser data.

Defaults preserve the balanced interface, automatic sidebar, split review, Fit page, visible thumbnails, soft wrap and initially closed inspector. Last workspace uses the remembered usable document, then the first active document, then import. Interrupted conversions take precedence for recovery. Startup never starts processing.

An explicit interaction takes precedence over a document’s remembered view in this tab, which takes precedence over defaults for a new context. Existing views keep their mode, proportions, page, zoom, fit, wrapping and inspector choices. Remember uses the last explicit inspector toggle for a new context. No presentation action edits Markdown or changes a decision. Reset preferences restores defaults including navigation and delivery choices, leaving domain records and folders intact.

Valid selections save immediately. A new folder is validated on Create and select. Empty, relative traversal and reserved-character inputs do not replace the last valid setting. Failed writes show temporary in-memory status. No global Save action is needed.

The three namespaces remain `workspace` (Demo cloud workspace), `research` (Research vault) and `personal` (Personal archive). Paths compare case-insensitively after NFC normalization and keep display spelling. Ordinary confirmed delivery remembers the chosen path. Changing defaults affects future preparation only. The draft warning, sequential processing, explicit collision decisions, manual resynchronization, immutable Markdown snapshots and global and document histories remain in force. Simulated copies are stored in this browser.

## Data and portable backups

Storage shows lifecycle totals, collection and tag counts, delivered files, one snapshot per delivery job, conversion runs and individual delivery attempts. Retries add attempts without duplicating the job snapshot. The estimate counts UTF-8 bytes of the serialized workspace once using TextEncoder. It excludes the transport wrapper. Physical disk allocation and browser quota vary.

Export prepares a readable, unencrypted `a2md-workspace-backup-YYYY-MM-DD.json` download using the runtime UTC date. The app can report preparation only. Store it privately because Markdown and historical records can be sensitive.

| Field | Schema 1 |
| --- | --- |
| format | `a2md-workspace-backup` |
| schemaVersion | Integer 1, versioned independently from the app |
| applicationVersion | `0.7.0` for this implementation |
| exportedAt | ISO 8601 UTC timestamp |
| workspace | Detached durable envelope including preferences exactly once |

Coverage includes active, archived and trashed documents, previous lifecycle, current Markdown and source metadata, stable identities, revisions, findings, decisions, approvals, collection and tag relationships, conversion sessions, job snapshots, attempts, simulated files, destination folders and deletion identities. Historical attempts may retain content after local deletion. The file excludes binary originals, object URLs, runtime handles, callbacks, armed failure controls, draft selections, dialogs, cookies and unrelated origin storage. No automatic or cloud backup exists.

## Replacement and safety

1. A shared guard counts queued and processing conversion items and queued, synchronizing or conflict-pending deliveries. Export, restore and clear explain the block and link to the operation. Finish or cancel it explicitly. Settled and interrupted records are eligible.
2. Choose a local JSON file. The input limit is 32 MiB, independent of browser capacity. Only the documented schema is supported. Raw storage dumps cannot be imported. Validation checks required fields, allowed types and states, identity uniqueness, lifecycle, library associations, approval revisions, fixture definitions, destination namespaces, snapshot signatures, delivered contents and attempt relationships. Historical links may use deletion identities. Document text is data, never executable input. Validation checks internal consistency and does not authenticate a file.
3. Preview the filename, versions, export date and counts. A new selection invalidates previous validation. Incoming unfinished records recover as interrupted. Source bytes remain absent and reselection uses advisory metadata only.
4. Review replacement, optionally export the current workspace, then acknowledge the loss of records absent from the backup. Cancel or Escape preserves existing state. There is no merge. Clear also requires exact `CLEAR WORKSPACE` text, acknowledgment and a separate destructive action. Clear includes histories, snapshots, simulated files and preferences. It is not secure erasure.
5. Recheck the live guard, dialog identity and workspace change counter. Validate and serialize the complete detached candidate before one synchronous localStorage.setItem on the owned key. Clear writes a valid empty envelope. Never clear origin storage first. Validation, serialization or rejected writes leave prior working and persisted data in place. After success, block outgoing saves and reload to discard transient references and timers. No cross-tab lock, crash-proof disk durability, historical rollback or multi-key transaction is provided.

## Prototype Tools

Ordinary import retains Try a sample. Prototype Tools appends the sample, the three-discrepancy verification demo or a single failing sample without overwriting documents. Remove the failing item to cancel. Delivery failure applies to the last selected file of that dialog only. Disarm it, cancel preparation or reload to remove it. Terminal cancellation consumes the flag. Retry follows the existing scheduler. The conflict scenario prepares a matching existing path or offers a first copy before repeating. Keep both, Replace and Skip use the original conflict flow. No real external transfer occurs.

## Reproducible verification

Run `node --test tests/*.test.cjs`. With the existing preview on loopback port 8000, run `node tests/browser.cjs settings`, then `backup` and `settings-gallery` with the same command prefix. Each launches an isolated headless Chrome profile. Existing verification, gallery, review-gallery, library and delivery tests use the new demo entry points. Their underlying workflows remain unchanged.

- Test a V0.6.0 preference shape, navigate all categories, change defaults, revisit an existing document, reload, inspect a fresh context, reset preferences and compare domain records.
- Convert a demo and a synthetic PDF. Separately download the populated fixture, validate the file, clear the test workspace, reload and restore. Compare every serialized domain record including 17 documents, 11 copies, 12 attempts and a deleted identity. Test source reselection, malformed input, stale confirmations, quota rejection and preservation of unrelated storage.
- Exercise conversion, queued upload and conflict guards. Check that closing or disarming a simulation cannot affect an ordinary delivery. Inspect the 28 desktop, four laptop and four tablet captures.
- Chrome downloads a real JSON file. CDP selects local backup files. Synthetic File and DataTransfer inputs exercise source acquisition. Quota errors and some scheduler timing are controlled in the test profile. Network monitoring covers page requests in settings, backup, delivery and library suites.

Safari, Firefox, screen readers, native file chooser behavior and OS download prompts remain unverified. Browser storage capacity and full-file memory use limit scale. Production storage, original-file persistence, multi-device and cross-tab coordination, incremental backups, real extraction, verification and cloud services remain deferred. Prior [library](document-library-design.md), [delivery](cloud-synchronization-design.md) and [review](review-verification-design.md) acceptance records and deferred work still apply.

## V0.7.0 release acceptance

### Owner decision

The owner independently inspected all 36 original screenshots of implementation `e19b606d7995287bc8ce09d3c9ef7d2ab6d07412` and rated the experience **9.5/10**. The review covered 28 desktop, four laptop and four tablet views. The owner accepted 33 unchanged and authorized release after correcting the availability of management actions in 18 (conversion), 19 (synchronization) and 20 (filename conflict).

The approved design keeps preferences browser-local, uses one settings workspace with eight categories, preserves fixed workflow policies, and centralizes specialized simulations in Prototype Tools. Backup includes the full durable workspace and historical snapshots. Restore requires validated full replacement. Clearing is a separate guarded decision.

### Refinement and evidence

The same eligibility result now drives the warning, counts and native disabled state of **Export workspace**, **Restore workspace** and **Clear workspace**. Unfinished work in either scheduler keeps all three unavailable. The warning links to active runs. Reset preferences stays available. The controls recover in place when the last job settles. Snapshot and commitment checks remain independent of the buttons. About identifies a2md V0.7.0 as a UI prototype.

The external release gallery preserves all 36 original PNGs byte for byte. Release-side inspection covers supplementary captures 37–39 (corrected guards), 40 (automatic recovery) and 41 (About). The owner’s original rating and inspection count apply to the original evidence only.

[General](v0.7.0/01-general.png) · [Workspace & Editor](v0.7.0/02-editor.png) · [Storage & Backup](v0.7.0/08-storage.png) · [Corrected conversion guard](v0.7.0/37-conversion-guard.png) · [Clear confirmation](v0.7.0/23-clear.png)

### Release verification

The implementation baseline reported 58 deterministic tests and 12 headless Chrome suites. The final release run used disposable browser profiles against the loopback preview. These are engineering checks, separate from owner inspection.

| Check | Final result |
| --- | --- |
| Node domain tests | 59 passed, including the original 58 and an additional test of concurrent job guards before serialization and replacement |
| Headless Chrome | 12 passed — review, interaction, verification, gallery, review-gallery, delivery, delivery-gallery, library, library-gallery, settings, backup and settings-gallery |
| Guard interaction | Native disabled controls rejected activation. Keyboard navigation to active work, automatic reactivation, simultaneous jobs, stale restore and clear confirmations and direct export invocation were checked. |
| Startup | Ordered loading succeeded normally, one dropped script request recovered, and two failures stopped loading with visible reload guidance. |
| Backup and recovery | A real Chrome JSON download restored all durable records with deep equality, including 17 documents across all lifecycle states, approvals, findings, collections, tags, preferences, conversion history, 11 simulated copies, 12 attempts and one deletion identity. |
| Rejection and clearing | Invalid JSON, unsupported schema and broken references were rejected. Simulated quota rejection preserved prior memory and storage. Cancel, Escape, exact typed confirmation, acknowledgment, empty reload and preservation of unrelated origin storage were exercised. |
| Regression boundaries | Preference migration, advisory source reselection, reduced motion and responsive layout passed. Monitored page traffic in Settings, backup, delivery and library suites showed no unexpected external requests. JavaScript syntax and Git whitespace checks passed. |

The first release backup run stopped at the new Enter navigation assertion. The CDP helper sent the key code without the carriage-return text used by the existing verification harness. After aligning the helper, the backup, settings and settings-gallery suites passed. The application’s keyboard handlers did not change.

Schema 1 accepts files up to 32 MiB. The backup is readable and may contain sensitive historical Markdown. Original file bytes are excluded. No automatic remote backup exists. Restore replaces records in `a2md-workspace-v3` without merging. The single-key write protects against rejected writes within this architecture. It provides neither cross-tab transactions nor guaranteed crash-proof durability. Clearing is not secure erasure. Browser capacity limits apply. Production storage remains deferred. Conversion, verification and delivery are simulated. Native OS interactions, assistive speech, Firefox and Safari remain unverified.

### Deferred improvements

1. Show current and incoming workspace counts together in the restore preview.
2. Give destructive replacement stronger warning emphasis.
3. Show export preparation time and estimated backup size.
4. Place the supported backup size limit beside the file selector.
5. Provide a persistent accessible link to backup-format documentation and storage limits.
6. Replace the radio-like appearance indicator with a read-only Dark theme label.
7. Place automatic-save feedback closer to the edited preference.

These items are non-blocking. Earlier deferred decisions remain in the [V0.4.0](review-verification-design.md#v040-release-acceptance), [V0.5.0](cloud-synchronization-design.md#v050-release-acceptance) and [V0.6.0](document-library-design.md#v060-release-acceptance) records.
