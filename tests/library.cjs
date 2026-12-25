// Both suites drive the same UI. Gallery mode additionally captures every checkpoint.
module.exports = async ({ js, call, wait, open, click, assert, size, shot }, gallery = false) => {
  const ok = async (expr) => assert(await js(expr), expr);
  const press = async (selector) => {
    await js(`$(${JSON.stringify(selector)}).click()`);
    await wait(60);
  };
  const input = async (selector, value, event = 'input') =>
    js(
      `(()=>{const el=$(${JSON.stringify(selector)});el.value=${JSON.stringify(value)};el.dispatchEvent(new Event('${event}',{bubbles:true}))})()`,
    );
  const change = (s, v) => input(s, v, 'change');
  const edit = async (text) => input('#editor', (await js('D().md')) + '\n\n' + text);
  const key = async (key, code) => {
    for (const type of ['keyDown', 'keyUp'])
      await call('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code });
    await wait(70);
  };
  const until = async (expr) => {
    for (let n = 0; n < 270; n++) {
      if (await js(expr)) return;
      await wait(100);
    }
    throw Error(expr);
  };
  const capture = async (name) => {
    await wait(100);
    const overflow = await js(
      `[...document.querySelectorAll('.documents,.library-scroll,.library-filters,.scope-strip,.meta-scroll,.top,.dispatch,.main-head,.ship-row,.ship-dialog,.ship-actions,.ship-tools,.ship-controls,.dialog-actions,.main,.flow-actions,.run-actions,.ship-title,.pick-list')].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>[x.className,x.clientWidth,x.scrollWidth])`,
    );
    await ok('document.documentElement.scrollWidth<=innerWidth');
    assert.deepEqual(overflow, [], name + ' ' + JSON.stringify(overflow));
    await ok('!$("#modal").open || $(".dialog").getBoundingClientRect().bottom<=innerHeight');
    if (gallery) {
      if (name !== '22-restored' && (await js('!$("#modal").open')))
        await until('!$("#toast .toast")');
      await shot(name);
    }
  };
  const setClock = async () =>
    js('uploads.clock={setInterval(fn){window.pulse=fn},clearInterval(){window.pulse=null}};true');
  const advance = async (n = 20) => js(`for(let i=0;i<${n};i++) window.pulse?.()`);
  const desktop = () => size(1920, 1080);
  const laptop = () => size(1280, 800);
  const tablet = () => size(768, 1024);
  await call('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await ok('matchMedia("(prefers-reduced-motion: reduce)").matches');
  await setClock();
  const submit = () => press('#library-form [type=submit]');
  const search = (v) => input('#library-search', v);
  const field = (k, v) => change('[data-field="' + k + '"]', v);
  const pick = (id) => press('[data-select="' + id + '"]');
  const menu = async (id, action) => {
    await click('doc-menu:' + id);
    await press('#library-form [data-action="' + action + ':' + id + '"]');
  };
  const escape = () => key('Escape', 27);
  const timed = async (label, expr) =>
    console.log(
      label,
      await js(
        `(()=>{const start=performance.now();${expr};document.body.offsetHeight;return performance.now()-start})()`,
      ),
      'ms',
    );
  await click('nav:documents');
  await capture('01-default');
  await js(`(()=>{
 const groups=['Research','Field notes','Design systems','Engineering','Publications'].map(n=>saveName(library.collections,n).id);
 const tags=['Reference','Benchmark','Methods','Editorial','Planning','Accessibility','Dataset'].map(n=>saveName(library.tags,n).id);
 const names=['Retrieval quality','Field observations','Typography audit','Latency budget','Evaluation protocols','Model comparison','Seasonal variation','Interaction patterns','Pipeline architecture','Annotation guide','Corpus analysis','Sensor calibration','Color and contrast','Storage estimates','Study brief','Ranking experiments','Sampling strategy'];
 docs.length=0;active=0;
 for(let i=0;i<500;i++){
 const stem=names[i%names.length]+' — '+String(i+1).padStart(3,'0');
 const date=new Date(Date.UTC(2026,9,28)-i*3600000).toISOString();
 const d={id:'fixture-'+i,name:stem+['.pdf','.pptx','.png'][i%3],output:stem+'.md',type:['PDF','PPT','IMG'][i%3],pages:2,size:'1.4 MB',md:'# '+stem+'\\n\\n'+(i%7?'Research observations':'Spectroscopy reference'),revision:2+i%8,createdAt:date,modifiedAt:date,collectionId:groups[i%5],tagIds:[tags[i%7],tags[(i+2)%7]],imported:i%4===1,lifecycle:i%9===8?'trash':i%9===7?'archived':'active'};
 initReview(d);
 if(i%6===0)approveRevision(d,d.revision);
 if(i%6===1)markReviewed(d);
 if(i%6===2)d.review.started=true;
 if(i%6===3){approveRevision(d,d.revision);editMarkdown(d,d.md+' amended')}
 docs.push(d)}
 initializeLibrary(library,docs);render();
 for(const dest of ['workspace','research']){
 uploads.start((dest==='workspace'?[0,3,5,10]:[0]).map(i=>captureDelivery(docs[i],dest,'/',true)));
 for(let i=0;i<90;i++)window.pulse?.()}
 editMarkdown(docs[5],docs[5].md+' revised');save()
})()`);
  await timed('500 records, initial list', 'render()');
  await ok('libraryUI.matches.length>380&&document.querySelectorAll("tr[data-doc]").length===60');
  await capture('02-dense');
  await timed(
    'Search',
    '$("#library-search").value="Retrieval";$("#library-search").dispatchEvent(new Event("input",{bubbles:true}))',
  );
  await capture('03-filename');
  await search('spectroscopy');
  await ok('!!$(".matched")');
  await capture('04-markdown');
  const group = await js('library.collections[0].id');
  await field('collection', group);
  await field('review', 'Approved');
  await ok(
    'libraryUI.matches.length>0&&libraryUI.matches.every(id=>approvedNow(localBy(id))&&localBy(id).collectionId===library.collections[0].id)',
  );
  await capture('05-combined');
  await click('clear-library');
  await timed(
    'Sort',
    'const s=$("[data-field=sort]");s.value="name";s.dispatchEvent(new Event("change",{bubbles:true}))',
  );
  await click('sort-order');
  await capture('06-sort');
  await search('Nonexistent manuscript');
  await capture('07-no-results');
  await click('collection:' + group);
  await capture('08-collection');
  await timed('Select all filtered', '$("#all-matching").click()');
  await ok('libraryUI.selection.size===libraryUI.matches.length&&libraryUI.selection.size>60');
  await click('clear-library');
  await ok('!libraryUI.selection.size');
  await field('sort', 'modifiedAt');
  await click('sort-order');
  await click('create-group:collections');
  await input('#group-name', 'Lab notebooks');
  await capture('09-create');
  await submit();
  const created = await js('library.collections.at(-1).id');
  await click('manage:collections');
  await click('rename-group:collections:' + created);
  await input('#group-name', 'Lab reports');
  await capture('10-rename');
  await submit();
  await ok('library.collections.at(-1).name==="Lab reports"');
  await click('manage:collections');
  await click('drop-group:collections:' + created);
  await capture('11-delete-collection');
  await submit();
  await ok('library.collections.length===5&&docs.length===500');
  await menu('fixture-0', 'add-tags');
  await input('#new-group', 'Peer review');
  await capture('12-tags');
  await submit();
  await ok('docs[0].tagIds.length===3&&approvedNow(docs[0])');
  await click('filter-library');
  await press('.tag-options input');
  await submit();
  await ok(
    'libraryUI.tags.length===1&&libraryUI.matches.every(id=>localBy(id).tagIds.includes(library.tags[0].id))',
  );
  await capture('13-tag-filter');
  await click('clear-library');
  await timed('Inspector', '$(".doc-name").click()');
  await capture('14-inspector');
  await js('$(".meta-scroll").scrollTop=2000');
  await ok('document.querySelectorAll(".remote-detail").length===2');
  await capture('15-copies');
  await click('details:fixture-1');
  await capture('16-unavailable');
  await escape();
  await ok('$("#metadata").hidden&&document.activeElement.dataset.action==="details:fixture-1"');
  await click('details:fixture-0');
  await click('untag:' + (await js('library.tags.at(-1).id')));
  await ok('docs[0].tagIds.length===2&&approvedNow(docs[0])&&docs[0].revision===2');
  await click('close-details');
  for (const i of [0, 2, 4]) await pick('fixture-' + i);
  await capture('17-selection');
  await click('move-doc');
  await change('#move-target', group);
  await capture('18-move');
  await submit();
  await ok('docs[2].collectionId===docs[0].collectionId');
  if (!(await js('libraryUI.selection.size')))
    for (const i of [0, 2, 4]) await pick('fixture-' + i);
  await click('add-tags');
  await press('.tag-options input');
  await capture('19-bulk-tags');
  await submit();
  await ok('docs[2].tagIds.includes(library.tags[0].id)');
  await click('scope:archived');
  await capture('20-archived');
  await click('scope:trash');
  await capture('21-trash');
  await press('tr [data-action^="restore-doc:"]');
  await submit();
  await capture('22-restored');
  await press('[data-select]');
  await click('delete-doc');
  await capture('23-delete');
  await escape();
  await ok('docs.length===500&&!$("#modal").open');
  await click('scope:active');
  await laptop();
  await capture('29-laptop');
  await press('.doc-name');
  await capture('30-laptop-details');
  await escape();
  await press('[data-select]');
  await pick('fixture-2');
  await capture('31-laptop-bulk');
  await click('clear-selection');
  await tablet();
  await capture('32-tablet');
  await search('Retrieval');
  await field('collection', group);
  await press('.doc-name');
  await capture('33-tablet-details');
  await escape();
  await click('clear-library');
  await click('scope:trash');
  await press('[data-select]');
  await click('delete-doc');
  await capture('34-tablet-delete');
  await escape();
  await desktop();
  console.log('PASS large library, search, organization, selection, responsive layouts and focus');
  await click('scope:active');
  await click('filter-library');
  await field('format', 'PDF');
  await field('source', 'Mock source');
  await submit();
  await ok(
    'libraryUI.matches.length>0&&libraryUI.matches.every(id=>localBy(id).type==="PDF"&&!localBy(id).imported)',
  );
  await click('clear-library');
  await search('retrieval');
  await pick('fixture-0');
  await js('$(".library-scroll").scrollTop=270');
  await wait(120);
  await click('details:fixture-51');
  await press('#metadata [data-action^="open:"]');
  await ok('D().id==="fixture-51"&&!!$("#editor")');
  await press('.review-links [data-action="nav:documents"]');
  await ok(
    'libraryUI.selection.size===1&&$("#library-search").value==="retrieval"&&$(".library-scroll").scrollTop>100',
  );
  await open();
  await ok('docs.length===500&&approvedNow(docs[0])&&docs[2].tagIds.includes(library.tags[0].id)');
  await js('localStorage.clear()');
  await open();
  await setClock();
  const file = async (selector, name = 'Signal analysis.pdf') =>
    js(
      `(()=>{const dt=new DataTransfer();dt.items.add(new File(['test'],${JSON.stringify(name)},{lastModified:100}));const input=$(${JSON.stringify(selector)});input.files=dt.files;input.dispatchEvent(new Event("change",{bubbles:true}))})()`,
    );
  await click('new');
  await file('#file');
  await until('!checking&&draft.length===1');
  await click('sample');
  await click('convert');
  await click('nav:documents');
  const seed = await js('docs[0].id');
  await menu(seed, 'library-sync');
  if (await js('!!$("#ack")')) await press('#ack');
  await click('confirmsync');
  await ok(
    '!!uploads.current&&!!scheduler.current&&viewedDelivery.fromLibrary&&!viewedDelivery.batchId',
  );
  await press('.ship-actions [data-action="nav:documents"]');
  await menu(seed, 'trash-doc');
  await ok('!!$("#library-form [data-action=blocked-run]")&&!$("#library-form [type=submit]")');
  await capture('24-guard');
  await escape();
  await pick(seed);
  await pick(await js('docs[1].id'));
  await click('trash-doc');
  await ok('$("#library-form").textContent.includes("1 eligible · 1 blocked")');
  await escape();
  await click('clear-selection');
  const lifecycle = async (id, action) => {
    await menu(id, action + '-doc');
    await submit();
  };
  await lifecycle(seed, 'archive');
  await advance();
  await ok('delivery.files.length===1&&delivery.files[0].md===localBy(delivery.files[0].docId).md');
  await click('scope:archived');
  await lifecycle(seed, 'trash');
  await click('scope:trash');
  await lifecycle(seed, 'restore');
  await ok('localBy(delivery.files[0].docId).lifecycle==="archived"');
  await click('scope:archived');
  await lifecycle(seed, 'restore');
  await until('!scheduler.current');
  await open();
  await setClock();
  await click('nav:documents');
  const [first, second] = await js('runs[0].items.map(i=>i.reviewId)');
  await click('details:' + first);
  await ok('!!$("#metadata [data-action^=relink]")');
  await js(
    'window.original=localBy(libraryUI.detail);approveRevision(original,original.revision);window.beforeAttach=JSON.stringify([original.id,original.revision,original.md,original.review,docs.length]);save()',
  );
  await click('relink:' + first);
  await file('#original', 'Other.pdf');
  await submit();
  await ok('!!$("#library-error").textContent&&!original.url');
  await file('#original');
  await submit();
  await until('!!original.url');
  await ok(
    'beforeAttach===JSON.stringify([original.id,original.revision,original.md,original.review,docs.length])',
  );
  await click('close-details');
  await pick(first);
  await pick(second);
  await click('library-sync');
  await press('#approved-only');
  await ok('document.querySelectorAll("[data-pick]:checked").length===1&&!$("#ack")');
  await press('#pick-all');
  await ok('$("#ack")&&!$("#ack").checked');
  await capture('25-bulk-delivery');
  await escape();
  await click('settings');
  await click('section:tools');
  await click('simulate-failure');
  await ok('!!$("#armed")');
  await press('#ack');
  await click('confirmsync');
  await ok(
    'viewedDelivery.jobs.map(j=>j.status).join()==="synchronizing,queued"&&!viewedDelivery.batchId',
  );
  const run = await js('viewedDelivery.id');
  await advance(40);
  await ok('viewedDelivery.jobs.map(j=>j.status).join()==="succeeded,failed"');
  await press('.ship-actions [data-action="nav:documents"]');
  await ok('libraryUI.selection.size===2');
  await click('clear-selection');
  const sent = await js('viewedDelivery.jobs[0].snapshot.docId');
  await menu(sent, 'library-sync');
  if (await js('!!$("#ack")')) await press('#ack');
  await click('confirmsync');
  await ok('uploads.current.jobs[0].status==="conflict"');
  await press('.ship-row [data-action^="conflict:"]');
  await click('skip');
  await press('.ship-actions [data-action="nav:documents"]');
  await pick(first);
  await pick(second);
  await click('trash-doc');
  await submit();
  await click('scope:trash');
  await press('#all-matching');
  await click('delete-doc');
  await escape();
  await ok('docs.filter(d=>d.lifecycle==="trash").length===2');
  await click('delete-doc');
  await submit();
  await open();
  await click('nav:cloud');
  await ok('delivery.files.length===2&&$(".main").textContent.includes("Local document deleted")');
  await capture('26-cloud-retained');
  await click(
    'snapshot:' +
      (await js(
        'delivery.files.find(f=>f.docId===library.deleted.find(x=>x.id===f.docId)?.id).id',
      )),
  );
  await ok('!!$(".copy-text").textContent&&!$("#modal [data-action=localcopy]")');
  await escape();
  await click('nav:history');
  await ok('$(".main").textContent.includes("Local document deleted")');
  await click('visit:' + (await js('runs[0].id')));
  await ok(
    '!reviewBatch(runs[0],docs).results.length&&$(".main").textContent.includes("Local document deleted")',
  );
  await click('nav:history');
  await click('audit');
  await ok('$(".main").textContent.includes("Local document deleted")');
  await capture('27-history');
  await js(`showDelivery(deliveryBy("${run}"))`);
  await ok(
    '!$(".ship-row [data-action^=retryship]")&&!$(".ship-row [data-action^=open]")&&!$("[data-action=again]")',
  );
  await click('nav:documents');
  await press('#all-matching');
  await click('trash-doc');
  await submit();
  await click('scope:trash');
  await press('#all-matching');
  await click('delete-doc');
  await submit();
  await open();
  await ok('!docs.length&&delivery.files.length===2&&stage==="import"&&library.deleted.length>=3');
  await click('nav:documents');
  await capture('28-empty-library');
  await click('new');
  await click('sample');
  await ok('draft.length===1');
  await js('Storage.prototype.setItem=()=>{throw Error("quota")};save()');
  await ok('!$("#storage-warning").hidden');
  console.log(
    'PASS review return, concurrent queues, source recovery, delivery, conflict, lifecycle, deleted references, empty reload and quota feedback',
  );
};
