# AGENTS.md — a2md project guidance

## Project-specific technical context

- The a2md project owner and intended primary maintainer is Python-first, with a focus on Python and its ecosystem.
- Do not assume that the project owner has a Java development background or prefers Java. Do not infer the owner's expertise from unrelated account-level or cross-project context.
- In architecture discussions, evaluate Python and its ecosystem as primary candidates; compare alternatives against actual project requirements, maintainability and measured evidence.
- Python-first is a maintainer preference, not automatic approval of any specific framework, library, database or runtime version. A02 (backend application and runtime) must be reconsidered with the corrected maintainer context and explicitly approved before implementation.
- Ask for clarification when personal preferences or experience are uncertain.

## Existing project working principles

Architecture before implementation. Preserve the accepted V0.9.0 prototype and release tags. Consult the approved requirements and ADRs in `docs/v1.0/`. Record major architectural decisions and obtain owner approval before implementation. Keep public documentation sanitized; do not include personal account details, confidential endpoints or credentials.
