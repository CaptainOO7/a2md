const { fixture, workspaceText } = require('./settings-fixture.cjs');
module.exports = async ({ js, click, wait, call, assert, open, shot, size }) => {
  const w = fixture();
  await js('localStorage.setItem(storageKey,' + JSON.stringify(workspaceText(w)) + ')');
  await size(1280, 800);
  await open();
  await click('open:' + w.docs[0].id);
  await click('inspect');
  await click('tool:findings');
  await click('finding:recall');
  await click('reopen:recall');
  const key = async (key, shift = false) => {
    for (const type of ['keyDown', 'keyUp'])
      await call('Input.dispatchKeyEvent', {
        type,
        key,
        code: key,
        modifiers: shift ? 8 : 0,
        windowsVirtualKeyCode: { Tab: 9, Escape: 27, Enter: 13 }[key],
        text: type === 'keyDown' && key === 'Enter' ? '\r' : '',
      });
    await wait(110);
  };
  const ok = async (expr) => assert(await js(expr), expr);
  const focused = async (action) =>
    ok(`document.activeElement.dataset.action===${JSON.stringify(action)}`);
  const visible = async (selector, container) =>
    ok(`(()=>{
      const box = $(${JSON.stringify(container)}).getBoundingClientRect();
      const controls = [...document.querySelectorAll(${JSON.stringify(selector)})];
      return controls.length > 0 && controls.every(el => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.top >= box.top && r.bottom <= box.bottom &&
          r.left >= box.left && r.right <= box.right &&
          el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
    })()`);
  const capture = async (name) => {
    await ok('document.documentElement.scrollWidth<=innerWidth');
    await shot(name);
  };
  await focused('finding:recall');
  await visible('.picked .decision button', '.tool-scroll');
  for (const action of ['context:recall', 'resolve:recall', 'dismiss-finding:recall']) {
    await key('Tab');
    await focused(action);
    await ok('document.activeElement.matches(":focus-visible")');
    await visible('.picked .decision button', '.tool-scroll');
    if (action === 'context:recall') continue;
    await key('Enter');
    await ok('$("#modal").open && $("#confirm-decision")!==null');
    await key('Escape');
    await focused(action);
  }
  await key('Tab', true);
  await focused('resolve:recall');
  for (let i = 0; i < 40 && (await js('!!$("#toast .toast")')); i++) await wait(100);
  await capture('Q01-laptop-keyboard');
  await size(1024, 768);
  await visible('.picked .decision button', '.tool-scroll');
  await capture('Q01-compact-keyboard');
  await size(1280, 800);
  await click('finding:level');
  await ok(
    '$(".picked .decision-state").classList.contains("dismissed") && $(".picked").textContent.includes("Dismissal reason · Keep the existing hierarchy")',
  );
  await capture('Q02-current-dismissal');
  await click('reopen:level');
  const historical = async (state) => {
    await ok(
      `$(".picked .decision-state").classList.contains("${state}") && $(".picked").textContent.includes("Previous dismissal reason · Keep the existing hierarchy")`,
    );
  };
  await historical('open');
  await capture('Q02-reopened');
  await click('resolve:level');
  await js('$("#confirm-decision").click()');
  await historical('resolved');
  await js('editMarkdown(D(),D().md+"\\nNotes");refreshInspector()');
  await historical('needs-recheck');
  await click('reopen:level');
  await click('dismiss-finding:level');
  await call('Input.insertText', { text: 'Intentional section grouping' });
  await js('$("#confirm-decision").click()');
  await ok(
    '$(".picked").textContent.includes("Dismissal reason · Intentional section grouping")&&!$(".picked").textContent.includes("Previous dismissal")',
  );
  await click('close-inspector');
  await size(320, 640);
  await click('settings');
  await js("enterSettings('storage')");
  await js('window.beforeClear=localStorage.getItem(storageKey)');
  await click('clear-workspace');
  await ok(
    '$(".dialog").scrollHeight>$(".dialog").clientHeight && $("#commit-workspace").disabled',
  );
  for (let i = 0; i < 4; i++) await key('Tab', true);
  await ok('document.activeElement.matches(".ship-title button")');
  await visible('#ship-title', '.dialog');
  await ok(
    'Array.from(document.querySelectorAll(".dialog dd")).every(n=>n.offsetHeight===$(".dialog dd").offsetHeight) && $(".dialog").scrollWidth===$(".dialog").clientWidth',
  );
  await capture('Q03-clear-top');
  await key('Tab');
  await focused('safeguard');
  await visible('.backup-offer button', '.dialog');
  await key('Tab');
  await ok('document.activeElement.id==="replace-ack"');
  await key('Tab');
  await ok('document.activeElement.id==="clear-text"');
  await call('Input.insertText', { text: 'CLEAR WORKSPACE' });
  await ok('$("#commit-workspace").disabled');
  await key('Tab');
  await ok('document.activeElement.matches(".dialog-actions .secondary")');
  // Disabled buttons ignore pointer events. Verify their bounds, then hit-test when eligible.
  await visible('.dialog-actions .secondary,.replace-ack input,#clear-text', '.dialog');
  await ok(
    '$("#commit-workspace").getBoundingClientRect().bottom<=$(".dialog").getBoundingClientRect().bottom',
  );
  await capture('Q03-clear-bottom');
  await key('Tab', true);
  await key('Tab', true);
  await ok('document.activeElement.id==="replace-ack"');
  for (const type of ['keyDown', 'keyUp'])
    await call('Input.dispatchKeyEvent', {
      type,
      key: ' ',
      code: 'Space',
      windowsVirtualKeyCode: 32,
    });
  await key('Tab');
  await key('Tab');
  await key('Tab');
  await ok('document.activeElement.id==="commit-workspace"&&!$("#commit-workspace").disabled');
  await visible('.dialog-actions button', '.dialog');
  await key('Escape');
  await focused('clear-workspace');
  await ok('!$("#modal").open && beforeClear===localStorage.getItem(storageKey)');
  console.log(
    'PASS Q01 complete action visibility and keyboard return, Q02 current and prior reasons, Q03 vertical reachability without clearing',
  );
};
