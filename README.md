# a2md

A desktop-first, single-page document workspace for transforming PDFs, presentations, and images into editable Markdown, then synchronizing the result to cloud storage.

[Open the public V0.9.0 demo](https://captainoo7.github.io/a2md/) · [GitHub source of truth](https://github.com/CaptainOO7/a2md) · [Gitee read-only mirror](https://gitee.com/captainoo7/a2md)

The unauthenticated demo is pinned to the V0.9.0 release. Use samples rather than confidential documents. Conversion, verification and cloud delivery are simulated. The hosted browser workspace is separate from localhost. See [distribution and privacy](docs/prototype-distribution.md).

## Status

**[V0.9.0 Microsoft Edge Compatibility and Quality Assurance](docs/edge-compatibility-design.md#v090-release-acceptance)** (`v0.9.0-ui-prototype`) is the final release of the frontend-only UI prototype phase. The owner accepted 25/25 matched screenshot pairs at 9.7/10. All 18 frontend files are byte-identical to V0.8.0, so About continues to display the V0.8.0 implementation version.

Primary browsers Chrome and Edge on macOS each passed the full 19-suite prototype matrix and exchanged workspace backups in both directions. Windows verification is pending for both primary deployment targets. Safari and Firefox are secondary and deferred, as is actual VoiceOver interaction. See the [release notes](https://github.com/CaptainOO7/a2md/releases/tag/v0.9.0-ui-prototype) and [matched screenshots](docs/edge-compatibility-design.md#independent-owner-decision).

**V0.8.0 UX Consolidation and Quality Refinement** (`v0.8.0-ui-prototype`) is the preserved frontend implementation baseline. The owner [accepted 61/61 screenshots and rated the design 9.7/10](docs/ux-consolidation-design.md#v080-release-acceptance). The [27-item backlog](docs/ux-consolidation-backlog.md) records 24 implemented refinements, one verified closure and two architectural deferrals. Chrome was the verified target for V0.8.0. Safari, Firefox and VoiceOver interaction checks remain deferred until pre-production readiness.

**V0.7.0 Workspace Settings and Application Management** (`v0.7.0-ui-prototype`) introduced workspace settings and full replacement restore. The owner [reviewed 36 screenshots and rated the design 9.5/10](docs/settings-application-management-design.md#v070-release-acceptance). The three management actions now disable while work is unfinished and recover automatically. Open **Settings** for browser-local preferences, mock destination defaults and Prototype Tools. **Storage & Backup** exports readable JSON containing Markdown and historical delivery snapshots. Restore replaces the entire workspace. Original source files are excluded. Finish or cancel unfinished operations first. See the [settings and backup guide](docs/settings-application-management-design.md).

**V0.6.0 Document Library and Lifecycle Management** (`v0.6.0-ui-prototype`) introduced the document library. The owner [accepted all 34 screenshots](docs/document-library-design.md#v060-release-acceptance) and rated the experience 9.5/10. Open **Documents** to search local Markdown, organize collections and tags, inspect revisions, synchronize a selection or manage Archived and Trash. [Library design and acceptance checks](docs/document-library-design.md).

**V0.5.0 cloud synchronization and knowledge delivery** (`v0.5.0-ui-prototype`) introduced revision-bound simulated Markdown delivery. See the [acceptance record](docs/cloud-synchronization-design.md#v050-release-acceptance).

Choose **Sync to cloud** in review or **Sync selected** in batch results. Approve a revision or explicitly acknowledge draft delivery. Use **Cloud files** to inspect the saved Markdown and **History → Synchronization** to revisit attempts. All delivery stays inside this browser. See the [delivery design and test guide](docs/cloud-synchronization-design.md).

**V0.4.0 UI prototype** (`v0.4.0-ui-prototype`) introduced individual review and revision-bound approval. See the [acceptance record and test guide](docs/review-verification-design.md#v040-release-acceptance).

Choose **Settings → Prototype Tools → Add verification demo → Convert to Markdown**. Open **Verify** to navigate the editable outline or inspect three predefined findings. Select **Missing Recall row** to compare the original table and the Markdown. Correct a discrepancy before confirming resolution, or dismiss it with a reason. Review and approval are individual decisions and never trigger synchronization. Other imports support manual review only.

**V0.3.0 UI prototype** (`v0.3.0-ui-prototype`) is the approved baseline for single-document and batch conversion. See the [acceptance record](docs/import-conversion-design.md#v030-release-acceptance).

Choose **New document** to prepare one or more files. Use **Settings → Prototype Tools → Add failure demo** alongside **Try a sample** to test partial success and retry. See [Import and conversion](docs/import-conversion-design.md) for recovery rules and reproducible tests.

Document conversion and cloud synchronization are simulated. No backend, API keys, actual extraction, or cloud uploads are implemented.

## Run locally

Clone from **one** source. Use GitHub for development and Gitee for clone and pull access.

```sh
git clone https://github.com/CaptainOO7/a2md.git
# Alternatively, git clone https://gitee.com/captainoo7/a2md.git
```

For the exact hosted version in a fresh clone, select the release and serve its static files.

```sh
cd a2md
git switch --detach v0.9.0-ui-prototype
python3 -m http.server 8000 --bind 127.0.0.1 --directory web
```

Open http://127.0.0.1:8000/. No dependencies or build command are required.

## Prototype

- Import or drop PDF, PPT/PPTX, and image files; try a sample.
- Reorder files, convert sequentially, cancel or retry individual files and return to prior sessions in History.
- Review source and Markdown in a resizable workspace; edit, preview, copy, or download Markdown.
- Explore document history and simulated cloud synchronization.
- Browser-local demo state persists across reloads; imported file object URLs do not.

## Repository structure

```text
web/                  Buildless HTML, CSS, and JavaScript SPA
docs/ui-design.md     Agreed design direction and detailed UI specification
```

See [UI design and verification](docs/ui-design.md) for the editor, viewer and responsive layout decisions. Private hosting configuration is deliberately excluded from this public repository.

## Development

Use feature branches and pull requests for UI iterations. Keep backend implementation out of scope until the UI design is approved.
