module.exports = async ({ js, call, wait, open, click, assert }) => {
  const ok = async (expr) => assert(await js(expr), expr);
  const until = async (expr) => {
    for (let i = 0; i < 175; i++) {
      if (await js(expr)) return;
      await wait(120);
    }
    throw Error(expr);
  };
  const trigger = async (sel) => {
    await js(`document.querySelector('${sel}').click()`);
    await wait(80);
  };
  const select = async (idx) => trigger('.recent:nth-child(' + idx + ')');
  const load = async (expr, kind = 'change') => {
    await js(
      `(()=>{const dt=new DataTransfer();for(const f of ${expr})dt.items.add(f);if('${kind}'==='change'){$('#file').files=dt.files;$('#file').dispatchEvent(new Event('change'));return true}const e='${kind}'==='paste'?new ClipboardEvent('paste',{clipboardData:dt,cancelable:true,bubbles:true}):new DragEvent('drop',{dataTransfer:dt,cancelable:true,bubbles:true});document.dispatchEvent(e);return e.defaultPrevented})()`,
    ).then(assert);
    await until('checking===0');
  };
  const pdf = "new File(['test'],'report.pdf',{lastModified:100})";
  await js(
    `localStorage.setItem('a2md-demo-docs',JSON.stringify([{...seeds[0],md:'legacy edits'}]))`,
  );
  await open();
  await ok('D().md==="legacy edits"&&!!D().id');
  await click('new');
  await ok('!draft.length&&!$("[data-action=convert]")');
  await load(
    `[${pdf},new File(['bad'],'bad.exe'),new File([],'blank.pdf'),${pdf},new File(['bad'],'image.jpg')]`,
    'drop',
  );
  await ok('draft.length===1 && issues.length===4 && draft[0].output==="report.md"');
  await trigger('.issue button');
  await ok('issues.length===3');
  await load("[new File(['demo'],'report.pptx')]");
  await ok('draft[1].output==="report-2.md"');
  await js(`document.querySelector('.item:nth-child(2) [data-action^="moveup"]').focus()`);
  for (const type of ['keyDown', 'keyUp'])
    await call('Input.dispatchKeyEvent', {
      type,
      key: 'Enter',
      code: 'Enter',
      windowsVirtualKeyCode: 13,
      text: type === 'keyDown' ? String.fromCharCode(13) : '',
    });

  await ok(
    'draft[0].type==="PPT"&&draft[0].output==="report.md"&&document.activeElement.dataset.action.startsWith("movedown")',
  );
  await trigger('.item [data-action^="remove"]');
  await ok('draft.length===1 && !$(".order")');
  await js(
    `new Promise(resolve=>document.createElement('canvas').toBlob(blob=>{window.fixture=new File([blob],'image.png',{type:'image/png'});resolve(true)}))`,
  );
  await load('[window.fixture]', 'paste');
  await ok('draft[1].type==="IMG"');
  await click('sample');
  await click('convert');
  await until('selectedRun.items[0].percent>=8');
  await click('nav:history');
  await ok('screen==="history"&&!!scheduler.current');
  await trigger('.run-entry');
  await ok('selectedRun.items[0].percent>=8');
  await click('new');
  await ok('runs.length===1&&!!scheduler.current');
  await trigger('.item:nth-child(3) button');
  await trigger('.item:first-child button');
  await ok('selectedRun.items[1].status==="processing"&&totals(selectedRun).canceled===2');
  await click('cancelall');
  await ok('outcome(selectedRun)==="Conversion canceled"&&docs.length===1');
  await click('retryall');
  await until('totals(selectedRun).converted===1');
  await trigger('.item:first-child button');
  await ok('!!scheduler.current && D().name==="report.pdf" && !currentCopy(D())');
  await trigger('.batch-back');
  await click('cancelall');
  await ok('docs.length===2 && totals(selectedRun).canceled===2');
  await click('new');
  await click('sample');
  await click('convert');
  await trigger('[data-action^="cancel:"]');
  await ok('outcome(selectedRun)==="Conversion canceled"&&docs.length===2');
  await trigger('[data-action^="retry:"]');
  await select(2);
  await js(
    `$('#editor').focus();$('#editor').value='editing during conversion';$('#editor').dispatchEvent(new Event('input'));window.ed=$('#editor')`,
  );
  await until('!scheduler.current');
  await ok('window.ed===$("#editor")&&D().md==="editing during conversion"&&!!$("#toast button")');
  await trigger('#toast button');
  await ok('D().name==="sample-research.pdf" && D().reviewed!==true');
  console.log(
    'PASS migration, mixed validation, drop/paste, keyboard reorder, collision, navigation, cancellation, retry all, edit continuity',
  );
  await click('new');
  await load('[' + pdf + ']');
  await click('sample');
  await click('convert');
  await open();
  await ok(
    'totals(selectedRun).interrupted===2 && !scheduler.current && !available(selectedRun.items[0])',
  );
  await js('scheduler.retry(selectedRun,selectedRun.items[0].id)');
  await ok('!scheduler.current');
  await call('Page.setInterceptFileChooserDialog', { enabled: true });
  await trigger('[data-action^="restore:"]');
  await load("[new File(['wrong'],'report.pdf',{lastModified:100})]");
  await ok('!!selectedRun.items[0].selectionError&&!available(selectedRun.items[0])');
  await trigger('[data-action^="restore:"]');
  await load('[' + pdf + ']');
  await until('canRetry(selectedRun.items[0])');
  await click('retryall');
  await until('!scheduler.current');
  await ok(
    'totals(selectedRun).converted===2 && docs.length===5 && !!resultFor(selectedRun.items[0]).url',
  );
  await open();
  await ok(
    'docs.length===5&&docs.every(d=>!d.url)&&docs.some(d=>d.md==="editing during conversion")',
  );
  await js(`Storage.prototype.setItem=()=>{throw Error('quota')};save()`);
  await ok('!$("#storage-warning").hidden');
  console.log(
    'PASS interrupted source gating, wrong and correct reselection, retry, reload, storage failure',
  );
};
