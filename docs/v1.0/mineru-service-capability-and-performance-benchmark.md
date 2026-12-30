# a2md V1.0 — MinerU Service Capability and Performance Benchmark

## 1. Task definition

Conduct a detailed capability, performance, concurrency and reliability assessment of the existing internal MinerU service.

The results will be used as architectural inputs for a2md V1.0, particularly for:

- Conversion architecture.
- Asynchronous job processing.
- Resource scheduling and concurrency limits.
- Document size and page-count limits.
- Source-to-Markdown mapping.
- Verification capabilities.
- Storage capacity planning.
- Production acceptance criteria.

This is an investigation and benchmarking task, not an a2md implementation task.

## 2. Project background

A2md is an enterprise intranet document-centric knowledge preparation workspace.

Its principal workflow is:

Import → Convert → Review → Verify → Approve → Deliver

A2md delegates document conversion to an existing dedicated MinerU server accessible through a REST API.

MinerU is shared with other internal applications but is predominantly used by a2md.

A2md itself is responsible for durable working storage, conversion job orchestration, document review, verification, revision management, personal approval and delivery to a downstream enterprise documentation system.

## 3. Confirmed workload requirements

| Parameter | Requirement |
|---|---|
| Eligible users | Approximately 100 |
| Expected regular users | Approximately 10 |
| Initial deployment | Controlled pilot |
| Typical document size | 10–50 MB |
| Target maximum document size | 200 MB |
| Typical document length | 20–100 pages or slides |
| Target maximum document length | 1,000 pages or slides |
| Maximum batch size | 100 documents |
| Daily conversion volume | 100–500 documents |
| Content | Primarily technical documents containing tables, formulas and diagrams |
| Languages | Chinese, English and mixed Chinese-English |
| Source formats | PDF, PPT, PPTX and images |

The expected daily processing workload is approximately 2,000–50,000 pages or slides.

Use 300 documents × 60 pages = 18,000 pages per day as an illustrative nominal planning scenario, not an observed production workload.

The 200 MB and 1,000-page values are desired product support limits. They must not be treated as verified MinerU limits.

## 4. Working principles and safety constraints

1. Work exclusively within the authorized enterprise intranet.
2. Do not transmit company documents or benchmark artifacts to public internet services.
3. Use synthetic, sanitized or explicitly authorized representative documents.
4. Do not modify the MinerU server configuration, models, drivers, deployment or existing application data without approval.
5. Protect API keys and other credentials. Never include them in reports, scripts committed to repositories or logs.
6. Begin with low-load, read-only discovery and single-request testing.
7. Obtain service-owner authorization for concurrency, maximum-size and sustained-load testing.
8. Increase concurrency progressively and stop if service health degrades, production workloads are affected or agreed resource thresholds are exceeded.
9. Never cancel, delete or manipulate jobs belonging to other applications.
10. Distinguish documented capabilities, observed behavior, measured results, assumptions and recommendations.

Do not run disruptive stress testing against the shared production service without explicit authorization.

## 5. Phase B01 — Environment and deployment discovery

Identify the actual deployed MinerU configuration.

Collect the following information where authorized:

| Item | Expected information |
|---|---|
| MinerU version | Release version, commit or container image identifier |
| Deployment model | Native installation, container or other deployment |
| Conversion backend | Actual configured backend and model |
| CPU | Model, cores and available capacity |
| RAM | Total and available memory |
| GPU | Model, quantity and VRAM, if applicable |
| Storage | Available capacity and temporary storage location |
| Network | Relevant network or API gateway constraints |
| Service configuration | Worker count, concurrency limits, timeouts |
| Current consumers | Existing workload from other applications |
| Monitoring | Available CPU, RAM, GPU, VRAM and request metrics |

Do not guess inaccessible configuration information. Record it as unknown.

## 6. Phase B02 — REST API capability assessment

Obtain the API specification exposed by the actual internal deployment.

Investigate and experimentally verify the following capabilities as appropriate.

### 6.1 Request capabilities

- Supported input formats.
- Single-file and multi-file submission.
- File upload mechanism.
- Maximum request and file sizes.
- Maximum document page or slide count.
- Configurable conversion parameters.
- Page-range processing.
- OCR and language options.
- Table and formula recognition options.
- Conversion backend selection, if available.

### 6.2 Execution model

Determine whether the service supports:

- Synchronous requests.
- Asynchronous task submission.
- Stable task identifiers.
- Job status polling.
- Progress reporting.
- Result retrieval.
- Job cancellation.
- Retry or resubmission.
- Result retention and expiration.

Do not assume these capabilities exist merely because another MinerU version supports them.

### 6.3 Output artifacts

Identify all available outputs, including where supported:

- Markdown.
- Extracted images.
- Structured JSON.
- Document layout information.
- Reading order.
- Page identifiers.
- Text blocks.
- Bounding boxes.
- Table structures.
- Formula structures.
- Confidence information.
- Intermediate processing metadata.

Preserve representative sanitized output artifacts for later a2md architectural analysis.

### 6.4 API capability matrix

For every investigated capability report:

- Supported and experimentally verified.
- Documented but not verified.
- Unsupported.
- Unknown.

Include representative request/response schemas, excluding secrets and company-specific endpoint addresses.

## 7. Phase B03 — Build a representative benchmark corpus

Create a reproducible benchmark dataset with a manifest.

### 7.1 Document categories

Include at least:

| Category | Characteristics |
|---|---|
| C01 | Native text-based PDF |
| C02 | Technical PDF with tables and diagrams |
| C03 | Technical PDF with mathematical formulas |
| C04 | Scanned PDF requiring OCR |
| C05 | Mixed Chinese-English technical PDF |
| C06 | PowerPoint presentation containing text, charts and diagrams |
| C07 | Scanned or photographic images |
| C08 | Complex mixed-layout document |

Where feasible, include both legacy PPT and PPTX.

### 7.2 Workload tiers

| Tier | Document length | File size |
|---|---|---|
| Small | 1–20 pages | Up to 10 MB |
| Typical | 20–100 pages | 10–50 MB |
| Large | 100–300 pages | 50–100 MB |
| Extra large | 300–1,000 pages | Up to 200 MB |

Test page count and file size as independent dimensions. A large file does not necessarily contain many pages.

Suggested initial corpus: 24–40 representative files, subject to availability and authorization.

### 7.3 Corpus manifest

Record for each document:

- Anonymous document ID.
- SHA-256 checksum.
- File format and size.
- Page or slide count.
- Language.
- Whether OCR is necessary.
- Content complexity category.
- Presence of tables, diagrams and formulas.
- Expected key content where a reference is available.

Do not include sensitive document content in the benchmark report.

## 8. Phase B04 — Functional compatibility and quality assessment

Convert representative documents from each corpus category.

Verify:

1. Conversion completes successfully.
2. Markdown is valid and readable.
3. Heading hierarchy, paragraphs and lists are preserved where applicable.
4. Chinese and English text are correctly extracted.
5. Reading order is reasonable.
6. Tables retain rows, columns and important values.
7. Formulas remain meaningful.
8. Diagrams and images are extracted or referenced appropriately.
9. Output image references can be resolved.
10. No unexpected content loss or duplication is apparent.

### Source mapping investigation

This is particularly important for a2md.

Determine whether MinerU output is sufficient to associate Markdown content with:

- Original page or slide number.
- Source text block.
- Bounding box or source region.
- Table or image position.
- Reading order.

Investigate whether original source locations remain identifiable after Markdown content is edited.

Do not claim that source mapping is supported unless the relevant artifacts and relationships have been examined.

### Quality assessment method

Use manually annotated ground truth for selected representative pages where feasible.

Evaluate independently:

- Text recognition accuracy.
- Structural correctness.
- Table extraction quality.
- Formula extraction quality.
- Reading order.
- Image extraction.
- Source mapping coverage.

Record the evidence and sampling method. Do not invent numerical accuracy scores without a defined measurement procedure.

## 9. Phase B05 — Single-document performance baseline

Begin with concurrency = 1.

For representative documents, measure:

- Upload time.
- Queue waiting time, if observable.
- Conversion execution time, if observable.
- Result retrieval time.
- Total end-to-end latency.
- Pages processed per second or minute.
- Output artifact sizes.
- CPU utilization.
- Memory utilization.
- GPU utilization and VRAM, where available.

Repeat each representative performance case at least three times where practical.

Distinguish cold-start and warm-state performance.

If individual timing components are unavailable through the API or monitoring, report only observable timings rather than inferring them as facts.

Report sample counts, minimum, median, maximum and percentiles where sample sizes justify them.

## 10. Phase B06 — Document size and page-count boundaries

Investigate the maximum supported document characteristics progressively.

### File size cases

Test approximately:

10 MB → 50 MB → 100 MB → 150 MB → 200 MB

### Page-count cases

Test approximately:

20 → 100 → 300 → 500 → 1,000 pages

Use appropriate representative documents and obtain approval before attempting unusually large cases.

Where practical, test:

- Large file with relatively few pages.
- Small file with many pages.
- Large scanned PDF.
- Document approaching both desired maximum limits.

For every case, record:

- Whether submission succeeds.
- Whether conversion completes.
- Processing duration.
- Peak resource utilization.
- Error messages.
- Timeout behavior.
- Output completeness.

Identify whether a limitation originates from the client, upload gateway, REST service, conversion backend, hardware capacity or an unknown layer.

Do not assume that successfully accepting an upload proves successful conversion.

## 11. Phase B07 — Concurrency scaling benchmark

The objective is to establish a safe concurrency limit for a2md, not simply find the highest concurrency at which MinerU remains operational.

After completing single-request tests, progressively evaluate:

| Test | Simultaneous conversion requests |
|---|---:|
| CON-01 | 1 |
| CON-02 | 2 |
| CON-03 | 4 |
| CON-04 | 8, only if explicitly authorized and previous tests remain healthy |
| CON-05 | Higher levels only if operationally justified and separately approved |

Use comparable document mixes for each concurrency level.

Where practical, repeat each level three times and include a sufficient number of documents to observe steady-state behavior.

For each concurrency level collect:

- Successful documents per minute.
- Successful pages per minute.
- Median and tail latency.
- Queue waiting time.
- Failure and timeout rates.
- CPU and memory usage.
- GPU and VRAM usage.
- Impact on existing service consumers.

Distinguish the load generated by the benchmark from background production traffic.

Plots should show:

1. Aggregate throughput versus concurrency.
2. Per-document latency versus concurrency.
3. Failure rate versus concurrency.
4. Resource utilization versus concurrency.

Identify the saturation point where increasing concurrency no longer provides meaningful throughput improvement or causes unacceptable latency, resource pressure or failures.

Recommend a conservative a2md concurrency limit below the unsafe or saturated region, allowing capacity for other applications.

## 12. Phase B08 — Sustained workload and batch assessment

Using the preliminary safe concurrency level, conduct an authorized sustained-load test.

### Workload cases

- A batch of approximately 20 typical documents.
- A mixed batch of approximately 50 documents.
- A batch of up to 100 documents, subject to approval and service capacity.

Use a representative mixture of document types, sizes and complexities.

Assess:

- Sustained throughput.
- Queue growth.
- Long-tail conversion latency.
- Resource usage trends.
- Possible memory or storage accumulation.
- Individual document failures.
- Recovery after batch completion.

Where practical, maintain a representative processing load for 30–60 minutes or long enough to reach steady state.

The 100-document batch should be submitted using a capacity-controlled client scheduler, not 100 simultaneous requests.

A direct MinerU benchmark does not validate a2md's future fair scheduler. Instead, it establishes the capacity envelope that scheduler must respect.

## 13. Phase B09 — Reliability and failure behavior

Use only benchmark-owned documents and jobs.

Investigate:

- Unsupported input format.
- Invalid or corrupted document.
- Password-protected PDF.
- Request timeout.
- Client connection interruption.
- Temporary result retrieval failure.
- Retry behavior.
- Duplicate submission.
- Cancellation, if supported.
- Service-imposed concurrency or rate limits.
- Result expiration.

Determine whether a failed or interrupted request can continue consuming server resources.

Determine whether an ambiguous submission result can be reconciled using a task identifier or another API mechanism.

Do not intentionally crash, terminate or restart the shared MinerU service.

Document the implications for a2md:

- Durable job states.
- Timeout configuration.
- Retry classification.
- Backoff.
- Cancellation semantics.
- Duplicate execution prevention.
- Recovery and reconciliation.

## 14. Phase B10 — Storage amplification

For each representative converted document, measure:

- Original file size.
- Markdown size.
- Extracted image size.
- Structured output size.
- Other returned artifact sizes.
- Total result size.

Calculate:

Storage amplification ratio = total original and retained conversion artifacts / original source file size

Report typical and worst observed ratios by document category.

Distinguish returned output artifacts from internal MinerU temporary files, where measurable.

These results will support a2md's working-storage capacity planning.

## 15. Phase B11 — Capacity analysis

Use measured sustained throughput to evaluate the following planning scenarios.

| Scenario | Documents/day | Average pages | Pages/day |
|---|---:|---:|---:|
| Low | 100 | 20 | 2,000 |
| Nominal | 300 | 60 | 18,000 |
| High | 500 | 100 | 50,000 |

Evaluate both:

- An 8-hour daily processing window.
- A 24-hour daily processing window.

Account for:

- Shared service capacity.
- Background workloads.
- Retry overhead.
- Document complexity.
- Planned operating headroom.
- Service interruptions.

Report whether each scenario appears feasible, marginal, infeasible or not sufficiently measured.

Clearly state every calculation assumption.

## 16. Required recommendations

Based on actual evidence, provide recommendations for:

1. Supported file formats.
2. Maximum source file size.
3. Maximum document page count.
4. Recommended a2md global conversion concurrency.
5. Recommended upload concurrency, if measurable.
6. Conversion timeout policy.
7. Retry and backoff policy.
8. Cancellation semantics.
9. Expected conversion latency by document category.
10. Sustainable daily processing capacity.
11. Conversion artifact retention.
12. Source-mapping feasibility.
13. Automated verification feasibility.
14. Whether additional preprocessing or conversion components are necessary.

Separate MinerU limitations from limitations of the current hardware, deployment configuration or API gateway.

Do not select a2md's backend framework, database, message broker or deployment stack.

## 17. Required deliverables

Produce the following artifacts.

### A. Executive summary

Include:

- Overall assessment.
- Key findings.
- Blocking issues.
- Recommended operating limits.
- Suitability for a2md V1.0.
- Outstanding risks and unknowns.

### B. Detailed benchmark report

Include:

- Environment configuration.
- REST API capability matrix.
- Corpus description.
- Methodology.
- Raw and aggregated results.
- Performance charts.
- Reliability findings.
- Capacity analysis.
- Architectural recommendations.

### C. Reproducible benchmark scripts

Provide scripts and usage instructions that can reproduce authorized benchmark scenarios.

Use configurable endpoint, credentials, corpus location and concurrency. Do not hardcode secrets.

### D. Machine-readable benchmark data

Provide CSV or JSON containing individual conversion measurements.

Include at minimum:

- Document ID.
- Format.
- File size.
- Page count.
- Complexity category.
- Concurrency level.
- Request start/end.
- Timing breakdown where observable.
- Conversion result.
- Output size.
- Error category.

### E. Representative sanitized conversion artifacts

Include Markdown and available structured mapping/layout outputs from selected benchmark documents for a2md's later verification architecture design.

## 18. Suggested deliverable structure

```text
mineru-benchmark/
├── README.md
├── executive-summary.md
├── benchmark-report.md
├── api-capability-matrix.md
├── architectural-recommendations.md
├── corpus/
│   └── manifest.csv
├── scripts/
├── results/
│   ├── raw-results.csv
│   ├── summary.json
│   └── charts/
└── sample-artifacts/
```

## 19. Acceptance criteria

The investigation is complete when:

- The deployed MinerU version and accessible API capabilities are established.
- Representative document types have been experimentally evaluated.
- Size and page-count requirements have been tested or explicitly identified as unverified.
- Single-request performance has been measured.
- Safe concurrency has been investigated within approved operational limits.
- Daily processing capacity has been estimated from measured results.
- Source-mapping and verification feasibility have been assessed.
- Benchmark methodology and results are reproducible.
- Limitations, assumptions and unverified findings are explicitly documented.
- No unauthorized service changes or interference with other applications have occurred.

If operational access or authorization prevents certain tests, report them as blocked or deferred rather than inventing results.

## 20. Initial action

Before executing performance testing, first:

1. Restate the task, deliverables and acceptance criteria.
2. Inspect the available MinerU REST API and accessible deployment information.
3. Propose the benchmark corpus and execution plan.
4. Identify missing information and required permissions.
5. Obtain approval for load-generating tests before execution.

Begin with environment discovery and API capability assessment. Do not immediately execute high-concurrency or large-document tests.
