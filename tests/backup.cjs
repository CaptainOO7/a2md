module.exports = async (browser) => {
  const { js, click, wait, assert } = browser;
  // Also round-trip records produced by the ordinary UI, independently of the seeded fixture.
  assert(await js('decodeBackup(encodeBackup(workspaceData())).workspace.docs.length===3'));
  await click('settings');
  await click('section:tools');
  await click('fixture:demo');
  await js('addFiles([new File(["example"],"report.pdf",{lastModified:100})]);true');
  await wait(450);
  await click('convert');
  for (let n = 0; n < 150 && (await js('!!scheduler.current')); n++) await wait(100);
  assert(await js('runs[0].items.length===2&&runs[0].items.every(i=>i.status==="converted")'));
  assert(await js('decodeBackup(encodeBackup(workspaceData())).workspace.docs.length===5'));
  console.log('PASS seed records, verification demo and synthetic PDF conversion round trip');
  await require('./settings.cjs')(browser, false, true);
};
