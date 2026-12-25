module.exports = async (
  { js, call, wait, open, click, assert, size, shot, fs },
  gallery = false,
  backupOnly = false,
) => {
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
      `[...document.querySelectorAll('.settings-shell,.settings-scroll,.settings-content,.settings-rail,.pref-row,.storage-stats,.pref-note,.documents,.library-scroll,.library-filters,.scope-strip,.meta-scroll,.top,.dispatch,.main-head,.ship-row,.ship-dialog,.ship-actions,.ship-tools,.ship-controls,.dialog-actions,.main,.flow-actions,.run-actions,.ship-title,.pick-list')].filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>[x.className,x.clientWidth,x.scrollWidth])`,
    );
    await ok('document.documentElement.scrollWidth<=innerWidth');
    assert.deepEqual(overflow, [], name + ' ' + JSON.stringify(overflow));
    await ok('!$("#modal").open || $(".dialog").getBoundingClientRect().bottom<=innerHeight');
    if (gallery) {
      if (await js('!$("#modal").open')) await until('!$("#toast .toast")');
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
  const { fixture, workspaceText } = require('./settings-fixture.cjs');
  const escKey = () => key('Escape', 27);
  const pref = (k, v) => change('[data-pref="' + k + '"]', v);
  const section = async (id) => {
    if (await js('compact.matches')) await change('#category-picker', id);
    else await click('section:' + id);
    await ok('sectionId==="' + id + '"');
  };
  const controls = () => click('settings');
  const storage = async () => {
    await controls();
    await section('storage');
  };
  const seed = async (w) => {
    await js('localStorage.setItem(storageKey,' + JSON.stringify(workspaceText(w)) + ')');
    await open();
  };
  const fixtureState = fixture();
  if (!backupOnly) {
    const legacy = structuredClone(fixtureState);
    legacy.prefs = {
      sidebarChoice: { desktop: false },
      destination: 'Demo cloud workspace',
      folder: '/Documents/Markdown/',
    };
    await seed(legacy);
    assert.deepEqual(
      await js('JSON.parse(workspaceText({...workspaceData(),prefs:null}))'),
      JSON.parse(workspaceText({ ...legacy, prefs: null })),
    );
    await controls();
    await ok('document.querySelectorAll(".settings-tab").length===8&&screen==="settings"');
    await capture('01-general');
    await section('editor');
    await capture('02-editor');
    await pref('layout', 'three');
    await pref('fit', 'width');
    await pref('thumbs', 'false');
    await pref('wrapped', 'false');
    await section('review');
    await capture('05-review');
    await pref('inspector', 'open');
    await section('general');
    await pref('density', 'compact');
    await capture('03-compact');
    await ok('document.body.classList.contains("dense")');
    await pref('density', 'balanced');
    await pref('startup', 'documents');
    await capture('09-saved');
    await click('settings-back');
    await ok('mode==="split"&&fit==="page"&&wrapped&&thumbs&&!tool().open');
    await click('open:' + fixtureState.docs[1].id);
    await ok('mode==="three"&&fit==="width"&&!wrapped&&!thumbs&&tool().open');
    await open();
    await ok('screen==="documents"&&prefs.layout==="three"');
    await input('#library-search', 'Study');
    await controls();
    await click('settings-back');
    await ok('$("#library-search").value==="Study"');
    await controls();
    await pref('startup', 'new');
    await open();
    await ok('stage==="import"');
    await controls();
    await pref('startup', 'last');
    await section('review');
    await pref('inspector', 'closed');
    await section('editor');
    await pref('layout', 'split');
    await click('open:' + fixtureState.docs[0].id);
    await click('next');
    await click('wrap');
    await click('inspect');
    await js('$("#editor").setSelectionRange(4,11);ratio=47');
    await controls();
    await section('editor');
    await pref('fit', 'actual');
    await click('settings-back');
    await ok(
      'D().revision===2&&approvedNow(D())&&tool().open&&page===2&&ratio===47&&fit==="width"&&wrapped&&$("#editor").selectionStart===4',
    );
    await controls();
    await section('conversion');
    await capture('04-conversion');
    await section('delivery');
    await capture('06-delivery');
    await pref('destinationId', 'research');
    await input('#new-folder', '../bad');
    await click('folder-submit');
    await ok('!!$("#folder-error").textContent&&prefs.folder==="/Papers/"');
    await input('#new-folder', '/Papers/Evaluation/');
    await capture('07-folder');
    await click('folder-submit');
    await input('#new-folder', '/papers/evaluation');
    await click('folder-submit');
    await ok('prefs.folder==="/Papers/Evaluation/"&&destinationBy("research").folders.length===4');
    await open();
    await ok('prefs.destinationId==="research"&&fit==="actual"&&D().verificationDemo');
    await click('sync');
    await ok('$("#folder").value==="/Papers/Evaluation/"');
    await escKey();
    await controls();
    await click('reset-prefs');
    await capture('10-reset');
    await key('Tab', 9);
    await ok('!!document.activeElement.closest("#modal")');
    await escKey();
    await ok('document.activeElement.dataset.action==="reset-prefs"&&prefs.fit==="actual"');
    await js('window.retained=workspaceText({...workspaceData(),prefs:null})');
    await click('reset-prefs');
    await press('#reset-confirm');
    await ok(
      'prefs.fit==="page"&&prefs.wrapped&&prefs.inspector==="closed"&&retained===workspaceText({...workspaceData(),prefs:null})',
    );
    await section('tools');
    await section('review');
    await pref('inspector', 'remember');
    await open();
    await click('inspect');
    await open();
    await ok('tool().open&&prefs.lastInspectorOpen');
    await click('inspect');
    await controls();
    await section('tools');
    await capture('26-tools');
    await click('simulate-failure');
    await capture('27-armed');
    await press('#disarm');
    await ok('$("#armed").textContent.includes("disarmed")');
    await escKey();
    await click('simulate-failure');
    await escKey();
    await click('settings-back');
    await click('sync');
    await ok('!$("#armed")');
    await escKey();
    await controls();
    await section('tools');
    await click('simulate-failure');
    await open();
    await ok('!$("#modal").open&&!workspaceText(workspaceData()).includes("failOnce")');
    await controls();
    await section('tools');
    await click('simulate-conflict');
    await click('confirmsync');
    await ok('uploads.current.jobs[0].status==="conflict"');
    await click('skip');
    await section('about');
    await capture('28-about');
    await section('storage');
    await capture('08-storage');
    await js('$(".settings-scroll").scrollTop=5000;$("[data-action=clear-workspace]").focus()');
    await capture('22-danger');
    await laptop();
    await section('general');
    await capture('29-laptop-general');
    await section('editor');
    await capture('30-laptop-editor');
    await section('storage');
    await capture('31-laptop-storage');
    await tablet();
    await section('general');
    await ok('$("#category-picker").offsetWidth>0&&!$(".settings-rail").offsetWidth');
    await capture('33-tablet-navigation');
    await section('editor');
    await capture('34-tablet-editor');
    await section('storage');
    await capture('35-tablet-storage');
    await click('clear-workspace');
    await capture('36-tablet-clear');
    await escKey();
    await desktop();
    console.log(
      'PASS all eight categories, review continuity, startup, defaults, folder validation, reset, tools, keyboard and responsive layouts',
    );
    if (!gallery) return;
  }
  await seed(fixtureState);
  await storage();
  const dir = fs.mkdtempSync(process.cwd() + '/backup-');
  await call('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });
  await click('export-workspace');
  await ok('$("#pref-feedback").textContent.includes("Export prepared")');
  await capture('12-export');
  for (let n = 0; n < 100 && !fs.readdirSync(dir).some((x) => x.endsWith('.json')); n++)
    await wait(80);
  const file = fs.readdirSync(dir).find((x) => x.endsWith('.json'));
  assert.match(file, /^a2md-workspace-backup-\d{4}-\d\d-\d\d.json$/);
  const path = dir + '/' + file,
    backup = JSON.parse(fs.readFileSync(path, 'utf8'));
  assert.deepEqual(backup.workspace, await js('JSON.parse(workspaceText(workspaceData()))'));
  assert.equal(backup.workspace.docs.length, 17);
  const loadFile = async (file) => {
    const { root } = await call('DOM.getDocument');
    const { nodeId } = await call('DOM.querySelector', {
      nodeId: root.nodeId,
      selector: '#restore-file',
    });
    await call('DOM.setFileInputFiles', { nodeId, files: [file] });
    await until('!!$("#manage-error").textContent||!$("#continue-restore").disabled');
  };
  const restorePreview = async () => {
    await click('restore-workspace');
    await loadFile(path);
    await ok(
      '!$("#continue-restore").disabled&&document.querySelectorAll("#restore-preview dd").length===9',
    );
  };
  const restoreConfirm = async () => {
    await restorePreview();
    await press('#continue-restore');
    await press('#replace-ack');
  };
  await click('restore-workspace');
  await capture('13-select');
  await loadFile(path);
  await capture('14-preview');
  for (const [name, payload] of Object.entries({
    invalid: '{',
    format: JSON.stringify({ ...backup, format: 'x' }),
    schema: JSON.stringify({ ...backup, schemaVersion: 9 }),
    broken: JSON.stringify({
      ...backup,
      workspace: { ...backup.workspace, library: { ...backup.workspace.library, deleted: [] } },
    }),
  })) {
    const bad = dir + '/' + name + '.json';
    fs.writeFileSync(bad, payload);
    await loadFile(bad);
    await ok('$("#continue-restore").disabled&&!!$("#manage-error").textContent');
    if (name === 'schema') await capture('15-invalid');
  }
  await escKey();
  await restoreConfirm();
  await capture('16-confirm');
  await escKey();
  await laptop();
  await restoreConfirm();
  await capture('32-laptop-restore');
  await escKey();
  await desktop();
  await js(
    'localStorage.setItem("unrelated","retained");window.before=localStorage.getItem(storageKey);window.inMemory=workspaceText(workspaceData())',
  );
  const same = () =>
    ok('localStorage.getItem(storageKey)===before&&workspaceText(workspaceData())===inMemory');
  await click('clear-workspace');
  await capture('23-clear');
  await press('#replace-ack');
  await input('#clear-text', 'clear workspace');
  await ok('$("#commit-workspace").disabled');
  await input('#clear-text', 'CLEAR WORKSPACE');
  await capture('24-typed');
  await press('.dialog-actions [data-action=closemodal]');
  await same();
  await restoreConfirm();
  await js(
    'window.write=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException("quota","QuotaExceededError")}',
  );
  await press('#commit-workspace');
  await ok('$("#manage-error").textContent.includes("unchanged")');
  await same();
  await capture('21-capacity');
  await escKey();
  const clearConfirm = async () => {
    await click('clear-workspace');
    await press('#replace-ack');
    await input('#clear-text', 'CLEAR WORKSPACE');
  };
  await clearConfirm();
  await press('#commit-workspace');
  await same();
  await escKey();
  await js('Storage.prototype.setItem=write');
  await clearConfirm();
  await js('save()');
  await press('#commit-workspace');
  await ok('$("#manage-error").textContent.includes("changed")');
  await escKey();
  const commit = async () => {
    await js('$("#commit-workspace").click();true');
    await wait(450);
    await until('!!$(".main")&&!replacing');
  };
  await clearConfirm();
  await commit();
  await ok(
    'docs.length===0&&stage==="import"&&!delivery.files.length&&localStorage.getItem("unrelated")==="retained"',
  );
  await click('nav:documents');
  await capture('25-empty-library');
  await open();
  await ok('!docs.length');
  await storage();
  await capture('11-empty');
  await restoreConfirm();
  await commit();
  await ok('docs.length===17&&approvedNow(docs[0])&&sourceState(docs[1])==="Original unavailable"');
  assert.deepEqual(await js('JSON.parse(workspaceText(workspaceData()))'), backup.workspace);
  await capture('17-restored');
  console.log(
    'PASS downloaded',
    fs.statSync(path).size,
    'bytes, deep equality after restore,',
    backup.workspace.delivery.files.length,
    'copies,',
    backup.workspace.delivery.history.length,
    'attempts,',
    backup.workspace.library.deleted.length,
    'tombstone, cancellation, quota and empty reload',
  );
  await click('nav:documents');
  await click('details:' + fixtureState.docs[1].id);
  await click('relink:' + fixtureState.docs[1].id);
  await js(
    '(()=>{const dt=new DataTransfer();dt.items.add(new File(["test"],"Study.pdf",{lastModified:100}));$("#original").files=dt.files;$("#library-form").requestSubmit()})()',
  );
  await until('!!docs[1].url');
  await ok('approvedNow(docs[1])&&docs[1].md===' + JSON.stringify(backup.workspace.docs[1].md));
  await controls();
  await section('tools');
  await click('fixture:sample');
  await click('convert');
  await storage();
  const blocked = async () => {
    for (const action of ['export-workspace', 'restore-workspace', 'clear-workspace']) {
      await click(action);
      await ok(
        '$("#ship-title").textContent==="Unfinished operations"&&!$("#commit-workspace")&&!$("#restore-file")',
      );
      await escKey();
    }
  };
  await capture('18-converting');
  await blocked();
  await js('scheduler.cancel(scheduler.current);true');
  await click('dismissnotice');
  await setClock();
  await js(
    'uploads.start(docs.slice(0,2).map(d=>captureDelivery(d,"workspace","/Projects/",true)));true',
  );
  await ok('workGuard(workspaceData()).uploads===2');
  await capture('19-delivering');
  await blocked();
  await js('uploads.cancel(uploads.current)');
  await restoreConfirm();
  await js('uploads.start([captureDelivery(docs[0],"workspace","/Documents/",true)]);true');
  await press('#commit-workspace');
  await ok('$("#ship-title").textContent==="Unfinished operations"');
  await escKey();
  await capture('20-conflict');
  await blocked();
  await js('uploads.cancel(uploads.current)');
  await restorePreview();
  await escKey();
  await js('Storage.prototype.setItem=()=>{throw Error("quota")}');
  await section('general');
  await pref('density', 'compact');
  await ok('!$("#storage-warning").hidden&&$("#pref-feedback").textContent.includes("failed")');
  console.log(
    'PASS advisory reselection, active, queued, conflict and stale guards, storage warning',
  );
};
