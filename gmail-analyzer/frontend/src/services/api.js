const BASE = '';  // proxied to http://localhost:3001 via vite

async function request(path, options = {}) {
  const res = await fetch(BASE + path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error || `Request failed: ${res.status}`);
    err.status = res.status;
    throw err;
  }

  return res.json();
}

export function fetchMe() {
  return request('/api/me');
}

export function fetchEmails() {
  return request('/api/emails');
}

export function analyzeEmail(email) {
  return request('/api/analysis', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function logout() {
  await request('/auth/logout', { method: 'POST' });
}
