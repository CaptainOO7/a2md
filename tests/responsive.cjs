module.exports = async ({ js, call, size, click, wait, assert, shot }) => {
  console.log('Screenshots', process.cwd() + '/shots');
  const check = async (view) => {
    const r = await js(
      `[innerWidth,innerHeight,document.documentElement.scrollWidth,...Array.from(document.querySelectorAll('.main,.settings-content,.settings-shell,.dialog,.dialog-actions,.library-scroll,.viewbar,.review-links,.library-page,.top,.library-filters,.library-line,.scope-strip,.settings-picker')).filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+3).map(e=>[e.className,e.clientWidth,e.scrollWidth])]`,
    );
    console.log(view, r);
    assert.equal(r[0], r[2]);
    assert.equal(r.length, 3);
  };
  await call('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  for (const [w, h] of [
    [1920, 1080],
    [1440, 900],
    [1280, 800],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [375, 812],
    [320, 640],
  ]) {
    await size(w, h);
    await click('nav:documents');
    await check('library');
    assert(await js('$(".scope-strip").clientHeight>=$(".scope-strip button").offsetHeight-1'));
    if (w <= 390) await shot('phone-' + w + '-library');
    await click('settings');
    await js("enterSettings('storage')");
    await check('storage');
    await click('clear-workspace');
    await check('clear');
    if (w <= 390) await shot('phone-' + w + '-clear');
    assert(
      await js(
        '$("#commit-workspace").disabled&&$(".dialog").getBoundingClientRect().bottom<=innerHeight+1',
      ),
    );
    await click('closemodal');
    await click('open:' + (await js('docs[0].id')));
    await check('review');
  }
  // Effective CSS reflow and DPR, with no changes to the host browser zoom preference.
  for (const factor of [1.25, 1.5, 2]) {
    await call('Emulation.setDeviceMetricsOverride', {
      width: Math.floor(1920 / factor),
      height: Math.floor(1080 / factor),
      deviceScaleFactor: factor,
      mobile: false,
    });
    await wait(250);
    await check('reflow ' + factor);
    await click('settings');
    await click('section:storage');
    await click('restore-workspace');
    await check('restore');
    await click('closemodal');
    await click('settings-back');
  }
  await size(1024, 768);
  await call('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
  const pt = await js(
    `(()=>{const {x,y,width,height}=$('[data-action="nav:documents"]').getBoundingClientRect();return {x:x+width/2,y:y+height/2}})()`,
  );
  await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
  await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(400);
  assert(await js('screen==="documents"'));
  console.log('PASS viewport, touch navigation and CSS zoom-equivalent reflow');
};
