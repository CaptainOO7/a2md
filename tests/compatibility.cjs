// Invoke with the absolute path to the other browser's backup suite download.
module.exports = async ({ js, click, fs, call, shot, size, open, wait, assert, intercept }) => {
  const file = process.argv[3];
  assert(require('node:path').isAbsolute(file), 'Supply an absolute fixture backup path');
  const backup = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(backup.format, 'a2md-workspace-backup');
  assert.equal(backup.schemaVersion, 1);
  assert.equal(backup.workspace.docs.length, 17);
  assert.equal(backup.workspace.delivery.files.length, 11);
  const until = async (expr) => {
    for (let i = 0; i < 100; i++) {
      await wait(80);
      if (await js(expr)) return;
    }
    throw Error(expr);
  };
  const scripts = await js('Array.from(document.scripts).filter(s=>s.src).map(s=>s.src)');
  assert.equal(scripts.length, 12);
  await click('mode:three');
  assert(await js('document.querySelectorAll(".pane").length===3 && document.documentElement.scrollWidth===1920'));
  await shot('three-pane');
  // Unknown seed timestamps tie on profile-specific IDs. Compare identical row order.
  await size(390, 844);
  await click('nav:documents');
  await js(`(()=>{
    const sort = $('[data-field="sort"]');
    sort.value = 'name';
    sort.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  assert(await js('libraryUI.sort==="name" && document.documentElement.scrollWidth===390'));
  await shot('phone-sorted');
  await size(1920, 1080);
  await click('settings');
  await click('section:storage');
  await click('restore-workspace');
  // A native modal must keep background application controls inert.
  assert(await js(`(()=>{
    const before = document.activeElement;
    $('[data-action="settings"]').focus();
    return before === document.activeElement && !!before.closest('#modal');
  })()`));
  for (const type of ['keyDown', 'keyUp'])
    await call('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  assert(await js('!!document.activeElement.closest("#modal")'));
  const { root } = await call('DOM.getDocument');
  const { nodeId } = await call('DOM.querySelector', { nodeId: root.nodeId, selector: '#restore-file' });
  await call('DOM.setFileInputFiles', { nodeId, files: [file] });
  await until('!$("#continue-restore").disabled');
  assert.equal(await js('document.querySelectorAll("#restore-preview tbody tr").length'), 9);
  await shot('incoming');
  await js('$("#continue-restore").click()');
  assert(await js('$("#commit-workspace").disabled'));
  await js('$("#replace-ack").click();$("#commit-workspace").click()');
  await until('typeof replacing!=="undefined" && !replacing && docs.length===17 && !!$(".main")');
  const equal = async () => {
    assert.deepEqual(await js('JSON.parse(localStorage.getItem("a2md-workspace-v3"))'), backup.workspace);
    assert.deepEqual(await js('JSON.parse(workspaceText(workspaceData()))'), backup.workspace);
  };
  await equal();
  await open();
  await equal();
  console.log('PASS full durable equality after cross-browser restore and reload', file);
  // Intercept only local script loads and compare attempts in dependency order.
  await call('Network.setCacheDisabled', { cacheDisabled: true });
  for (const drops of [0, 1, 2]) {
    const seen = [];
    const stop = await intercept((url) => {
      seen.push(url);
      return url === scripts[1] && seen.length <= drops + 1;
    });
    if (drops === 2) {
      await call('Page.navigate', { url: 'http://127.0.0.1:8000/' });
      await until('document.querySelector("#storage-warning")?.textContent.includes("Reload to try again")');
      assert(await js('!document.querySelector(".main") && !document.querySelector("#storage-warning").hidden'));
    } else {
      await open();
      await equal();
    }
    await stop();
    const expected = drops === 2 ? scripts.slice(0, 2) : scripts.slice();
    if (drops) expected.splice(1, 0, scripts[1]);
    assert.deepEqual(seen, expected);
    console.log('PASS ordered startup, dropped requests', drops);
  }
};
