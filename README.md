# a2md

A desktop-first, single-page document workspace for transforming PDFs, presentations, and images into editable Markdown, then synchronizing the result to cloud storage.

## Status

**v0.2.0-ui-prototype** — visual refinement for UI review. Document conversion and cloud synchronization are simulated. No backend, API keys, actual extraction, or cloud uploads are implemented.

## Run locally

```sh
git clone https://github.com/CaptainOO7/a2md.git
cd a2md
python3 -m http.server 8000 --bind 127.0.0.1 --directory web
```

Open http://127.0.0.1:8000/. No dependencies or build command are required.

## Prototype

- Import or drop PDF, PPT/PPTX, and image files; try a sample.
- Observe simulated conversion progress and cancel if desired.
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
