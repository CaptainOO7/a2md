module.exports = async ({ js, call, wait, open, shot, size, click, assert, fs }) => {
  const until = async (expr) => {
    for (let i = 0; i < 260; i++) {
      if (await js(expr)) return;
      await wait(125);
    }
    throw Error(expr);
  };
  const press = async (sel) => {
    await js(`document.querySelector('${sel}').click()`);
    await wait(80);
  };
  const capture = async (name) => {
    await shot(name);
    const overflow = await js(
      `[...document.querySelectorAll('.top,.main,.flow,.item,.main-head,.head-actions,.viewbar,.review-body,.workspace,.pane-head,.pane-foot,#inspector,.tool-scroll,.review-footer,.decision,.batch-progress,.main-head .sub')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.clientWidth,el.scrollWidth])`,
    );
    assert.deepEqual(overflow, [], name + ' ' + JSON.stringify(overflow));
  };
  const resolve = async (id) => {
    await click('resolve:' + id);
    await press('#confirm-decision');
  };
  const edit = async () =>
    js(
      `$('#editor').value+='\\n\\nAdditional reviewer notes.';$('#editor').dispatchEvent(new Event('input'))`,
    );
  await capture('01-standard');
  const clip = await js(
    '(()=>{const {x,y,width,height}=$(".paper").getBoundingClientRect();return {x,y,width,height,scale:1}})()',
  );
  const image = await call('Page.captureScreenshot', { format: 'png', clip });
  await click('new');
  await click('demo');
  await click('failure');
  await click('sample');
  const dir = fs.mkdtempSync(process.cwd() + '/files-'),
    file = dir + '/Research brief.png';

  fs.writeFileSync(file, Buffer.from(image.data, 'base64'));
  const { root } = await call('DOM.getDocument');
  const { nodeId } = await call('DOM.querySelector', { nodeId: root.nodeId, selector: '#file' });
  await call('DOM.setFileInputFiles', { nodeId, files: [file] });
  await until('!checking && draft.length===4');
  await capture('21-preparation');
  await click('convert');
  await until('selectedRun.items[1].percent>=16');
  await capture('22-converting');
  await until('!scheduler.current');
  await capture('23-mixed');
  await press('.item:first-child button');
  await click('inspect');
  await click('tool:findings');
  await capture('02-inspector');
  await click('start-review');
  await click('tool:outline');
  await click('heading:14');
  await capture('03-outline');
  await click('tool:findings');
  await click('finding:level');
  await capture('04-mapping');
  await click('finding:recall');
  await capture('05-recall');
  await resolve('recall');
  await click('finding:level');
  await click('dismiss-finding:level');
  await js(`$('#reason').value='Keep the detailed analysis nested for this edition.'`);
  await capture('06-dismiss');
  await press('#confirm-decision');
  await capture('07-decisions');
  await click('finding:paragraph');
  await capture('09-blocked');
  await resolve('paragraph');
  await click('approve');
  await capture('10-confirm');
  await press('#confirm-decision');
  await capture('11-approved');
  await size(1280, 800);
  await click('close-inspector');
  await capture('15-laptop');
  await click('inspect');
  await capture('16-overlay');
  await click('finding:recall');
  await click('context:recall');
  await capture('17-laptop-map');
  await size(768, 1024);
  await click('mode:source');
  await capture('18-source');
  await click('mode:markdown');
  await capture('19-markdown');
  await click('inspect');
  await capture('20-drawer');
  await size(1920, 1080);
  await click('finding:recall');
  await edit();
  await capture('08-recheck');
  await click('close-inspector');
  await capture('12-changes');
  await press('.batch-back');
  await press('.item:nth-child(3) button');
  await click('mark-reviewed');
  await press('.batch-back');
  await capture('13-batch-review');
  await press('.item:nth-child(4) button');
  await click('inspect');
  await click('tool:findings');
  await capture('14-manual');
  console.log('PASS 23 review screenshots');
};
