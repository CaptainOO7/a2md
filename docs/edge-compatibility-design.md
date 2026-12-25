# V0.9.0 · Microsoft Edge compatibility and quality assurance

V0.9.0 is the final compatibility release of the [V0.8.0 frontend implementation](ux-consolidation-design.md#v080-release-acceptance) at `c246775d3a349dd713db8987d69d05738b521094`. See the [release acceptance](#v090-release-acceptance) for independent visual review and the subsequent release run.

## Scope and environment

A checks the installed browsers and the shared launcher. B runs the established workflows and exchanges real downloads. C compares rendering, keyboard interaction, responsive behavior and timing. D addresses reproduced defects, rechecks the baseline and records results. No product feature or storage change was needed. The 18 files in `web/` are unchanged, including the V0.8.0 About version.

macOS 27.2, build 26B123, arm64, Node 24.20.0, IPv4 preview at `http://127.0.0.1:8000/`.

|Selector|Installed executable|Version returned over CDP|
|---|---|---|
|`chrome` (default)|`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`|`Chrome/159.0.8154.113`|
|`edge`|`/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge`|`Edg/159.0.4402.72`|

The harness checks the executable's `--version` brand and full build against `Browser.getVersion`. It does not infer identity from the shared HeadlessChrome user-agent token. Each run uses a fresh directory and profile, a private debugging pipe and local downloads. The child process alone is stopped, its temporary profile is removed and artifacts stay in the printed output directory. Page requests are monitored from before navigation. Only the local IPv4 preview and data/blob URLs are allowed. This observes application requests in the attached target, not all browser or OS traffic.

## Reproduction

Use the existing preview and Node. No driver or package installation is required. `CHROME_BIN` and `EDGE_BIN` override the default executable paths for their respective selectors. `A2MD_OUTPUT` may point to an existing writable artifact directory. The existing single-suite command continues to default to Chrome.

```sh
set -e
node --test tests/*.test.cjs
export A2MD_OUTPUT="$(mktemp -d)"
for browser in edge chrome
do
  export A2MD_BROWSER="$browser"
  for suite in performance review interaction verification gallery review-gallery delivery delivery-gallery library library-gallery settings backup settings-gallery consolidation accessibility responsive consolidation-gallery acceptance-gallery
  do
    node tests/browser.cjs "$suite"
  done
  for zoom in 1.25 1.5 2
  do
    node tests/browser.cjs zoom "$zoom"
  done
done
A2MD_BROWSER=edge node tests/browser.cjs compatibility "$A2MD_OUTPUT"/chrome-backup-*/backup-*/a2md-workspace-backup-*.json
A2MD_BROWSER=chrome node tests/browser.cjs compatibility "$A2MD_OUTPUT"/edge-backup-*/backup-*/a2md-workspace-backup-*.json
```

Use only the synthetic fixture downloads from this run. The compatibility test replaces data in a new disposable profile. It takes the absolute path to the opposite browser's file. The backup suite itself exercises actual download, malformed JSON, unsupported schema, missing deletion identity, rejected quota writes, stale decisions, clearing, empty reload and unrelated origin data. Individual interface actions use a combination of DOM controls and CDP input. Generated PDF files and JSON go through browser file inputs via CDP. Drag, paste, mixed file lists, PPTX and canvas image fixtures use synthetic events or File objects. The clipboard payload is inspected. Native Finder dialogs, OS clipboard integration and manual native PDF viewer controls are outside this evidence.

## Defect and correction log

**QA-01 · P2 test infrastructure · resolved.** Run `zoom` at 1.25, 1.5 or 2 in Edge using the V0.8.0 outer window setting. Expected 1920 content pixels across. Observed 1530×797, 1275×664 and 956×498 CSS pixels respectively. The DPR was correct, but Edge reserved about eight horizontal pixels for the browser frame. The original width assertion caught this before the screenshot step. The V0.8.0 Chrome reference had the expected width but a shorter content height. The shared harness now requests the native window's content size with `Browser.setContentsSize`. The isolated profile still sets the native default zoom before launch. There is no CSS scaling or emulated device size in this test. The original width, DPR, visual viewport scale, overflow and dialog checks are retained. See captures 23–25. No browser-specific application branch was needed.

**QA-02 · P3 fixture difference · resolved.** In responsive capture 21 the two fresh profiles showed different sample row order under the default modified-time sort. Equal unknown dates use document identity as a tie-breaker. Fresh profiles assign different IDs. The compatibility test explicitly selects original filename for the paired phone capture. The initial responsive evidence is retained separately and the sorted pair matches pixel for pixel. Default sort behavior and the original responsive assertions are unchanged.

## Compatibility boundaries

- Workspaces remain separate. The explicit transfer is readable, potentially sensitive `a2md-workspace-backup` JSON, schema 1, maximum 32 MiB. The browser-local key remains `a2md-workspace-v3`. Restore validates and replaces the whole workspace. No merge, original bytes, runtime handles or automatic cross-browser transfer.
- Source reselection is advisory. Browser storage has capacity limits and no cross-tab transaction or guaranteed crash durability. Clearing and deletion do not provide secure erasure. Historical delivery copies can survive local deletion.
- Conversion, verification and one-way Markdown delivery remain simulated. Approval stays revision-bound, delivery snapshots immutable and unfinished-job protections active. R04 full revision history and R05 granular reinspection remain deferred.
- The evidence covers actual headless macOS builds. Safari, Firefox, Windows Edge, actual VoiceOver speech, physical touch devices and comprehensive smartphone editing remain unverified. Keyboard and accessibility-tree tests do not certify conformance.

## Evidence and operating limits

### Portability

Each source browser downloaded its own 49,741-byte JSON file through the export UI. Fresh receiving profiles opened the files with `DOM.setFileInputFiles`, checked the nine-row preview, acknowledged replacement and committed it. Both before and after reload we compared the parsed storage envelope and the serialized live workspace against **that source file's** workspace. Independent exports have different identifiers and timestamps.

|Direction|Downloaded file SHA-256|Result|
|---|---|---|
|Chrome → Edge|`61898225761b201ecc7c5204f32807ef360d197b0bc7fabc77797e1af3acb199`|Equal twice|
|Edge → Chrome|`5c066059d50fea374819185f171993bbdcc179df9f3cdef81239d1a950e036b8`|Equal twice|

The fixture contains 12 active documents, 3 archived, 2 in Trash, 3 collections, 5 tags, edits, approved revisions, resolved and dismissed findings, one conversion run, 3 destinations, 12 attempts and their snapshots, 11 delivered copies, one failed attempt, one deletion identity and preferences. The receiver verifies source metadata without transporting the source bytes. Separate backup tests cover advisory reselection and storage rejection. The startup check compares all 12 script loads with the successful dependency sequence, drops the second script once to check recovery, then twice to check visible reload guidance and that downstream scripts stop.

### Performance

Existing `tests/performance.cjs` and `tests/dense.cjs` on the same machine at 1920×1080, DPR 1. The 500 lightweight PDF, presentation and image records include 390 active, 55 archived and 55 in Trash, with varied tags, collections and decisions. Initial rendering is progressive, starting at 60 rows. Two warm-up cycles precede nine measured cycles. Each operation measures synchronous DOM work and forced layout using `performance.now()`, excluding paint. The separate excerpt pass runs on the content matches. Times below are median [minimum–maximum] in milliseconds.

|Operation|Chrome|Edge|
|---|---:|---:|
|Render|12.7 [12.2–17.6]|12.6 [11.9–13.8]|
|Filename|5.8 [5.3–10.2]|6.8 [5.6–10.1]|
|Markdown|12.1 [11–17.4]|12.4 [10.8–17.8]|
|Combined filters|2.1 [1.9–2.4]|2.1 [1.9–2.3]|
|Sort|13.3 [12.5–20.1]|13.8 [12.4–19.8]|
|Select all matches|2.5 [2.3–2.7]|2.5 [2.4–3.1]|
|Inspector|4.1 [3.7–4.2]|4.1 [3.8–5.0]|
|Excerpts|0.3 [0.2–0.5]|0.3 [0.2–0.3]|

The largest median gap was 1.0 ms for filename search. The ranges overlap and an earlier Edge run returned 6.0 ms for that operation. No material regression was established and no optimization was applied. These measurements describe a synthetic fixture, not production-scale responsiveness.

### Visual and interaction checks

The separate local evidence package includes Edge 01–25, paired Chrome references, an inspection index and checksums. Original regression screenshots remain in their own run directories. IDs 01–12 cover desktop acquisition through backup comparison, 13–16 laptop adaptation, 17–20 tablet organization and finding return, 21–22 narrow boundaries and 23–25 native zoom.

|Native zoom|CSS px in both browsers|DPR|PNG px|
|---|---|---:|---|
|125%|1536×864|1.25|1920×1080|
|150%|1280×720|1.5|1920×1080|
|200%|960×540|2|1920×1080|

All 25 primary Edge images were inspected. All 50 PNGs passed chunk CRC, decode, nonblank and dimension checks. Sixteen pairs matched exactly after decoding. Differences in 03, 07, 08 and 12 were confined to progress or time fields. Differences in 05, 14, 15, 18 and 22 were confined to scrollbar areas, including one pixel in 14. No missing controls, blocking overlap or unexplained geometry change was observed. The largest difference (1.627% in 22) was confined to the nine-pixel scrollbar strip. The disabled destructive action, confirmation and keyboard route remained intact.

The responsive suite separately checks 1920×1080, 1440×900, 1280×800, 1024×768, 768×1024, 390×844, 375×812 and 320×640, plus a touch-emulated navigation tap. Selected surfaces are checked for horizontal overflow. Narrow dialogs and long lists may require vertical scrolling. The independent zoom suite checks native zoom with visual viewport scale 1. Q01 exercises keyboard visibility above the inspector footer at two laptop sizes, Q02 checks current and previous dismissal labels and Q03 tabs through the scrolled clear dialog at 320×640 before escaping. The accessibility checks include current and expanded states, mixed checkboxes, invalid-file associations, dialog name, disabled state, focus restoration and panel-color samples. The additional portability check attempts to focus an inert background control before tabbing in the modal. Reduced-motion emulation is included.

## Final regression matrix

All 69 deterministic tests passed. The 19 established suites ran serially across the two browsers. Native zoom counts as one suite with three required invocations. The earlier implementation run encountered the three initial Edge window-size failures in QA-01. The separate release run passed without retries. Each browser finished with 19 passes, zero unresolved failures, zero skips and zero blocked suites. The additional compatibility checks are separate. No unexpected external requests were observed on the monitored application targets.

|Suite|Chrome|Edge|
|---|---|---|
|review|Pass|Pass|
|interaction|Pass|Pass|
|verification|Pass|Pass|
|gallery|Pass|Pass|
|review-gallery|Pass|Pass|
|delivery|Pass|Pass|
|delivery-gallery|Pass|Pass|
|library|Pass|Pass|
|library-gallery|Pass|Pass|
|settings|Pass|Pass|
|backup|Pass|Pass|
|settings-gallery|Pass|Pass|
|consolidation|Pass|Pass|
|accessibility|Pass|Pass|
|responsive|Pass|Pass|
|consolidation-gallery|Pass|Pass|
|performance|Pass|Pass|
|zoom|Pass|Pass|
|acceptance-gallery|Pass|Pass|
|compatibility (additional)|Pass|Pass|

The review and verification suites include all five layout modes, CJK wrapping, gutter geometry, fitting, editing, decisions and approval invalidation. Interaction covers acquisition, validation, reordering, background conversion, cancellation, retry and interruption. Delivery covers draft confirmation, immutable snapshots, multiple destinations, all three conflict decisions, history, concurrent operations and failure recovery. Library exercises selection across progressive rendering, organization, deletion safeguards and retained historical copies. Settings and backup protect migration, preferences, guards, replacement and empty persistence. Consolidation and the targeted galleries exercise excerpts, continuation, state distinctions and keyboard reachability.

### Acceptance checklist

- [x] Installed builds independently identified and exercised with disposable profiles.
- [x] Domain, regression, fault injection, bidirectional transfer and native zoom checks.
- [x] Primary Edge captures and current Chrome references compared, with no blocking defect identified.
- [x] Application code, persistence and visual design retained.
- [x] Owner visual and interaction acceptance and explicit release authorization received.

## V0.9.0 release acceptance

**Microsoft Edge Compatibility and Quality Assurance** closes the frontend-only UI prototype phase. The release tag is `v0.9.0-ui-prototype`. The application still identifies itself as V0.8.0 because the 18 files in `web/` match the V0.8.0 Git tree byte for byte. The release changes tests, documentation and representative evidence only.

### Independent owner decision

The owner inspected the comparison archive, accepted **25/25 pairs** and authorized publication with a **9.7/10** subjective assessment, preserving the V0.8.0 rating. The owner verified 50/50 PNGs and 52/52 manifest entries. Of the 25 pairs, 16 matched pixel for pixel, four differed in progress or timestamps, and five differed in scrollbars or negligible rendering. There were zero unexplained significant differences, blocking visual defects or required frontend corrections.

The release check independently verified the accepted ZIP against SHA-256 `45b3a235bcbd9e57a2d7985c49d589bc0892c44698626e7610d5bce03b340dde`, checked its entries against the original directory and confirmed the manifest. All 50 PNGs in the separate release package retain their original bytes. The full archives remain outside Git. The release package includes the side-by-side gallery, inspection index, browser metadata, regression summary and a new manifest. Release ZIP SHA-256 `35cb812e3df20ac706802d6fe58e5c7c0ab4c0fc60b7a3f7cdb0adc1a35d9f5f`.

|Accepted state|Chrome|Edge|
|---|---|---|
|Desktop three-pane review|[Chrome](v0.9.0/chrome/04-three-pane-review.png)|[Edge](v0.9.0/edge/04-three-pane-review.png)|
|Source mapping and verification|[Chrome](v0.9.0/chrome/05-source-mapping.png)|[Edge](v0.9.0/edge/05-source-mapping.png)|
|Filename conflict preview|[Chrome](v0.9.0/chrome/08-keep-both.png)|[Edge](v0.9.0/edge/08-keep-both.png)|
|Compact laptop keyboard focus|[Chrome](v0.9.0/chrome/15-compact-finding-focus.png)|[Edge](v0.9.0/edge/15-compact-finding-focus.png)|
|Restore at native 200% zoom|[Chrome](v0.9.0/chrome/25-restore-200.png)|[Edge](v0.9.0/edge/25-restore-200.png)|

[Published release notes](https://github.com/CaptainOO7/a2md/releases/tag/v0.9.0-ui-prototype) · [Accepted QA implementation](https://github.com/CaptainOO7/a2md/commit/5eb0798ac9ee0b2e096d55f1ef91c23cf5f06e7e)

### Release-side verification

The [complete matrix](#final-regression-matrix) was rerun serially on macOS 27.2 (26B123), arm64, using the installed Chrome 159.0.8154.113 and Edge 159.0.4402.72 in isolated headless profiles. All 69 deterministic tests and 41 syntax checks passed. Both browsers passed 19/19 suites and the additional compatibility suite. No tests were skipped, blocked or retried in this release run. No unexpected external application requests were seen in the monitored targets.

The native zoom and eight responsive sizes listed above passed again. QA-01 matched browser content dimensions without weakening zoom assertions. QA-02 made sample order reproducible for the phone comparison. Both were resolved during implementation. No outstanding application defect was identified within the tested scope.

Each browser exported a populated workspace. The opposite browser selected the downloaded file, confirmed replacement and matched both persisted and live records against that file after replacement and reload. The hashes in the earlier portability table describe implementation runs. Release-run transfer hashes are recorded separately in the local regression summary. Invalid inputs, rejected writes, unfinished operations, stale confirmations, unrelated local storage and bounded startup retry retained their protections.

### Browser support policy

|Environment|Policy|Verification|
|---|---|---|
|Chrome on macOS|Primary|Full prototype matrix passed|
|Microsoft Edge on macOS|Primary|Full prototype matrix passed|
|Chrome and Edge on Windows|Primary deployment targets|Platform verification pending|
|Safari and Firefox|Secondary|Deferred|
|VoiceOver speech and interaction|Pre-production accessibility check|Deferred|

Native browser zoom and downloads were exercised. File selection used browser inputs through CDP, with synthetic acquisition events for drag and paste. Keyboard tests and browser accessibility-tree inspection do not establish VoiceOver behavior, native Finder operation or accessibility conformance. The deferred environments do not block this prototype release.

### Preserved boundaries

The `a2md-workspace-v3` key and readable `a2md-workspace-backup` schema 1 remain unchanged. Restore validates up to 32 MiB and replaces the workspace. Original binary source files stay outside both storage and backups. Unfinished operations block backup, restore and clearing. Conversion, verification and one-way Markdown delivery remain simulations. Approval is revision-bound and reinspection remains conservative. R04 comprehensive revision history and Markdown comparisons and R05 granular reinspection invalidation remain deferred.
