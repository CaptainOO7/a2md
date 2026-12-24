module.exports = async ({ js, call, wait, size, shot, open, click, assert, fs }) => {
  const ok = async (expr) => {
    assert(await js(expr), expr);
  };
  const key = async (key, code = key) => {
    for (let type of ['keyDown', 'keyUp'])
      await call('Input.dispatchKeyEvent', {
        type,
        key,
        code,
        windowsVirtualKeyCode: key === 'Tab' ? 9 : key === 'Escape' ? 27 : 39,
      });
  };
  await key('Tab');
  await ok(
    'document.activeElement.matches(":focus-visible") && getComputedStyle(document.activeElement).outlineStyle!=="none"',
  );
  await call('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await click('collapse');
  await ok(
    '$(".sidebar").offsetWidth===56 && getComputedStyle($(".sidebar")).transitionDuration==="0s"',
  );
  await js('$(".recent").focus()');
  await ok('!$("#hint").hidden && $("#hint").textContent===D().name');
  await click('collapse');
  await js('document.querySelectorAll(".recent")[1].click()');
  await ok('D().type==="PPT"');
  await js('document.querySelectorAll(".recent")[0].click()');
  for (const [m, n] of Object.entries({
    source: 1,
    markdown: 1,
    three: 3,
    editorpreview: 2,
    split: 2,
  })) {
    await click('mode:' + m);
    await ok(
      'document.querySelectorAll(".pane").length===' +
        n +
        ' && getComputedStyle($(".workspace")).animationName==="none"',
    );
  }
  await click('next');
  await ok('page===2');
  await click('prev');
  await click('page:3');
  await ok('page===3');
  await click('page:1');
  await click('thumbs');
  await ok('!$(".thumbs")');
  await click('thumbs');
  for (let fit of ['actual', 'width', 'page']) {
    await js(`$('#fit').value='${fit}';$('#fit').dispatchEvent(new Event('change'))`);
    await wait(80);
    await ok(
      fit === 'actual'
        ? 'zoom===100'
        : fit === 'width'
          ? 'Math.abs($(".sheet").offsetWidth- $(".paper-scroll").clientWidth+24)<=1'
          : '$(".paper-scroll").scrollHeight===$(".paper-scroll").clientHeight && zoom>100',
    );
  }
  await click('zoomin');
  await ok('fit==="manual"');
  await click('zoomout');
  console.log('PASS focus, motion, sidebar, recent, layouts, navigation, scale');
  await size(1280, 800);
  const text =
    '# 新文档\n\n' +
    ('word '.repeat(75) + '\n- ' + 'Z'.repeat(233) + '\n\t test 中文 字体\n\n').repeat(10);
  await js('$("#editor").focus();$("#editor").select()');
  await call('Input.insertText', { text });
  await wait(180);
  const aligned = async () => {
    await wait(120);
    let a = await js(
      `(()=>{let e=$('#editor'),n=$('#numbers'),m=$('#highlight');return [e.scrollHeight,m.offsetHeight,n.offsetHeight,Array.from(m.children).every((c,i)=>Math.abs(c.getBoundingClientRect().top-n.children[i].getBoundingClientRect().top)<1),e.scrollWidth,e.clientWidth]})()`,
    );
    console.log(a);
    assert(a[0] === a[1] && a[1] === a[2] && a[3]);
  };
  await aligned();
  await ok('$("#editor").scrollWidth===$("#editor").clientWidth');
  await js('$("#editor").setSelectionRange(12,56);$("#editor").scrollTop=320');
  await click('wrap');
  await aligned();
  await ok('$("#editor").scrollWidth>$("#editor").clientWidth && $("#editor").selectionEnd===56');
  await js('$("#editor").scrollLeft=210');
  await wait(90);
  await ok('$("#highlight").style.transform.includes("-210px")');
  await click('wrap');
  assert.equal(await js('$("#editor").value'), text);
  await js('$(".divider").focus()');
  let w = await js('$(".pane").offsetWidth');
  await key('ArrowRight');
  await ok('$(".pane").offsetWidth>' + w);
  await aligned();
  const [x, y] = await js(
    '(()=>{let r=$(".divider").getBoundingClientRect();return [r.x+4,r.y+60]})()',
  );
  for (const [type, xx] of [
    ['mousePressed', x],
    ['mouseMoved', x - 120],
    ['mouseReleased', x - 120],
  ])
    await call('Input.dispatchMouseEvent', {
      type,
      x: xx,
      y,
      button: 'left',
      buttons: type === 'mouseReleased' ? 0 : 1,
      clickCount: 1,
    });
  await ok('$(".pane").offsetWidth<' + w);
  await aligned();
  await size(768, 1024);
  await aligned();
  await size(1920, 1080);
  await click('mode:editorpreview');
  await ok('$(".rendered h1").textContent==="新文档"');
  await js('navigator.clipboard.writeText=async t=>window.copied=t;true');
  await click('copy');
  assert.equal(await js('window.copied'), text);
  const dir = fs.mkdtempSync(process.cwd() + '/download-');
  await call('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });
  await click('download');
  await wait(650);
  assert.equal(fs.readFileSync(dir + '/document-intelligence.md', 'utf8'), text);
  await open();
  assert.equal(await js('$("#editor").value'), text);
  console.log(
    'PASS wrap, editing, gutter, scroll, resizing, preview, clipboard payload, download and reload',
  );
  await click('sync');
  await ok('$("#modal").open');
  await key('Escape');
  await ok('!$("#modal").open');
  await click('sync');
  await js('$("#ack").click()');
  await click('confirmsync');
  await wait(4600);
  await ok('delivery.files.length===1 && matchesCopy(delivery.files[0], D())');
  await click('nav:cloud');
  await ok('document.querySelectorAll(".remote-row").length===1');
  await click('nav:history');
  await ok('document.querySelectorAll(".file-row").length===3');
  console.log('PASS dialog sync cloud history');
};
