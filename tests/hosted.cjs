// Use synthetic records only. The launcher always supplies a fresh browser profile.
module.exports = async ({ js, click, shot, wait, call, fs, assert, open, baseURL }) => {
  const until = async (expr) => {
    for (let i = 0; i < 200; i++) {
      await wait(100);
      if (await js(expr)) return;
    }
    throw Error(expr);
  };
  const press = (selector) => js(`$(${JSON.stringify(selector)}).click()`);
  assert.equal(await js('location.href'), baseURL);
  assert.equal(await js('document.title'), 'a2md — Document workspace');
  const files = await js(`[...document.querySelectorAll('link[rel=stylesheet],script[src]')]
    .map(el=>el.href || el.src)`);
  assert.equal(new Set(files).size, 17);
  assert(files.every((url) => url.startsWith(baseURL)));
  assert(await js('docs.length===3 && !!$(".paper") && $("#editor").value===D().md'));
  await click('new');
  await click('tools-link');
  await click('fixture:demo');
  await click('convert');
  await until('!scheduler.current && D().verificationDemo && !!$("#editor")');
  await click('inspect');
  await click('tool:findings');
  await click('finding:level');
  assert(await js('page===2 && !!$(".fixture .mapped") && !!$("#highlight .mapped")'));
  await shot('01-verification');
  await js(`$("#editor").value=D().md.replace('| F1 score','| Recall | 0.77 | 0.83 |\\n| F1 score')+
    '\\nAsk two independent reviewers to assess disputed passages before adding them to the reference set.';
    $("#editor").dispatchEvent(new Event('input'))`);
  for (const id of ['recall', 'paragraph', 'level']) {
    await click('finding:' + id);
    await click((id === 'level' ? 'dismiss-finding:' : 'resolve:') + id);
    if (id === 'level') await js('$("#reason").value="Keep editorial hierarchy"');
    await press('#confirm-decision');
  }
  await click('approve');
  await press('#confirm-decision');
  assert(await js('approvedNow(D()) && !blockers(D()).length'));
  await click('sync');
  await click('confirmsync');
  await until('delivery.files.length===1 && matchesCopy(delivery.files[0],D())');
  await click('nav:documents');
  assert.equal(await js('document.querySelectorAll(".doc-name").length'), 4);
  await shot('02-library');
  await click('settings');
  await click('section:storage');
  const dir = fs.mkdtempSync(process.cwd() + '/download-');
  await call('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });
  await click('export-workspace');
  for (let i = 0; i < 100 && !fs.readdirSync(dir).some(f => f.endsWith('.json')); i++)
    await wait(100);
  const file = dir + '/' + fs.readdirSync(dir).find(f => f.endsWith('.json'));
  const saved = JSON.parse(fs.readFileSync(file, 'utf8')).workspace;
  assert.equal(saved.docs.length, 4);
  // Ensure replacement has an observable effect even when the browser reloads.
  await js('docs[0].md+=" disposable change";save();true');
  assert.notDeepEqual(await js('JSON.parse(localStorage.getItem(storageKey))'), saved);
  await click('restore-workspace');
  const { root } = await call('DOM.getDocument');
  const { nodeId } = await call('DOM.querySelector', { nodeId: root.nodeId, selector: '#restore-file' });
  await call('DOM.setFileInputFiles', { nodeId, files: [file] });
  await until('!$("#continue-restore").disabled');
  await shot('03-restore');
  await press('#continue-restore');
  await press('#replace-ack');
  await press('#commit-workspace');
  await wait(600);
  await until('typeof replacing!=="undefined" && !replacing && !!$(".main")');
  const check = async () => {
    assert.deepEqual(await js('JSON.parse(localStorage.getItem(storageKey))'), saved);
    assert.deepEqual(await js('JSON.parse(workspaceText(workspaceData()))'), saved);
  };
  await check();
  await open();
  await check();
  console.log('PASS', baseURL, 'assets, demo, review, approval, delivery, library, export, replacement and reload');
};
