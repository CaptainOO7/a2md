module.exports = async ({ js, call, wait, open, size, click, assert }) => {
  const check = async (expr) => assert(await js(expr), expr);
  const press = async (sel) => {
    await js(`document.querySelector('${sel}').click()`);
    await wait(80);
  };
  const edit = async (value) =>
    js(
      `$('#editor').value=${JSON.stringify(value)};$('#editor').dispatchEvent(new Event('input'))`,
    );
  const key = async (key, windowsVirtualKeyCode, modifiers = 0) => {
    for (const type of ['keyDown', 'keyUp'])
      await call('Input.dispatchKeyEvent', {
        type,
        key,
        code: key,
        windowsVirtualKeyCode,
        modifiers,
        text: key === 'Enter' && type === 'keyDown' ? '\r' : '',
      });
    await wait(80);
  };
  const until = async (expr) => {
    for (let i = 0; i < 210; i++) {
      if (await js(expr)) return;
      await wait(120);
    }
    throw Error(expr);
  };
  const confirm = () => press('#confirm-decision');
  const choose = async (value) =>
    js(
      `$('#finding-filter').value='${value}';$('#finding-filter').dispatchEvent(new Event('change'))`,
    );
  const fit = async (value) => {
    await js(`$('#fit').value='${value}';$('#fit').dispatchEvent(new Event('change'))`);
    await wait(80);
  };
  const noOverflow = async () =>
    assert.deepEqual(
      await js(
        `[...document.querySelectorAll('.main-head,.head-actions,.sub,.review-body,.viewbar,.workspace,.top,.pane-head,.pane-foot,.tool-scroll,.review-footer,.batch-progress,.item')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>[innerWidth,el.className,el.scrollWidth,el.clientWidth])`,
      ),
      [],
    );
  await check('mode==="split"&&$("#inspector").hidden&&reviewLabel(D())==="Not reviewed"');
  // Seed the previous storage shape, including an interrupted job and an edited result.
  await js(
    `localStorage.setItem(storageKey,JSON.stringify({docs:[{...seeds[0],id:'existing',runId:'prior',md:'旧 edits',synced:true,output:'existing.md',imported:true}],prefs:{destination:'Research vault',folder:'/Notes/'},runs:[{id:'prior',items:[{status:'converted',reviewId:'existing',name:'report.pdf',output:'existing.md',imported:true,id:'old',type:'PDF'},{status:'processing',id:'pending',name:'notes.pdf',imported:true,type:'PDF',output:'notes.md'}]}]}))`,
  );
  await open();
  await check(
    'selectedRun.items[1].status==="interrupted"&&D().md==="旧 edits"&&D().legacySync&&!currentCopy(D())&&reviewLabel(D())==="Not reviewed"&&D().revision===1',
  );
  await check(
    'prefs.destination==="Research vault" && prefs.folder==="/Notes/" && !delivery.files.length && !delivery.history.length',
  );
  await click('review:existing');
  await click('sync');
  await check('$("#destination").value==="research" && $("#folder").value==="/Notes/"');
  await click('closemodal');
  await click('inspect');
  await check('!D().findings && $("#inspector").textContent.includes("Original unavailable")');
  await click('tool:findings');
  await check('$(".tool-note").textContent.includes("unavailable")');
  await click('approve');
  await check(
    '$("#modal").textContent.includes("No automated")&&$("#modal").textContent.includes("unavailable")',
  );
  await key('Escape', 27);
  await check('!approvedNow(D())&&document.activeElement.dataset.action==="approve"');
  await click('approve');
  await confirm();
  await check('approvedNow(D())&&D().legacySync&&!currentCopy(D())');
  await edit('plain');
  await check('!approvedNow(D())&&!currentCopy(D())&&reviewLabel(D())==="Changes since approval"');
  await click('tool:outline');
  await check('!$(".outline-link")');
  const text =
    '# Start\n## Duplicate\n~~~\n## Hidden\n~~~\n' +
    'plain line\n'.repeat(80) +
    '## Duplicate\n### ' +
    '段落'.repeat(40) +
    '\n#### Test\n##### Example\n###### End';
  await edit(text);
  await check('document.querySelectorAll(".outline-link").length===7');
  await click('heading:85');
  await check(
    '$("#editor").selectionStart===D().md.lastIndexOf("## Duplicate")&&$("#editor").scrollTop>0',
  );
  await js(
    'window.original=$("#editor"); window.pos=original.scrollTop; original.setSelectionRange(12,27)',
  );
  await click('close-inspector');
  await click('inspect');
  await check(
    'original===$("#editor")&&original.selectionStart===12&&original.selectionEnd===27&&original.scrollTop===window.pos',
  );
  await click('tab:preview');
  await click('heading:85');
  await check('document.activeElement.dataset.line==="85"');
  await click('approve');
  await confirm();
  await check('approvedNow(D())&&!currentCopy(D())');
  await open();
  await check('approvedNow(D())&&D().md.includes("段落")&&D().runId==="prior"');
  console.log(
    'PASS migration, manual review, confirmation, revision, outline and editor retention',
  );
  await click('new');
  await click('tools-link');
  await click('fixture:demo');
  await click('tools-link');
  await click('fixture:failure');
  await click('tools-link');
  await click('fixture:demo');
  await click('convert');
  await click('nav:history');
  await click('open:existing');
  await click('inspect');
  await click('tool:findings');
  await until('totals(selectedRun).converted===1');
  await check('approvedNow(D())&&D().id==="existing"&&!!scheduler.current');
  await press('.run-entry');
  await press('.item:first-child button');
  await check('D().verificationDemo && !currentCopy(D()) && !D().review.started');
  await click('inspect');
  await click('start-review');
  await click('tool:findings');
  await check('reviewLabel(D())==="In review"&&$("[data-action=approve]").disabled');
  await click('finding:level');
  await check(
    'page===2&&$(".source-region.mapped").dataset.action==="region:level"&&$("#highlight .mapped").textContent==="#### Error analysis"',
  );
  await click('region:paragraph');
  await check('$("#highlight .mapped").textContent.startsWith("Keep")');
  await js(
    `$('#editor').focus();$('#editor').setSelectionRange(D().md.indexOf('| Metric'),D().md.indexOf('| Metric'))`,
  );
  await key('Enter', 13, 1);
  const aligned = () =>
    check(
      'page===1 && $(".fixture .mapped table") && document.querySelectorAll("#highlight .mapped").length===4 && D().md===demoMarkdown && D().revision===1 && Math.abs($(".fixture .mapped").getBoundingClientRect().width-$(".fixture .mapped").offsetWidth*zoom/100)<1',
    );
  await aligned();
  for (const value of ['actual', 'width', 'page']) {
    await fit(value);
    await aligned();
  }
  await click('zoomin');
  await click('collapse');
  await wait(300);
  await aligned();
  await js('$(".divider").focus()');
  await key('ArrowRight', 39);
  await aligned();
  await click('wrap');
  await click('inspect');
  await click('inspect');
  await until('!scheduler.current');
  await check('totals(selectedRun).failed===1 && selectedRun.items[2].reviewId!==D().id');
  await click('finding:recall');
  const initial = await js('D().md');
  const table = initial.replace('| F1 score', '| Recall | 0.77 | 0.83 |\n| F1 score');
  const paragraph =
    'Ask two independent reviewers to assess disputed passages before adding them to the reference set.';
  await edit(table);
  await click('resolve:recall');
  await check(
    '$("#modal").open && $("#decision-title").textContent==="Resolve finding" && $("#modal").textContent.includes("Missing Recall row") && $("#confirm-decision").textContent==="Confirm resolved"',
  );
  await click('closemodal');
  const canceled = () =>
    check(
      '!$("#modal").open && D().findings[0].status==="open" && document.activeElement.dataset.action==="resolve:recall"',
    );
  await canceled();
  await click('resolve:recall');
  await key('Escape', 27);
  await canceled();
  await click('resolve:recall');
  await edit(table.replace('### Next steps', paragraph + '\n\n### Next steps'));
  await confirm();
  await check('!$("#modal").open && D().revision===3 && D().findings.every(f=>f.status==="open")');
  await click('finding:recall');
  await click('resolve:recall');
  await confirm();
  await check(
    'D().findings[0].decisionRevision===3 && D().findings[0].status==="resolved" && $("[data-action=approve]").disabled',
  );
  await choose('resolved');
  await check('document.querySelectorAll(".finding").length===1');
  await click('reopen:recall');
  await click('resolve:recall');
  await confirm();
  await click('finding:level');
  await click('dismiss-finding:level');
  await js('$("#reason").value="  "');
  await confirm();
  await check('$("#modal").open&&D().findings[1].status==="open"');
  await js('$("#reason").value="Intentional";$("#reason").dispatchEvent(new Event("input"))');
  await confirm();
  await choose('dismissed');
  await check('$(".finding-detail").textContent.includes("Intentional")');
  await click('reopen:level');
  await click('dismiss-finding:level');
  await js('$("#reason").value="Retain hierarchy"');
  await confirm();
  await click('finding:paragraph');
  await check('blockers(D()).length===1 && $("[data-action=approve]").disabled');
  await click('resolve:paragraph');
  await confirm();
  await click('approve');
  await confirm();
  await check('approvedNow(D()) && !currentCopy(D()) && !blockers(D()).length');
  const id = await js('D().id');
  await click('wrap');
  await click('mode:three');
  await check('$("#inspector").classList.contains("drawer")');
  await click('mode:split');
  await click('page:1');
  await click('tab:preview');
  await click('tab:editor');
  await check('D().revision===3&&approvedNow(D())');
  await press('.batch-back');
  await check(
    'reviewBatch(selectedRun,docs).approved===1&&reviewBatch(selectedRun,docs).results.length===2',
  );
  await press('.batch-progress button');
  await check('D().id===selectedRun.items[2].reviewId&&!D().review.started');
  await click('mark-reviewed');
  await press('.batch-back');
  await check('reviewBatch(selectedRun,docs).reviewed===2');
  await open();
  await click('open:' + id);
  await check(
    'approvedNow(D())&&D().findings[1].note==="Retain hierarchy"&&D().review.approval.at',
  );
  await click('inspect');
  await click('tool:findings');
  await click('finding:level');
  await check('D().findings.filter(f=>f.status==="resolved"&&f.decisionRevision===3).length===2');
  await click('reopen:level');
  await check(
    '!approvedNow(D()) && D().review.approval.withdrawn && $("[data-action=approve]").disabled',
  );
  await click('dismiss-finding:level');
  await js('$("#reason").value="Retain hierarchy"');
  await confirm();
  await check('!approvedNow(D())');
  await click('approve');
  await confirm();
  const original = await js('D().md');
  assert(original.includes(paragraph) && original.includes('| Recall | 0.77 | 0.83 |'));
  await edit(original + '\n#### Error analysis');
  await check(
    '!$(".mapped")&&!D().findings[1].mapping.available&&blockers(D()).length===3&&$("[data-action=approve]").disabled',
  );
  await check(
    'reviewBatch(findRun(D().runId),docs).approved===0&&reviewBatch(findRun(D().runId),docs).remaining[0]===D()',
  );
  await edit(original);
  await check('!approvedNow(D())&&D().revision===5&&D().review.approval.revision===3');
  for (const k of ['level', 'recall', 'paragraph']) {
    await click('finding:' + k);
    await click('reopen:' + k);
    if (k === 'level') {
      await click('dismiss-finding:level');
      await js('$("#reason").value="Retain hierarchy"');
    } else await click('resolve:' + k);
    await confirm();
  }
  await click('approve');
  await confirm();
  await check('approvedNow(D()) && D().review.approval.revision===5');
  console.log(
    'PASS foreground/background, demo anchors, geometry, lifecycle, persistence, reapproval and batch order',
  );
  await click('close-inspector');
  await click('mode:three');
  await size(1280, 800);
  await click('inspect');
  await check('collapsed&&$("#inspector").classList.contains("drawer")');
  await key('Escape', 27);
  await check('$("#inspector").hidden&&document.activeElement.dataset.action==="inspect"');
  await click('collapse');
  await size(768, 1024);
  for (const k of ['source', 'markdown', 'preview']) {
    await click('mode:' + k);
    await check('document.querySelectorAll(".pane").length===1');
    await noOverflow();
  }
  await click('inspect');
  await check('$("#inspector").classList.contains("drawer")');
  await key('Escape', 27);
  await size(1280, 800);
  await check('!collapsed && mode==="three"');
  await noOverflow();
  await size(1920, 1080);
  await check('mode==="three"&&collapsed');
  await click('mode:split');
  await click('inspect');
  for (const w of [1440, 1366, 1024, 768, 390, 1920]) {
    await size(w, w === 390 ? 844 : 900);
    await noOverflow();
  }
  await js('Storage.prototype.setItem=()=>{throw Error("quota")};save()');
  await check('!$("#storage-warning").hidden');
  console.log(
    'PASS adaptive layout, drawer Escape, preferred layout, overflow and storage warning',
  );
};
