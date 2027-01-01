# ADR-023 — Conversion pipeline and document processing

- **Status:** Accepted (owner approved A07.1–A07.15)
- **Decision date:** 2027-01-01
- **Baseline:** [Phase 4 architecture](../system-architecture-and-technology-selection.md), [Phase 3](../core-domain-model-and-consistency-requirements.md), [Phase 2](../deployment-workload-and-operational-requirements.md), [Phase 1](../requirements-and-architectural-principles.md)

## Context and alternatives

MinerU is an external primary semantic conversion engine. Reliable technical/bilingual preparation requires evidence and structural acceptance, not simply generated Markdown. Compare multiple engines/local OCR/mandatory AI reconstruction, and whole versus chunked conversion.

## Decision

- A07.1–A07.2: MinerU only primary semantic engine initially; a2md owns preparation, scheduling, retrieval, validation, normalization, evidence and review. Immutable originals, source identity, 200 MB/1,000 page targets, actual type/readability/integrity, owner and capacity validation; background expensive inspection. Separate import success from conversion success. Password-protected input initially requires an authorized unlocked copy; never persist decryption passwords or repair authoritative source.
- A07.3–A07.4: Native PDF/images; qualified native PPTX (or PPT if supported) first, PDF normalization fallback when fidelity/mapping warrant. Controlled image normalization where needed, no Word/Excel expansion. LibreOffice conditional candidate; qualify Chinese fonts, formulae, diagrams and rendered slide fidelity. Convert visible slides in order; exclude speaker notes/hidden slides by default (indicate detectable exclusions), static animation representation, no embedded audio/video transcription; disclose omissions. Preserve original bytes and derivative lineage.
- A07.5–A07.6: Whole document first; chunk only if benchmark requires, deterministic merge, explicit page coverage and no silent truncation. Durable prepare → submit → wait → retrieve → validate → normalize → commit stages, safe checkpoints, independent local/remote slot budgets, reuse retained raw result after local failure rather than re-convert.
- A07.7–A07.8: Centrally managed versioned conversion profiles, initially one qualified default; fast/high-fidelity profiles only if evidence. Freeze effective settings. Version-aware normalization of provider result to canonical Markdown, asset/source manifests, mappings, diagnostics and provenance. Retain needed raw Markdown, structured evidence and separately registered assets until lifecycle cleanup; discard staging archives when safe; reject unqualified schema versions.
- A07.9–A07.10: Fidelity-first normalization: UTF-8, line endings, managed asset references, meaning-preserving structure and safe rendering; no translation, summarization, invented missing content, automatic numeric correction or mandatory LLM reconstruction. Preserve tables, figures, captions, formulae, charts and visual evidence, qualified structured markup or image fallback with diagnostics; required references resolve.
- A07.11–A07.12: Canonical source coordinates include dimensions, rotation and normalization lineage (slide → PDF page). Page/slide locator, preferred block/region, finer cell/span only if reliable; explicitly unmapped. Independent authorized lazy preview, bounded cache, review availability visible; preview failure alone does not invalidate valid conversion, but missing evidence not verified.
- A07.13–A07.15: Accept structurally complete readable results with or without explicit nonblocking quality diagnostics; reject incomplete/missing required assets, malformed packages or unexplained gaps. Blank pages and disclosed scope exclusions distinguished from failures. Retry logical job via new attempt when required; reconvert candidate/new job, preserve edits/checkpoints/history, explicitly adopt and revalidate. Bound transfer/decoding/archive expansion/path handling, isolated normalization, no macro execution/arbitrary fetching, independent workload and temporary reservations; qualify processing amplification. CT01–CT22.

## Consequences and verification

Native format/geometry fidelity and service result schema are evidence gates, not assumptions from public product docs. Conversion acceptance never implies semantic accuracy. Preview and conversion share evidence but have independent outcomes.

Acceptance: CT01–CT22 in the [Phase 4 acceptance catalog](../system-architecture-and-technology-selection.md#4-architectural-acceptance-catalog). No tests are claimed to have passed here. Implementation requires detailed contract and approved milestone scope.
