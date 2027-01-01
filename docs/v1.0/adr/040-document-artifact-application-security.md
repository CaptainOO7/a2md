# ADR-040 — Document, artifact and application security

- **Status:** Accepted (owner approved S04.1–S04.18)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 6 formal design](../security-privacy-reliability-and-operational-design.md), [Phase 5 API design](../backend-api-and-frontend-integration-design.md), [Phase 4 architecture](../system-architecture-and-technology-selection.md)

## Context and alternatives

Preserve fidelity without granting executable privileges. Malware screening, renderer, parser mechanism, storage protection and corporate data policies need qualification.

## Decision

- S04.1: Treat imported documents, derivatives, provider packages and model content as untrusted throughout processing.
- S04.2: Explicit supported format allowlist, actual signatures/structure/size, not filename/MIME alone; qualified PDF/PPT/PPTX/raster formats; encrypted requires unlocked copy, no executables/general archives/macro-enabled format expansion.
- S04.3: Protected staging and qualified malware screening before production; hold if required screening unavailable/inconclusive, reject/quarantine suspicious input, bounded quarantine and no ordinary bypass, no external public scanning.
- S04.4: Layered byte, expanded-entry, image pixel, CPU/RAM/time, temporary and result limits; approved 200 MB/1000-page source envelope distinct from actual MinerU request/chunk limits, no silent truncation.
- S04.5: Generated storage IDs, bounded normalized display names, no untrusted paths/overwrite, immutable original bytes and fingerprint.
- S04.6: Restrict local parser/preview/normalization subprocess or container to required inputs, temporary workspace, resource and filesystem limits, no keys or unrelated data; network denied by default.
- S04.7: Disable document scripting, macros, embedded actions, external templates/media fetching; visible-slide scope and explicit unsupported preview, preserve originals.
- S04.8: Bound and validate result extraction, paths, entries, types and manifest; no symlinks/hardlinks, traversal, overwrite or unexpected recursive archives; publish only complete associated results.
- S04.9: Qualified constrained viewer or safe derivative; no raw arbitrary document execution in privileged origin; lazy previews, separate preview failure from conversion success.
- S04.10: Controlled Markdown parser/rendering, raw HTML off by default, sanitize HTML, safe DOM sinks, approved URI/renderers; retain editable content.
- S04.11: Managed authorized assets; no arbitrary automatic URL fetching, safe explicit links, resolve WS assets; disclose unsafe or unsupported references.
- S04.12: Treat document instructions as data in tool-free purpose-limited AI inspection; no credentials, shell, network, approval, delivery or mutation capability.
- S04.13: Minimize text/image scope; validate schema, output bounds, source/revision and block relationships, reject obsolete/nonexistent evidence, disclose hidden-text ambiguity; no automatic approval.
- S04.14: Typed and bounded API input, parameterized queries, allowed filter/sort choices, managed paths, CSRF/version/authorization checks.
- S04.15: Owner access, restricted roles/storage/temp, company-approved at-rest and transport protection; qualify volume encryption rather than custom per-file crypto; actual corporate policy pending.
- S04.16: Validate selected WS package, authorized attachments and managed refs; block quarantined/unsafe content, disclose representation limitations and reapprove material changes; qualify WS protections.
- S04.17: Production browser hardening (CSP, MIME, frames, appropriate cache and session controls, redacted errors, maintained pinned dependencies); no public CDN dependence.
- S04.18: Contain security failure to affected operation, preserve acknowledged work and P0/manual, actionable safe diagnostics and controlled exceptional release.

## Consequences and verification

DST01–DST74 (74): Format/security staging, resource bounds, parser isolation, archive integrity, source and Markdown rendering, prompt injection, API validation and package security. See the formal design for local functional versus production qualification gates. No tests are claimed to have passed. Exact technology/implementation choices and numerical limits remain subject to approved milestone scope and actual internal evidence.
