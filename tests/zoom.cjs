module.exports = async ({ js, click, shot, assert }) => {
  const factor = Number(process.argv[3]);
  const check = async (screen) => {
    const [dpr, width, height, scroll, scale] = await js(
      '[devicePixelRatio,innerWidth,innerHeight,document.documentElement.scrollWidth,visualViewport.scale]',
    );
    console.log(screen, { dpr, width, height, scroll, scale });
    assert(Math.abs(dpr - factor) < 0.01 && Math.abs(width * factor - 1920) < 2 && scale === 1);
    assert.equal(scroll, width);
  };
  await check('review');
  await click('nav:documents');
  await check('documents');
  await click('settings');
  await click('section:storage');
  await click('restore-workspace');
  await check('restore');
  assert(
    await js(
      '$(".dialog").getBoundingClientRect().bottom<=innerHeight+1&&$("#continue-restore").disabled',
    ),
  );
  await shot('zoom-' + Math.round(100 * factor));
  await click('closemodal');
  await click('clear-workspace');
  assert(
    await js(
      '$("#commit-workspace").disabled && $(".dialog").getBoundingClientRect().bottom<=innerHeight+1',
    ),
  );
  console.log('PASS native zoom', factor);
};
