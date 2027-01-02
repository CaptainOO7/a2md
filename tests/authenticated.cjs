// Private stdin from the test-only controller. Never log request bodies or headers.
const { createInterface } = require('node:readline');
module.exports = async ({ js, call, wait, size, shot, open, assert, responses, baseURL }) => {
  assert.equal(baseURL, 'http://127.0.0.1:18081/');
  const lines = createInterface({ input: process.stdin });
  const input = lines[Symbol.asyncIterator]();
  const sync = async (step) => {
    console.log('STEP ' + step);
    const { value } = await input.next();
    return JSON.parse(value);
  };
  const { a, b, independent, chrome } = await sync('begin');
  const until = async (expression) => {
    for (let i = 0; i < 160; i++) {
      if (await js(expression)) return;
      await wait(100);
    }
    throw Error('State timeout');
  };
  const state = (name) => until('document.body.dataset.state === ' + JSON.stringify(name));
  const click = (id) => js('document.getElementById("' + id + '").click();true');
  const seen = (path, code) => responses.some(([p, s]) => p === '/api/v1/' + path && s === code);
  const login = async (value) => {
    await js('document.querySelector("#invite").focus()');
    await call('Input.insertText', { text: value });
    await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await until('!document.querySelector("#invite").value');
  };
  const safeShot = async (name) => {
    assert(await js('!document.querySelector("#invite").value && !document.cookie'));
    await shot(name);
  };
  const check = async (person) => {
    await state('ready');
    const { cookies } = await call('Network.getCookies', { urls: [baseURL + 'api/v1/me'] });
    assert(cookies.some((c) => c.name === 'a2md_session' && c.httpOnly && c.sameSite === 'Strict'));
    assert(await js('localStorage.length === 1 && sessionStorage.length === 0'));
    assert.equal(await js('document.querySelector("#name").textContent'), person.label);
    assert(await js(`!document.querySelector("#workspace").hidden &&
      document.querySelectorAll("#nav button:disabled").length===4 &&
      document.querySelector("#live").dataset.ok==="true" &&
      document.querySelector("#ready").dataset.ok==="true" &&
      document.querySelector("#checked").textContent.endsWith("UTC+8")`));
    assert(seen('me', 200) && seen('workspace', 200));
    assert(seen('workspace/initialize', 201) || seen('workspace/initialize', 200));
  };
  try {
    await size(1440, 900);
    await state('guest');
    assert(seen('me', 401));
    await js(`localStorage.setItem('a2md-workspace-v3','{"docs":[{"name":"legacy-sentinel"}]}')`);
    await open();
    await state('guest');
    await until('document.querySelector("#ready").dataset.ok==="true"');
    if (independent) {
      await login(b.code);
      await check(b);
      await click('logout');
      await state('signed-out');
      console.log('PASS separate user B profile');
      return;
    }
    await safeShot('01-invitation');
    await login('invalid');
    await state('rejected');
    assert(seen('auth/invitation', 401));
    await login(a.code);
    await check(a);
    assert(seen('auth/invitation', 200) && seen('workspace/initialize', 201));
    await safeShot('02-owner-a');
    await sync('remember');
    await open();
    await check(a);
    assert(seen('workspace/initialize', 200));
    await click('toggle');
    await until('document.querySelector("#nav").classList.contains("collapsed")');
    await safeShot('03-empty');
    await click('toggle');
    await js('document.querySelector("#nav button").click();true');
    assert(await js(`localStorage.length===1 && sessionStorage.length===0 &&
      localStorage.getItem('a2md-workspace-v3')==='{"docs":[{"name":"legacy-sentinel"}]}' &&
      !document.body.textContent.includes('legacy-sentinel') &&
      !document.querySelector('input[type=file]') && typeof docs==='undefined'`));
    assert(!responses.some(([path]) => /app\.js|conversion\.js|delivery\.js|test-operations/.test(path)));
    if (chrome) {
      await sync('restart');
      await open();
      await check(a);
      await sync('verify');
      await sync('stop-db');
      await click('refresh');
      await state('unavailable');
      await until('document.querySelector("#ready").dataset.ok==="false"');
      assert(seen('me', 503) && seen('health/live', 200) && seen('health/ready', 503));
      assert(!await js('document.body.textContent.includes('+JSON.stringify(a.label)+')'));
      await safeShot('04-unavailable');
      await sync('start-db');
      await click('retry');
      await check(a);
      await sync('stop-db');
      await click('logout');
      await state('uncertain');
      await until('document.querySelector("#ready").dataset.ok==="false"');
      await safeShot('07-unconfirmed');
      assert(seen('auth/logout', 503));
      await sync('start-db');
      await click('retry');
      await check(a);
    }
    // Delay an already received real response even if the client aborts its old signal.
    await js(`{
      const original=window.fetch;
      window.fetch=async (...args)=>{
        const response=await original(...args);
        if (args[0]==='/api/v1/workspace') {
          window.fetch=original;
          await new Promise(resolve=>{window.releaseOld=resolve});
        }
        return response;
      };
      document.querySelector('#refresh').click();
    } true`);
    await until('!!window.releaseOld');
    await click('logout');
    await state('signed-out');
    assert(seen('auth/logout', 204));
    assert(await js('!document.querySelector("#name").textContent'));
    await safeShot('05-signed-out');
    await login(b.code);
    await check(b);
    await js('window.releaseOld();true');
    await wait(500);
    await check(b);
    assert(!await js('document.body.textContent.includes('+JSON.stringify(a.label)+')'));
    await safeShot('06-owner-b');
    assert(await js(`(async () => {
      const { shanghai } = await import('/assets/client.mjs');
      return shanghai('2027-01-01T15:01:32.699536Z') === '23:01:32';
    })()`));
    await size(390, 844);
    await js("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));true");
    await wait(300);
    assert(await js('document.documentElement.scrollWidth<=innerWidth'));
    await sync('revoke');
    await click('refresh');
    await state('expired');
    assert(await js('!document.querySelector("#name").textContent && document.querySelector("#workspace").hidden'));
    assert.equal(responses.filter(([p]) => p === '/api/v1/me').at(-1)[1], 401);
    console.log('PASS identity, restoration, owner switch, late response, revocation', responses.length);
  } finally {
    lines.close();
    process.stdin.unref();
  }
};
