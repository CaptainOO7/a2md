module.exports = async ({ js, call, wait, size, shot, open, click, assert, fs }) => {
  const ok = async (s) => assert(await js(s), s);
  const until = async (s) => {
    for (let i = 0; i < 210; i++) {
      if (await js(s)) return;
      await wait(125);
    }
    throw Error(s);
  };
  const capture = async (name) => {
    await shot(name);
    const overflow = await js(
      `[...document.querySelectorAll('.flow,.flow-inner,.item,.flow-actions,.top,.main,.workspace,.pane-head,.pane-foot,.flow-title,.issue')].filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.className)`,
    );
    assert.deepEqual(overflow, []);
  };
  const press = async (selector) => {
    await js(`document.querySelector('${selector}').click()`);
    await wait(100);
  };
  const file = async (names) => {
    const dir = fs.mkdtempSync(process.cwd() + '/fixture-');
    const paths = names.map((n) => {
      let path = dir + '/' + n;
      fs.writeFileSync(path, n.startsWith('empty') ? '' : Buffer.from(pdf.data, 'base64'));
      return path;
    });
    const { root } = await call('DOM.getDocument');
    const { nodeId } = await call('DOM.querySelector', { nodeId: root.nodeId, selector: '#file' });
    await call('DOM.setFileInputFiles', { nodeId, files: paths });
    await until('!checking');
  };
  const pdf = await call('Page.printToPDF', { printBackground: true });
  await capture('15-review');
  await click('new');
  await capture('01-import');
  await file(['Research brief.pdf']);
  await capture('02-single');
  await click('tools-link');
  await click('fixture:failure');
  await click('sample');
  await file(['Design specifications.pdf']);
  await capture('03-batch');
  await size(1280, 800);
  await capture('11-preparation');
  await size(768, 1024);
  await capture('14-tablet');
  await size(1920, 1080);
  await file(['Notes.txt', 'empty-handout.pdf']);
  await capture('04-validation');
  await click('convert');
  await until('selectedRun.items[1].percent>=28');
  await capture('06-batch-running');
  await size(1280, 800);
  await capture('12-running');
  await size(1920, 1080);
  await until('!scheduler.current');
  await ok('totals(selectedRun).converted===3 && totals(selectedRun).failed===1');
  await capture('07-mixed');
  await press('[data-action^="retry:"]');
  await until('!scheduler.current');
  await ok('docs.length===7 && totals(selectedRun).converted===4');
  await capture('09-success');
  await size(1280, 800);
  await capture('13-results');
  await size(1920, 1080);
  await press('.item:nth-child(3) button');
  await capture('10-batch-review');
  await js(`$('#editor').value+=' edited';$('#editor').dispatchEvent(new Event('input'))`);
  await press('.batch-back');
  await press('.item:nth-child(3) button');
  await ok('D().md.endsWith(" edited") && !currentCopy(D())');
  await click('new');
  await click('sample');
  await click('convert');
  await until('selectedRun.items[0].percent>=40');
  await capture('05-scanning');
  await until('stage==="review"');
  await ok('mode==="split"&&!currentCopy(D())');
  await click('new');
  await click('sample');
  await file(['Field observations.pdf']);
  await click('sample');
  await click('convert');
  await until('selectedRun.items[1].percent>=8');
  await open();
  await ok(
    'totals(selectedRun).interrupted===2 && totals(selectedRun).converted===1 && !scheduler.current',
  );
  await capture('08-interrupted');
  await ok(
    '!canRetry(selectedRun.items[1]) && canRetry(selectedRun.items[2]) && !localStorage.getItem(storageKey).includes("blob:")',
  );
  await ok(
    'docs.some(d=>d.md.endsWith(" edited") && findRun(d.runId).items.some(i=>i.reviewId===d.id))',
  );
  console.log('PASS gallery, mixed recovery, sequential completion, edits, reload');
};
