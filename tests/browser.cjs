const fs = require('fs'),
  { spawn } = require('child_process'),
  assert = require('assert/strict');
const path = require('node:path');
const suite = process.argv[2];
const baseURL = suite === 'hosted' && process.env.A2MD_PAGES === '1'
  ? 'https://captainoo7.github.io/a2md/'
  : require('./origin.cjs')(process.env.A2MD_ORIGIN);
if (
  ![
    'authenticated',
    'hosted',
    'review',
    'interaction',
    'gallery',
    'verification',
    'review-gallery',
    'delivery',
    'delivery-gallery',
    'library',
    'library-gallery',
    'settings',
    'settings-gallery',
    'performance',
    'zoom',
    'consolidation',
    'consolidation-gallery',
    'acceptance-gallery',
    'responsive',
    'accessibility',
    'backup',
    'compatibility',
  ].includes(suite)
)
  throw Error(
    'Choose authenticated, hosted, compatibility, review, interaction, gallery, verification, review-gallery, delivery, delivery-gallery, library, library-gallery, settings, settings-gallery, backup, performance, zoom, accessibility, responsive, consolidation, consolidation-gallery or acceptance-gallery',
  );
const browser = process.env.A2MD_BROWSER || 'chrome';
assert(['chrome', 'edge'].includes(browser), 'A2MD_BROWSER must be chrome or edge');
const app = browser === 'edge' ? 'Microsoft Edge' : 'Google Chrome';
const executable = (browser === 'edge' ? process.env.EDGE_BIN : process.env.CHROME_BIN) ||
  `/Applications/${app}.app/Contents/MacOS/${app}`;
const version = require('node:child_process').execFileSync(executable, ['--version'], {
  encoding: 'utf8', timeout: 10000,
}).trim();
assert(version.startsWith(app + ' '), 'Unexpected executable product: ' + version);
const output = path.resolve(process.env.A2MD_OUTPUT || require('node:os').tmpdir());
const rootDir = fs.mkdtempSync(path.join(output, browser + '-' + suite + '-'));
console.log(version, executable, rootDir);
process.chdir(rootDir);
fs.mkdirSync('shots');
if (suite.includes('gallery')) console.log('Screenshots', path.join(rootDir, 'shots'));
const profile = fs.mkdtempSync(process.cwd() + '/test-');
if (suite === 'zoom') {
  const factor = Number(process.argv[3]);
  assert([1.25, 1.5, 2].includes(factor), 'Choose a zoom factor of 1.25, 1.5 or 2');
  // Only this disposable profile uses the browser's native zoom preference.
  fs.mkdirSync(profile + '/Default');
  fs.writeFileSync(
    profile + '/Default/Preferences',
    JSON.stringify({ partition: { default_zoom_level: { x: Math.log(factor) / Math.log(1.2) } } }),
  );
  console.log('Screenshots', path.join(rootDir, 'shots'));
}
const chrome = spawn(
  executable,
  [
    '--headless=new',
    '--remote-debugging-pipe',
    '--no-first-run',
    '--disable-background-networking',
    '--disable-sync',
    '--disable-extensions',
    '--no-default-browser-check',
    '--user-data-dir=' + profile,
    ...(suite === 'zoom' ? ['--window-size=1920,1080'] : []),
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
);
chrome.on('error', (err) => { throw Error(app + ' launch failed: ' + err.message); });
const timeout = setTimeout(() => {
  console.error('Browser suite timed out');
  process.exitCode = 1;
  chrome.kill();
}, 150000);
chrome.on('exit', () => {
  clearTimeout(timeout);
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  if (Object.keys(callbacks).length) {
    console.error(app + ' disconnected with pending CDP requests');
    process.exitCode = 1;
  }
});
const responses = [];
let interceptScript;
let buf = '',
  id = 0,
  sid,
  callbacks = {};
chrome.stdio[4].setEncoding('utf8').on('data', (d) => {
  let msgs = (buf + d).split('\0');
  buf = msgs.pop();
  for (let m of msgs) {
    let o = JSON.parse(m);
    if (
      o.method === 'Network.requestWillBeSent' &&
      ![baseURL, 'data:', 'blob:'].some((prefix) =>
        o.params.request.url.startsWith(prefix),
      )
    )
      throw Error('Unexpected external request');
    if (suite === 'authenticated' && o.method === 'Network.responseReceived') {
      const { url, status } = o.params.response;
      if (url.startsWith(baseURL)) responses.push([new URL(url).pathname, status]);
    }
    if (o.method === 'Runtime.exceptionThrown') {
      console.error(suite === 'authenticated' ? 'Application exception' : o.params.exceptionDetails);
      process.exitCode = 1;
    }
    if (o.method === 'Fetch.requestPaused') {
      const { requestId, request } = o.params;
      if (interceptScript(request.url))
        void call('Fetch.failRequest', { requestId, errorReason: 'Failed' });
      else void call('Fetch.continueRequest', { requestId });
    }
    if (o.id) {
      callbacks[o.id](o);
      delete callbacks[o.id];
    }
  }
});
const call = (method, params = {}) =>
  new Promise((res, rej) => {
    callbacks[++id] = (o) => (o.error ? rej(Error(JSON.stringify(o.error))) : res(o.result));
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId: sid }) + '\0');
  });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const js = async (expression) => {
  let r = await call('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
    userGesture: true,
  });
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception.description);
  return r.result.value;
};
async function intercept(fail) {
  interceptScript = fail;
  await call('Fetch.enable', {
    patterns: [{ urlPattern: baseURL + '*.js', resourceType: 'Script' }],
  });
  return () => call('Fetch.disable');
}
async function size(width, height) {
  await call('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await wait(300);
}
async function shot(name) {
  await wait(320);
  let r = await call('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('shots/' + name + '.png', Buffer.from(r.data, 'base64'));
  console.log(name);
}
async function open() {
  const { errorText } = await call('Page.navigate', { url: baseURL });
  assert(!errorText, errorText);
  for (let i = 0; i < 300; i++) {
    await wait(100);
    if (await js('document.readyState==="complete" && !!document.querySelector(".main")')) return;
  }
  throw Error('The local preview did not finish loading');
}
async function click(action) {
  await js('document.querySelector(\'[data-action="' + action + '"]\').click();true');
  await wait(50);
}
(async () => {
  const info = await call('Browser.getVersion');
  console.log('CDP', info.product, info.userAgent);
  const [brand, build] = info.product.split('/');
  assert(browser === 'edge' ? brand === 'Edg' : ['Chrome', 'HeadlessChrome'].includes(brand));
  assert.equal(build, version.slice(app.length + 1));
  await call('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: rootDir });
  let { targetId } = await call('Target.createTarget', { url: 'about:blank' });
  sid = (await call('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  if (suite === 'zoom') {
    // Match content dimensions independently of the browser's window borders.
    const { windowId } = await call('Browser.getWindowForTarget', { targetId });
    await call('Browser.setContentsSize', { windowId, width: 1920, height: 1080 });
  }
  await call('Runtime.enable');
  await call('Network.enable');
  if (suite !== 'zoom') await size(1920, 1080);
  await open();

  await require('./' + suite + '.cjs')({ js, call, wait, size, shot, open, click, assert, fs, intercept, baseURL, responses });
})()
  .catch((e) => {
    if (suite === 'authenticated') console.error('Failed authenticated check', e.stack?.split('\n').find(line => line.includes('authenticated.cjs')) || 'browser');
    else console.error(e);
    process.exitCode = 1;
  })
  .finally(() => chrome.kill());
