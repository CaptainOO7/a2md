// Only the same-origin API01/API02 subset used by this entry point.
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const identity = (data) => uuid.test(data?.owner_id) && typeof data.display_name === 'string';
const workspace = (data) => uuid.test(data?.owner_id) && uuid.test(data.workspace_id);
const routes = {
  me: ['GET', [200], identity],
  'auth/invitation': ['POST', [200], identity],
  'auth/logout': ['POST', [204], () => true],
  'workspace/initialize': ['POST', [200, 201], workspace],
  workspace: ['GET', [200], workspace],
  'health/live': ['GET', [200], (data) => data?.status === 'ok'],
  'health/ready': ['GET', [200], (data) => data?.status === 'ready'],
};

export class ApiError extends Error {
  constructor(status, requestId, code) {
    super('Workspace request failed');
    this.status = status;
    this.requestId = /^[a-f0-9]{32}$/.test(requestId) ? requestId : '';
    this.code = /^[a-z0-9_]{1,64}$/.test(code ?? '') ? code : 'unavailable';
  }
}

export class Client {
  #controller = new AbortController();
  #proof = '';

  logout() {
    const revocation = new Client();
    revocation.#proof = this.#proof;
    return revocation.request('auth/logout').finally(() => revocation.close());
  }

  close() {
    this.#controller.abort();
    this.#proof = '';
  }

  async request(path, invitation) {
    const [method, statuses, validate] = routes[path];
    const parent = this.#controller.signal;
    const headers = {};
    let body;
    if (path === 'auth/invitation') {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify({ invitation_code: invitation });
    } else if (method === 'POST') {
      headers['X-CSRF-Token'] = this.#proof;
    }
    for (let attempt = 0; ; attempt++) {
      const signal = AbortSignal.any([parent, AbortSignal.timeout(6000)]);
      try {
        parent.throwIfAborted();
        const response = await fetch('/api/v1/' + path, {
          method, headers, body, signal, cache: 'no-store',
          mode: 'same-origin', credentials: 'same-origin', redirect: 'error',
        });
        const id = response.headers.get('X-Request-ID');
        const data = response.status === 204 ? null : await response.json();
        signal.throwIfAborted();
        if (!response.ok) throw new ApiError(response.status, id, data?.code);
        if (!statuses.includes(response.status) || !validate(data)) throw new ApiError(0, id);
        if (validate === identity) {
          const proof = response.headers.get('X-CSRF-Token');
          if (!/^[a-f0-9]{64}$/.test(proof)) throw new ApiError(0, id);
          this.#proof = proof;
        }
        return data;
      } catch (error) {
        parent.throwIfAborted();
        const failure = error instanceof ApiError ? error : new ApiError(0);
        if (method !== 'GET' || attempt || ![0, 502, 503, 504].includes(failure.status))
          throw failure;
      }
    }
  }
}

export const shanghai = (date) => new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Shanghai', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit',
}).format(new Date(date));

export function validateWorkspace(identity, initialized, summary) {
  if (identity.owner_id !== initialized.owner_id || identity.owner_id !== summary.owner_id ||
      initialized.workspace_id !== summary.workspace_id) throw new ApiError(403);
}
