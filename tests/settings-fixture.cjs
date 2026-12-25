// Run the buildless domain scripts without loading the app or touching a real profile.
const fs = require('node:fs'),
  vm = require('node:vm'),
  path = require('node:path');
const domain = ['conversion', 'review', 'sync', 'library', 'preferences', 'backup']
  .map((name) => fs.readFileSync(path.join(__dirname, '../web/' + name + '.js'), 'utf8'))
  .join('\n');
module.exports = vm.runInNewContext(domain + '\n;(' + makeFixture.toString() + ')()', {
  crypto: require('node:crypto'),
  TextEncoder,
  setInterval: (fn) => fn,
  clearInterval() {},
});
function makeFixture() {
  function fixture() {
    const w = emptyWorkspace(),
      { docs, library, delivery } = w;
    for (const label of ['Research', 'Design systems', 'Reference'])
      saveName(library.collections, label);
    for (const label of ['Methods', 'Reading', 'Benchmark', 'Notes', 'Draft'])
      saveName(library.tags, label);
    const r = { id: uid(), items: [] };
    w.runs.push(r);
    for (let i = 0; i < 18; i++) {
      const demo = i === 0,
        imported = i === 1;
      const name = demo
        ? 'retrieval-quality.pdf'
        : imported
          ? 'Study.pdf'
          : 'Field-notes-' + i + '.pdf';
      const md = demo ? demoMarkdown : '# Study ' + i + '\n\n研究 · Synthetic Markdown ' + i;
      const source = {
        name,
        type: 'PDF',
        size: imported ? '4 B' : 'Sample',
        imported,
        verificationDemo: demo,
        output: name.replace('.pdf', '.md'),
      };
      if (imported) Object.assign(source, { key: JSON.stringify([name, 4, 100]), bytes: 4 });
      else source.pages = 2;
      const d = {
        ...source,
        id: uid(),
        md,
        sourceMD: md,
        revision: 1 + (i % 4),
        reviewed: false,
        runId: r.id,
        createdAt: nowISO(),
        modifiedAt: nowISO(),
        collectionId: library.collections[i % 3].id,
        tagIds: [library.tags[i % 5].id],
      };
      delete d.bytes;
      delete d.key;
      initReview(d);
      if (demo) {
        editMarkdown(
          d,
          d.md.replace('| F1 score', '| Recall | 0.77 | 0.83 |\n| F1 score') +
            '\nAsk two independent reviewers to assess disputed passages before adding them to the reference set.',
        );
        for (const f of d.findings)
          decideFinding(
            d,
            f,
            f.id === 'level' ? 'dismissed' : 'resolved',
            'Keep the existing hierarchy',
          );
      }
      if (i < 5) approveRevision(d, d.revision);
      docs.push(d);
      r.items.push({
        ...prepared(source),
        position: i + 1,
        reviewId: d.id,
        status: 'converted',
        percent: 100,
        phase: 3,
      });
    }
    initializeLibrary(library, docs);
    let tick;
    const q = new DeliveryQueue(delivery, () => {}, {
      setInterval(fn) {
        tick = fn;
      },
      clearInterval() {
        tick = null;
      },
    });
    for (const dest of delivery.destinations) {
      q.start(
        docs.slice(0, 4).map((d) => captureDelivery(d, dest.id, dest.folders[1], false)),
        r.id,
        dest.id === 'workspace' ? docs[2].id : null,
      );
      for (let n = 0; n < 90; n++) tick?.();
    }
    for (const i of [3, 4, 5, 6, 7])
      changeLifecycle(docs[i], 'archive', docs, library, w.runs, delivery.runs);
    for (const i of [7, 8, 3])
      changeLifecycle(docs[i], 'trash', docs, library, w.runs, delivery.runs);
    changeLifecycle(docs[3], 'delete', docs, library, w.runs, delivery.runs);
    return w;
  }
  return {
    fixture,
    findingCounts,
    continuation,
    approveRevision,
    editMarkdown,
    decideFinding,
    copyContext,
    deliveryCounts,
    activityText,
    uniqueCopyName,
    filterChips,
    selectionExtent,
    excerptParts,
    restorationTarget,
    exportMetadata,
    ConversionQueue,
    DeliveryQueue,
    captureDelivery,
    prepared,
    preferences,
    initialView,
    inspectorDefault,
    startupView,
    workspaceText,
    emptyWorkspace,
    decodeBackup,
    encodeBackup,
    replaceWorkspace,
    clearAllowed,
    workGuard,
  };
}
