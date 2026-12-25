# a2md · V0.2.0 UI design

## Goal and scope

Design a modern, high-tech SPA for importing PDF/PPT/images, converting them to Markdown, reviewing and editing the result, and uploading the Markdown to cloud storage. This phase is strictly frontend visual and interaction design. All conversion and cloud sync behavior is simulated.

## Confirmed direction

- Hybrid precision minimalist and developer-workspace aesthetic.
- Dark theme, graphite surfaces, selective indigo and cyan accents.
- Persistent, desktop-first multi-pane workspace with balanced information density.
- Visual identity: lowercase **a2md**, highlighted numeral 2; a provisional folded page and arrow identify the header and favicon.

## Design tokens

| Token | Value |
| --- | --- |
| Canvas | #0C0E14 |
| Sidebar | #11141C |
| Panel | #151820 |
| Elevated | #1C202C |
| Border | #2B303C |
| Primary action | #686AE8 |
| Focus / active | #A5A7FA |
| Intelligent processing | #22D3EE |
| Success | #4ADE80 |
| Warning | #F6C875 |
| Primary text | #F1F3F8 |
| Secondary text | #BFC7D6 |
| Muted metadata | #929BAD |

CSS custom properties in `web/style.css` define the palette. Filled primary buttons darken the indigo slightly for white text contrast. Cyan highlights processing.

Preferred typography: Inter for UI, JetBrains Mono for the editor, system and CJK fallback fonts. Use a 4px spacing grid, compact controls, 6–12px radii, restrained lighting, clear focus states and reduced-motion support. The prototype uses font stacks rather than fetching external fonts.

## Shell and layout

The 48 px header contains the brand, navigation toggle, workspace settings and a compact Prototype mode disclosure. Hover, focus or activate the disclosure to read what stays local. The 228 px sidebar collapses to 56 px. Each recent file has a full accessible name and a tooltip. The status bar occupies 26 px.

The document title and actions use a 64 px row followed by a 36 px layout toolbar. Desktop panels have 16 px outer spacing, 8 px corners, 40 px headers and 32 px footers. Drag the 10 px separators or focus one and use Left/Right to adjust the proportions. Pane contents scroll independently.

The owner [accepted the V0.4.0 hybrid review experience](review-verification-design.md#v040-release-acceptance). The [review and verification design](review-verification-design.md) extends the approved shell with a review status, Mark reviewed and an optional Verify inspector. The inspector docks on wide displays and overlays three-pane and constrained layouts. Navigation defaults to collapsed on laptops. At 900 CSS pixels and below, Source, Markdown and Preview switch the active panel without replacing the preferred desktop layout.

## Workflow

The owner approved the [V0.3.0 hybrid import and conversion experience](import-conversion-design.md#v030-release-acceptance) for release. It builds on the V0.2.0 shell and review workspace documented here.

### Import

- Drag/drop, file selection, and image paste; supported file types are PDF, PPT/PPTX and images.
- Show queue cards with name, type and size; remove individual files.
- Provide clear validation feedback and an explicit conversion action.

### Conversion

- Document scan animation with cyan accents and simulated progress.
- Stages: reading source, layout analysis, content extraction, Markdown generation.
- Allow individual cancellation and retry while retaining successful results.
- Production UI should never show arbitrary progress percentages; use indeterminate progress where measurement is unavailable.

### Review

- Default source + Markdown split with resizable panels.
- Sample pages have thumbnails, previous/next controls and a visible mock label. Imported presentations use a mock page.
- The Markdown editor starts with soft wrapping enabled. The Word wrap toggle exposes its pressed state. Copy and export use the original Markdown string.
- Rendered preview supports basic headings, emphasis, lists and tables.
- View modes: source only, split, Markdown, editor + preview, three panes.
- Keep source immutable when editing output. Only the verification demo has explicit source and Markdown links. Scrolling remains independent.

### Editor geometry

The native textarea owns selection, input, caret and scrolling. An aria-hidden syntax layer uses one block per logical line, including empty lines. It shares the textarea’s 13.5 px monospace font, 22 px line height, tab stops, padding, wrapping and client width. Highlighting changes color only. The gutter measures each block after input, wrap changes and ResizeObserver notifications. Scrolling translates the syntax layer in both axes and the gutter vertically. Focus highlights the current logical line unless text is selected.

### Viewer geometry

Fit page uses the smaller ratio of available width and height to intrinsic page dimensions. Fit width uses the width ratio alone. Actual size means one CSS pixel per source pixel for images and the original CSS dimensions for mock pages. A separate wrapper reserves the scaled scroll area. The panel observer recalculates fit after sidebar, divider and viewport changes. Manual zoom keeps its own scale.

Local images use their decoded dimensions. Local PDFs open inside the browser PDF viewer, which owns page navigation and zoom. The app does not infer page counts for imports. File object URLs expire on reload, after which the saved demo uses a labeled mock preview. No extraction occurs.

### UX consolidation and quality refinement

The owner [accepted V0.8.0](ux-consolidation-design.md#v080-release-acceptance) with 61/61 screenshots and a 9.7/10 assessment. The [backlog matrix](ux-consolidation-backlog.md) links earlier decisions to current evidence. Review counts and continuation, copy-specific delivery detail, highlighted search, selection scope and restore comparisons reuse the existing workspace and policy models. Adaptive controls include tablet finding return, clearer organization, labeled states, keyboard focus and nearby save feedback. The [Chrome-first acceptance policy and Q01–Q03 checks](ux-consolidation-design.md#chrome-first-acceptance-policy) retain the accessibility and responsive requirements. V0.8.0 established the frontend implementation baseline for V0.9.0 compatibility testing.

### Workspace settings and application management

The [V0.7.0 release](settings-application-management-design.md#v070-release-acceptance) follows owner inspection of 36 screenshots (9.5/10). The owner accepted 33 unchanged. In views 18–20 the warning and native disabled state now agree. Export, restore and clear become available when both queues settle. Active-run links and preference reset remain available. Settings uses a compact category rail, a scrollable form and a tablet category selector. Valid preferences save locally. Prototype Tools holds the specialized demonstrations. Storage & Backup separates routine export from validated full replacement and guarded clearing. See the [management design and test guide](settings-application-management-design.md).

### Document library

The owner [accepted the V0.6.0 library](document-library-design.md#v060-release-acceptance) across desktop, laptop and tablet layouts (34/34 screenshots, 9.5/10). Documents uses compact rows with a separate selection toolbar and a contextual metadata inspector. On smaller displays the inspector overlays the table and tablet rows stack. Archive and Trash preserve the working record. Permanent deletion removes the local document while retaining historical attempts and simulated copies.

### Cloud synchronization

The owner [accepted the V0.5.0 synchronization workflow](cloud-synchronization-design.md#v050-release-acceptance). The [delivery design](cloud-synchronization-design.md) extends the existing review toolbar and batch results with shared preparation, explicit draft consent, a sequential queue and conflict decisions.

- Quick sync keeps the current review workspace open. Select its header activity indicator to see progress or results. Batch confirmation opens the delivery queue. Conversion remains independently accessible.
- Preserve the editor during progress. Editing never triggers an upload.
- Inspect read-only Markdown copies in Cloud files. Use the delivery status for document history and History for all attempts.
- Use compact responsive rows, existing dialogs and text labels alongside status colors. All destinations are simulated locally.

## Motion and interaction

Hover uses 120 ms, press 80 ms, sidebar width 200 ms, view changes 180 ms and confirmation toasts 250 ms. Dragging has no transition. Reduced motion disables CSS animations and transitions while simulated operations continue.

## Review checklist

1. Load a clean browser profile at 1920×1080. Check the full mock page, wrapped paragraphs and line numbers. Compare expanded and collapsed navigation, three panes and the Preview tab.
2. Repeat split review at 1280×800 and switch active panels at 768×1024. Check page fitting, independent scrolling and access to the last line.
3. Edit long lines, blank lines, tabs and CJK text. Toggle wrap, drag a separator, use arrow keys and resize the window. Check selection, gutter positions, copy, download and rendered output.
4. Select a sample, cancel conversion and verify retry is available. Import local files, complete the simulation, sync, check history and cloud files, then reload.
5. Tab through controls and check focus rings, filename hints, modal Escape and reduced motion.

Markdown rendering supports a limited subset. Visual verification targets Chrome. PDF controls and rendering depend on the browser. The prototype does not provide real conversion, authentication, uploads or permanent source storage.

## V0.2.0 visual acceptance

The project owner reviewed all ten screenshots and approved implementation `4ffd6e2f654eb87909ba01bbac6716cdb045d975` as the visual design baseline. The owner's subjective rating was **8.5/10**, up from **7.3/10** for V0.1.0.

| Review area | Decision |
| --- | --- |
| Default split, collapsed sidebar, three panes and rendered Markdown | Accepted |
| Import, conversion visualization and cloud synchronization dialog | Accepted |
| Laptop (1280×800) and tablet (768×1024) layouts | Acceptable. Further responsive refinements are deferred and do not block this milestone. |

Chrome functional regression checks passed. The copy check verified the Markdown payload using a clipboard substitute. Safari and Firefox remain unverified. This approval covers the frontend prototype only. Document conversion and cloud synchronization remain simulated.

## V0.9.0 · Release acceptance

The [macOS Edge and Chrome comparison](edge-compatibility-design.md) retains all 18 released frontend assets. The test harness uses matched native content sizes for zoom and an explicit filename sort for the phone comparison. No design or domain change was required. V0.9.0 is the final compatibility release of the frontend-only UI prototype phase. About retains V0.8.0, the unchanged frontend implementation version.

The owner accepted all 25 matched pairs at 9.7/10. Separately, the release run passed 69 deterministic tests, all 19 suites in each primary macOS browser and two additional backup transfers. The [acceptance record](edge-compatibility-design.md#v090-release-acceptance) includes the comparison results, QA-01 and QA-02, native zoom, evidence and support boundaries. Windows Chrome and Edge remain pending, with Safari, Firefox and VoiceOver deferred.
