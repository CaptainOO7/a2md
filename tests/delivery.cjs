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
      `[...document.querySelectorAll('.top,.dispatch,.main-head,.ship-row,.ship-dialog,.ship-actions,.ship-tools,.ship-controls,.dialog-actions,.main,.flow-actions,.run-actions,.ship-title,.pick-list')].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>[x.className,x.clientWidth,x.scrollWidth])`,
    );
    assert.deepEqual(overflow, [], name + ' ' + JSON.stringify(overflow));
    await ok('!$("#modal").open || $(".dialog").getBoundingClientRect().bottom<=innerHeight');
    if (gallery) await shot(name);
  };
  const setClock = async () =>
    js('uploads.clock={setInterval(fn){window.pulse=fn},clearInterval(){window.pulse=null}};true');
  const advance = async (n = 20) => js(`for(let i=0;i<${n};i++) window.pulse?.()`);
  const done = async () => {
    await advance();
    await ok('!uploads.current');
  };
  const draft = async () => {
    await press('#ack');
    await click('confirmsync');
  };
  const view = () => press('.delivery-link');
  const review = () => press('.ship-row [data-action^="open:"]');
  const prepare = () => press('[data-action^="deliver:"]');
  const back = () => press('.batch-back');
  const desktop = () => size(1920, 1080);
  const laptop = () => size(1280, 800);
  const tablet = () => size(768, 1024);
  await call('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await ok('matchMedia("(prefers-reduced-motion: reduce)").matches');
  await setClock();
  await capture('01-review');
  await click('sync');
  await ok(
    '$("#modal").open&&$("#ack")&&!$("#ack").checked&&document.activeElement.id==="destination"',
  );
  await capture('03-warning');
  await key('Tab', 9);
  await ok('document.activeElement.id==="browse-folders"');
  await key('Tab', 9);
  await ok('document.activeElement.id==="folder"');
  await key('Escape', 27);
  await ok(
    '!$("#modal").open && !delivery.runs.length && document.activeElement.dataset.action==="sync"',
  );
  await click('sync');
  await press('#ack');
  await js('markReviewed(D())');
  await click('confirmsync');
  await ok('!$("#ack").checked&&!delivery.runs.length');
  await click('closemodal');
  await click('inspect');
  await click('approve');
  await press('#confirm-decision');
  await click('close-inspector');
  await click('sync');
  await ok('approvedNow(D())&&!$("#ack")');
  await capture('02-approved');
  await change('#destination', 'research');
  await change('#browse-folders', '/Papers/');
  await input('#folder', '../bad');
  await ok('$("[data-action=confirmsync]").disabled&&$("#ship-error").textContent.length');
  await input('#folder', '/Papers//Evaluation/');
  await capture('04-folder');
  await laptop();
  await capture('25-laptop-dialog');
  await tablet();
  await capture('28-tablet-dialog');
  await desktop();
  // A quick sync stays in review until the user follows the activity link.
  const rememberWorkspace = () =>
    js(`window.reviewBeforeSync = {
    id:D().id, source:$('.paper-scroll'), editor:$('#editor'), mode, page, fit, ratio, md:D().md, revision:D().revision
  };true`);
  const stillReviewing = () =>
    ok(`screen==='workspace' && stage==='review' && !$('#modal').open &&
    reviewBeforeSync.id===D().id && reviewBeforeSync.source===$('.paper-scroll') &&
    reviewBeforeSync.editor===$('#editor') && mode===reviewBeforeSync.mode &&
    page===reviewBeforeSync.page && fit===reviewBeforeSync.fit && ratio===reviewBeforeSync.ratio`);
  const activeInReview = async () => {
    await stillReviewing();
    await ok(
      '$(".delivery-link").textContent.includes("Synchronizing") && $(".main-head .tag").textContent.includes("Synchronizing")',
    );
  };
  const completedInReview = async () => {
    await stillReviewing();
    await ok(
      '$("#toast").textContent.includes("Sync finished") && $(".delivery-link").textContent.includes("Sync results")',
    );
  };
  await rememberWorkspace();
  await click('confirmsync');
  await ok('uploads.current && $("#editor") && !$("#modal").open');
  await advance(9);
  await activeInReview();
  if (gallery) await shot('31-quick-sync-review');
  await view();
  await ok('screen==="deliveries" && viewedDelivery===uploads.current');
  await capture('05-progress');
  await advance(11);
  await ok(
    'delivery.files[0].folder==="/Papers/Evaluation/" && delivery.files[0].review==="Approved"',
  );
  await capture('06-success');
  await review();
  const owner = await js('D().id');
  await edit('## Reviewer notes');
  await ok('deliveryLabel(D())==="Unsynced changes"&&!approvedNow(D())');
  await capture('07-unsynced');
  await click('sync');
  await draft();
  await ok('$("#modal").open && uploads.current.jobs[0].status==="conflict"');
  await capture('13-conflict');
  await laptop();
  await capture('27-laptop-conflict');
  await desktop();
  await click('keep');
  await done();
  await view();
  await ok('delivery.files[0].filename.endsWith("-2.md")&&delivery.files.length===2');
  await capture('14-keep-both');
  await review();
  for (const [choice, name] of [
    ['replace', '15-replaced'],
    ['skip', '16-skipped'],
  ]) {
    await click('sync');
    await draft();
    await click(choice);
    await done();
    await view();
    await ok('delivery.files.length===2&&delivery.history[0].decision==="' + choice + '"');
    await capture(name);
    await review();
  }
  await click('sync');
  await rememberWorkspace();
  await change('#destination', 'personal');
  await draft();
  await activeInReview();
  await js('window.sameEditor=$("#editor");sameEditor.focus()');
  await edit('A local edit made during delivery.');
  await js('sameEditor.setSelectionRange(12,19)');
  await advance(10);
  await activeInReview();
  await done();
  await completedInReview();
  await ok(
    'delivery.files[0].md===reviewBeforeSync.md && delivery.files[0].revision===reviewBeforeSync.revision && D().revision>delivery.files[0].revision',
  );
  await ok(
    'sameEditor===$("#editor")&&sameEditor.selectionStart===12&&sameEditor.selectionEnd===19&&delivery.files[0].revision===2&&!delivery.files[0].md.includes("local edit made")&&deliveryLabel(D())==="Unsynced changes"',
  );
  console.log(
    'PASS draft gate, stale approval, approved delivery, folders, responsive dialogs, conflicts, snapshot isolation and editor continuity',
  );
  await click('new');
  await click('sample');
  await click('tools-link');
  await click('fixture:demo');
  await click('sample');
  await click('tools-link');
  await click('fixture:failure');
  await click('convert');
  await click('open:' + owner);
  await click('sync');
  await change('#destination', 'workspace');
  await draft();
  await ok('!!scheduler.current&&!!uploads.current&&!!$(".run-entry")&&!!$(".delivery-link")');
  await click('sync');
  await ok('screen==="deliveries"&&delivery.runs.length===6');
  await click('stopship');
  await ok('!uploads.current&&delivery.history[0].outcome==="canceled"');
  await press('.run-entry');
  await until('!scheduler.current');
  await press('.item:first-child button');
  await click('inspect');
  await click('approve');
  await press('#confirm-decision');
  await click('close-inspector');
  await back();
  await prepare();
  await ok('document.querySelectorAll("[data-pick]").length===3');
  await press('[data-pick]');
  await capture('08-selection');
  await press('#approved-only');
  await ok('document.querySelectorAll("[data-pick]:checked").length===1&&!$("#ack")');
  await capture('10-approved-only');
  await click('confirmsync');
  await ok('uploads.current.jobs.length===1&&uploads.current.jobs[0].snapshot.approved');
  await done();
  await press('.ship-actions [data-action^="visit:"]');
  await click('settings');
  await click('section:tools');
  await click('simulate-failure');
  await press('#pick-all');
  await input('#folder', '/Projects/Release notes/');
  await ok('!!$("#armed")');
  await ok('$("#gate").textContent.includes("3 unresolved")');
  await press('#ack');
  await capture('09-batch');
  await click('confirmsync');
  await advance(27);
  await ok('viewedDelivery.jobs.map(j=>j.status).join()==="succeeded,synchronizing,queued"');
  await capture('11-sequential');
  await laptop();
  await capture('26-laptop-progress');
  await desktop();
  await review();
  await edit('Review continued while sending the batch.');
  await capture('12-background');
  await view();
  await advance(25);
  await ok('!uploads.current&&viewedDelivery.jobs[2].status==="failed"');
  await capture('17-mixed');
  await tablet();
  await capture('29-tablet-results');
  await desktop();
  await press('.ship-row:last-child [data-action^="open:"]');
  await edit('Changes after failure');
  await view();
  await press('[data-action^="retryship:"]');
  await capture('18-retry');
  await press('#ack');
  await click('retrydelivery');
  await done();
  await ok(
    'delivery.history[0].revision===1 && delivery.history[1].outcome==="failed" && delivery.history[0].jobId===delivery.history[1].jobId',
  );
  await click('nav:cloud');
  await capture('19-cloud');
  await tablet();
  await capture('30-tablet-cloud');
  await desktop();
  await input('#remote-destination', 'personal');
  await capture('20-older');
  await press('[data-action^="snapshot:"]');
  await ok('$(".copy-text").textContent===delivery.files.find(f=>f.destination==="personal").md');
  await capture('21-snapshot');
  await click('closemodal');
  await input('#remote-search', 'missing');
  await ok('!!$(".ship-empty")');
  await click('audit');
  await capture('22-history');
  await input('#remote-outcome', 'failed');
  await ok('document.querySelectorAll(".remote-row").length===1');
  await click('open:' + owner);
  await press('.main-head .tag');
  await capture('23-document-history');
  await ok('historyDoc==="' + owner + '"&&document.querySelectorAll(".remote-row").length===6');
  console.log(
    'PASS conversion concurrency, batch selection, ordered failure and retry, cloud copies and history',
  );
  await click('open:' + owner);
  await click('sync');
  await input('#folder', '/Recovery/');
  await draft();
  await advance(4);
  await open();
  await setClock();
  await view();
  await ok(
    '!uploads.current&&viewedDelivery.jobs[0].status==="interrupted"&&delivery.files.length===7',
  );
  await capture('24-interrupted');
  await press('[data-action^="retryship:"]');
  await press('#ack');
  await click('retrydelivery');
  await done();
  await open();
  await ok(
    'delivery.files.length===8 && !uploads.current && delivery.history[0].outcome==="succeeded"',
  );
  // Finish a draft while reviewing another document in a different layout.
  await setClock();
  await click('open:' + owner);
  await click('sync');
  await input('#folder', '/Navigation/');
  await draft();
  const sending = await js('uploads.current.id');
  const other = await js('docs.find(d=>d.id!==D().id).id');
  await click('open:' + other);
  await click('mode:three');
  await rememberWorkspace();
  await ok('mode==="three" && !!reviewBeforeSync.source && !!reviewBeforeSync.editor');
  await done();
  await completedInReview();
  await ok('D().md===reviewBeforeSync.md && delivery.files[0].docId!==' + JSON.stringify(other));
  await view();
  assert.equal(await js('viewedDelivery.id'), sending);
  await ok('screen==="deliveries" && viewedDelivery.jobs[0].status==="succeeded"');
  console.log(
    'PASS quick sync stays in review through edits and document switches, progress and results open explicitly',
  );
  await js('Storage.prototype.setItem=()=>{throw Error("quota")};save()');
  await ok('!$("#storage-warning").hidden');
  console.log('PASS reload, explicit recovery, persisted remote files and storage error');
};
