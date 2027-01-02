import { Client, shanghai, validateWorkspace } from './client.mjs';

const $ = (selector) => document.querySelector(selector);
const form = $('form');
const invitation = $('#invite');
const tabs = new BroadcastChannel('a2md-session');
let current;
let timer;

function clear() {
  clearTimeout(timer);
  current?.client.close();
  current = null;
  for (const selector of ['#name', '.avatar', '#reference', '#message']) $(selector).textContent = '';
  for (const selector of ['#workspace', '#nav', '#account', '#toggle']) $(selector).hidden = true;
  $('#refresh').disabled = false;
  $('#gate').hidden = false;
  invitation.value = '';
}

function begin() {
  clear();
  current = { client: new Client() };
  return current;
}

function gate(state, title, message = '', error) {
  document.body.dataset.state = state;
  $('#title').textContent = title;
  $('#message').textContent = message;
  $('#reference').textContent = error?.requestId ? 'Request ' + error.requestId : '';
  form.hidden = !['guest', 'expired', 'rejected', 'signed-out'].includes(state);
  $('#retry').hidden = !['unavailable', 'denied', 'uncertain'].includes(state);
  if (!form.hidden) invitation.focus();
  else if (!$('#retry').hidden) $('#retry').focus();
}

function failed(error, signingIn = false) {
  begin();
  if (error.status === 401) {
    if (signingIn) gate('rejected', 'Sign in', 'This invitation is invalid or no longer active.', error);
    else gate('expired', 'Session ended', 'Sign in again to open your workspace.', error);
  } else if (error.status === 429) {
    gate('rejected', 'Try again later', 'Too many attempts. Wait a minute before signing in.', error);
  } else if ([403, 422].includes(error.status)) {
    gate('denied', 'Request declined', 'Check your session and try again.', error);
  } else {
    gate('unavailable', 'Workspace unavailable', 'We couldn’t verify access. Check the service status below and retry.', error);
  }
  health(current);
}

async function health(context) {
  const checks = await Promise.allSettled(['live', 'ready'].map(
    (name) => context.client.request('health/' + name)));
  if (current !== context) return false;
  for (const [index, id] of ['live', 'ready'].entries()) {
    const node = $('#' + id);
    const ok = checks[index].status === 'fulfilled';
    node.dataset.ok = String(ok);
    node.textContent = index === 0 ? (ok ? 'API online' : 'API unreachable') :
      (ok ? 'Database ready' : 'Database unavailable');
  }
  const now = new Date();
  $('#checked').dateTime = now.toISOString();
  $('#checked').textContent = 'Checked ' + shanghai(now) + ' UTC+8';
  return checks.every((result) => result.status === 'fulfilled');
}

function collapse(value) {
  $('#nav').classList.toggle('collapsed', value);
  $('#toggle').setAttribute('aria-expanded', String(!value));
}

function schedule(context) {
  clearTimeout(timer);
  if (!document.hidden && context === current && context.identity)
    timer = setTimeout(refresh, 30000);
}

async function start(code) {
  const context = begin();
  const restoring = code === undefined;
  let authenticating = !restoring;
  gate(authenticating ? 'authenticating' : 'loading',
    authenticating ? 'Signing in…' : 'Checking your session…');
  try {
    if (authenticating) {
      const admission = context.client.request('auth/invitation', code);
      code = undefined;
      await admission;
      if (context !== current) return;
      authenticating = false;
      tabs.postMessage('changed');
    }
    const identity = await context.client.request('me');
    if (context !== current) return;
    gate('initializing', 'Opening your workspace…');
    const initialized = await context.client.request('workspace/initialize');
    const summary = await context.client.request('workspace');
    validateWorkspace(identity, initialized, summary);
    if (!await health(context) || context !== current) {
      if (context === current) failed({});
      return;
    }
    context.identity = identity;
    context.summary = summary;
    $('#name').textContent = identity.display_name;
    $('.avatar').textContent = identity.display_name.slice(0, 1).toUpperCase();
    $('#gate').hidden = true;
    for (const selector of ['#workspace', '#nav', '#account', '#toggle']) $(selector).hidden = false;
    collapse(matchMedia('(max-width: 900px)').matches);
    document.body.dataset.state = 'ready';
    $('#workspace').focus();
    schedule(context);
  } catch (error) {
    if (current !== context) return;
    if (error.status === 401 && restoring && document.body.dataset.state === 'loading') {
      gate('guest', 'Sign in to a2md', 'Use your development invitation to open your private workspace.');
      health(context);
    } else failed(error, authenticating);
  }
}

async function refresh() {
  const context = current;
  if (!context?.identity || context.refreshing) return;
  context.refreshing = true;
  $('#refresh').disabled = true;
  try {
    const identity = await context.client.request('me');
    if (context !== current) return;
    if (identity.owner_id !== context.identity.owner_id) return start();
    const summary = await context.client.request('workspace');
    validateWorkspace(identity, context.summary, summary);
    if (!await health(context) && context === current) failed({});
  } catch (error) {
    if (context === current) failed(error);
  } finally {
    if (context === current) {
      context.refreshing = false;
      $('#refresh').disabled = false;
      schedule(context);
    }
  }
}

async function logout() {
  // Start revocation with the old proof, then immediately discard all private UI and reads.
  const previous = current;
  if (!previous?.identity) return;
  const revocation = previous.client.logout();
  const context = begin();
  gate('signing-out', 'Signing out…');
  try {
    await revocation;
    if (current !== context) return;
    tabs.postMessage('changed');
    gate('signed-out', 'Signed out', 'Use an invitation to sign in again.');
  } catch (error) {
    if (current !== context) return;
    if (error.status === 401) return failed(error);
    gate('uncertain', 'Sign-out unconfirmed', 'Your session may still be active. Check your session and sign out again.', error);
  }
  health(context);
}

form.onsubmit = (event) => {
  event.preventDefault();
  if (!form.hidden && invitation.value) start(invitation.value);
};
$('#retry').onclick = () => start();
$('#logout').onclick = logout;
$('#refresh').onclick = refresh;
$('#toggle').onclick = () => collapse(!$('#nav').classList.contains('collapsed'));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && current?.identity) {
    collapse(true);
    $('#toggle').focus();
  }
});
tabs.onmessage = () => start();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearTimeout(timer);
  else if (current?.identity) start();
});
window.addEventListener('pagehide', () => {
  clear();
  gate('loading', 'Checking your session…');
});
window.addEventListener('pageshow', (event) => { if (event.persisted) start(); });
start();
