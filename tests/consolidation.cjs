const { fixture, workspaceText, encodeBackup } = require('./settings-fixture.cjs');
module.exports = async (
  { js, call, wait, size, shot, open, click, assert, fs },
  gallery = false,
) => {
  const ok = async (expr) => assert(await js(expr), expr);
  const run = async (code) => js(code + ';true');
  const press = async (sel) => run(`$(${JSON.stringify(sel)}).click()`);
  const focus = async (sel) => run(`$(${JSON.stringify(sel)}).focus({focusVisible:true})`);
  const change = async (sel, value, type = 'change') =>
    run(
      `(()=>{const e=$(${JSON.stringify(sel)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('${type}',{bubbles:true}))})()`,
    );
  const capture = async (name) => {
    console.log('Checking', name);
    await wait(80);
    await ok(
      'document.documentElement.scrollWidth<=innerWidth && (!$("#modal").open||$(".dialog").getBoundingClientRect().bottom<=innerHeight+1)',
    );
    const overflow = await js(
      `Array.from(document.querySelectorAll('.top,.library-scroll,.settings-content,.dialog,.ship-row,.filter-chips,.restore-table,.viewbar,.review-links,.finding-nav,.inspector-tabs,.main')).filter(e=>e.clientWidth && e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.clientWidth,e.scrollWidth])`,
    );
    assert.deepEqual(overflow, [], name + JSON.stringify(overflow));
    if (gallery) {
      for (let i = 0; i < 40 && (await js('!!$("#toast .toast")&&!$("#modal").open')); i++)
        await wait(100);
      await shot(name);
    }
  };
  const w = fixture(),
    id = w.docs[0].id;
  w.prefs.folder = '/Documents/';
  const seed = async () => {
    await run('localStorage.setItem(storageKey,' + JSON.stringify(workspaceText(w)) + ')');
    await open();
    await click('open:' + id);
    await run(
      'uploads.clock={setInterval(fn){window.pulse=fn},clearInterval(){window.pulse=null}}',
    );
  };
  const finding = async () => {
    await click('inspect');
    await click('tool:findings');
    await click('finding:recall');
    await click('reopen:recall');
  };
  const library = async () => {
    await run('localStorage.removeItem(storageKey)');
    await open();
    await click('nav:documents');
    await run(
      'uploads.clock={setInterval(fn){window.pulse=fn},clearInterval(){window.pulse=null}}',
    );
    await require('./dense.cjs')(js);
  };
  const comparison = async () => {
    await click('restore-workspace');
    const { root } = await call('DOM.getDocument'),
      { nodeId } = await call('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: '#restore-file',
      });
    const path = process.cwd() + '/reference.json';
    fs.writeFileSync(path, encodeBackup(w));
    await call('DOM.setFileInputFiles', { nodeId, files: [path] });
    for (let i = 0; i < 40 && (await js('$("#continue-restore").disabled')); i++) await wait(50);
    await ok(
      '!$("#continue-restore").disabled && document.querySelectorAll(".restore-table tbody tr").length===9 && $(".restore-table td").textContent==docs.filter(d=>d.lifecycle==="active").length && $(".restore-table tr:nth-child(1) td:last-child").textContent==="12"',
    );
  };
  await seed();
  await finding();
  await click('close-inspector');
  await ok('$(".inspect-toggle").textContent.includes("1 open")');
  await capture('01-open');
  await click('inspect');
  await click('finding:recall');
  await capture('02-states');
  await run('editMarkdown(D(),D().md+"\\n\\nReview notes");render()');
  await ok('findingCounts(D()).attention===3');
  await capture('03-reinspection');
  await seed();
  await ok('$(".next-review").title===docs[4].output');
  await capture('04-next');
  await run(
    'for(const d of reviewBatch(runs[0],docs).results)approveRevision(d,d.revision);render()',
  );
  await ok('!$(".next-review")&&$(".batch-meter").textContent.includes("Review complete")');
  await capture('05-complete');
  await click('open:' + w.docs[2].id);
  await run('editMarkdown(D(),D().md+"\\n\\nReviewed.");render()');
  await click('inspect');
  await click('approve');
  await capture('06-approval');
  await seed();
  await run(
    'uploads.start(docs.slice(0,3).map(d=>captureDelivery(d,"workspace","/Projects/",true)));for(let i=0;i<23;i++)window.pulse?.();showDelivery(uploads.current)',
  );
  await ok('deliveryCounts(uploads.current).synchronizing===1');
  await capture('07-counts');
  await click('open:' + id);
  await capture('08-status');
  await run(
    'scheduler.start([prepared({name:"Protocol.pdf",output:"Protocol.md",size:"Sample",pages:2,type:"PDF"})])',
  );
  await capture('09-concurrent');
  await seed();
  await click('audit:' + id);
  await ok('!!$(".copy-context")');
  await capture('10-destinations');
  await run(
    'editMarkdown(docs[0],docs[0].md+"\\n\\nRevision notes");uploads.start([captureDelivery(docs[0],"workspace","/Projects/",true)]);for(let i=0;i<30;i++)window.pulse?.();render()',
  );
  await ok('copyContext(delivery,docs[0]).filter(c=>c.current).length===1');
  await capture('11-revisions');
  await seed();
  await click('sync');
  await click('confirmsync');
  await ok('$(".keep-proposal").textContent.includes("retrieval-quality-2.md")');
  await capture('12-keep');
  await focus('[data-action="replace"]');
  await capture('13-replace');
  if (!gallery) {
    // Add a colliding sibling between presentation and the explicit choice.
    await run(
      'delivery.files.push({...remoteAt(delivery,uploads.current.jobs[0].snapshot),id:uid(),filename:"retrieval-quality-2.md"})',
    );
    await click('keep');
    await ok(
      'uploads.current.jobs[0].status==="conflict" && $(".keep-proposal").textContent.includes("retrieval-quality-3.md") && $(".keep-proposal [role=alert]")!==null',
    );
    await run('delivery.files.pop()');
  }
  await click('skip');
  await click('nav:history');
  await click('audit');
  await capture('14-outcomes');
  await run('docs[1].name=docs[0].name;render()');
  await ok('$(".recent").title.includes(".md")');
  await capture('15-recent');
  if (!gallery) {
    await press('.recent + .recent');
    await ok('D().id===docs[1].id');
    await press('.recent');
    await ok('D().id===docs[0].id');
  }
  await click('settings');
  await click('section:tools');
  await capture('16-tools');
  await library();
  await capture('17-active');
  await run('docs[0].md+="\\n研究 <img onerror=bad()> cross-reference"');
  await change('#library-search', '研究 <img', 'input');
  await ok('$(".matched").querySelectorAll("mark").length===2&&!$(".matched img")');
  await change('#library-search', 'spectroscopy', 'input');
  await capture('18-excerpt');
  await run(
    'libraryUI.collection=library.collections[0].id;libraryUI.tags=[library.tags[0].id];libraryUI.format="PDF";render()',
  );
  await capture('19-chips');
  await press('[data-select]');
  await press('.filter-chips button');
  await ok('!libraryUI.collection&&libraryUI.tags.length===1&&!libraryUI.selection.size');
  await click('clear-library');
  await press('[data-select="fixture-0"]');
  await press('[data-select="fixture-1"]');
  await capture('20-partial');
  await press('#all-matching');
  await ok(
    'libraryUI.selection.size>380 && document.querySelectorAll("[data-select]").length===60',
  );
  await capture('21-all');
  if (!gallery) {
    await click('load-docs');
    await ok(
      'document.querySelectorAll("[data-select]:checked").length>60&&libraryUI.selection.size===390',
    );
    await click('sort-order');
    await ok('libraryUI.selection.size===390');
    await click('sort-order');
  }
  await click('clear-selection');
  await run('uploads.start([captureDelivery(docs[1],"workspace","/Projects/",true)])');
  await press('[data-select="fixture-0"]');
  await press('[data-select="fixture-1"]');
  await click('trash-doc');
  await capture('22-eligibility');
  await click('closemodal');
  await run('docs[8].previousLifecycle="archived"');
  await click('scope:trash');
  await press('#all-matching');
  await click('restore-doc');
  await capture('23-restore');
  await click('closemodal');
  await click('scope:active');
  await click('details:fixture-0');
  await run('$(".meta-scroll").scrollTop=300');
  await capture('24-identity');
  await click('settings');
  await click('section:storage');
  await run('for(let i=0;i<30;i++)window.pulse?.()');
  await comparison();
  await capture('25-comparison');
  await press('#continue-restore');
  await press('#replace-ack');
  await capture('26-replace');
  await click('closemodal');
  await seed();
  await click('settings');
  await click('section:storage');
  await click('export-workspace');
  await ok('$("#pref-feedback").textContent.includes("Export prepared")');
  await capture('27-size');
  await click('restore-workspace');
  await capture('28-limit');
  await click('closemodal');
  await focus('.settings-shell a');
  await capture('29-docs');
  await click('section:general');
  await capture('30-dark');
  await change('[data-pref="density"]', 'compact');
  await ok('!!$(".pref-row #pref-feedback.good")');
  await capture('31-saved');
  await run('Storage.prototype.setItem=()=>{throw Error("Quota")}');
  await change('[data-pref="density"]', 'balanced');
  await ok('prefs.density==="compact" && $("#pref-feedback").textContent.includes("failed")');
  await capture('32-error');
  await open();
  await seed();
  await click('settings');
  await click('section:storage');
  await click('clear-workspace');
  await ok('$("#commit-workspace").disabled');
  await capture('33-clear');
  await click('closemodal');
  await library();
  await focus('#library-search');
  await capture('34-library-focus');
  await seed();
  await finding();
  await focus('[data-action="resolve:recall"]');
  await capture('35-verify-focus');
  await click('resolve:recall');
  await focus('#confirm-decision');
  await capture('36-dialog-focus');
  await click('closemodal');
  await click('close-inspector');
  await size(1440, 900);
  await click('mode:three');
  await capture('37-three');
  await size(1280, 800);
  await library();
  await capture('38-library');
  await seed();
  await finding();
  await capture('39-inspector');
  await size(1024, 768);
  await library();
  await press('#all-matching');
  await capture('40-bulk');
  await click('settings');
  await click('section:storage');
  await comparison();
  await press('#continue-restore');
  await capture('41-restore');
  await size(768, 1024);
  await library();
  await capture('42-organization');
  await seed();
  await click('inspect');
  await click('tool:findings');
  await click('finding:level');
  await click('reopen:level');
  await click('finding:level');
  if (!gallery) await change('#finding-filter', 'open');
  await capture('43-finding');
  await click('context:level');
  await capture('44-context');
  await click('back-finding');
  await ok('tool().selected==="level"&&tool().open');
  if (!gallery) await ok('tool().filter==="open"&&$("#finding-filter").value==="open"');
  await capture('45-return');
  await click('md-context:level');
  await ok('!!$("#editor")');
  await click('back-finding');
  await click('close-inspector');
  await size(1024, 768);
  await capture('46-landscape');
  console.log(
    'PASS consolidated workflow, review, delivery, library, settings and tablet navigation',
  );
};
