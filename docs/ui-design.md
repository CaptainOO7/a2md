# a2md · UI/UX design baseline

## Goal and scope

Design a modern, high-tech SPA for importing PDF/PPT/images, converting them to Markdown, reviewing and editing the result, and uploading the Markdown to cloud storage. This phase is strictly frontend visual and interaction design. All conversion and cloud sync behavior is simulated.

## Confirmed direction

- Hybrid precision minimalist and developer-workspace aesthetic.
- Dark theme, graphite surfaces, selective indigo and cyan accents.
- Persistent, desktop-first multi-pane workspace with balanced information density.
- Visual identity: lowercase **a2md**, highlighted numeral 2; transformation is the core concept.

## Design tokens

| Token | Value |
| --- | --- |
| Canvas | #0C0E14 |
| Sidebar | #11141C |
| Panel | #151820 |
| Elevated | #1C202C |
| Border | #2B303C |
| Primary action | #6366F1 |
| Focus / active | #818CF8 |
| Intelligent processing | #22D3EE |
| Success | #22C55E |
| Warning | #F59E0B |
| Error | #EF4444 |

Preferred typography: Inter for UI, JetBrains Mono for the editor, system and CJK fallback fonts. Use a 4px spacing grid, compact controls, 6–12px radii, restrained lighting, clear focus states and reduced-motion support. The prototype uses font stacks rather than fetching external fonts.

## Shell and layout

The header, sidebar, main workspace and status bar persist across states. Target dimensions: header ~52px, sidebar ~224px expanded / 56px collapsed, toolbar ~48px, status bar ~28px; flexible main panels. The prototype may differ slightly as dimensions are refined.

Sidebar provides new document, workspace, conversion history, cloud files, recent documents and settings. The main workspace uses independently scrolling panels. Responsive layouts reduce sidebar width and stack document panes on narrow screens.

## Workflow

### Import

- Drag/drop, file selection, and image paste; supported file types are PDF, PPT/PPTX and images.
- Show queue cards with name, type and size; remove individual files.
- Provide clear validation feedback and an explicit conversion action.

### Conversion

- Document scan animation with cyan accents and simulated progress.
- Stages: reading source, layout analysis, content extraction, Markdown generation.
- Allow cancellation; return to import with queue intact.
- Production UI should never show arbitrary progress percentages; use indeterminate progress where measurement is unavailable.

### Review

- Default source + Markdown split with resizable panels.
- Source preview includes page navigation, thumbnails, zoom and fit. Imported PDF/image preview depends on browser support; PPT and other example views are mocked.
- Markdown editor includes line numbers, basic syntax highlighting, editing, copy, and local download.
- Rendered preview supports basic headings, emphasis, lists and tables.
- View modes: source only, split, Markdown, editor + preview, three panes.
- Keep source immutable when editing output. Contextual source highlighting and synchronized navigation are future design candidates.

### Cloud synchronization

- Explicit toolbar action opens mock destination and folder selection.
- Confirm, simulate upload, then display synced state without navigating away.
- Edits mark the document as unsynced; history and cloud files expose local demo state.
- No credentials, cloud services, or external file transmission.

## Motion and interaction

Use short transitions for hover, press, sidebar collapse and view switching; reserve purposeful scanning animation for processing. Respect reduced-motion preferences. Avoid excessive glow, decorative dashboard metrics, excessive density or full-screen modal workflows.

## Verification and limitations

The imported prototype passed JavaScript syntax validation and six UI rendering smoke checks. Live browser visual testing has not been verified. Source document metadata and extracted Markdown for imports are simulated; Markdown rendering is intentionally limited, editing and download are functional. No production conversion, file archive, authentication, synchronization or API architecture is included.

## Next milestone

Review the actual UI for hierarchy, proportions, typography, whitespace, discoverability, resize behavior and responsive interaction. Iterate via pull requests before choosing backend technology.
