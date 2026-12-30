# ADR-001 — Product positioning

- **Status:** Accepted (owner decision D01)
- **Decision date:** 2026-12-30
- **Baseline:** [V1.0 requirements and architectural principles](../requirements-and-architectural-principles.md)

## Context

V0.x established an accepted document conversion/review workspace. A dedicated conversion service and downstream enterprise documentation platform already exist.

## Decision

**D01:** Adopt a document-centric knowledge preparation workspace. The document is the primary managed object; conversion is an operation on it. Keep knowledge consumption and collaborative authoring downstream in WS. Support both quick conversion/export and quality-controlled preparation; do not compel approval to obtain Markdown.

## Alternatives considered

- Conversion-only utility: lower complexity but does not address provenance, quality control and preparation lifecycle.
- Enterprise knowledge platform: broader features but duplicates downstream responsibilities.
- Document-centric preparation: selected because it preserves V0.x value and boundaries.

## Consequences

Document identity, provenance, revisions and quality workflow are core while preparation is active. The handover policy is governed by ADR-004. RAG and Q&A are not core requirements.

## Follow-up / verification

Validate representative quick-conversion and controlled preparation scenarios; map product boundaries to FR-02–17 and AP-01–04.
